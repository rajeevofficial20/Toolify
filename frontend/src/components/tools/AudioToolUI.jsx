import React, { useState, useRef, useEffect } from 'react';
import { Download, RotateCcw, Mic, Square, Copy } from 'lucide-react';
import FileDropzone, { formatBytes } from '../common/FileDropzone';
import ProgressBar from '../common/ProgressBar';
import { processAudioTool } from '../../services/audioEngine';
import { cancelFFmpeg, MAX_AUDIO_MB } from '../../services/ffmpegService';

export default function AudioToolUI({ tool }) {
  const [files, setFiles] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [opts, setOpts] = useState({ start: 0, end: 10, splitTime: 5, targetFormat: 'mp3', bitrate: 192, sampleRate: 32000, speed: 1.25, volume: 1.5, fadeDuration: 2, targetDb: -1, thresholdDb: -35, channels: 1, preset: 'chipmunk', gapSeconds: 0, title: '', artist: '', album: '', year: '', genre: '', waveColor: '#2563eb', bgColor: '#ffffff', base64: '' });
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [resultUrl, setResultUrl] = useState('');
  const [error, setError] = useState('');

  // Live microphone recorder state
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const setOpt = (k, v) => setOpts((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!files.length) { setPreviewUrl(''); return; }
    const u = URL.createObjectURL(files[0]);
    setPreviewUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [files]);

  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (resultUrl) URL.revokeObjectURL(resultUrl);
        setResult({ blob, filename: 'toolify-recording.webm' });
        setResultUrl(URL.createObjectURL(blob));
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch (e) {
      setError(`Microphone access error: ${e.message}`);
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  const run = async () => {
    setError('');
    setProcessing(true);
    setProgress(10);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResult(null); setResultUrl('');
    try {
      const res = await processAudioTool(tool.action, files, opts, setProgress);
      setResult(res);
      if (res.blob) setResultUrl(URL.createObjectURL(res.blob));
      setProgress(100);
    } catch (e) {
      setError(e.message || 'Audio processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    cancelFFmpeg();
    setFiles([]); setResult(null); setError(''); setProgress(0);
    if (resultUrl) { URL.revokeObjectURL(resultUrl); setResultUrl(''); }
  };

  return (
    <div className="space-y-5">
      {tool.action === 'record' ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-950">
          <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">Record directly from your microphone. Audio stays 100% local in your browser.</p>
          <div className="flex justify-center gap-3">
            {!recording ? (
              <button type="button" onClick={startRecording} className="btn-primary"><Mic className="h-4 w-4" /> Start Recording</button>
            ) : (
              <button type="button" onClick={stopRecording} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"><Square className="h-4 w-4" /> Stop Recording</button>
            )}
          </div>
        </div>
      ) : tool.action === 'fromBase64' ? (
        <div>
          <label className="mb-1.5 block text-sm font-medium">Base64 Audio String or Data URI</label>
          <textarea rows={5} value={opts.base64} onChange={(e) => setOpt('base64', e.target.value)} className="input-field font-mono text-xs" placeholder="data:audio/mpeg;base64,..." />
        </div>
      ) : (
        <FileDropzone
          accept="audio/*,.mp3,.wav,.aac,.ogg,.flac,.m4a,.webm"
          multiple={['merge', 'join'].includes(tool.action)}
          maxMb={MAX_AUDIO_MB}
          files={files}
          onFilesChange={setFiles}
          label="Drop audio file(s) here or click to upload (MP3, WAV, AAC, OGG, FLAC, M4A, WebM)"
        />
      )}

      {previewUrl && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-1.5 text-xs font-medium text-slate-500">Original Audio Preview</div>
          <audio src={previewUrl} controls className="w-full" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {['trim', 'cut'].includes(tool.action) && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Start Time (sec)</label><input type="number" min={0} step="0.5" value={opts.start} onChange={(e) => setOpt('start', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">End Time (sec)</label><input type="number" min={0.5} step="0.5" value={opts.end} onChange={(e) => setOpt('end', e.target.value)} className="input-field" /></div>
          </>
        )}
        {tool.action === 'split' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Split Time (sec)</label><input type="number" min={0.5} step="0.5" value={opts.splitTime} onChange={(e) => setOpt('splitTime', e.target.value)} className="input-field" /></div>}
        {tool.action === 'convert' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Target Format</label><select value={opts.targetFormat} onChange={(e) => setOpt('targetFormat', e.target.value)} className="input-field"><option value="mp3">MP3</option><option value="wav">WAV</option><option value="aac">AAC</option><option value="ogg">OGG</option><option value="flac">FLAC</option><option value="m4a">M4A</option></select></div>}
        {['compress', 'convert', 'wavToMp3'].includes(tool.action) && <div><label className="mb-1 block text-xs font-medium text-slate-600">Bitrate (kbps)</label><select value={opts.bitrate} onChange={(e) => setOpt('bitrate', Number(e.target.value))} className="input-field"><option value={64}>64 kbps</option><option value={96}>96 kbps</option><option value={128}>128 kbps</option><option value={192}>192 kbps</option><option value={320}>320 kbps</option></select></div>}
        {tool.action === 'speed' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Tempo ({opts.speed}x)</label><input type="range" min={0.5} max={2} step={0.05} value={opts.speed} onChange={(e) => setOpt('speed', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'volume' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Gain ({opts.volume}x)</label><input type="range" min={0.2} max={4} step={0.1} value={opts.volume} onChange={(e) => setOpt('volume', Number(e.target.value))} className="w-full" /></div>}
        {['fadeIn', 'fadeOut'].includes(tool.action) && <div><label className="mb-1 block text-xs font-medium text-slate-600">Fade Duration (sec)</label><input type="number" min={0.5} max={30} step="0.5" value={opts.fadeDuration} onChange={(e) => setOpt('fadeDuration', e.target.value)} className="input-field" /></div>}
        {tool.action === 'removeSilence' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Silence Threshold ({opts.thresholdDb} dB)</label><input type="range" min={-60} max={-15} value={opts.thresholdDb} onChange={(e) => setOpt('thresholdDb', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'normalize' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Target Peak ({opts.targetDb} dBFS)</label><input type="range" min={-12} max={0} step={0.5} value={opts.targetDb} onChange={(e) => setOpt('targetDb', Number(e.target.value))} className="w-full" /></div>}
        {tool.action === 'channelConvert' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Channels</label><select value={opts.channels} onChange={(e) => setOpt('channels', Number(e.target.value))} className="input-field"><option value={1}>Mono (1 ch)</option><option value={2}>Stereo (2 ch)</option></select></div>}
        {tool.action === 'voiceChange' && <div><label className="mb-1 block text-xs font-medium text-slate-600">Voice Effect</label><select value={opts.preset} onChange={(e) => setOpt('preset', e.target.value)} className="input-field"><option value="chipmunk">Chipmunk (High Pitch)</option><option value="deep">Deep Voice (Low Pitch)</option><option value="robot">Robot</option><option value="echo">Echo Hall</option></select></div>}
        {tool.action === 'waveform' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Wave Color</label><input type="color" value={opts.waveColor} onChange={(e) => setOpt('waveColor', e.target.value)} className="h-10 w-20 rounded border" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Background</label><input type="color" value={opts.bgColor} onChange={(e) => setOpt('bgColor', e.target.value)} className="h-10 w-20 rounded border" /></div>
          </>
        )}
        {tool.action === 'metadataEdit' && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Title</label><input value={opts.title} onChange={(e) => setOpt('title', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Artist</label><input value={opts.artist} onChange={(e) => setOpt('artist', e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Album</label><input value={opts.album} onChange={(e) => setOpt('album', e.target.value)} className="input-field" /></div>
          </>
        )}
      </div>

      {tool.action !== 'record' && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={run} disabled={processing || (tool.action !== 'fromBase64' && !files.length)} className="btn-primary">{processing ? 'Processing...' : `Process Audio`}</button>
          <button type="button" onClick={reset} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
        </div>
      )}

      {processing && <ProgressBar progress={progress} label="Processing audio locally..." onCancel={() => { cancelFFmpeg(); setProcessing(false); }} />}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900">
          {result.blob && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-medium">{result.filename} ({formatBytes(result.blob.size)})</span>
                <a href={resultUrl} download={result.filename} className="btn-primary"><Download className="h-4 w-4" /> Download</a>
              </div>
              {result.blob.type.startsWith('audio/') && <audio src={resultUrl} controls className="w-full" />}
              {result.blob.type.startsWith('image/') && <img src={resultUrl} alt="Audio waveform" className="w-full rounded-lg border border-slate-200 bg-white" />}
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
