import io
from flask import Blueprint, jsonify, request, send_file
from services.pdf_service import (
    protect_pdf_bytes,
    unlock_pdf_bytes,
    pdf_to_docx_bytes,
    docx_to_pdf_bytes,
    pdf_to_pptx_bytes,
)

pdf_bp = Blueprint('pdf', __name__, url_prefix='/api/pdf')


def _get_uploaded_bytes():
    if 'file' not in request.files:
        raise ValueError('No file uploaded under field "file".')
    return request.files['file'].read()


@pdf_bp.post('/protect')
def api_protect():
    try:
        data = protect_pdf_bytes(_get_uploaded_bytes(), request.form.get('password', ''))
        return send_file(io.BytesIO(data), mimetype='application/pdf', as_attachment=True, download_name='protected.pdf')
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@pdf_bp.post('/unlock')
def api_unlock():
    try:
        data = unlock_pdf_bytes(_get_uploaded_bytes(), request.form.get('password', ''))
        return send_file(io.BytesIO(data), mimetype='application/pdf', as_attachment=True, download_name='unlocked.pdf')
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@pdf_bp.post('/to-word')
def api_to_word():
    try:
        data = pdf_to_docx_bytes(_get_uploaded_bytes())
        return send_file(io.BytesIO(data), mimetype='application/vnd.openxmlformats-officedocument.wordprocessingml.document', as_attachment=True, download_name='converted.docx')
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@pdf_bp.post('/word-to-pdf')
def api_word_to_pdf():
    try:
        data = docx_to_pdf_bytes(_get_uploaded_bytes())
        return send_file(io.BytesIO(data), mimetype='application/pdf', as_attachment=True, download_name='converted.pdf')
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@pdf_bp.post('/to-pptx')
def api_to_pptx():
    try:
        data = pdf_to_pptx_bytes(_get_uploaded_bytes())
        return send_file(io.BytesIO(data), mimetype='application/vnd.openxmlformats-officedocument.presentationml.presentation', as_attachment=True, download_name='presentation.pptx')
    except Exception as e:
        return jsonify({'error': str(e)}), 400
