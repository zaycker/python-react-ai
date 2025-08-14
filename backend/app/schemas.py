from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime


class DocumentBase(BaseModel):
    filename: str
    content_type: str
    size_bytes: int


class DocumentCreate(DocumentBase):
    storage_path: str


class DocumentMetadata(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    subject: Optional[str] = None
    keywords: Optional[str] = None
    document_type: Optional[str] = None
    jurisdiction: Optional[str] = None
    language: Optional[str] = None
    confidence_score: Optional[float] = None
    extracted_entities: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentContent(BaseModel):
    text: str
    page_count: Optional[int] = None
    word_count: Optional[int] = None

    class Config:
        from_attributes = True


class Document(DocumentBase):
    id: int
    status: str
    created_at: datetime
    processed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DocumentDetail(Document):
    content: Optional[DocumentContent] = None
    metadata: Optional[DocumentMetadata] = None
    text_preview: Optional[str] = None


class QueryCreate(BaseModel):
    document_id: int
    question: str


class Query(BaseModel):
    id: int
    document_id: int
    question: str
    answer: str
    model: str
    confidence: Optional[float] = None
    processing_time_ms: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AnalysisRequest(BaseModel):
    document_id: int
    question: str


class AnalysisResponse(BaseModel):
    query_id: int
    document_id: int
    question: str
    answer: str
    model: str
    confidence: Optional[float] = None
    processing_time_ms: Optional[int] = None


class DocumentProcessingStatus(BaseModel):
    document_id: int
    status: str
    message: Optional[str] = None
    progress: Optional[float] = None
