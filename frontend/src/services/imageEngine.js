import JSZip from 'jszip';

export function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not decode image file.')); };
    img.src = url;
  });
}

function canvasToBlob(canvas, mime = 'image/png', quality = 0.9) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode image.'))), mime, quality);
  });
}

function buildIcoFromPngBytes(pngUint8, size = 32) {
  const header = new ArrayBuffer(22);
  const dv = new DataView(header);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true);
  dv.setUint16(4, 1, true);
  dv.setUint8(6, size >= 256 ? 0 : size);
  dv.setUint8(7, size >= 256 ? 0 : size);
  dv.setUint8(8, 0);
  dv.setUint8(9, 0);
  dv.setUint16(10, 1, true);
  dv.setUint16(12, 32, true);
  dv.setUint32(14, pngUint8.byteLength, true);
  dv.setUint32(18, 22, true);
  return new Blob([header, pngUint8], { type: 'image/x-icon' });
}

export async function processImageTool(action, files, opts = {}) {
  if (action === 'fromBase64') {
    const raw = (opts.base64 || '').trim();
    if (!raw) throw new Error('Enter a Base64 image string or Data URI.');
    const mime = (raw.match(/^data:(image\/[^;]+);base64,/) || [])[1] || 'image/png';
    const b64 = raw.replace(/^data:[^,]+,/, '');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const ext = mime.split('/')[1] || 'png';
    return { blob: new Blob([bytes], { type: mime }), filename: `decoded-image.${ext}` };
  }

  if (!files || !files.length) throw new Error('Please upload an image file.');
  const file = files[0];

  if (action === 'toBase64') {
    const text = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(new Error('Failed to read image.'));
      r.readAsDataURL(file);
    });
    return { text };
  }

  if (action === 'collage') {
    if (files.length < 2) throw new Error('Upload at least 2 images to create a collage.');
    const imgs = await Promise.all(files.map(loadImageElement));
    const cols = opts.layout === 'vertical' ? 1 : opts.layout === 'horizontal' ? imgs.length : Math.ceil(Math.sqrt(imgs.length));
    const rows = Math.ceil(imgs.length / cols);
    const cellW = Number(opts.cellWidth || 400);
    const cellH = Number(opts.cellHeight || 400);
    const gap = Number(opts.gap || 12);
    const canvas = document.createElement('canvas');
    canvas.width = cols * cellW + (cols + 1) * gap;
    canvas.height = rows * cellH + (rows + 1) * gap;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = opts.bgColor || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    imgs.forEach((im, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = gap + c * (cellW + gap);
      const y = gap + r * (cellH + gap);
      ctx.drawImage(im, x, y, cellW, cellH);
    });
    return { blob: await canvasToBlob(canvas, 'image/png'), filename: 'toolify-collage.png' };
  }

  const img = await loadImageElement(file);

  if (action === 'viewMetadata') {
    const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    const hasExif = bytes[0] === 0xff && bytes[1] === 0xd8 && new TextDecoder('latin1').decode(bytes).includes('Exif');
    return {
      info: {
        fileName: file.name,
        mimeType: file.type || 'unknown',
        sizeKB: Number((file.size / 1024).toFixed(2)),
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: `${(img.naturalWidth / img.naturalHeight).toFixed(2)}:1`,
        megapixels: Number(((img.naturalWidth * img.naturalHeight) / 1e6).toFixed(2)),
        exifHeaderDetected: hasExif ? 'Yes (JPEG EXIF APP1 present)' : 'No standard EXIF header in first 64 bytes',
        lastModified: new Date(file.lastModified).toISOString(),
      },
    };
  }

  if (action === 'favicon') {
    const sizes = [16, 32, 48, 180, 192, 512];
    const zip = new JSZip();
    let icoBlob = null;
    for (const s of sizes) {
      const c = document.createElement('canvas');
      c.width = s; c.height = s;
      c.getContext('2d').drawImage(img, 0, 0, s, s);
      const pngBlob = await canvasToBlob(c, 'image/png');
      zip.file(`favicon-${s}x${s}.png`, pngBlob);
      if (s === 32) {
        icoBlob = buildIcoFromPngBytes(new Uint8Array(await pngBlob.arrayBuffer()), 32);
        zip.file('favicon.ico', icoBlob);
      }
    }
    return { blob: await zip.generateAsync({ type: 'blob' }), filename: 'toolify-favicons.zip' };
  }

  const canvas = document.createElement('canvas');
  let w = img.naturalWidth;
  let h = img.naturalHeight;

  if (action === 'resize') {
    w = Math.max(1, Number(opts.width || w));
    h = Math.max(1, Number(opts.height || h));
  } else if (action === 'crop') {
    w = Math.max(1, Math.min(img.naturalWidth, Number(opts.width || Math.floor(img.naturalWidth * 0.8))));
    h = Math.max(1, Math.min(img.naturalHeight, Number(opts.height || Math.floor(img.naturalHeight * 0.8))));
  } else if (action === 'rotate') {
    const rad = ((Number(opts.angle || 90)) * Math.PI) / 180;
    const sin = Math.abs(Math.sin(rad)), cos = Math.abs(Math.cos(rad));
    w = Math.round(img.naturalWidth * cos + img.naturalHeight * sin);
    h = Math.round(img.naturalWidth * sin + img.naturalHeight * cos);
  } else if (action === 'border') {
    const bw = Math.max(1, Number(opts.borderWidth || 20));
    w = img.naturalWidth + bw * 2;
    h = img.naturalHeight + bw * 2;
  }

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (action === 'pngToJpg' || action === 'webpToJpg' || (action === 'convert' && opts.targetFormat === 'image/jpeg')) {
    ctx.fillStyle = opts.bgColor || '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }

  if (action === 'crop') {
    const sx = Math.max(0, Number(opts.x || 0));
    const sy = Math.max(0, Number(opts.y || 0));
    ctx.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  } else if (action === 'rotate') {
    ctx.translate(w / 2, h / 2);
    ctx.rotate(((Number(opts.angle || 90)) * Math.PI) / 180);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  } else if (action === 'flip') {
    const fh = opts.direction === 'vertical' ? 1 : -1;
    const fv = opts.direction === 'horizontal' ? 1 : opts.direction === 'both' ? -1 : -1;
    ctx.translate(fh === -1 ? w : 0, fv === -1 ? h : 0);
    ctx.scale(fh, fv);
    ctx.drawImage(img, 0, 0);
  } else if (action === 'border') {
    const bw = Math.max(1, Number(opts.borderWidth || 20));
    ctx.fillStyle = opts.borderColor || '#2563eb';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, bw, bw);
  } else if (action === 'blur') {
    ctx.filter = `blur(${Number(opts.blurPx || 6)}px)`;
    ctx.drawImage(img, 0, 0, w, h);
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }

  if (action === 'grayscale') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = d[i + 1] = d[i + 2] = y;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  if (action === 'sharpen') {
    const amount = Math.max(0.2, Math.min(3, Number(opts.amount || 1)));
    const src = ctx.getImageData(0, 0, w, h);
    const dst = ctx.createImageData(w, h);
    const s = src.data, d = dst.data;
    const k = [0, -amount, 0, -amount, 1 + 4 * amount, -amount, 0, -amount, 0];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              sum += s[((y + ky) * w + (x + kx)) * 4 + c] * k[(ky + 1) * 3 + (kx + 1)];
            }
          }
          d[(y * w + x) * 4 + c] = Math.max(0, Math.min(255, Math.round(sum)));
        }
        d[(y * w + x) * 4 + 3] = s[(y * w + x) * 4 + 3];
      }
    }
    ctx.putImageData(dst, 0, 0);
  }

  if (action === 'removeBg') {
    const hex = (opts.keyColor || '#ffffff').replace('#', '');
    const tr = parseInt(hex.slice(0, 2), 16), tg = parseInt(hex.slice(2, 4), 16), tb = parseInt(hex.slice(4, 6), 16);
    const tol = Number(opts.tolerance || 45);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
      if (dist <= tol) d[i + 3] = 0;
      else if (dist <= tol + 18) d[i + 3] = Math.round(((dist - tol) / 18) * d[i + 3]);
    }
    ctx.putImageData(imgData, 0, 0);
    return { blob: await canvasToBlob(canvas, 'image/png'), filename: 'toolify-no-bg.png' };
  }

  if (action === 'watermarkAdd') {
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, Number(opts.opacity || 0.45)));
    ctx.fillStyle = opts.color || '#ffffff';
    ctx.font = `700 ${Number(opts.fontSize || 36)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = opts.watermarkText || 'Toolify';
    if (opts.position === 'tile') {
      ctx.rotate(-Math.PI / 6);
      for (let y = -h; y < h * 2; y += 160) {
        for (let x = -w; x < w * 2; x += 260) ctx.fillText(text, x, y);
      }
    } else {
      const posX = opts.position === 'top-left' || opts.position === 'bottom-left' ? w * 0.2 : opts.position === 'top-right' || opts.position === 'bottom-right' ? w * 0.8 : w / 2;
      const posY = opts.position === 'top-left' || opts.position === 'top-right' ? h * 0.12 : opts.position === 'bottom-left' || opts.position === 'bottom-right' ? h * 0.88 : h / 2;
      ctx.fillText(text, posX, posY);
    }
    ctx.restore();
  }

  if (action === 'watermarkRemove') {
    const rx = Math.max(0, Number(opts.x || 0));
    const ry = Math.max(0, Number(opts.y || 0));
    const rw = Math.max(4, Math.min(w - rx, Number(opts.width || Math.floor(w * 0.25))));
    const rh = Math.max(4, Math.min(h - ry, Number(opts.height || Math.floor(h * 0.12))));
    const srcY = ry >= rh ? ry - rh : Math.min(h - rh, ry + rh);
    ctx.save();
    ctx.filter = 'blur(3px)';
    ctx.drawImage(canvas, rx, srcY, rw, rh, rx, ry, rw, rh);
    ctx.restore();
  }

  const outMimeMap = {
    jpgToPng: 'image/png',
    pngToJpg: 'image/jpeg',
    webpToJpg: 'image/jpeg',
    jpgToWebp: 'image/webp',
    pngToWebp: 'image/webp',
    compress: file.type === 'image/png' ? 'image/webp' : (file.type || 'image/jpeg'),
    convert: opts.targetFormat || 'image/png',
    stripMetadata: file.type || 'image/jpeg',
  };
  const outMime = outMimeMap[action] || 'image/png';
  const quality = Math.max(0.1, Math.min(1, Number(opts.quality || 0.82)));
  const ext = outMime === 'image/jpeg' ? 'jpg' : outMime === 'image/webp' ? 'webp' : 'png';
  return { blob: await canvasToBlob(canvas, outMime, quality), filename: `toolify-${action}.${ext}` };
}
