import os
import subprocess
import sys
import tempfile
import wave
import math
import struct
from pathlib import Path
from PIL import Image
from reportlab.pdfgen import canvas as rl_canvas

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'backend'))

from services.pdf_service import (
    protect_pdf_bytes,
    unlock_pdf_bytes,
    pdf_to_docx_bytes,
    docx_to_pdf_bytes,
    pdf_to_pptx_bytes,
)
from services.seo_service import validate_public_url


def make_sample_pdf(path: Path):
    c = rl_canvas.Canvas(str(path))
    c.drawString(72, 720, 'Toolify Real Sample PDF Page 1')
    c.showPage()
    c.drawString(72, 720, 'Toolify Real Sample PDF Page 2')
    c.save()


def make_sample_wav(path: Path, seconds: float = 2.0, freq: float = 440.0):
    sr = 44100
    n = int(sr * seconds)
    with wave.open(str(path), 'w') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(n):
            val = int(16000 * math.sin(2 * math.pi * freq * i / sr))
            frames.extend(struct.pack('<hh', val, val))
        wf.writeframes(frames)


def run_ffmpeg(args):
    res = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], capture_output=True, text=True)
    assert res.returncode == 0, f'FFmpeg failed: {args}\n{res.stderr}'


def main():
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)

        # 1. Real PDF & Office backend tests
        pdf_path = tmp_path / 'sample.pdf'
        make_sample_pdf(pdf_path)
        pdf_bytes = pdf_path.read_bytes()

        enc = protect_pdf_bytes(pdf_bytes, 'secret123')
        assert len(enc) > 500
        dec = unlock_pdf_bytes(enc, 'secret123')
        assert len(dec) > 500

        docx_bytes = pdf_to_docx_bytes(pdf_bytes)
        assert docx_bytes[:2] == b'PK'  # Valid DOCX zip
        roundtrip_pdf = docx_to_pdf_bytes(docx_bytes)
        assert roundtrip_pdf[:4] == b'%PDF'

        pptx_bytes = pdf_to_pptx_bytes(pdf_bytes)
        assert pptx_bytes[:2] == b'PK'  # Valid PPTX zip
        print('PASS: Backend PDF/Office services (protect, unlock, pdf->docx, docx->pdf, pdf->pptx)')

        # 2. SEO SSRF validation test
        for bad in ['http://localhost:5000', 'http://127.0.0.1/admin', 'ftp://example.com']:
            try:
                validate_public_url(bad)
                raise AssertionError(f'Should have blocked {bad}')
            except ValueError:
                pass
        assert validate_public_url('https://example.com') == 'https://example.com'
        print('PASS: Backend SEO SSRF validation')

        # 3. Real sample Image test (PIL)
        img_path = tmp_path / 'sample.png'
        Image.new('RGB', (320, 240), (37, 99, 235)).save(img_path)
        assert img_path.stat().st_size > 100
        print('PASS: Real sample image creation')

        # 4. Real sample Audio & Video generation + FFmpeg pipeline tests
        wav_path = tmp_path / 'sample.wav'
        mp3_path = tmp_path / 'sample.mp3'
        mp4_path = tmp_path / 'sample.mp4'
        make_sample_wav(wav_path, seconds=2.0)

        run_ffmpeg(['-i', str(wav_path), '-b:a', '128k', str(mp3_path)])
        run_ffmpeg([
            '-f', 'lavfi', '-i', 'testsrc=duration=2:size=320x240:rate=24',
            '-i', str(wav_path), '-shortest',
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
            str(mp4_path),
        ])

        # Verify core FFmpeg video pipelines matching videoEngine.js
        run_ffmpeg(['-ss', '0', '-to', '1', '-i', str(mp4_path), '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', str(tmp_path / 'trimmed.mp4')])
        run_ffmpeg(['-i', str(mp4_path), '-vn', '-ab', '192k', str(tmp_path / 'extracted.mp3')])
        run_ffmpeg(['-i', str(mp4_path), '-vf', 'fps=10,scale=240:-1:flags=lanczos', str(tmp_path / 'out.gif')])
        run_ffmpeg(['-i', str(mp4_path), '-vf', 'scale=360:640:force_original_aspect_ratio=decrease,pad=360:640:(ow-iw)/2:(oh-ih)/2:black', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', str(tmp_path / 'shorts_9_16.mp4')])
        run_ffmpeg(['-i', str(mp4_path), '-vf', 'transpose=1', '-c:a', 'copy', str(tmp_path / 'rotated.mp4')])
        run_ffmpeg(['-i', str(mp4_path), '-c:v', 'copy', '-an', str(tmp_path / 'muted.mp4')])
        run_ffmpeg(['-i', str(mp4_path), '-vf', 'reverse', '-af', 'areverse', str(tmp_path / 'reversed.mp4')])

        # Verify core FFmpeg audio pipelines matching audioEngine.js
        run_ffmpeg(['-i', str(mp3_path), '-filter:a', 'atempo=1.25', str(tmp_path / 'speed.mp3')])
        run_ffmpeg(['-i', str(mp3_path), '-filter:a', 'volume=1.5', str(tmp_path / 'vol.mp3')])
        run_ffmpeg(['-i', str(mp3_path), '-c', 'copy', '-metadata', 'title=ToolifyTest', str(tmp_path / 'tagged.mp3')])

        for f in ['trimmed.mp4', 'extracted.mp3', 'out.gif', 'shorts_9_16.mp4', 'rotated.mp4', 'muted.mp4', 'reversed.mp4', 'speed.mp3', 'vol.mp3', 'tagged.mp3']:
            assert (tmp_path / f).stat().st_size > 200, f'Output {f} is empty!'

        print('PASS: All FFmpeg video & audio pipelines verified on real sample media')
    print('ALL_BACKEND_AND_MEDIA_TESTS_PASSED')


if __name__ == '__main__':
    main()
