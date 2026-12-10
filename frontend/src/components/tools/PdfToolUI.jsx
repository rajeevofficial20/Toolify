import React, { useState, useEffect } from 'react';
import { Download, RotateCcw, ShieldAlert } from 'lucide-react';
import FileDropzone, { formatBytes } from '../common/FileDropzone';
import ProgressBar from '../common/ProgressBar';
import { processPdfTool } from '../../services/pdfEngine';

export default function PdfToolUI({ tool }) {
  const [files, setFiles] = useState([]);
  const [opts, setOpts] = useState({ pageRange: '1-2', pageOrder: '1,2', angle: 90, watermarkText: 'CONFIDENTIAL', opacity: 0.25, margin: 36, password: '', title: '', author: '', subject: '', keywords: '', lang: 'eng', useBackend: false });
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [resultUrl, setResultUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);

  const setOpt = (k, v) => setOpts((p) => ({ ...p, [k]: v }));

  const acceptMap = {
    jpgToPdf: 'image/jpeg,.jpg,.jpeg',
    pngToPdf: 'image/png,.png',
    wordToPdf: '.docx',
    excelToPdf: '.xlsx,.xls,.csv',
  };
  const accept = acceptMap[tool.action] || 'application/pdf,.pdf';
  const multiple = ['merge', 'jpgToPdf', 'pngToPdf'].includes(tool.action);

  const run = async () => {
    setError('');
    setProcessing(true);
    setProgress(10);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResult(null);
    setResultUrl('');
    try {
      const res = await processPdfTool(tool.action, files, opts, setProgress);
      setResult(res);
      if (res.blob) setResultUrl(URL.createObjectURL(res.blob));
      setProgress(100);
    } catch (e) {
      setError(e.message || 'PDF processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFiles([]); setResult(null); setError(''); setProgress(0);
    if (resultUrl) { URL.revokeObjectURL(resultUrl); setResultUrl(''); }
  };

  return (
    <div className="space-y-5">
      <FileDropzone accept={accept} multiple={multiple} maxMb={50} files={files} onFilesChange={setFiles} />

      {['protect', 'unlock'].includes(tool.action) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Standard AES-256 PDF encryption/decryption uses Toolify&apos;s optional local Python backend (<code>backend/app.py</code>). Uploaded files are deleted immediately after processing.</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {['split', 'removePages', 'extractPages'].includes(tool.action) && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Page Numbers / Range (e.g. 1, 3-5)</label><input value={opts.pageRange} onChange={(e) => setOpt('pageRange', e.target.value)} className="input-field" /></div>
        )}
        {tool.action === 'organizePages' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">New Page Order (e.g. 3,1,2)</label><input value={opts.pageOrder} onChange={(e) => setOpt('pageOrder', e.target.value)} className="input-field" /></div>
        )}
        {tool.action === 'rotate' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Rotation Angle</label>
            <select value={opts.angle} onChange={(e) => setOpt('angle', Number(e.target.value))} className="input-field">
              <option value={90}>90° Clockwise</option><option value={180}>180°</option><option value={270}>270° Clockwise</option>
            </select>
          </div>
        )}
        {tool.action === 'watermark' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Watermark Text</label><input value={opts.watermarkText} onChange={(e) => setOpt('watermarkText', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Opacity ({opts.opacity})</label><input type="range" min={0.05} max={0.8} step={0.05} value={opts.opacity} onChange={(e) => setOpt('opacity', Number(e.target.value))} className="w-full" /></div>
          </>
        )}
        {tool.action === 'crop' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Margin Trim (points)</label><input type="number" min={5} max={200} value={opts.margin} onChange={(e) => setOpt('margin', Number(e.target.value))} className="input-field" /></div>
        )}
        {['protect', 'unlock'].includes(tool.action) && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">PDF Password</label><input type="password" value={opts.password} onChange={(e) => setOpt('password', e.target.value)} className="input-field" /></div>
        )}
        {tool.action === 'editMetadata' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Title</label><input value={opts.title} onChange={(e) => setOpt('title', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Author</label><input value={opts.author} onChange={(e) => setOpt('author', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Subject</label><input value={opts.subject} onChange={(e) => setOpt('subject', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Keywords (comma-separated)</label><input value={opts.keywords} onChange={(e) => setOpt('keywords', e.target.value)} className="input-field" /></div>
          </>
        )}
        {['pdfToWord', 'wordToPdf', 'pdfPresentation'].includes(tool.action) && (
          <label className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-2">
            <input type="checkbox" checked={opts.useBackend} onChange={(e) => setOpt('useBackend', e.target.checked)} />
            Use optional local Python backend for native Office (.docx/.pptx) conversion (consent to send file to local backend)
          </label>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={run} disabled={processing || !files.length} className="btn-primary">{processing ? 'Processing...' : `Run ${tool.name}`}</button>
        <button type="button" onClick={reset} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {processing && <ProgressBar progress={progress} label={`Running ${tool.name}...`} />}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
          {result.blob && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Ready: <strong>{result.filename}</strong> ({formatBytes(result.blob.size)})
              </div>
              <a href={resultUrl} download={result.filename} className="btn-primary">
                <Download className="h-4 w-4" /> Download Result
              </a>
            </div>
          )}
          {result.text && <textarea rows={8} readOnly value={result.text} className="input-field font-mono text-xs" />}
          {result.info && <pre className="overflow-auto rounded-lg bg-white p-3 font-mono text-xs dark:bg-slate-900">{JSON.stringify(result.info, null, 2)}</pre>}
        </div>
      )}
    </div>
  );
}
