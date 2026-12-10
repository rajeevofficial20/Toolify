import JSZip from 'jszip';
import { runFFmpegJob, validateMediaFile } from './ffmpegService';

export function audioBufferToWavBlob(audioBuffer) {
  const numCh = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length * numCh * 2;
  const buffer = new ArrayBuffer(44 + length);
  const view = new DataView(buffer);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);

  const channels = Array.from({ length: numCh }, (_, c) => audioBuffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < audioBuffer.length; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export async function decodeAudioFile(file) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const arr = await file.arrayBuffer();
    return await ctx.decodeAudioData(arr);
  } finally {
    await ctx.close();
  }
}

export async function inspectAudioFile(file) {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const magic = Array.from(header.slice(0, 4)).map((b) => String.fromCharCode(b)).join('');
  let detected = 'Unknown';
  if (magic === 'RIFF') detected = 'WAV (RIFF PCM)';
  else if (magic.startsWith('ID3') || (header[0] === 0xff && (header[1] & 0xe0) === 0xe0)) detected = 'MP3 (MPEG Audio)';
  else if (magic === 'OggS') detected = 'OGG (Vorbis / Opus)';
  else if (magic === 'fLaC') detected = 'FLAC (Lossless)';
  else if (Array.from(header.slice(4, 8)).map((b) => String.fromCharCode(b)).join('') === 'ftyp') detected = 'M4A / AAC (ISO BMFF)';
  else if (header[0] === 0x1a && header[1] === 0x45) detected = 'WebM / Matroska Audio';

  const buf = await decodeAudioFile(file);
  const bitrateKbps = Math.round((file.size * 8) / (buf.duration * 1000));
  return {
    fileName: file.name,
    sizeBytes: file.size,
    detectedFormat: detected,
    durationSec: Number(buf.duration.toFixed(3)),
    sampleRate: buf.sampleRate,
    channels: buf.numberOfChannels,
    channelLayout: buf.numberOfChannels === 1 ? 'Mono' : buf.numberOfChannels === 2 ? 'Stereo' : `${buf.numberOfChannels} ch`,
    totalSamples: buf.length,
    estimatedBitrateKbps: bitrateKbps,
  };
}

export async function renderWaveformImage(file, { width = 1200, height = 300, waveColor = '#2563eb', bgColor = '#ffffff' } = {}) {
  const buf = await decodeAudioFile(file);
  const data = buf.getChannelData(0);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = waveColor;
  const step = Math.max(1, Math.floor(data.length / width));
  const mid = height / 2;
  for (let x = 0; x < width; x++) {
    let min = 1, max = -1;
    const start = x * step;
    for (let j = 0; j < step && start + j < data.length; j++) {
      const v = data[start + j];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const yTop = mid + min * mid * 0.9;
    const barH = Math.max(1, (max - min) * mid * 0.9);
    ctx.fillRect(x, yTop, 1, barH);
  }
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  return { blob, filename: 'toolify-waveform.png', dataUrl: canvas.toDataURL('image/png') };
}

export async function processAudioTool(action, files, opts = {}, onProgress) {
  if (action === 'fromBase64') {
    const raw = (opts.base64 || '').trim();
    if (!raw) throw new Error('Paste a Base64 audio string or Data URI.');
    const mimeMatch = raw.match(/^data:(audio\/[^;]+);base64,/);
    const mime = mimeMatch ? mimeMatch[1] : 'audio/mpeg';
    const b64 = raw.replace(/^data:[^,]+,/, '');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const ext = mime.includes('wav') ? 'wav' : mime.includes('ogg') ? 'ogg' : 'mp3';
    return { blob: new Blob([bytes], { type: mime }), filename: `decoded-audio.${ext}` };
  }

  if (!files || !files.length) throw new Error('Please upload an audio file first.');
  const primary = files[0];
  validateMediaFile(primary, 'audio');

  if (action === 'toBase64') {
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(new Error('Failed to read audio file.'));
      r.readAsDataURL(primary);
    });
    return { text: dataUrl };
  }

  if (action === 'durationCheck' || action === 'formatAnalyze') {
    const info = await inspectAudioFile(primary);
    return { info };
  }

  if (action === 'waveform') {
    return renderWaveformImage(primary, opts);
  }

  // Fast Web Audio PCM operations (instant, zero WASM download)
  if (['trim', 'cut', 'reverse', 'fadeIn', 'fadeOut', 'normalize', 'removeSilence', 'channelConvert', 'toWav', 'split', 'merge', 'join'].includes(action)) {
    if (onProgress) onProgress(20);
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    try {
      if (action === 'merge' || action === 'join') {
        if (files.length < 2) throw new Error('Upload at least 2 audio files to merge/join.');
        const decoded = [];
        for (const f of files) decoded.push(await ctx.decodeAudioData(await f.arrayBuffer()));
        const sr = decoded[0].sampleRate;
        const ch = Math.max(...decoded.map((b) => b.numberOfChannels));
        const gapSamples = Math.round((Number(opts.gapSeconds || 0)) * sr);
        const totalLen = decoded.reduce((acc, b) => acc + b.length, 0) + gapSamples * (decoded.length - 1);
        const outBuf = ctx.createBuffer(ch, totalLen, sr);
        let offset = 0;
        for (const b of decoded) {
          for (let c = 0; c < ch; c++) {
            const src = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
            outBuf.getChannelData(c).set(src, offset);
          }
          offset += b.length + gapSamples;
        }
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: 'toolify-merged-audio.wav' };
      }

      const buf = await ctx.decodeAudioData(await primary.arrayBuffer());
      const sr = buf.sampleRate;
      const ch = buf.numberOfChannels;

      if (action === 'toWav') {
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(buf), filename: 'toolify-converted.wav' };
      }

      if (action === 'trim' || action === 'cut') {
        const sIdx = Math.max(0, Math.floor((Number(opts.start || 0)) * sr));
        const eIdx = Math.min(buf.length, Math.floor((Number(opts.end || buf.duration)) * sr));
        if (eIdx <= sIdx) throw new Error('End time must be greater than start time.');
        const outBuf = ctx.createBuffer(ch, eIdx - sIdx, sr);
        for (let c = 0; c < ch; c++) outBuf.getChannelData(c).set(buf.getChannelData(c).subarray(sIdx, eIdx));
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: `toolify-${action}.wav` };
      }

      if (action === 'split') {
        const splitIdx = Math.max(1, Math.min(buf.length - 1, Math.floor((Number(opts.splitTime || buf.duration / 2)) * sr)));
        const b1 = ctx.createBuffer(ch, splitIdx, sr);
        const b2 = ctx.createBuffer(ch, buf.length - splitIdx, sr);
        for (let c = 0; c < ch; c++) {
          b1.getChannelData(c).set(buf.getChannelData(c).subarray(0, splitIdx));
          b2.getChannelData(c).set(buf.getChannelData(c).subarray(splitIdx));
        }
        const blob1 = audioBufferToWavBlob(b1);
        const blob2 = audioBufferToWavBlob(b2);
        const zip = new JSZip();
        zip.file('part-1.wav', blob1);
        zip.file('part-2.wav', blob2);
        if (onProgress) onProgress(100);
        return { blob: await zip.generateAsync({ type: 'blob' }), filename: 'toolify-split-audio.zip' };
      }

      if (action === 'reverse') {
        const outBuf = ctx.createBuffer(ch, buf.length, sr);
        for (let c = 0; c < ch; c++) {
          const src = buf.getChannelData(c);
          const dst = outBuf.getChannelData(c);
          for (let i = 0; i < src.length; i++) dst[i] = src[src.length - 1 - i];
        }
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: 'toolify-reversed.wav' };
      }

      if (action === 'fadeIn' || action === 'fadeOut') {
        const fadeSamples = Math.min(buf.length, Math.floor((Number(opts.fadeDuration || 2)) * sr));
        const outBuf = ctx.createBuffer(ch, buf.length, sr);
        for (let c = 0; c < ch; c++) {
          const src = buf.getChannelData(c);
          const dst = outBuf.getChannelData(c);
          dst.set(src);
          for (let i = 0; i < fadeSamples; i++) {
            const gain = i / Math.max(1, fadeSamples);
            if (action === 'fadeIn') dst[i] *= gain;
            else dst[buf.length - 1 - i] *= gain;
          }
        }
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: `toolify-${action}.wav` };
      }

      if (action === 'normalize') {
        let peak = 0;
        for (let c = 0; c < ch; c++) {
          const d = buf.getChannelData(c);
          for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
        }
        const target = Math.pow(10, (Number(opts.targetDb || -1)) / 20);
        const gain = peak > 0 ? target / peak : 1;
        const outBuf = ctx.createBuffer(ch, buf.length, sr);
        for (let c = 0; c < ch; c++) {
          const src = buf.getChannelData(c);
          const dst = outBuf.getChannelData(c);
          for (let i = 0; i < src.length; i++) dst[i] = Math.max(-1, Math.min(1, src[i] * gain));
        }
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: 'toolify-normalized.wav' };
      }

      if (action === 'removeSilence') {
        const threshold = Math.pow(10, (Number(opts.thresholdDb || -35)) / 20);
        const win = Math.max(256, Math.floor(sr * 0.05));
        const src0 = buf.getChannelData(0);
        const keepChunks = [];
        for (let i = 0; i < buf.length; i += win) {
          let maxAbs = 0;
          for (let j = i; j < Math.min(buf.length, i + win); j++) maxAbs = Math.max(maxAbs, Math.abs(src0[j]));
          if (maxAbs >= threshold) keepChunks.push([i, Math.min(buf.length, i + win)]);
        }
        const totalKept = keepChunks.reduce((a, [s, e]) => a + (e - s), 0);
        if (!totalKept) throw new Error('Entire track fell below the silence threshold. Lower the threshold (e.g., -45 dB).');
        const outBuf = ctx.createBuffer(ch, totalKept, sr);
        let pos = 0;
        for (const [s, e] of keepChunks) {
          for (let c = 0; c < ch; c++) outBuf.getChannelData(c).set(buf.getChannelData(c).subarray(s, e), pos);
          pos += e - s;
        }
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: 'toolify-silence-removed.wav' };
      }

      if (action === 'channelConvert') {
        const targetCh = Number(opts.channels || 1);
        const outBuf = ctx.createBuffer(targetCh, buf.length, sr);
        if (targetCh === 1) {
          const dst = outBuf.getChannelData(0);
          for (let i = 0; i < buf.length; i++) {
            let sum = 0;
            for (let c = 0; c < ch; c++) sum += buf.getChannelData(c)[i];
            dst[i] = sum / ch;
          }
        } else {
          for (let c = 0; c < targetCh; c++) outBuf.getChannelData(c).set(buf.getChannelData(Math.min(c, ch - 1)));
        }
        if (onProgress) onProgress(100);
        return { blob: audioBufferToWavBlob(outBuf), filename: `toolify-${targetCh === 1 ? 'mono' : 'stereo'}.wav` };
      }
    } finally {
      await ctx.close();
    }
  }

  // FFmpeg.wasm audio transcoding / effects
  const ext = (primary.name.split('.').pop() || 'mp3').toLowerCase();
  const inputName = `input.${ext}`;
  const mimeMap = { mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4', webm: 'audio/webm' };

  if (action === 'convert' || action === 'wavToMp3') {
    const target = action === 'wavToMp3' ? 'mp3' : (opts.targetFormat || 'mp3');
    const outName = `out.${target}`;
    const blob = await runFFmpegJob({ inputs: [{ name: inputName, file: primary }], args: ['-i', inputName, '-b:a', `${opts.bitrate || 192}k`, outName], outputName: outName, outputMime: mimeMap[target] || 'audio/mpeg', onProgress });
    return { blob, filename: `toolify-converted.${target}` };
  }
  if (action === 'compress') {
    const blob = await runFFmpegJob({ inputs: [{ name: inputName, file: primary }], args: ['-i', inputName, '-b:a', `${opts.bitrate || 96}k`, '-ar', String(opts.sampleRate || 32000), 'compressed.mp3'], outputName: 'compressed.mp3', outputMime: 'audio/mpeg', onProgress });
    return { blob, filename: 'toolify-compressed.mp3' };
  }
  if (action === 'speed') {
    const spd = Math.max(0.5, Math.min(2.0, Number(opts.speed || 1.25)));
    const blob = await runFFmpegJob({ inputs: [{ name: inputName, file: primary }], args: ['-i', inputName, '-filter:a', `atempo=${spd}`, 'speed.mp3'], outputName: 'speed.mp3', outputMime: 'audio/mpeg', onProgress });
    return { blob, filename: `toolify-speed-${spd}x.mp3` };
  }
  if (action === 'volume') {
    const vol = Math.max(0.1, Math.min(5, Number(opts.volume || 1.5)));
    const blob = await runFFmpegJob({ inputs: [{ name: inputName, file: primary }], args: ['-i', inputName, '-filter:a', `volume=${vol}`, 'vol.mp3'], outputName: 'vol.mp3', outputMime: 'audio/mpeg', onProgress });
    return { blob, filename: 'toolify-volume.mp3' };
  }
  if (action === 'voiceChange') {
    const presetMap = {
      chipmunk: 'asetrate=44100*1.45,aresample=44100',
      deep: 'asetrate=44100*0.72,aresample=44100',
      robot: 'afftfilt=real=hypot(re,im)*sin(0):imag=hypot(re,im)*cos(0):win_size=512:overlap=0.75',
      echo: 'aecho=0.8:0.88:60:0.4',
    };
    const af = presetMap[opts.preset || 'chipmunk'] || presetMap.chipmunk;
    const blob = await runFFmpegJob({ inputs: [{ name: inputName, file: primary }], args: ['-i', inputName, '-af', af, 'voice.mp3'], outputName: 'voice.mp3', outputMime: 'audio/mpeg', onProgress });
    return { blob, filename: `toolify-voice-${opts.preset || 'effect'}.mp3` };
  }
  if (action === 'metadataEdit') {
    const metaArgs = [];
    if (opts.title) metaArgs.push('-metadata', `title=${opts.title}`);
    if (opts.artist) metaArgs.push('-metadata', `artist=${opts.artist}`);
    if (opts.album) metaArgs.push('-metadata', `album=${opts.album}`);
    if (opts.year) metaArgs.push('-metadata', `date=${opts.year}`);
    if (opts.genre) metaArgs.push('-metadata', `genre=${opts.genre}`);
    const blob = await runFFmpegJob({ inputs: [{ name: inputName, file: primary }], args: ['-i', inputName, '-c', 'copy', ...metaArgs, 'tagged.mp3'], outputName: 'tagged.mp3', outputMime: 'audio/mpeg', onProgress });
    return { blob, filename: 'toolify-tagged.mp3' };
  }
  throw new Error(`Unsupported audio action: ${action}`);
}
