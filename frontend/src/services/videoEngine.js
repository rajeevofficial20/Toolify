import JSZip from 'jszip';
import { runFFmpegJob, validateMediaFile } from './ffmpegService';

export function buildVideoCommand(action, inputName, opts = {}) {
  const ext = (opts.targetFormat || 'mp4').toLowerCase();
  const mimeMap = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', avi: 'video/x-msvideo', mkv: 'video/x-matroska', gif: 'image/gif', mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac', ogg: 'audio/ogg' };

  switch (action) {
    case 'trim':
    case 'cut':
      return {
        args: ['-ss', String(opts.start || 0), '-to', String(opts.end || 10), '-i', inputName, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    case 'mp4ToMp3':
      return {
        args: ['-i', inputName, '-vn', '-ab', `${opts.bitrate || 192}k`, '-ar', '44100', 'out.mp3'],
        outputName: 'out.mp3',
        outputMime: 'audio/mpeg',
      };
    case 'extractAudio': {
      const afmt = opts.audioFormat || 'mp3';
      return {
        args: ['-i', inputName, '-vn', `out.${afmt}`],
        outputName: `out.${afmt}`,
        outputMime: mimeMap[afmt] || 'audio/mpeg',
      };
    }
    case 'compress': {
      const crf = String(opts.crf || 28);
      const scaleArgs = opts.scaleWidth ? ['-vf', `scale=${opts.scaleWidth}:-2`] : [];
      return {
        args: ['-i', inputName, ...scaleArgs, '-c:v', 'libx264', '-crf', crf, '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '128k', 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    }
    case 'convert': {
      const outName = `out.${ext}`;
      const codecArgs = ext === 'webm' ? ['-c:v', 'libvpx', '-c:a', 'libvorbis'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac'];
      return { args: ['-i', inputName, ...codecArgs, outName], outputName: outName, outputMime: mimeMap[ext] || 'video/mp4' };
    }
    case 'videoToGif':
      return {
        args: ['-ss', String(opts.start || 0), '-t', String(opts.duration || 5), '-i', inputName, '-vf', `fps=${opts.fps || 12},scale=${opts.width || 480}:-1:flags=lanczos`, 'out.gif'],
        outputName: 'out.gif',
        outputMime: 'image/gif',
      };
    case 'gifToVideo':
      return {
        args: ['-i', inputName, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    case 'crop':
      return {
        args: ['-i', inputName, '-vf', `crop=${opts.width || 640}:${opts.height || 360}:${opts.x || 0}:${opts.y || 0}`, '-c:a', 'copy', 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    case 'resize':
      return {
        args: ['-i', inputName, '-vf', `scale=${opts.width || 1280}:${opts.height || 720}`, '-c:a', 'copy', 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    case 'speed': {
      const spd = Math.max(0.25, Math.min(4, Number(opts.speed) || 1.5));
      const pts = (1 / spd).toFixed(4);
      const atempo = spd <= 2 && spd >= 0.5 ? `atempo=${spd}` : spd > 2 ? `atempo=2.0,atempo=${(spd / 2).toFixed(2)}` : `atempo=0.5,atempo=${(spd * 2).toFixed(2)}`;
      return {
        args: ['-i', inputName, '-filter:v', `setpts=${pts}*PTS`, '-filter:a', atempo, 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    }
    case 'rotate': {
      const angle = Number(opts.angle || 90);
      const vf = angle === 90 ? 'transpose=1' : angle === 270 ? 'transpose=2' : 'transpose=1,transpose=1';
      return { args: ['-i', inputName, '-vf', vf, '-c:a', 'copy', 'out.mp4'], outputName: 'out.mp4', outputMime: 'video/mp4' };
    }
    case 'flip': {
      const vf = opts.direction === 'vertical' ? 'vflip' : opts.direction === 'both' ? 'hflip,vflip' : 'hflip';
      return { args: ['-i', inputName, '-vf', vf, '-c:a', 'copy', 'out.mp4'], outputName: 'out.mp4', outputMime: 'video/mp4' };
    }
    case 'mute':
      return { args: ['-i', inputName, '-c:v', 'copy', '-an', 'out.mp4'], outputName: 'out.mp4', outputMime: 'video/mp4' };
    case 'aspectRatio': {
      const ratios = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };
      const [w, h] = ratios[opts.aspect || '9:16'] || [1080, 1920];
      return {
        args: ['-i', inputName, '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`, '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    }
    case 'volumeBoost': {
      const vol = Math.max(0.1, Math.min(5, Number(opts.volume) || 1.5));
      return { args: ['-i', inputName, '-c:v', 'copy', '-af', `volume=${vol}`, 'out.mp4'], outputName: 'out.mp4', outputMime: 'video/mp4' };
    }
    case 'fade': {
      const dur = Math.max(1, Number(opts.duration || 10));
      const fi = Math.max(0, Number(opts.fadeIn || 1));
      const fo = Math.max(0, Number(opts.fadeOut || 1));
      const foStart = Math.max(0, dur - fo);
      return {
        args: ['-i', inputName, '-vf', `fade=t=in:st=0:d=${fi},fade=t=out:st=${foStart}:d=${fo}`, '-af', `afade=t=in:st=0:d=${fi},afade=t=out:st=${foStart}:d=${fo}`, 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    }
    case 'reverse':
      return {
        args: ['-i', inputName, '-vf', 'reverse', ...(opts.reverseAudio ? ['-af', 'areverse'] : ['-an']), 'out.mp4'],
        outputName: 'out.mp4',
        outputMime: 'video/mp4',
      };
    default:
      throw new Error(`Unsupported video action: ${action}`);
  }
}

export async function processVideoTool(action, files, opts = {}, onProgress) {
  if (!files || !files.length) throw new Error('Please upload a video file first.');
  const primary = files[0];
  validateMediaFile(primary, 'video');
  const ext = (primary.name.split('.').pop() || 'mp4').toLowerCase();
  const inputName = `input.${ext}`;

  if (action === 'thumbnail') {
    return captureVideoThumbnail(primary, Number(opts.timestamp || 1), opts.imageFormat || 'image/png');
  }

  if (action === 'toFrames') {
    return extractVideoFramesZip(primary, Number(opts.interval || 1), Number(opts.maxFrames || 20), onProgress);
  }

  if (action === 'merge') {
    if (files.length < 2) throw new Error('Select at least 2 video files to merge.');
    files.forEach((f) => validateMediaFile(f, 'video'));
    const inputs = files.map((f, i) => ({ name: `in${i}.${(f.name.split('.').pop() || 'mp4').toLowerCase()}`, file: f }));
    const filterInputs = inputs.map((_, i) => `[${i}:v:0][${i}:a:0]`).join('');
    const args = [
      ...inputs.flatMap((x) => ['-i', x.name]),
      '-filter_complex', `${filterInputs}concat=n=${inputs.length}:v=1:a=1[outv][outa]`,
      '-map', '[outv]', '-map', '[outa]', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', 'merged.mp4',
    ];
    const blob = await runFFmpegJob({ inputs, args, outputName: 'merged.mp4', outputMime: 'video/mp4', onProgress });
    return { blob, filename: 'toolify-merged.mp4' };
  }

  if (action === 'split') {
    const splitAt = Math.max(0.5, Number(opts.splitTime || 5));
    const part1 = await runFFmpegJob({
      inputs: [{ name: inputName, file: primary }],
      args: ['-ss', '0', '-to', String(splitAt), '-i', inputName, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', 'part1.mp4'],
      outputName: 'part1.mp4',
      outputMime: 'video/mp4',
      onProgress: (p) => onProgress && onProgress(Math.round(p * 0.5)),
    });
    const part2 = await runFFmpegJob({
      inputs: [{ name: inputName, file: primary }],
      args: ['-ss', String(splitAt), '-i', inputName, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', 'part2.mp4'],
      outputName: 'part2.mp4',
      outputMime: 'video/mp4',
      onProgress: (p) => onProgress && onProgress(50 + Math.round(p * 0.5)),
    });
    const zip = new JSZip();
    zip.file('part-1.mp4', part1);
    zip.file('part-2.mp4', part2);
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return { blob: zipBlob, filename: 'toolify-split-video.zip', clips: [{ name: 'part-1.mp4', blob: part1 }, { name: 'part-2.mp4', blob: part2 }] };
  }

  if (action === 'subtitleMerge') {
    if (!opts.subtitleFile) throw new Error('Please upload an SRT or VTT subtitle file.');
    const subExt = (opts.subtitleFile.name.split('.').pop() || 'srt').toLowerCase();
    const blob = await runFFmpegJob({
      inputs: [{ name: inputName, file: primary }, { name: `subs.${subExt}`, file: opts.subtitleFile }],
      args: ['-i', inputName, '-i', `subs.${subExt}`, '-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text', 'subtitled.mp4'],
      outputName: 'subtitled.mp4',
      outputMime: 'video/mp4',
      onProgress,
    });
    return { blob, filename: 'toolify-subtitled.mp4' };
  }

  if (action === 'watermark') {
    if (!opts.watermarkFile) throw new Error('Please upload a PNG/JPG watermark logo image.');
    const posMap = {
      'top-left': '16:16',
      'top-right': 'W-w-16:16',
      'bottom-left': '16:H-h-16',
      'bottom-right': 'W-w-16:H-h-16',
      center: '(W-w)/2:(H-h)/2',
    };
    const pos = posMap[opts.position || 'bottom-right'] || 'W-w-16:H-h-16';
    const blob = await runFFmpegJob({
      inputs: [{ name: inputName, file: primary }, { name: 'logo.png', file: opts.watermarkFile }],
      args: ['-i', inputName, '-i', 'logo.png', '-filter_complex', `overlay=${pos}`, '-c:a', 'copy', 'watermarked.mp4'],
      outputName: 'watermarked.mp4',
      outputMime: 'video/mp4',
      onProgress,
    });
    return { blob, filename: 'toolify-watermarked.mp4' };
  }

  if (action === 'shortsClip') {
    return generateShortsClips(primary, opts, onProgress);
  }

  const cmd = buildVideoCommand(action, inputName, opts);
  const blob = await runFFmpegJob({
    inputs: [{ name: inputName, file: primary }],
    args: cmd.args,
    outputName: cmd.outputName,
    outputMime: cmd.outputMime,
    onProgress,
  });
  return { blob, filename: `toolify-${action}.${cmd.outputName.split('.').pop()}` };
}

export function selectTopEnergyWindows(secondEnergies, clipDuration = 15, clipCount = 3) {
  const totalSecs = secondEnergies.length;
  if (!totalSecs) return [];
  const win = Math.max(1, Math.min(totalSecs, Math.round(clipDuration)));
  const candidates = [];
  let running = 0;
  for (let i = 0; i < totalSecs; i++) {
    running += secondEnergies[i];
    if (i >= win) running -= secondEnergies[i - win];
    if (i >= win - 1) {
      candidates.push({ start: i - win + 1, duration: win, score: running / win });
    }
  }
  if (!candidates.length) {
    return [{ start: 0, duration: totalSecs, score: 1, energyPct: 100 }];
  }
  const maxScore = Math.max(...candidates.map((c) => c.score), 1e-6);
  candidates.sort((a, b) => b.score - a.score);

  const chosen = [];
  for (const cand of candidates) {
    if (chosen.length >= clipCount) break;
    const overlaps = chosen.some((c) => !(cand.start + cand.duration <= c.start || cand.start >= c.start + c.duration));
    if (!overlaps) {
      chosen.push({
        start: cand.start,
        duration: cand.duration,
        energyPct: Math.min(100, Math.round((cand.score / maxScore) * 100)),
      });
    }
  }
  return chosen.sort((a, b) => a.start - b.start);
}

export async function detectAudioHighlightSegments(file, clipDuration = 15, clipCount = 3) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) throw new Error('Web Audio API unavailable in this browser.');
  const ctx = new AudioCtx();
  try {
    const arr = await file.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(arr);
    const channel = audioBuf.getChannelData(0);
    const sr = audioBuf.sampleRate;
    const totalSecs = Math.floor(audioBuf.duration);
    if (totalSecs < 1) throw new Error('Audio track too short for highlight analysis.');
    const energies = new Float32Array(totalSecs);
    for (let s = 0; s < totalSecs; s++) {
      const startIdx = s * sr;
      const endIdx = Math.min(channel.length, startIdx + sr);
      let sumSq = 0;
      for (let i = startIdx; i < endIdx; i++) sumSq += channel[i] * channel[i];
      energies[s] = Math.sqrt(sumSq / Math.max(1, endIdx - startIdx));
    }
    return selectTopEnergyWindows(energies, clipDuration, clipCount);
  } finally {
    await ctx.close();
  }
}

export async function generateShortsClips(file, opts = {}, onProgress) {
  const clipDuration = Math.max(3, Math.min(60, Number(opts.clipDuration || 15)));
  const clipCount = Math.max(1, Math.min(10, Number(opts.clipCount || 3)));
  const aspect = opts.aspect || '9:16';
  const startOffset = Math.max(0, Number(opts.startOffset || 0));
  const clipMode = opts.clipMode || 'smart-audio';
  const ratios = { '9:16': [1080, 1920], '1:1': [1080, 1080], '16:9': [1920, 1080], '4:5': [1080, 1350] };
  const [w, h] = ratios[aspect] || [1080, 1920];
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
  const inputName = `source.${ext}`;

  let segments = [];
  let detectionNote = '';
  if (clipMode === 'smart-audio') {
    try {
      if (onProgress) onProgress(5);
      segments = await detectAudioHighlightSegments(file, clipDuration, clipCount);
      detectionNote = `Detected ${segments.length} peak-energy highlight(s) locally via Web Audio RMS analysis (no API required).`;
    } catch {
      detectionNote = 'Audio track could not be decoded for peak analysis; fell back to sequential segments.';
    }
  }
  if (!segments.length) {
    segments = Array.from({ length: clipCount }, (_, i) => ({
      start: startOffset + i * clipDuration,
      duration: clipDuration,
      energyPct: null,
    }));
    if (!detectionNote) detectionNote = `Generated ${segments.length} sequential clip(s) starting at ${startOffset}s.`;
  }

  const clips = [];
  const zip = new JSZip();

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const outName = `clip_${i + 1}.mp4`;
    const blob = await runFFmpegJob({
      inputs: [{ name: inputName, file }],
      args: [
        '-ss', String(seg.start),
        '-t', String(seg.duration),
        '-i', inputName,
        '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`,
        '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac',
        outName,
      ],
      outputName: outName,
      outputMime: 'video/mp4',
      onProgress: (p) => onProgress && onProgress(Math.round(10 + ((i + p / 100) / segments.length) * 90)),
    });
    clips.push({ name: `short-clip-${i + 1}.mp4`, start: seg.start, duration: seg.duration, energyPct: seg.energyPct, blob });
    zip.file(`short-clip-${i + 1}.mp4`, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { blob: zipBlob, filename: 'toolify-shorts-clips.zip', clips, detectionNote };
}

async function captureVideoThumbnail(file, timestampSec = 1, mime = 'image/png') {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not decode video in browser.')); });
    video.currentTime = Math.min(Math.max(0, timestampSec), Math.max(0, video.duration - 0.1));
    await new Promise((res) => { video.onseeked = res; });
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const blob = await new Promise((res) => canvas.toBlob(res, mime, 0.92));
    return { blob, filename: `thumbnail-${timestampSec}s.${mime === 'image/jpeg' ? 'jpg' : 'png'}` };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function extractVideoFramesZip(file, intervalSec = 1, maxFrames = 20, onProgress) {
  const url = URL.createObjectURL(file);
  const zip = new JSZip();
  try {
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not decode video.')); });
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    const step = Math.max(0.25, intervalSec);
    const count = Math.min(maxFrames, Math.max(1, Math.floor(video.duration / step)));
    for (let i = 0; i < count; i++) {
      video.currentTime = Math.min(video.duration - 0.05, i * step);
      await new Promise((res) => { video.onseeked = res; });
      ctx.drawImage(video, 0, 0);
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      zip.file(`frame-${String(i + 1).padStart(3, '0')}.png`, blob);
      if (onProgress) onProgress(Math.round(((i + 1) / count) * 100));
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return { blob: zipBlob, filename: 'toolify-video-frames.zip' };
  } finally {
    URL.revokeObjectURL(url);
  }
}
