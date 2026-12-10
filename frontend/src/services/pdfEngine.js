import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { apiFormData } from './apiClient';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs`;

export function parsePageRange(rangeStr, totalPages) {
  const pages = new Set();
  const parts = String(rangeStr || '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        for (let i = Math.max(1, a); i <= Math.min(totalPages, b); i++) pages.add(i - 1);
      }
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= totalPages) pages.add(n - 1);
    }
  }
  return [...pages].sort((a, b) => a - b);
}

async function renderPdfPagesToBlobs(file, mime = 'image/jpeg', scale = 1.5, onProgress) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const blobs = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    const blob = await new Promise((res) => canvas.toBlob(res, mime, 0.9));
    blobs.push({ page: i, blob });
    if (onProgress) onProgress(Math.round((i / pdf.numPages) * 100));
  }
  return blobs;
}

async function extractTextPerPage(file, onProgress) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it) => it.str).join(' '));
    if (onProgress) onProgress(Math.round((i / pdf.numPages) * 100));
  }
  return pages;
}

async function createSimpleTextPdf(lines = []) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([595.28, 841.89]);
  let y = 790;
  for (const rawLine of lines) {
    const chunks = String(rawLine || '').match(/.{1,85}(\s|$)|.{1,85}/g) || [''];
    for (const chunk of chunks) {
      if (y < 50) { page = doc.addPage([595.28, 841.89]); y = 790; }
      page.drawText(chunk.replace(/[^\x20-\x7E]/g, ' '), { x: 48, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
      y -= 16;
    }
  }
  const bytes = await doc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

export async function processPdfTool(action, files, opts = {}, onProgress) {
  if (!files || !files.length) throw new Error('Please upload at least one file.');
  const primary = files[0];

  if (action === 'merge') {
    if (files.length < 2) throw new Error('Select at least 2 PDF files to merge.');
    const merged = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
      const src = await PDFDocument.load(await files[i].arrayBuffer());
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
      if (onProgress) onProgress(Math.round(((i + 1) / files.length) * 100));
    }
    return { blob: new Blob([await merged.save()], { type: 'application/pdf' }), filename: 'toolify-merged.pdf' };
  }

  if (action === 'split') {
    const src = await PDFDocument.load(await primary.arrayBuffer());
    const zip = new JSZip();
    const indices = opts.pageRange ? parsePageRange(opts.pageRange, src.getPageCount()) : src.getPageIndices();
    for (let i = 0; i < indices.length; i++) {
      const out = await PDFDocument.create();
      const [p] = await out.copyPages(src, [indices[i]]);
      out.addPage(p);
      zip.file(`page-${indices[i] + 1}.pdf`, await out.save());
      if (onProgress) onProgress(Math.round(((i + 1) / indices.length) * 100));
    }
    return { blob: await zip.generateAsync({ type: 'blob' }), filename: 'toolify-split-pages.zip' };
  }

  if (action === 'compress') {
    const src = await PDFDocument.load(await primary.arrayBuffer());
    const bytes = await src.save({ useObjectStreams: true, addDefaultPage: false });
    if (onProgress) onProgress(100);
    return { blob: new Blob([bytes], { type: 'application/pdf' }), filename: 'toolify-compressed.pdf' };
  }

  if (action === 'jpgToPdf' || action === 'pngToPdf') {
    const doc = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
      const bytes = await files[i].arrayBuffer();
      const isPng = files[i].type === 'image/png' || files[i].name.toLowerCase().endsWith('.png');
      const embedded = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const page = doc.addPage([embedded.width, embedded.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
      if (onProgress) onProgress(Math.round(((i + 1) / files.length) * 100));
    }
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-images.pdf' };
  }

  if (action === 'pdfToJpg' || action === 'pdfToPng') {
    const mime = action === 'pdfToPng' ? 'image/png' : 'image/jpeg';
    const ext = action === 'pdfToPng' ? 'png' : 'jpg';
    const rendered = await renderPdfPagesToBlobs(primary, mime, Number(opts.scale || 1.5), onProgress);
    if (rendered.length === 1) return { blob: rendered[0].blob, filename: `page-1.${ext}` };
    const zip = new JSZip();
    rendered.forEach((r) => zip.file(`page-${r.page}.${ext}`, r.blob));
    return { blob: await zip.generateAsync({ type: 'blob' }), filename: `toolify-pdf-pages-${ext}.zip` };
  }

  if (action === 'rotate') {
    const doc = await PDFDocument.load(await primary.arrayBuffer());
    const angle = Number(opts.angle || 90);
    doc.getPages().forEach((p) => p.setRotation(degrees((p.getRotation().angle + angle) % 360)));
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-rotated.pdf' };
  }

  if (action === 'removePages') {
    const doc = await PDFDocument.load(await primary.arrayBuffer());
    const toRemove = parsePageRange(opts.pageRange || '1', doc.getPageCount()).sort((a, b) => b - a);
    if (toRemove.length >= doc.getPageCount()) throw new Error('Cannot remove all pages from a PDF.');
    toRemove.forEach((idx) => doc.removePage(idx));
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-pages-removed.pdf' };
  }

  if (action === 'extractPages') {
    const src = await PDFDocument.load(await primary.arrayBuffer());
    const indices = parsePageRange(opts.pageRange || '1', src.getPageCount());
    if (!indices.length) throw new Error('Enter valid page numbers (e.g. 1, 3-5).');
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, indices);
    pages.forEach((p) => out.addPage(p));
    return { blob: new Blob([await out.save()], { type: 'application/pdf' }), filename: 'toolify-extracted.pdf' };
  }

  if (action === 'organizePages') {
    const src = await PDFDocument.load(await primary.arrayBuffer());
    const order = String(opts.pageOrder || '')
      .split(',')
      .map((n) => parseInt(n.trim(), 10) - 1)
      .filter((i) => !Number.isNaN(i) && i >= 0 && i < src.getPageCount());
    if (!order.length) throw new Error(`Enter comma-separated page numbers between 1 and ${src.getPageCount()} (e.g. 2,1,3).`);
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, order);
    pages.forEach((p) => out.addPage(p));
    return { blob: new Blob([await out.save()], { type: 'application/pdf' }), filename: 'toolify-organized.pdf' };
  }

  if (action === 'watermark') {
    const doc = await PDFDocument.load(await primary.arrayBuffer());
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const text = opts.watermarkText || 'CONFIDENTIAL';
    const opacity = Math.max(0.05, Math.min(1, Number(opts.opacity || 0.25)));
    doc.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      page.drawText(text, { x: width * 0.18, y: height * 0.45, size: 42, font, color: rgb(0.2, 0.35, 0.75), opacity, rotate: degrees(35) });
    });
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-watermarked.pdf' };
  }

  if (action === 'crop') {
    const doc = await PDFDocument.load(await primary.arrayBuffer());
    const m = Number(opts.margin || 36);
    doc.getPages().forEach((p) => {
      const { width, height } = p.getSize();
      p.setCropBox(m, m, Math.max(50, width - m * 2), Math.max(50, height - m * 2));
    });
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-cropped.pdf' };
  }

  if (action === 'pageNumbers') {
    const doc = await PDFDocument.load(await primary.arrayBuffer());
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    pages.forEach((p, idx) => {
      const { width } = p.getSize();
      const label = `Page ${idx + 1} of ${pages.length}`;
      p.drawText(label, { x: width / 2 - 30, y: 20, size: 10, font, color: rgb(0.3, 0.3, 0.3) });
    });
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-numbered.pdf' };
  }

  if (action === 'viewMetadata') {
    const doc = await PDFDocument.load(await primary.arrayBuffer(), { ignoreEncryption: true });
    return {
      info: {
        fileName: primary.name,
        pageCount: doc.getPageCount(),
        title: doc.getTitle() || '(none)',
        author: doc.getAuthor() || '(none)',
        subject: doc.getSubject() || '(none)',
        keywords: doc.getKeywords() || '(none)',
        creator: doc.getCreator() || '(none)',
        producer: doc.getProducer() || '(none)',
      },
    };
  }

  if (action === 'editMetadata') {
    const doc = await PDFDocument.load(await primary.arrayBuffer());
    if (opts.title) doc.setTitle(opts.title);
    if (opts.author) doc.setAuthor(opts.author);
    if (opts.subject) doc.setSubject(opts.subject);
    if (opts.keywords) doc.setKeywords(opts.keywords.split(',').map((k) => k.trim()));
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), filename: 'toolify-metadata-updated.pdf' };
  }

  if (action === 'extractText') {
    const pages = await extractTextPerPage(primary, onProgress);
    return { text: pages.map((p, i) => `--- Page ${i + 1} ---\n${p}`).join('\n\n') };
  }

  if (action === 'ocr') {
    const Tesseract = await import('tesseract.js');
    const rendered = await renderPdfPagesToBlobs(primary, 'image/png', 1.8);
    const results = [];
    for (let i = 0; i < rendered.length; i++) {
      const { data } = await Tesseract.recognize(rendered[i].blob, opts.lang || 'eng', {
        logger: (m) => { if (m.status === 'recognizing text' && onProgress) onProgress(Math.round(((i + m.progress) / rendered.length) * 100)); },
      });
      results.push(`--- Page ${i + 1} (OCR) ---\n${data.text.trim()}`);
    }
    return { text: results.join('\n\n') };
  }

  if (action === 'pdfToExcel') {
    const pages = await extractTextPerPage(primary, onProgress);
    const rows = pages.flatMap((txt, idx) => txt.split(/\s{2,}|\n/).filter(Boolean).map((line) => ({ Page: idx + 1, Content: line })));
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Page: 1, Content: '(No selectable text found)' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Extracted');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return { blob: new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename: 'toolify-extracted.xlsx' };
  }

  if (action === 'excelToPdf') {
    const wb = XLSX.read(await primary.arrayBuffer(), { type: 'array' });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
    const lines = rows.map((r) => r.join('  |  '));
    return { blob: await createSimpleTextPdf(lines), filename: 'toolify-spreadsheet.pdf' };
  }

  if (action === 'wordToPdf') {
    if (opts.useBackend) {
      const fd = new FormData();
      fd.append('file', primary);
      return { blob: await apiFormData('/api/pdf/word-to-pdf', fd), filename: 'toolify-word.pdf' };
    }
    const zip = await JSZip.loadAsync(await primary.arrayBuffer());
    const xmlFile = zip.file('word/document.xml');
    if (!xmlFile) throw new Error('Invalid DOCX file (word/document.xml missing).');
    const xml = await xmlFile.async('string');
    const paras = [...xml.matchAll(/<w:p[\s\S]*?<\/w:p>/g)].map((m) =>
      [...m[0].matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map((t) => t[1]).join('')
    ).filter(Boolean);
    return { blob: await createSimpleTextPdf(paras), filename: 'toolify-word.pdf' };
  }

  if (action === 'pdfToWord') {
    if (opts.useBackend) {
      const fd = new FormData();
      fd.append('file', primary);
      return { blob: await apiFormData('/api/pdf/to-word', fd), filename: 'toolify-converted.docx' };
    }
    const pages = await extractTextPerPage(primary, onProgress);
    const html = `<html><head><meta charset="utf-8"/></head><body>${pages.map((p, i) => `<h3>Page ${i + 1}</h3><p>${p.replace(/</g, '&lt;')}</p>`).join('')}</body></html>`;
    return { blob: new Blob([html], { type: 'application/msword' }), filename: 'toolify-converted.doc' };
  }

  if (action === 'pdfPresentation') {
    if (opts.useBackend) {
      const fd = new FormData();
      fd.append('file', primary);
      return { blob: await apiFormData('/api/pdf/to-pptx', fd), filename: 'toolify-presentation.pptx' };
    }
    const rendered = await renderPdfPagesToBlobs(primary, 'image/png', 1.5, onProgress);
    const zip = new JSZip();
    rendered.forEach((r) => zip.file(`slide-${r.page}.png`, r.blob));
    return { blob: await zip.generateAsync({ type: 'blob' }), filename: 'toolify-slides-images.zip' };
  }

  if (action === 'protect') {
    if (!opts.password) throw new Error('Enter a password to encrypt the PDF.');
    const fd = new FormData();
    fd.append('file', primary);
    fd.append('password', opts.password);
    return { blob: await apiFormData('/api/pdf/protect', fd), filename: 'toolify-protected.pdf' };
  }

  if (action === 'unlock') {
    const fd = new FormData();
    fd.append('file', primary);
    fd.append('password', opts.password || '');
    return { blob: await apiFormData('/api/pdf/unlock', fd), filename: 'toolify-unlocked.pdf' };
  }

  throw new Error(`Unsupported PDF action: ${action}`);
}
