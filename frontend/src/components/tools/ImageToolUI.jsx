import React, { useState, useRef, useEffect } from 'react';
import { Download, RotateCcw, Copy } from 'lucide-react';
import FileDropzone, { formatBytes } from '../common/FileDropzone';
import { processImageTool } from '../../services/imageEngine';

export default function ImageToolUI({ tool }) {
  const [files, setFiles] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [opts, setOpts] = useState({ quality: 0.8, width: 800, height: 600, x: 0, y: 0, angle: 90, targetFormat: 'image/png', bgColor: '#ffffff', keyColor: '#ffffff', tolerance: 45, watermarkText: 'Toolify', opacity: 0.45, fontSize: 36, position: 'bottom-right', blurPx: 6, amount: 1.2, direction: 'horizontal', borderWidth: 24, borderColor: '#2563eb', layout: 'grid', base64: '' });
  const [pickedColor, setPickedColor] = useState(null);
  const [result, setResult] = useState(null);
  const [resultUrl, setResultUrl] = useState('');
  const [error, setError] = useState('');
  const pickerCanvasRef = useRef(null);

  const setOpt = (k, v) => setOpts((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!files.length) { setPreviewUrl(''); return; }
    const u = URL.createObjectURL(files[0]);
    setPreviewUrl(u);
    if (tool.action === 'colorPicker') {
      const img = new Image();
      img.onload = () => {
        const c = pickerCanvasRef.current;
        if (!c) return;
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
      };
      img.src = u;
    }
    return () => URL.revokeObjectURL(u);
  }, [files, tool.action]);

  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);

  const handleCanvasPick = (e) => {
    const c = pickerCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const [r, g, b] = c.getContext('2d').getImageData(x, y, 1, 1).data;
    const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    setPickedColor({ hex, rgb: `rgb(${r}, ${g}, ${b})`, x, y });
  };

  const run = async () => {
    setError('');
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResult(null); setResultUrl('');
    try {
      const res = await processImageTool(tool.action, files, opts);
      setResult(res);
      if (res.blob) setResultUrl(URL.createObjectURL(res.blob));
    } catch (e) {
      setError(e.message || 'Image processing failed.');
    }
  };

  const reset = () => {
    setFiles([]); setResult(null); setPickedColor(null); setError('');
    if (resultUrl) { URL.revokeObjectURL(resultUrl); setResultUrl(''); }
  };

  return (
    <div className="space-y-5">
      {tool.action === 'fromBase64' ? (
        <div>
          <label className="mb-1.5 block text-sm font-medium">Base64 String or Data URI</label>
          <textarea rows={5} value={opts.base64} onChange={(e) => setOpt('base64', e.target.value)} className="input-field font-mono text-xs" placeholder="data:image/png;base64,..." />
        </div>
      ) : (
        <FileDropzone accept="image/*" multiple={tool.action === 'collage'} maxMb={25} files={files} onFilesChange={setFiles} />
      )}

      {tool.action === 'colorPicker' && previewUrl && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">Click anywhere on the image below to inspect the exact pixel color:</p>
          <canvas ref={pickerCanvasRef} onClick={handleCanvasPick} className="max-h-96 w-auto cursor-crosshair rounded-xl border border-slate-200" />
          {pickedColor && (
            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
              <div className="h-10 w-10 rounded-lg border border-slate-300" style={{ backgroundColor: pickedColor.hex }} />
              <div>
                <div className="font-mono font-bold">{pickedColor.hex}</div>
                <div className="font-mono text-xs text-slate-600">{pickedColor.rgb} · Pixel ({pickedColor.x}, {pickedColor.y})</div>
              </div>
            </div>
          )}
        </div>
      )}

      {previewUrl && tool.action !== 'colorPicker' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-2 text-xs font-medium text-slate-500">Original Preview</div>
          <img src={previewUrl} alt="Uploaded preview" className="max-h-64 rounded-lg object-contain" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {['compress', 'pngToJpg', 'webpToJpg', 'jpgToWebp', 'pngToWebp', 'convert'].includes(tool.action) && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Quality ({Math.round(opts.quality * 100)}%)</label><input type="range" min={0.1} max={1} step={0.05} value={opts.quality} onChange={(e) => setOpt('quality', Number(e.target.value))} className="w-full" /></div>
        )}
        {tool.action === 'convert' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Output Format</label>
            <select value={opts.targetFormat} onChange={(e) => setOpt('targetFormat', e.target.value)} className="input-field">
              <option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option>
            </select>
          </div>
        )}
        {['resize', 'crop', 'watermarkRemove'].includes(tool.action) && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Width (px)</label><input type="number" value={opts.width} onChange={(e) => setOpt('width', Number(e.target.value))} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Height (px)</label><input type="number" value={opts.height} onChange={(e) => setOpt('height', Number(e.target.value))} className="input-field" /></div>
          </>
        )}
        {['crop', 'watermarkRemove'].includes(tool.action) && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Offset X (px)</label><input type="number" value={opts.x} onChange={(e) => setOpt('x', Number(e.target.value))} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Offset Y (px)</label><input type="number" value={opts.y} onChange={(e) => setOpt('y', Number(e.target.value))} className="input-field" /></div>
          </>
        )}
        {tool.action === 'rotate' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Angle (°)</label><input type="number" value={opts.angle} onChange={(e) => setOpt('angle', Number(e.target.value))} className="input-field" /></div>}
        {tool.action === 'flip' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Flip Axis</label>
            <select value={opts.direction} onChange={(e) => setOpt('direction', e.target.value)} className="input-field"><option value="horizontal">Horizontal</option><option value="vertical">Vertical</option><option value="both">Both</option></select>
          </div>
        )}
        {tool.action === 'removeBg' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Background Key Color</label><input type="color" value={opts.keyColor} onChange={(e) => setOpt('keyColor', e.target.value)} className="h-10 w-20 rounded border" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Tolerance ({opts.tolerance})</label><input type="range" min={5} max={150} value={opts.tolerance} onChange={(e) => setOpt('tolerance', Number(e.target.value))} className="w-full" /></div>
          </>
        )}
        {tool.action === 'watermarkAdd' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Watermark Text</label><input value={opts.watermarkText} onChange={(e) => setOpt('watermarkText', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Position</label>
              <select value={opts.position} onChange={(e) => setOpt('position', e.target.value)} className="input-field"><option value="bottom-right">Bottom Right</option><option value="center">Center</option><option value="tile">Tiled</option><option value="top-left">Top Left</option></select>
            </div>
          </>
        )}
        {tool.action === 'blur' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Blur Radius ({opts.blurPx}px)</label><input type="range" min={1} max={30} value={opts.blurPx} onChange={(e) => setOpt('blurPx', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'sharpen' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Sharpness ({opts.amount})</label><input type="range" min={0.2} max={2.5} step={0.1} value={opts.amount} onChange={(e) => setOpt('amount', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'border' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Border Width (px)</label><input type="number" min={1} max={200} value={opts.borderWidth} onChange={(e) => setOpt('borderWidth', Number(e.target.value))} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Border Color</label><input type="color" value={opts.borderColor} onChange={(e) => setOpt('borderColor', e.target.value)} className="h-10 w-20 rounded border" /></div>
          </>
        )}
        {tool.action === 'collage' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Layout</label>
            <select value={opts.layout} onChange={(e) => setOpt('layout', e.target.value)} className="input-field"><option value="grid">Grid</option><option value="horizontal">Horizontal Strip</option><option value="vertical">Vertical Strip</option></select>
          </div>
        )}
      </div>

      {tool.action !== 'colorPicker' && (
        <div className="flex gap-3">
          <button type="button" onClick={run} disabled={tool.action !== 'fromBase64' && !files.length} className="btn-primary">Process Image</button>
          <button type="button" onClick={reset} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
        </div>
      )}

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900">
          {result.blob && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-medium">{result.filename} ({formatBytes(result.blob.size)})</span>
                <a href={resultUrl} download={result.filename} className="btn-primary"><Download className="h-4 w-4" /> Download</a>
              </div>
              {result.blob.type.startsWith('image/') && <img src={resultUrl} alt="Processed result" className="max-h-72 rounded-lg border border-slate-200 object-contain" />}
            </>
          )}
          {result.text && (
            <div className="space-y-2">
              <button type="button" onClick={() => navigator.clipboard?.writeText(result.text)} className="btn-secondary py-1 text-xs"><Copy className="h-3.5 w-3.5" /> Copy Base64</button>
              <textarea rows={5} readOnly value={result.text} className="input-field font-mono text-xs" />
            </div>
          )}
          {result.info && <pre className="overflow-auto rounded-lg bg-white p-3 font-mono text-xs dark:bg-slate-900">{JSON.stringify(result.info, null, 2)}</pre>}
        </div>
      )}
    </div>
  );
}
