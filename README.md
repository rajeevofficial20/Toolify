# Toolify — 330+ Free Online Tools Platform (21 Categories)

Toolify is a production-ready, privacy-first multi-purpose online tools platform featuring **330 working tools across 21 categories** — 8 core categories (25 tools each: PDF, Image, Text, Calculators, Developer, SEO, Video, Audio) plus 13 extended categories (10 tools each: Security & Privacy, Color & Design, QR & Barcode, Unit & Data Converters, Data & File Converters, Social Media & Creator, Finance & Business, Health & Fitness, Date/Time & Productivity, Math & Statistics, Network & Web, AI & Prompt Utilities, and Student & Writing).

## Architecture & Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router 6, Lucide Icons, PWA | Fast SPA with route-level code splitting, responsive SaaS UI, installable PWA, and dynamic SEO tags |
| Video & Audio Processing | FFmpeg.wasm (`@ffmpeg/ffmpeg`), Web Audio API, MediaRecorder | 100% client-side media processing with real progress %, Audio-Peak Highlight Shorts clipping, cancellation, and MEMFS cleanup |
| PDF & Office Processing | `pdf-lib`, `pdfjs-dist`, `jszip`, `xlsx`, `tesseract.js` | Browser-first PDF manipulation, OCR, and spreadsheet conversion |
| Image & QR Processing | HTML5 Canvas API, `qrcode`, SVG Code39/EAN-13 encoders | Zero-upload image compression, resizing, chroma-key background removal, and downloadable QR/barcodes |
| Security, Data & Utilities | Web Crypto API (AES-GCM, HMAC, PBKDF2, TOTP), pure JS engines | Zero-server cryptography, CSV/JSON/YAML/XML/TS converters, CIDR subnetting, stats, finance & student tools |
| Optional Backend | Python 3.11 + Flask (`pypdf`, `python-docx`, `python-pptx`, `reportlab`, `pypdfium2`) | Used only for CORS-restricted live SEO URL checks and AES-256 PDF encryption/Office fidelity |

## Project Structure

```text
Toolify/
├── frontend/                 # React + Vite + Tailwind SPA (all 330 tools, 21 categories, PWA)
│   ├── public/               # favicon.svg, manifest.webmanifest, sw.js, icons, robots.txt, sitemap.xml (358 URLs)
│   └── src/
│       ├── data/             # categories.js (21), toolsRegistry.js (330), extraToolsRegistry.js (130)
│       ├── services/         # 8 core engines + extendedEngine.js + ffmpegService.js + apiClient.js
│       ├── hooks/            # useSEO.js, useToolStorage.js, useUsageLimits.js
│       ├── components/       # Layout, SearchBar, ToolCard, AdSlot, FileDropzone, InstallAppButton, 9 Tool UIs
│       └── pages/            # Home, AllTools, Category, Tool, About, Contact, Privacy, Terms, Disclaimer, 404
├── backend/                  # Optional Flask API for CORS-free SEO & AES-256 PDF tools (Render + Vercel Serverless ready)
├── scripts/                  # sitemap.xml generator (358 URLs)
├── tests/                    # Automated Node.js + Python + FFmpeg test suites & QA_CHECKLIST.md
├── vercel.json               # COOP/COEP headers for FFmpeg.wasm + SPA rewrites
├── render.yaml               # One-click Render Blueprint for optional backend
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
# 1. Node.js engine tests (Registry 330/330 across 21 categories, Sitemap 358 URLs, Core + Extended engines)
node tests/test_engines.mjs

# 2. Python backend + real sample file generation + FFmpeg video/audio pipeline tests
python3 tests/test_backend_and_media.py
```

## Deployment
- **Vercel / Netlify:** Pre-configured via `vercel.json` and `netlify.toml` with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers required for FFmpeg.wasm.
- **Backend:** Deploy `backend/` to Render (`render.yaml`) or Vercel Python Serverless (`backend/vercel.json`), then set `VITE_API_BASE_URL` in your frontend environment variables.
