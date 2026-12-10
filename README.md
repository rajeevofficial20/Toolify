# Toolify — 200+ Free Online Tools Platform

Toolify is a production-ready, privacy-first multi-purpose online tools platform featuring **200 working tools across 8 categories** (25 tools per category): PDF, Image, Text, Calculators, Developer, SEO, Video, and Audio.

## Architecture & Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router 6, Lucide Icons | Fast SPA with route-level code splitting, responsive SaaS UI, and dynamic SEO tags |
| Video & Audio Processing | FFmpeg.wasm (`@ffmpeg/ffmpeg`), Web Audio API, MediaRecorder | 100% client-side media processing with real progress %, cancellation, and MEMFS cleanup |
| PDF & Office Processing | `pdf-lib`, `pdfjs-dist`, `jszip`, `xlsx`, `tesseract.js` | Browser-first PDF manipulation, OCR, and spreadsheet conversion |
| Image Processing | HTML5 Canvas API + binary EXIF/ICO encoders | Zero-upload image compression, resizing, chroma-key background removal, and filters |
| Optional Backend | Python 3.11 + Flask (`pypdf`, `python-docx`, `python-pptx`, `reportlab`, `pypdfium2`) | Used only for CORS-restricted live SEO URL checks and AES-256 PDF encryption/Office fidelity |

## Project Structure

```text
Toolify/
├── frontend/                 # React + Vite + Tailwind SPA (all 200 tools)
│   ├── public/               # favicon.svg, robots.txt, sitemap.xml (215 URLs)
│   └── src/
│       ├── data/             # categories.js (8), toolsRegistry.js (200)
│       ├── services/         # 8 dedicated processing engines + ffmpegService.js + apiClient.js
│       ├── hooks/            # useSEO.js, useToolStorage.js, useUsageLimits.js
│       ├── components/       # Layout, SearchBar, ToolCard, AdSlot, FileDropzone, 8 Tool UIs
│       └── pages/            # Home, AllTools, Category, Tool, About, Contact, Privacy, Terms, Disclaimer, 404
├── backend/                  # Optional Flask API for CORS-free SEO & AES-256 PDF tools
├── scripts/                  # sitemap.xml generator
├── tests/                    # Automated Node.js + Python + FFmpeg test suites & QA_CHECKLIST.md
├── vercel.json               # COOP/COEP headers for FFmpeg.wasm + SPA rewrites
├── netlify.toml              # Netlify headers + SPA redirects
└── docker-compose.yml        # Local full-stack Docker setup
```

## Local Installation & Running

### 1. Frontend (runs 95%+ of tools with zero backend required)
```bash
cd frontend
cp ../.env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

### 2. Optional Python Backend (for live SEO URL checks & AES-256 PDF protection)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```
Backend runs on `http://127.0.0.1:5000` (health check: `GET /api/health`).

### 3. Production Build & Sitemap Regeneration
```bash
cd frontend
npm run generate-sitemap
npm run build
```

## Running Automated Tests
```bash
# 1. Node.js engine tests (Registry 200/200, Text 25, Calculators 25, Developer 25, SEO 25)
node tests/test_engines.mjs

# 2. Python backend + real sample file generation + FFmpeg video/audio pipeline tests
python3 tests/test_backend_and_media.py
```

## Deployment
- **Vercel / Netlify:** Pre-configured via `vercel.json` and `netlify.toml` with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers required for FFmpeg.wasm.
- **Backend:** Deploy `backend/` to Render, Railway, Fly.io, or Docker (`gunicorn -w 2 -b 0.0.0.0:5000 app:app`), then set `VITE_API_BASE_URL` in your frontend environment variables.

### Backend Deployment Option A: Render (Recommended — supports up to 50 MB PDF uploads)
1. Push the repository to GitHub.
2. In Render Dashboard, click **New + -> Blueprint** (or **Web Service** with Root Directory `backend`).
3. Render automatically reads `render.yaml` (`gunicorn -w 2 --timeout 120 -b 0.0.0.0:$PORT app:app`).
4. Set `ALLOWED_ORIGINS` to your frontend Vercel URL (e.g. `https://toolify.vercel.app`).
5. Copy the live Render URL (e.g. `https://toolify-backend.onrender.com`) into your Vercel frontend env var `VITE_API_BASE_URL` and redeploy the frontend.

### Backend Deployment Option B: Vercel Python Serverless (Best for SEO URL checks & PDFs under 4.5 MB)
1. In Vercel Dashboard, click **Add New Project** and import the same GitHub repo a second time.
2. Set **Root Directory** to `backend` (Vercel automatically detects `backend/vercel.json` and `backend/api/index.py`).
3. Add env var `ALLOWED_ORIGINS` = your frontend Vercel URL (e.g. `https://toolify.vercel.app`).
4. Deploy, then copy the backend URL into your frontend project's `VITE_API_BASE_URL` env var.
