import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance = null;
let isLoaded = false;
let currentAbort = false;

export const MAX_VIDEO_MB = 200;
export const MAX_AUDIO_MB = 100;
export const SUPPORTED_VIDEO_EXTS = ['mp4', 'webm', 'mov', 'avi', 'mkv', 'gif'];
export const SUPPORTED_AUDIO_EXTS = ['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a', 'webm'];

export function validateMediaFile(file, kind = 'video') {
  if (!file) throw new Error('No file selected.');
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const allowed = kind === 'video' ? SUPPORTED_VIDEO_EXTS : SUPPORTED_AUDIO_EXTS;
  if (!allowed.includes(ext)) {
    throw new Error(`Unsupported ${kind} format ".${ext}". Supported formats: ${allowed.map((e) => e.toUpperCase()).join(', ')}.`);
  }
  const maxMb = kind === 'video' ? MAX_VIDEO_MB : MAX_AUDIO_MB;
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > maxMb) {
    throw new Error(`File size (${sizeMb.toFixed(1)} MB) exceeds the browser memory safety limit of ${maxMb} MB. Trim or compress the file first.`);
  }
  return { ext, sizeMb };
}

export async function loadFFmpeg(onProgress, onLog) {
  if (ffmpegInstance && isLoaded) return ffmpegInstance;
  const ffmpeg = new FFmpeg();
  ffmpeg.on('progress', ({ progress }) => {
    if (typeof onProgress === 'function') {
      onProgress(Math.max(0, Math.min(100, Math.round((progress || 0) * 100))));
    }
  });
  ffmpeg.on('log', ({ message }) => {
    if (typeof onLog === 'function') onLog(message);
  });
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  ffmpegInstance = ffmpeg;
  isLoaded = true;
  currentAbort = false;
  return ffmpeg;
}

export function cancelFFmpeg() {
  currentAbort = true;
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch { /* ignore */ }
  }
  ffmpegInstance = null;
  isLoaded = false;
}

export async function runFFmpegJob({ inputs = [], args = [], outputName, outputMime = 'application/octet-stream', onProgress, onLog }) {
  currentAbort = false;
  const logs = [];
  const ffmpeg = await loadFFmpeg(onProgress, (msg) => {
    logs.push(msg);
    if (onLog) onLog(msg);
  });

  const writtenFiles = [];
  try {
    for (const inp of inputs) {
      await ffmpeg.writeFile(inp.name, await fetchFile(inp.file));
      writtenFiles.push(inp.name);
    }
    const exitCode = await ffmpeg.exec(args);
    if (currentAbort) throw new Error('Processing cancelled by user.');
    if (exitCode !== 0) {
      const logTail = logs.slice(-8).join(' ');
      if (/unknown decoder|unsupported codec|invalid data found/i.test(logTail)) {
        throw new Error('Unsupported or corrupted codec detected in this file. Try converting to standard H.264/AAC MP4 or PCM WAV first.');
      }
      throw new Error(`FFmpeg processing failed (exit code ${exitCode}). ${logs.slice(-2).join(' ')}`);
    }
    const data = await ffmpeg.readFile(outputName);
    writtenFiles.push(outputName);
    return new Blob([data.buffer], { type: outputMime });
  } finally {
    if (ffmpegInstance) {
      for (const f of writtenFiles) {
        try { await ffmpegInstance.deleteFile(f); } catch { /* ignore cleanup */ }
      }
    }
  }
}
