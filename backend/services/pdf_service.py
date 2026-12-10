import io
import os
import tempfile
from pypdf import PdfReader, PdfWriter
from docx import Document
from pptx import Presentation
from pptx.util import Inches
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
import pypdfium2 as pdfium


def protect_pdf_bytes(pdf_bytes: bytes, password: str) -> bytes:
    if not password:
        raise ValueError('Password is required.')
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    try:
        writer.encrypt(user_password=password, algorithm='AES-256')
    except Exception:
        writer.encrypt(user_password=password, algorithm='RC4-128')
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def unlock_pdf_bytes(pdf_bytes: bytes, password: str = '') -> bytes:
    reader = PdfReader(io.BytesIO(pdf_bytes))
    if reader.is_encrypted:
        ok = reader.decrypt(password or '')
        if not ok:
            raise ValueError('Incorrect password or unsupported encryption.')
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def pdf_to_docx_bytes(pdf_bytes: bytes) -> bytes:
    reader = PdfReader(io.BytesIO(pdf_bytes))
    doc = Document()
    for idx, page in enumerate(reader.pages, start=1):
        doc.add_heading(f'Page {idx}', level=2)
        text = (page.extract_text() or '').strip()
        for para in (text.split('\n') if text else ['(No selectable text on this page)']):
            if para.strip():
                doc.add_paragraph(para.strip())
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()


def docx_to_pdf_bytes(docx_bytes: bytes) -> bytes:
    doc = Document(io.BytesIO(docx_bytes))
    out = io.BytesIO()
    c = canvas.Canvas(out, pagesize=letter)
    width, height = letter
    y = height - 56
    c.setFont('Helvetica', 11)
    for para in doc.paragraphs:
        line = para.text.strip()
        if not line:
            y -= 10
            continue
        while len(line) > 0:
            chunk, line = line[:88], line[88:]
            if y < 56:
                c.showPage()
                c.setFont('Helvetica', 11)
                y = height - 56
            c.drawString(48, y, chunk)
            y -= 16
    c.save()
    return out.getvalue()


def pdf_to_pptx_bytes(pdf_bytes: bytes) -> bytes:
    prs = Presentation()
    blank_layout = prs.slide_layouts[6]
    with tempfile.TemporaryDirectory() as tmpdir:
        pdf_path = os.path.join(tmpdir, 'input.pdf')
        with open(pdf_path, 'wb') as f:
            f.write(pdf_bytes)
        pdf = pdfium.PdfDocument(pdf_path)
        for i in range(len(pdf)):
            page = pdf[i]
            pil_img = page.render(scale=1.5).to_pil()
            img_path = os.path.join(tmpdir, f'slide_{i}.png')
            pil_img.save(img_path, format='PNG')
            slide = prs.slides.add_slide(blank_layout)
            slide.shapes.add_picture(img_path, Inches(0.5), Inches(0.5), height=Inches(6.5))
        pdf.close()
        out = io.BytesIO()
        prs.save(out)
        return out.getvalue()
