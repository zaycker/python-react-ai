import os
import tempfile
from docx import Document as DocxDocument

from app.services.text_extractor import extract_text


def test_extract_docx_simple_text():
    # Create a temporary DOCX file
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "sample.docx")
        doc = DocxDocument()
        doc.add_paragraph("Hello World")
        doc.add_paragraph("Legal analysis test")
        doc.save(path)

        text = extract_text(path)
        assert "Hello World" in text
        assert "Legal analysis test" in text
