from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from sqlalchemy import select
from typing import List
from pathlib import Path
import uuid
import time
from datetime import datetime

from .config import settings
from .db import Base, engine, get_db
from . import models, schemas
from .services.text_extractor import detect_ext, ExtractionError
from .services.llm import llm
from .services.document_processor import document_processor


app = FastAPI(
    title="Legal Document Analysis API",
    version="1.0.0",
    description="Enhanced API for legal document processing with metadata extraction and background tasks",
    openapi_url="/openapi.json"
)

# CORS
if settings.cors_origins_list:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.on_event("startup")
def on_startup() -> None:
    settings.ensure_dirs()
    Base.metadata.create_all(bind=engine)


@app.get("/api/health")
def health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


def validate_file(file: UploadFile) -> None:
    """Validate uploaded file"""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    # Check file extension
    try:
        ext = detect_ext(file.filename, file.content_type)
        if ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File type not allowed. Supported types: {', '.join(settings.ALLOWED_EXTENSIONS)}"
            )
    except ExtractionError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Check content type
    if file.content_type and file.content_type not in settings.ALLOWED_FILE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Content type not allowed: {file.content_type}"
        )


@app.post("/api/documents", response_model=schemas.Document)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Upload and process a legal document"""
    # Validate file
    validate_file(file)

    # Check file size
    file_content = await file.read()
    if len(file_content) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE // (1024*1024)}MB"
        )

    # Generate unique ID and storage path
    unique_id = uuid.uuid4().hex
    storage_path = settings.get_storage_path(file.filename, unique_id)

    # Save file to storage
    try:
        Path(storage_path).parent.mkdir(parents=True, exist_ok=True)
        with open(storage_path, "wb") as out:
            out.write(file_content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # Create document record
    document = models.Document(
        filename=file.filename,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=len(file_content),
        storage_path=storage_path,
        status="uploading"
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    # Start background processing if enabled
    if settings.ENABLE_BACKGROUND_PROCESSING:
        background_tasks.add_task(document_processor.process_document, document.id, storage_path)
        document.status = "queued"
        db.commit()
    else:
        # Process synchronously (not recommended for large files)
        document_processor.process_document(document.id, storage_path)

    return document


@app.get("/api/documents", response_model=List[schemas.DocumentDetail])
def list_documents(
    skip: int = 0,
    limit: int = 50,
    status: str = None,
    document_type: str = None,
    db: Session = Depends(get_db)
):
    """List documents with optional filtering"""
    query = select(models.Document)

    # Apply filters
    if status:
        query = query.where(models.Document.status == status)

    if document_type:
        query = query.join(models.DocumentMetadata).where(
            models.DocumentMetadata.document_type == document_type
        )

    # Apply pagination and ordering
    query = query.order_by(models.Document.created_at.desc()).offset(skip).limit(limit)

    documents = db.scalars(query).all()

    # Build response with related data
    results = []
    for doc in documents:
        # Get preview text
        text_preview = None
        if doc.content and doc.content.text:
            preview_length = 300
            text_preview = doc.content.text[:preview_length]
            if len(doc.content.text) > preview_length:
                text_preview += "..."

        # Build detailed response
        doc_detail = schemas.DocumentDetail(
            id=doc.id,
            filename=doc.filename,
            content_type=doc.content_type,
            size_bytes=doc.size_bytes,
            status=doc.status,
            created_at=doc.created_at,
            processed_at=doc.processed_at,
            content=schemas.DocumentContent(
                text=doc.content.text,
                page_count=doc.content.page_count,
                word_count=doc.content.word_count
            ) if doc.content else None,
            metadata=schemas.DocumentMetadata(
                title=doc.metadata.title,
                author=doc.metadata.author,
                subject=doc.metadata.subject,
                keywords=doc.metadata.keywords,
                document_type=doc.metadata.document_type,
                jurisdiction=doc.metadata.jurisdiction,
                language=doc.metadata.language,
                confidence_score=doc.metadata.confidence_score,
                extracted_entities=doc.metadata.extracted_entities,
                created_at=doc.metadata.created_at
            ) if doc.metadata else None,
            text_preview=text_preview
        )

        results.append(doc_detail)

    return results


@app.get("/api/documents/{doc_id}", response_model=schemas.DocumentDetail)
def get_document(doc_id: int, db: Session = Depends(get_db)):
    """Get detailed document information"""
    document = db.get(models.Document, doc_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # Build detailed response
    text_preview = None
    if document.content and document.content.text:
        text_preview = document.content.text[:1000] + ("..." if len(document.content.text) > 1000 else "")

    return schemas.DocumentDetail(
        id=document.id,
        filename=document.filename,
        content_type=document.content_type,
        size_bytes=document.size_bytes,
        status=document.status,
        created_at=document.created_at,
        processed_at=document.processed_at,
        content=schemas.DocumentContent(
            text=document.content.text,
            page_count=document.content.page_count,
            word_count=document.content.word_count
        ) if document.content else None,
        metadata=schemas.DocumentMetadata(
            title=document.metadata.title,
            author=document.metadata.author,
            subject=document.metadata.subject,
            keywords=document.metadata.keywords,
            document_type=document.metadata.document_type,
            jurisdiction=document.metadata.jurisdiction,
            language=document.metadata.language,
            confidence_score=document.metadata.confidence_score,
            extracted_entities=document.metadata.extracted_entities,
            created_at=document.metadata.created_at
        ) if document.metadata else None,
        text_preview=text_preview
    )


@app.get("/api/documents/{doc_id}/status", response_model=schemas.DocumentProcessingStatus)
def get_document_processing_status(doc_id: int, db: Session = Depends(get_db)):
    """Get document processing status"""
    document = db.get(models.Document, doc_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # Get detailed status from processor
    processor_status = document_processor.get_status(doc_id)

    return schemas.DocumentProcessingStatus(
        document_id=doc_id,
        status=document.status,
        message=processor_status.get("message"),
        progress=processor_status.get("progress", 0.0)
    )


@app.get("/api/documents/{doc_id}/content", response_class=PlainTextResponse)
def get_document_content(doc_id: int, db: Session = Depends(get_db)):
    """Get full document text content"""
    document = db.get(models.Document, doc_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    if not document.content:
        raise HTTPException(status_code=404, detail="Document content not available")

    return document.content.text or ""


@app.post("/api/analyze", response_model=schemas.AnalysisResponse)
def analyze_document(req: schemas.AnalysisRequest, db: Session = Depends(get_db)):
    """Analyze document with AI and save query"""
    start_time = time.time()

    document = db.get(models.Document, req.document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    if not document.content:
        raise HTTPException(status_code=400, detail="Document not processed yet")
    if document.status != "completed":
        raise HTTPException(status_code=400, detail=f"Document status: {document.status}. Please wait for processing to complete.")

    # Get AI answer
    answer = llm.answer(question=req.question, context=document.content.text or "")
    processing_time = int((time.time() - start_time) * 1000)

    # Save query to database
    query = models.Query(
        document_id=document.id,
        question=req.question,
        answer=answer,
        model=llm.model,
        confidence=0.85,  # Mock confidence score
        processing_time_ms=processing_time
    )

    db.add(query)
    db.commit()
    db.refresh(query)

    return schemas.AnalysisResponse(
        query_id=query.id,
        document_id=document.id,
        question=req.question,
        answer=answer,
        model=llm.model,
        confidence=query.confidence,
        processing_time_ms=processing_time
    )


@app.get("/api/documents/{doc_id}/queries", response_model=List[schemas.Query])
def get_document_queries(doc_id: int, db: Session = Depends(get_db)):
    """Get all queries for a document"""
    document = db.get(models.Document, doc_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    queries = db.scalars(
        select(models.Query)
        .where(models.Query.document_id == doc_id)
        .order_by(models.Query.created_at.desc())
    ).all()

    return queries


@app.get("/api/stats")
def get_system_stats(db: Session = Depends(get_db)):
    """Get system statistics"""
    total_docs = db.scalar(select(db.func.count(models.Document.id)))
    completed_docs = db.scalar(
        select(db.func.count(models.Document.id))
        .where(models.Document.status == "completed")
    )
    total_queries = db.scalar(select(db.func.count(models.Query.id)))

    # Document type breakdown
    doc_types = db.execute(
        select(models.DocumentMetadata.document_type, db.func.count(models.DocumentMetadata.id))
        .group_by(models.DocumentMetadata.document_type)
    ).all()

    return {
        "total_documents": total_docs or 0,
        "completed_documents": completed_docs or 0,
        "processing_documents": (total_docs or 0) - (completed_docs or 0),
        "total_queries": total_queries or 0,
        "document_types": {doc_type: count for doc_type, count in doc_types} if doc_types else {},
        "storage_settings": {
            "max_file_size_mb": settings.MAX_FILE_SIZE // (1024 * 1024),
            "allowed_extensions": settings.ALLOWED_EXTENSIONS,
            "background_processing": settings.ENABLE_BACKGROUND_PROCESSING
        }
    }
