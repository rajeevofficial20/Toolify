export function formatJSON(text = '', indent = 2) {
  const parsed = JSON.parse(text);
  return JSON.stringify(parsed, null, Number(indent) || 2);
}

export function validateJSON(text = '') {
  try {
    const parsed = JSON.parse(text);
    const type = Array.isArray(parsed) ? `Array (${parsed.length} items)` : typeof parsed === 'object' && parsed !== null ? `Object (${Object.keys(parsed).length} keys)` : typeof parsed;
    return { valid: true, message: `Valid JSON — Root is ${type}.` };
  } catch (e) {
    return { valid: false, message: e.message };
  }
}

export function minifyJSON(text = '') {
  return JSON.stringify(JSON.parse(text));
}

export function formatXML(xml = '', indent = 2) {
  const pad = ' '.repeat(indent);
  const cleaned = xml.replace(/>\s*</g, '><').trim();
  const tokens = cleaned.replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n');
  let depth = 0;
  return tokens
    .map((node) => {
      if (/^<\/\w/.test(node)) depth = Math.max(0, depth - 1);
      const line = pad.repeat(depth) + node;
      if (/^<\w[^>]*[^/]>$/.test(node) && !/^<\w[^>]*>.*<\/\w+>$/.test(node)) depth++;
      return line;
    })
    .join('\n');
}

export function validateXML(xml = '') {
  if (!xml.trim()) return { valid: false, message: 'XML input is empty.' };
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const err = doc.querySelector('parsererror');
    if (err) return { valid: false, message: err.textContent.trim() };
    return { valid: true, message: `Valid XML — Root element <${doc.documentElement.tagName}>.` };
  }
  const tags = [];
  const re = /<(\/?)([A-Za-z_][\w:.-]*)([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(xml))) {
    const [, closing, name, , selfClose] = m;
    if (selfClose === '/') continue;
    if (closing === '/') {
      if (tags.pop() !== name) return { valid: false, message: `Mismatched closing tag </${name}>.` };
    } else {
      tags.push(name);
    }
  }
  return tags.length === 0 ? { valid: true, message: 'XML tag structure is balanced.' } : { valid: false, message: `Unclosed tag(s): ${tags.join(', ')}` };
}

export function formatHTML(html = '', indent = 2) {
  const voids = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const pad = ' '.repeat(indent);
  const tokens = html.replace(/>\s+</g, '><').trim().replace(/(>)(<)/g, '$1\n$2').split('\n');
  let depth = 0;
  return tokens
    .map((line) => {
      const closeMatch = line.match(/^<\/([a-zA-Z0-9-]+)/);
      if (closeMatch) depth = Math.max(0, depth - 1);
      const out = pad.repeat(depth) + line;
      const openMatch = line.match(/^<([a-zA-Z0-9-]+)[^>]*>$/);
      if (openMatch && !line.endsWith('/>') && !voids.has(openMatch[1].toLowerCase()) && !line.includes(`</${openMatch[1]}>`)) depth++;
      return out;
    })
    .join('\n');
}

export function minifyHTML(html = '') {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
}

export function formatCSS(css = '', indent = 2) {
  const pad = ' '.repeat(indent);
  return css
    .replace(/\s*{\s*/g, ' {\n' + pad)
    .replace(/;\s*/g, ';\n' + pad)
    .replace(/\s*}\s*/g, '\n}\n\n')
    .replace(new RegExp(pad + '\n}', 'g'), '}')
    .trim();
}

export function minifyCSS(css = '') {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatJS(code = '', indent = 2) {
  const pad = ' '.repeat(indent);
  let depth = 0;
  return code
    .replace(/;\s*(?![^\n]*\))/g, ';\n')
    .replace(/\{\s*/g, ' {\n')
    .replace(/\s*\}/g, '\n}\n')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('}')) depth = Math.max(0, depth - 1);
      const out = pad.repeat(depth) + line;
      if (line.endsWith('{')) depth++;
      return out;
    })
    .join('\n');
}

export function minifyJS(code = '') {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}();,:+\-*/=<>!&|?])\s*/g, '$1')
    .trim();
}

export function formatSQL(sql = '') {
  const keywords = ['SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'JOIN', 'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR'];
  let out = sql.replace(/\s+/g, ' ').trim();
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw.replace(/ /g, '\\s+')}\\b`, 'gi');
    const prefix = ['AND', 'OR', 'ON'].includes(kw) ? '\n  ' : '\n';
    out = out.replace(re, `${prefix}${kw}`);
  }
  return out.trim();
}

export function encodeBase64(text = '', urlSafe = false) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  let b64 = btoa(bin);
  if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

export function decodeBase64(b64 = '') {
  const norm = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeURL(text = '', full = false) {
  return full ? encodeURI(text) : encodeURIComponent(text);
}

export function decodeURL(text = '') {
  return decodeURIComponent(text);
}

export function encodeHtmlEntities(text = '') {
  return text.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function decodeHtmlEntities(text = '') {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

export function generateUUIDs(count = 5) {
  const n = Math.max(1, Math.min(200, Number(count) || 1));
  return Array.from({ length: n }, () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  });
}

export function generatePassword({ length = 16, upper = true, lower = true, numbers = true, symbols = true } = {}) {
  let pool = '';
  if (upper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (lower) pool += 'abcdefghijklmnopqrstuvwxyz';
  if (numbers) pool += '0123456789';
  if (symbols) pool += '!@#$%^&*()-_=+[]{}<>?';
  if (!pool) throw new Error('Select at least one character set.');
  const len = Math.max(6, Math.min(128, Number(length) || 16));
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  let pwd = '';
  for (let i = 0; i < len; i++) pwd += pool[arr[i] % pool.length];
  const entropyBits = Math.round(len * Math.log2(pool.length));
  const strength = entropyBits >= 80 ? 'Very Strong' : entropyBits >= 60 ? 'Strong' : entropyBits >= 40 ? 'Moderate' : 'Weak';
  return { password: pwd, entropyBits, strength };
}

function md5Pure(str) {
  const bytes = new TextEncoder().encode(str);
  const k = new Uint32Array(64);
  for (let i = 0; i < 64; i++) k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  const s = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const bitLen = bytes.length * 8;
  const padLen = ((56 - ((bytes.length + 1) % 64)) + 64) % 64;
  const msg = new Uint8Array(bytes.length + 1 + padLen + 8);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(msg.length - 8, bitLen >>> 0, true);
  dv.setUint32(msg.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let i = 0; i < msg.length; i += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(i + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let j = 0; j < 64; j++) {
      let F, g;
      if (j < 16) { F = (B & C) | (~B & D); g = j; }
      else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * j) % 16; }
      F = (F + A + k[j] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((F << s[j]) | (F >>> (32 - s[j])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const toHex = (n) => {
    let h = '';
    for (let i = 0; i < 4; i++) h += ((n >>> (i * 8)) & 0xff).toString(16).padStart(2, '0');
    return h;
  };
  return toHex(a0) + toHex(b0) + toHex(c0) + toHex(d0);
}

export async function generateHashes(text = '') {
  const bytes = new TextEncoder().encode(text);
  const digest = async (alg) => {
    const buf = await crypto.subtle.digest(alg, bytes);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  };
  const [sha1, sha256, sha384, sha512] = await Promise.all([
    digest('SHA-1'), digest('SHA-256'), digest('SHA-384'), digest('SHA-512'),
  ]);
  return { md5: md5Pure(text), sha1, sha256, sha384, sha512 };
}

export function decodeJWT(token = '') {
  const parts = token.trim().split('.');
  if (parts.length < 2) throw new Error('Invalid JWT format. Expected header.payload.signature.');
  const header = JSON.parse(decodeBase64(parts[0]));
  const payload = JSON.parse(decodeBase64(parts[1]));
  const now = Math.floor(Date.now() / 1000);
  const expired = typeof payload.exp === 'number' ? payload.exp < now : null;
  return { header, payload, signature: parts[2] || '', expired };
}

export function testRegex(pattern = '', flags = 'g', sample = '') {
  if (!pattern) return { matches: [], count: 0 };
  const safeFlags = flags.includes('g') ? flags : flags + 'g';
  const re = new RegExp(pattern, safeFlags);
  const matches = [];
  let m;
  while ((m = re.exec(sample)) !== null) {
    matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
    if (m[0] === '') re.lastIndex++;
    if (matches.length >= 500) break;
  }
  return { matches, count: matches.length };
}

export function convertTimestamp(input = '') {
  const raw = String(input).trim();
  if (!raw) {
    const now = new Date();
    return { unixSeconds: Math.floor(now.getTime() / 1000), unixMs: now.getTime(), iso: now.toISOString(), utc: now.toUTCString(), local: now.toLocaleString() };
  }
  const num = Number(raw);
  const date = !Number.isNaN(num)
    ? new Date(raw.length <= 10 ? num * 1000 : num)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid Unix timestamp or date string.');
  return { unixSeconds: Math.floor(date.getTime() / 1000), unixMs: date.getTime(), iso: date.toISOString(), utc: date.toUTCString(), local: date.toLocaleString() };
}

export function convertColor(hexInput = '#2563eb') {
  let hex = hexInput.trim().replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) throw new Error('Enter a valid 3- or 6-digit HEX color (e.g. #2563eb).');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const v = max;
  const sv = max === 0 ? 0 : d / max;
  const k = 1 - max;
  const c = k === 1 ? 0 : (1 - rn - k) / (1 - k);
  const m = k === 1 ? 0 : (1 - gn - k) / (1 - k);
  const y = k === 1 ? 0 : (1 - bn - k) / (1 - k);
  const lum = (val) => (val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4));
  const L = 0.2126 * lum(rn) + 0.7152 * lum(gn) + 0.0722 * lum(bn);
  const contrastWhite = Number(((1.05) / (L + 0.05)).toFixed(2));
  const contrastBlack = Number(((L + 0.05) / 0.05).toFixed(2));
  return {
    hex: `#${hex.toUpperCase()}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    hsv: `hsv(${h}, ${Math.round(sv * 100)}%, ${Math.round(v * 100)}%)`,
    cmyk: `cmyk(${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%)`,
    contrastWhite,
    contrastBlack,
  };
}
