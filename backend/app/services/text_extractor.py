from pathlib import Path
from pypdf import PdfReader
from docx import Document as DocxDocument

SUPPORTED_MIME = {
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
}
SUPPORTED_EXT = {".pdf", ".docx"}


class ExtractionError(Exception):
    pass


def detect_ext(filename: str, content_type: str | None) -> str:
    if content_type and content_type in SUPPORTED_MIME:
        return SUPPORTED_MIME[content_type]
    ext = Path(filename).suffix.lower()
    if ext in SUPPORTED_EXT:
        return ext
    raise ExtractionError("Unsupported file type. Only PDF and DOCX are allowed.")


def extract_text(file_path: str) -> str:
    ext = Path(file_path).suffix.lower()
    if ext == ".pdf":
        return _extract_pdf(file_path)
    if ext == ".docx":
        return _extract_docx(file_path)
    raise ExtractionError("Unsupported file type for extraction")


def _extract_pdf(file_path: str) -> str:
    reader = PdfReader(file_path)
    texts = []
    for page in reader.pages:
        text = page.extract_text() or ""
        texts.append(text)
    return "\n".join(texts).strip()


def _extract_docx(file_path: str) -> str:
    doc = DocxDocument(file_path)
    paragraphs = [p.text for p in doc.paragraphs]
    return "\n".join([p for p in paragraphs if p]).strip()
