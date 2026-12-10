import React, { useState, useEffect } from 'react';
import { Download, RotateCcw, Scissors } from 'lucide-react';
import FileDropzone, { formatBytes } from '../common/FileDropzone';
import ProgressBar from '../common/ProgressBar';
import { processVideoTool } from '../../services/videoEngine';
import { cancelFFmpeg, MAX_VIDEO_MB } from '../../services/ffmpegService';

export default function VideoToolUI({ tool }) {
  const [files, setFiles] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [opts, setOpts] = useState({ start: 0, end: 10, splitTime: 5, bitrate: 192, audioFormat: 'mp3', crf: 28, scaleWidth: '', targetFormat: 'mp4', duration: 5, fps: 12, width: 640, height: 360, x: 0, y: 0, speed: 1.5, angle: 90, direction: 'horizontal', timestamp: 1, interval: 1, maxFrames: 15, aspect: '9:16', volume: 1.5, fadeIn: 1, fadeOut: 1, reverseAudio: false, clipDuration: 15, clipCount: 3, startOffset: 0, clipMode: 'smart-audio', position: 'bottom-right', subtitleFile: null, watermarkFile: null });
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [resultUrl, setResultUrl] = useState('');
  const [clipUrls, setClipUrls] = useState([]);
  const [error, setError] = useState('');

  const setOpt = (k, v) => setOpts((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!files.length) { setPreviewUrl(''); return; }
    const u = URL.createObjectURL(files[0]);
    setPreviewUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [files]);

  useEffect(() => () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    clipUrls.forEach((c) => URL.revokeObjectURL(c.url));
  }, [resultUrl, clipUrls]);

  const run = async () => {
    setError('');
    setProcessing(true);
    setProgress(2);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    clipUrls.forEach((c) => URL.revokeObjectURL(c.url));
    setResult(null); setResultUrl(''); setClipUrls([]);
    try {
      const res = await processVideoTool(tool.action, files, opts, setProgress);
      setResult(res);
      if (res.blob) setResultUrl(URL.createObjectURL(res.blob));
      if (res.clips) setClipUrls(res.clips.map((c) => ({ ...c, url: URL.createObjectURL(c.blob) })));
      setProgress(100);
    } catch (e) {
      setError(e.message || 'Video processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    cancelFFmpeg();
    setProcessing(false);
    setError('Processing cancelled and temporary browser memory released.');
  };

  const reset = () => {
    cancelFFmpeg();
    setFiles([]); setResult(null); setError(''); setProgress(0);
    if (resultUrl) { URL.revokeObjectURL(resultUrl); setResultUrl(''); }
    clipUrls.forEach((c) => URL.revokeObjectURL(c.url));
    setClipUrls([]);
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept={tool.action === 'gifToVideo' ? 'image/gif,.gif' : 'video/mp4,video/webm,video/quicktime,video/x-msvideo,video/x-matroska,.mp4,.webm,.mov,.avi,.mkv'}
        multiple={tool.action === 'merge'}
        maxMb={MAX_VIDEO_MB}
        files={files}
        onFilesChange={setFiles}
        label="Drop video file(s) here or click to upload (MP4, WebM, MOV, AVI, MKV)"
      />

      {previewUrl && (
        <div className="rounded-xl border border-slate-200 bg-slate-950 p-3">
          {tool.action === 'gifToVideo'
            ? <img src={previewUrl} alt="GIF preview" className="mx-auto max-h-64 rounded-lg" />
            : <video src={previewUrl} controls className="mx-auto max-h-72 w-full rounded-lg" />}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {['trim', 'cut'].includes(tool.action) && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Start Time (sec)</label><input type="number" min={0} step="0.5" value={opts.start} onChange={(e) => setOpt('start', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">End Time (sec)</label><input type="number" min={0.5} step="0.5" value={opts.end} onChange={(e) => setOpt('end', e.target.value)} className="input-field" /></div>
          </>
        )}
        {tool.action === 'split' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Split Timestamp (sec)</label><input type="number" min={0.5} step="0.5" value={opts.splitTime} onChange={(e) => setOpt('splitTime', e.target.value)} className="input-field" /></div>}
        {tool.action === 'compress' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">CRF Quality (18=high, 32=smaller): {opts.crf}</label><input type="range" min={18} max={35} value={opts.crf} onChange={(e) => setOpt('crf', Number(e.target.value))} className="w-full" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Optional Max Width (px)</label><input type="number" placeholder="Original" value={opts.scaleWidth} onChange={(e) => setOpt('scaleWidth', e.target.value)} className="input-field" /></div>
          </>
        )}
        {tool.action === 'convert' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Target Format</label>
            <select value={opts.targetFormat} onChange={(e) => setOpt('targetFormat', e.target.value)} className="input-field"><option value="mp4">MP4</option><option value="webm">WebM</option><option value="mov">MOV</option><option value="avi">AVI</option><option value="mkv">MKV</option></select>
          </div>
        )}
        {tool.action === 'extractAudio' && (
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Audio Format</label>
            <select value={opts.audioFormat} onChange={(e) => setOpt('audioFormat', e.target.value)} className="input-field"><option value="mp3">MP3</option><option value="wav">WAV</option><option value="aac">AAC</option><option value="ogg">OGG</option></select>
          </div>
        )}
        {tool.action === 'videoToGif' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Start (sec)</label><input type="number" min={0} value={opts.start} onChange={(e) => setOpt('start', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Duration (sec)</label><input type="number" min={1} max={20} value={opts.duration} onChange={(e) => setOpt('duration', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">FPS</label><input type="number" min={5} max={24} value={opts.fps} onChange={(e) => setOpt('fps', e.target.value)} className="input-field" /></div>
          </>
        )}
        {['crop', 'resize'].includes(tool.action) && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Width (px)</label><input type="number" value={opts.width} onChange={(e) => setOpt('width', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Height (px)</label><input type="number" value={opts.height} onChange={(e) => setOpt('height', e.target.value)} className="input-field" /></div>
            {tool.action === 'crop' && <div><label className="mb-1 block text-xs font-medium text-slate-600">X / Y Offset</label><div className="flex gap-2"><input type="number" value={opts.x} onChange={(e) => setOpt('x', e.target.value)} className="input-field" /><input type="number" value={opts.y} onChange={(e) => setOpt('y', e.target.value)} className="input-field" /></div></div>}
          </>
        )}
        {tool.action === 'speed' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Speed Multiplier ({opts.speed}x)</label><input type="range" min={0.25} max={4} step={0.25} value={opts.speed} onChange={(e) => setOpt('speed', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'rotate' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Angle</label><select value={opts.angle} onChange={(e) => setOpt('angle', Number(e.target.value))} className="input-field"><option value={90}>90° CW</option><option value={180}>180°</option><option value={270}>90° CCW</option></select></div>}
        {tool.action === 'flip' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Direction</label><select value={opts.direction} onChange={(e) => setOpt('direction', e.target.value)} className="input-field"><option value="horizontal">Horizontal</option><option value="vertical">Vertical</option><option value="both">Both</option></select></div>}
        {tool.action === 'thumbnail' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Capture Timestamp (sec)</label><input type="number" min={0} step="0.5" value={opts.timestamp} onChange={(e) => setOpt('timestamp', e.target.value)} className="input-field" /></div>}
        {tool.action === 'toFrames' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Interval (sec)</label><input type="number" min={0.25} step="0.25" value={opts.interval} onChange={(e) => setOpt('interval', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Max Frames</label><input type="number" min={1} max={60} value={opts.maxFrames} onChange={(e) => setOpt('maxFrames', e.target.value)} className="input-field" /></div>
          </>
        )}
        {tool.action === 'subtitleMerge' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Subtitle File (.srt / .vtt)</label><input type="file" accept=".srt,.vtt" onChange={(e) => setOpt('subtitleFile', e.target.files?.[0] || null)} className="input-field text-xs" /></div>}
        {tool.action === 'watermark' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Logo Image (.png)</label><input type="file" accept="image/*" onChange={(e) => setOpt('watermarkFile', e.target.files?.[0] || null)} className="input-field text-xs" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Position</label><select value={opts.position} onChange={(e) => setOpt('position', e.target.value)} className="input-field"><option value="bottom-right">Bottom Right</option><option value="top-right">Top Right</option><option value="top-left">Top Left</option><option value="bottom-left">Bottom Left</option><option value="center">Center</option></select></div>
          </>
        )}
        {tool.action === 'aspectRatio' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Target Aspect Ratio (black padding, no stretch)</label><select value={opts.aspect} onChange={(e) => setOpt('aspect', e.target.value)} className="input-field"><option value="9:16">9:16 (Shorts / Reels)</option><option value="16:9">16:9 (YouTube)</option><option value="1:1">1:1 (Square)</option><option value="4:5">4:5 (Instagram Feed)</option></select></div>}
        {tool.action === 'volumeBoost' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Volume Multiplier ({opts.volume}x)</label><input type="range" min={0.2} max={4} step={0.1} value={opts.volume} onChange={(e) => setOpt('volume', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'fade' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Fade In (sec)</label><input type="number" min={0} step="0.5" value={opts.fadeIn} onChange={(e) => setOpt('fadeIn', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Fade Out (sec)</label><input type="number" min={0} step="0.5" value={opts.fadeOut} onChange={(e) => setOpt('fadeOut', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Clip Duration (sec)</label><input type="number" min={1} value={opts.duration} onChange={(e) => setOpt('duration', e.target.value)} className="input-field" /></div>
          </>
        )}
        {tool.action === 'shortsClip' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Clip Selection Mode</label>
              <select value={opts.clipMode} onChange={(e) => setOpt('clipMode', e.target.value)} className="input-field">
                <option value="smart-audio">Smart Audio-Peak Highlights (Zero API)</option>
                <option value="sequential">Sequential Segments (Manual Offset)</option>
              </select>
            </div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Clip Duration (sec)</label><input type="number" min={3} max={60} value={opts.clipDuration} onChange={(e) => setOpt('clipDuration', Number(e.target.value))} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Number of Clips</label><input type="number" min={1} max={10} value={opts.clipCount} onChange={(e) => setOpt('clipCount', Number(e.target.value))} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Aspect Ratio (Padded, No Stretch)</label><select value={opts.aspect} onChange={(e) => setOpt('aspect', e.target.value)} className="input-field"><option value="9:16">9:16 Shorts / Reels</option><option value="1:1">1:1 Square</option><option value="4:5">4:5 Portrait</option><option value="16:9">16:9 Landscape</option></select></div>
            {opts.clipMode === 'sequential' && (
              <div><label className="mb-1 block text-xs font-medium text-slate-600">Start Offset (sec)</label><input type="number" min={0} value={opts.startOffset} onChange={(e) => setOpt('startOffset', Number(e.target.value))} className="input-field" /></div>
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={run} disabled={processing || !files.length} className="btn-primary">
          <Scissors className="h-4 w-4" /> {processing ? 'Processing in Browser...' : `Process with FFmpeg.wasm`}
        </button>
        <button type="button" onClick={reset} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {processing && <ProgressBar progress={progress} label="FFmpeg.wasm processing locally..." onCancel={handleCancel} />}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900">
          {result.detectionNote && (
            <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-200">
              {result.detectionNote}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium">{result.filename} ({formatBytes(result.blob.size)})</span>
            <a href={resultUrl} download={result.filename} className="btn-primary"><Download className="h-4 w-4" /> Download {clipUrls.length ? 'All Clips (ZIP)' : 'Output'}</a>
          </div>
          {result.blob.type.startsWith('video/') && <video src={resultUrl} controls className="mx-auto max-h-80 w-full rounded-lg bg-black" />}
          {result.blob.type.startsWith('audio/') && <audio src={resultUrl} controls className="w-full" />}
          {result.blob.type.startsWith('image/') && <img src={resultUrl} alt="Output preview" className="mx-auto max-h-72 rounded-lg" />}
          {clipUrls.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clipUrls.map((c) => (
                <div key={c.name} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <video src={c.url} controls className="mb-2 aspect-[9/16] max-h-64 w-full rounded-lg bg-black" />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{c.name} ({c.start}s–{c.start + c.duration}s{c.energyPct != null ? ` · Peak ${c.energyPct}%` : ''})</span>
                    <a href={c.url} download={c.name} className="font-semibold text-brand-600 hover:underline">Download</a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
