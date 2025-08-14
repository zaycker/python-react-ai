from fastapi import BackgroundTasks
from sqlalchemy.orm import Session
from pathlib import Path
import time
from datetime import datetime
from typing import Optional

from ..db import SessionLocal
from ..models import Document, DocumentContent, DocumentMetadata
from .text_extractor import extract_text, ExtractionError
from .metadata_extractor import metadata_extractor
from ..config import settings


class DocumentProcessor:
    """Background document processing service"""

    def __init__(self):
        self.processing_status = {}  # In-memory status tracking

    def get_status(self, document_id: int) -> dict:
        """Get processing status for a document"""
        return self.processing_status.get(document_id, {
            "status": "unknown",
            "progress": 0.0,
            "message": "No processing information available"
        })

    def process_document(self, document_id: int, file_path: str) -> None:
        """Background task to process a document"""
        db = SessionLocal()

        try:
            # Update status to processing
            self._update_status(document_id, "processing", 0.0, "Starting document processing...")

            # Get document from database
            document = db.get(Document, document_id)
            if not document:
                self._update_status(document_id, "failed", 0.0, "Document not found in database")
                return

            # Update document status in database
            document.status = "processing"
            db.commit()

            # Step 1: Extract text content
            self._update_status(document_id, "processing", 0.2, "Extracting text content...")
            text_content = self._extract_text_with_metadata(file_path)

            if not text_content["text"]:
                raise Exception("Failed to extract text from document")

            # Step 2: Save content to database
            self._update_status(document_id, "processing", 0.5, "Saving extracted content...")
            content = DocumentContent(
                document_id=document_id,
                text=text_content["text"],
                page_count=text_content.get("page_count"),
                word_count=len(text_content["text"].split()) if text_content["text"] else 0
            )
            db.add(content)
            db.flush()

            # Step 3: Extract metadata
            self._update_status(document_id, "processing", 0.7, "Analyzing document metadata...")
            metadata_dict = metadata_extractor.extract_metadata(
                text_content["text"],
                document.filename
            )

            # Step 4: Save metadata to database
            self._update_status(document_id, "processing", 0.9, "Saving document metadata...")
            metadata = DocumentMetadata(
                document_id=document_id,
                title=metadata_dict.get("title"),
                author=metadata_dict.get("author"),
                subject=metadata_dict.get("subject"),
                keywords=metadata_dict.get("keywords"),
                document_type=metadata_dict.get("document_type"),
                jurisdiction=metadata_dict.get("jurisdiction"),
                language=metadata_dict.get("language"),
                confidence_score=metadata_dict.get("confidence_score"),
                extracted_entities=metadata_dict.get("extracted_entities")
            )
            db.add(metadata)

            # Step 5: Mark as completed
            document.status = "completed"
            document.processed_at = datetime.utcnow()
            db.commit()

            self._update_status(document_id, "completed", 1.0, "Document processing completed successfully")

        except Exception as e:
            # Handle errors
            if document:
                document.status = "failed"
                db.commit()

            error_msg = f"Processing failed: {str(e)}"
            self._update_status(document_id, "failed", 0.0, error_msg)

        finally:
            db.close()
            # Clean up status after some time (in production, use Redis or similar)
            # For now, keep it for debugging

    def _extract_text_with_metadata(self, file_path: str) -> dict:
        """Extract text and basic metadata from file"""
        try:
            text = extract_text(file_path)

            # Get file info
            file_info = Path(file_path).stat()

            # Try to get page count for PDFs (simplified)
            page_count = None
            if file_path.lower().endswith('.pdf'):
                try:
                    from pypdf import PdfReader
                    reader = PdfReader(file_path)
                    page_count = len(reader.pages)
                except Exception:
                    pass  # Page count not critical

            return {
                "text": text,
                "page_count": page_count,
                "file_size": file_info.st_size
            }

        except Exception as e:
            raise ExtractionError(f"Failed to extract content: {str(e)}")

    def _update_status(self, document_id: int, status: str, progress: float, message: str) -> None:
        """Update processing status"""
        self.processing_status[document_id] = {
            "status": status,
            "progress": progress,
            "message": message,
            "updated_at": datetime.utcnow().isoformat()
        }


# Global processor instance
document_processor = DocumentProcessor()
