import os
import tempfile
import pytest
from docx import Document as DocxDocument
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.db import Base, get_db
from app.models import Document, DocumentContent, DocumentMetadata
from app.services.metadata_extractor import metadata_extractor


# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(scope="module")
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def test_health_endpoint():
    """Test the health endpoint"""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "timestamp" in data


def test_document_upload_validation():
    """Test file upload validation"""
    # Test invalid file type
    response = client.post(
        "/api/documents",
        files={"file": ("test.txt", b"content", "text/plain")}
    )
    assert response.status_code == 400
    assert "not allowed" in response.json()["detail"].lower()


def test_document_upload_and_processing(setup_database):
    """Test complete document upload and processing workflow"""
    # Create a test DOCX file
    with tempfile.TemporaryDirectory() as tmp_dir:
        docx_path = os.path.join(tmp_dir, "test_contract.docx")
        doc = DocxDocument()
        doc.add_paragraph("LEGAL AGREEMENT")
        doc.add_paragraph("This agreement is between Party A and Party B.")
        doc.add_paragraph("The jurisdiction for this contract is California State.")
        doc.add_paragraph("Terms and conditions apply as per governing law.")
        doc.save(docx_path)

        # Upload the document
        with open(docx_path, "rb") as f:
            response = client.post(
                "/api/documents",
                files={"file": ("test_contract.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
            )

        assert response.status_code == 200
        doc_data = response.json()
        assert doc_data["filename"] == "test_contract.docx"
        assert doc_data["status"] in ["uploading", "queued", "processing", "completed"]

        doc_id = doc_data["id"]

        # Check document status
        status_response = client.get(f"/api/documents/{doc_id}/status")
        assert status_response.status_code == 200
        status_data = status_response.json()
        assert status_data["document_id"] == doc_id

        # Get document details
        detail_response = client.get(f"/api/documents/{doc_id}")
        assert detail_response.status_code == 200
        detail_data = detail_response.json()

        # Verify metadata extraction (if processing completed)
        if detail_data["status"] == "completed":
            assert detail_data["metadata"] is not None
            metadata = detail_data["metadata"]
            assert metadata["document_type"] in ["contract", "legal_document"]
            assert metadata["language"] == "en"

            # Test document analysis
            analysis_response = client.post(
                "/api/analyze",
                json={
                    "document_id": doc_id,
                    "question": "What type of document is this?"
                }
            )
            assert analysis_response.status_code == 200
            analysis_data = analysis_response.json()
            assert "query_id" in analysis_data
            assert analysis_data["document_id"] == doc_id
            assert len(analysis_data["answer"]) > 0


def test_metadata_extractor():
    """Test the metadata extraction service"""
    test_text = """
    LEGAL AGREEMENT
    
    This agreement is made between John Doe and Jane Smith.
    The effective date is January 1, 2025.
    This contract is governed by the laws of New York State.
    
    The total amount is $10,000.
    """

    metadata = metadata_extractor.extract_metadata(test_text, "contract.pdf")

    assert metadata["language"] == "en"
    assert metadata["document_type"] == "contract"
    assert "John Doe" in str(metadata["extracted_entities"]["parties"])
    assert "Jane Smith" in str(metadata["extracted_entities"]["parties"])
    assert "$10,000" in str(metadata["extracted_entities"]["amounts"])
    assert metadata["confidence_score"] > 0


def test_document_listing_and_filtering(setup_database):
    """Test document listing with filters"""
    # Test basic listing
    response = client.get("/api/documents")
    assert response.status_code == 200
    docs = response.json()
    assert isinstance(docs, list)

    # Test pagination
    response = client.get("/api/documents?skip=0&limit=10")
    assert response.status_code == 200

    # Test status filtering
    response = client.get("/api/documents?status=completed")
    assert response.status_code == 200


def test_system_stats(setup_database):
    """Test system statistics endpoint"""
    response = client.get("/api/stats")
    assert response.status_code == 200
    stats = response.json()

    required_fields = [
        "total_documents", "completed_documents", "processing_documents",
        "total_queries", "document_types", "storage_settings"
    ]

    for field in required_fields:
        assert field in stats

    assert isinstance(stats["storage_settings"]["max_file_size_mb"], int)
    assert isinstance(stats["storage_settings"]["allowed_extensions"], list)
    assert isinstance(stats["storage_settings"]["background_processing"], bool)


def test_document_queries(setup_database):
    """Test document query history"""
    # This would require a completed document with queries
    # For now, test the endpoint structure
    response = client.get("/api/documents/999/queries")  # Non-existent document
    assert response.status_code == 404


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
