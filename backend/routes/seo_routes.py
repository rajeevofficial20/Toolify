from flask import Blueprint, jsonify, request
from services.seo_service import fetch_html, trace_redirects, check_links

seo_bp = Blueprint('seo', __name__, url_prefix='/api/seo')


@seo_bp.post('/fetch')
def api_fetch():
    data = request.get_json(silent=True) or {}
    try:
        return jsonify(fetch_html(data.get('url', '')))
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@seo_bp.post('/check-redirect')
def api_redirect():
    data = request.get_json(silent=True) or {}
    try:
        return jsonify(trace_redirects(data.get('url', '')))
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@seo_bp.post('/check-links')
def api_links():
    data = request.get_json(silent=True) or {}
    try:
        return jsonify(check_links(data.get('url', '')))
    except Exception as e:
        return jsonify({'error': str(e)}), 400
