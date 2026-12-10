import os
from flask import Flask, jsonify
from flask_cors import CORS
from routes.seo_routes import seo_bp
from routes.pdf_routes import pdf_bp


def create_app():
    app = Flask(__name__)
    max_mb = int(os.getenv('MAX_CONTENT_LENGTH_MB', '50'))
    app.config['MAX_CONTENT_LENGTH'] = max_mb * 1024 * 1024

    origins = [o.strip() for o in os.getenv('ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(',') if o.strip()]
    CORS(app, resources={r'/api/*': {'origins': origins}})

    app.register_blueprint(seo_bp)
    app.register_blueprint(pdf_bp)

    @app.get('/api/health')
    def health():
        return jsonify({'status': 'ok', 'service': 'toolify-backend'})

    return app


app = create_app()

if __name__ == '__main__':
    port = int(os.getenv('PORT', '5000'))
    app.run(host='0.0.0.0', port=port, debug=os.getenv('FLASK_ENV') == 'development')
