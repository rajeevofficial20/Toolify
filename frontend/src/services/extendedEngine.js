// Real browser-side processing engine for Categories 9-21 (130 tools)

/* ===================== 9. SECURITY & PRIVACY ===================== */
export function analyzePasswordStrength(pwd = '') {
  if (!pwd) throw new Error('Enter a password to analyze.');
  let pool = 0;
  if (/[a-z]/.test(pwd)) pool += 26;
  if (/[A-Z]/.test(pwd)) pool += 26;
  if (/[0-9]/.test(pwd)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pwd)) pool += 33;
  const entropyBits = Number((pwd.length * Math.log2(Math.max(1, pool))).toFixed(1));
  const guesses = Math.pow(2, entropyBits);
  const secsAt10B = guesses / 1e10;
  const crackTime = secsAt10B < 1 ? 'Instant' : secsAt10B < 3600 ? `${Math.round(secsAt10B)} sec` : secsAt10B < 86400 ? `${(secsAt10B / 3600).toFixed(1)} hours` : secsAt10B < 31536000 ? `${(secsAt10B / 86400).toFixed(1)} days` : `${(secsAt10B / 31536000).toExponential(2)} years`;
  const rating = entropyBits >= 80 ? 'Very Strong' : entropyBits >= 60 ? 'Strong' : entropyBits >= 40 ? 'Moderate' : 'Weak';
  return { length: pwd.length, characterPool: pool, entropyBits, rating, estimatedOfflineCrackTime: crackTime };
}

async function deriveAesKey(passphrase, salt) {
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

function bytesToB64(bytes) {
  let s = '';
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s);
}
function b64ToBytes(b64) {
  const bin = atob(b64.trim());
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function aesEncryptText(plaintext, passphrase) {
  if (!plaintext || !passphrase) throw new Error('Both text and passphrase are required.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext)));
  const combined = new Uint8Array(salt.length + iv.length + cipher.length);
  combined.set(salt, 0); combined.set(iv, 16); combined.set(cipher, 28);
  return bytesToB64(combined);
}

export async function aesDecryptText(ciphertextB64, passphrase) {
  if (!ciphertextB64 || !passphrase) throw new Error('Both ciphertext and passphrase are required.');
  const combined = b64ToBytes(ciphertextB64);
  if (combined.length < 30) throw new Error('Invalid AES-GCM payload.');
  const salt = combined.slice(0, 16), iv = combined.slice(16, 28), data = combined.slice(28);
  const key = await deriveAesKey(passphrase, salt);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return new TextDecoder().decode(plain);
  } catch {
    throw new Error('Decryption failed: wrong passphrase or corrupted ciphertext.');
  }
}

export async function generateHmacSha256(message, secret) {
  if (!secret) throw new Error('Secret key is required.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message || '')));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function derivePbkdf2Hex(password, saltStr = 'toolify-salt', iterations = 100000) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password || ''), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(saltStr), iterations: Math.max(1000, Math.min(500000, Number(iterations) || 100000)), hash: 'SHA-256' }, base, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function generateTotpCode(base32Secret = 'JBSWY3DPEHPK3PXP', stepSec = 30) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = base32Secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  if (!clean) throw new Error('Enter a valid Base32 secret (A-Z, 2-7).');
  let bits = '';
  for (const ch of clean) bits += alphabet.indexOf(ch).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  const nowSec = Math.floor(Date.now() / 1000);
  const counter = Math.floor(nowSec / stepSec);
  const msg = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c & 0xff; c = Math.floor(c / 256); }
  const key = await crypto.subtle.importKey('raw', new Uint8Array(bytes), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = (((hmac[offset] & 0x7f) << 24) | ((hmac[offset + 1] & 0xff) << 16) | ((hmac[offset + 2] & 0xff) << 8) | (hmac[offset + 3] & 0xff)) % 1000000;
  return { code: String(code).padStart(6, '0'), validForSeconds: stepSec - (nowSec % stepSec) };
}

export function generateSecurePin(digits = 6, count = 5) {
  const d = Math.max(4, Math.min(12, Number(digits) || 6));
  const n = Math.max(1, Math.min(50, Number(count) || 5));
  return Array.from({ length: n }, () => {
    const arr = new Uint32Array(d);
    crypto.getRandomValues(arr);
    return Array.from(arr, (v) => v % 10).join('');
  }).join('\n');
}

const PASS_WORDS = ['river','cobalt','lantern','summit','velvet','cedar','horizon','prism','anchor','meadow','quartz','breeze','ember','falcon','glacier','harbor','indigo','jasmine','kernel','lagoon','marble','nebula','orchid','pebble','quiver','redwood','saffron','timber','umbra','voyage','willow','zephyr','atlas','beacon','canyon','delta','echo','fjord','granite','haven'];
export function generatePassphrase(wordCount = 5, separator = '-') {
  const n = Math.max(3, Math.min(12, Number(wordCount) || 5));
  const arr = new Uint32Array(n);
  crypto.getRandomValues(arr);
  return Array.from(arr, (v) => PASS_WORDS[v % PASS_WORDS.length]).join(separator);
}

export function redactPiiText(text = '') {
  let count = 0;
  const out = text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, () => { count++; return '[REDACTED_EMAIL]'; })
    .replace(/\b(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g, () => { count++; return '[REDACTED_PHONE]'; })
    .replace(/\b(?:\d[ -]*?){13,16}\b/g, () => { count++; return '[REDACTED_CARD]'; });
  return { redacted: out, itemsMasked: count };
}

/* ===================== 10. COLOR & DESIGN ===================== */
function hexToHsl(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let hue = 0;
  if (d) {
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue = Math.round(hue * 60);
    if (hue < 0) hue += 360;
  }
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return [hue, Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r + m, g + m, b + m].map((v) => Math.round(Math.max(0, Math.min(255, v * 255))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function generateColorPalette(baseHex = '#2563eb', harmony = 'triadic') {
  const [h, s, l] = hexToHsl(baseHex);
  const offsets = harmony === 'complementary' ? [0, 180] : harmony === 'analogous' ? [-30, 0, 30, 60] : harmony === 'split' ? [0, 150, 210] : [0, 120, 240];
  return offsets.map((off) => hslToHex(h + off, s, l));
}

export function generateTailwindShades(baseHex = '#2563eb') {
  const [h, s] = hexToHsl(baseHex);
  const steps = [[50, 96], [100, 91], [200, 82], [300, 71], [400, 60], [500, 50], [600, 42], [700, 34], [800, 26], [900, 19], [950, 12]];
  return Object.fromEntries(steps.map(([k, l]) => [k, hslToHex(h, s, l)]));
}

export function checkWcagContrast(fg = '#0f172a', bg = '#ffffff') {
  const lum = (hex) => {
    const h = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(fg), l2 = lum(bg);
  const ratio = Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  return { ratio: `${ratio}:1`, AA_Normal: ratio >= 4.5 ? 'PASS' : 'FAIL', AA_Large: ratio >= 3 ? 'PASS' : 'FAIL', AAA_Normal: ratio >= 7 ? 'PASS' : 'FAIL' };
}

export function calcCssClamp({ minPx = 16, maxPx = 36, minVw = 375, maxVw = 1280 }) {
  const slope = (Number(maxPx) - Number(minPx)) / (Number(maxVw) - Number(minVw));
  const intercept = Number(minPx) - slope * Number(minVw);
  return `clamp(${minPx}px, ${intercept.toFixed(2)}px + ${(slope * 100).toFixed(3)}vw, ${maxPx}px)`;
}

/* ===================== 11. QR & BARCODE ===================== */
export function buildQrPayload(action, opts = {}) {
  switch (action) {
    case 'qrWifi': return `WIFI:T:${opts.encryption || 'WPA'};S:${opts.ssid || ''};P:${opts.password || ''};;`;
    case 'qrVcard': return `BEGIN:VCARD\nVERSION:3.0\nFN:${opts.name || ''}\nTEL:${opts.phone || ''}\nEMAIL:${opts.email || ''}\nORG:${opts.company || ''}\nEND:VCARD`;
    case 'qrEmail': return `mailto:${opts.email || ''}?subject=${encodeURIComponent(opts.subject || '')}&body=${encodeURIComponent(opts.body || '')}`;
    case 'qrWhatsapp': return `https://wa.me/${String(opts.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(opts.message || '')}`;
    case 'qrUpi': return `upi://pay?pa=${encodeURIComponent(opts.upiId || '')}&pn=${encodeURIComponent(opts.name || '')}${opts.amount ? `&am=${encodeURIComponent(opts.amount)}` : ''}&cu=INR`;
    case 'qrSms': return `SMSTO:${opts.phone || ''}:${opts.message || ''}`;
    case 'qrEvent': return `BEGIN:VEVENT\nSUMMARY:${opts.title || 'Event'}\nDTSTART:${(opts.start || '20261210T100000Z').replace(/[-:]/g, '')}\nEND:VEVENT`;
    default: return opts.text || 'https://toolify-six-alpha.vercel.app/';
  }
}

export function computeEan13CheckDigit(digits12) {
  const clean = String(digits12 || '').replace(/\D/g, '');
  if (clean.length < 12 || clean.length > 13) throw new Error('Enter 12 digits (to compute check digit) or 13 digits (to validate).');
  const d12 = clean.slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d12[i]) * (i % 2 === 0 ? 1 : 3);
  const check = (10 - (sum % 10)) % 10;
  const full = d12 + check;
  return { code: full, checkDigit: check, valid: clean.length === 13 ? Number(clean[12]) === check : true };
}

export function renderCode39Svg(text = 'TOOLIFY-2026') {
  const MAP = { '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn','A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn','F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn','K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn','P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn','U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn','Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn' };
  const clean = `*${String(text).toUpperCase().replace(/[^0-9A-Z\-. ]/g, '')}*`;
  let x = 16;
  const rects = [];
  for (const ch of clean) {
    const pat = MAP[ch] || MAP[' '];
    for (let i = 0; i < pat.length; i++) {
      const w = pat[i] === 'w' ? 4 : 2;
      if (i % 2 === 0) rects.push(`<rect x="${x}" y="12" width="${w}" height="68" fill="#0f172a"/>`);
      x += w;
    }
    x += 2;
  }
  const width = x + 16;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="104" viewBox="0 0 ${width} 104"><rect width="100%" height="100%" fill="#ffffff"/>${rects.join('')}<text x="${width / 2}" y="96" text-anchor="middle" font-family="monospace" font-size="13" fill="#0f172a">${clean.slice(1, -1)}</text></svg>`;
}

/* ===================== 12. UNIT & DATA CONVERTERS ===================== */
const EXTRA_UNITS = {
  unitData: { b: 0.125, B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4, PB: 1024 ** 5 },
  unitPressure: { Pa: 1, kPa: 1000, bar: 100000, psi: 6894.757, atm: 101325, mmHg: 133.322 },
  unitEnergy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3600000, BTU: 1055.06 },
  unitPower: { W: 1, kW: 1000, MW: 1e6, hp: 745.7 },
  unitAngle: { deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 },
  unitFreq: { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9, RPM: 1 / 60 },
};

export function convertExtraUnit(type, value, from, to) {
  const v = Number(value);
  if (type === 'unitFuel') {
    const kmPerL = from === 'km/L' ? v : from === 'MPG (US)' ? v * 0.425144 : from === 'L/100km' ? (v ? 100 / v : 0) : v;
    if (to === 'km/L') return Number(kmPerL.toFixed(4));
    if (to === 'MPG (US)') return Number((kmPerL / 0.425144).toFixed(4));
    return kmPerL ? Number((100 / kmPerL).toFixed(4)) : 0;
  }
  const tbl = EXTRA_UNITS[type];
  if (!tbl || !tbl[from] || !tbl[to]) throw new Error('Invalid unit selection.');
  return Number(((v * tbl[from]) / tbl[to]).toPrecision(10));
}

export function convertNumberBase(valStr = '255', fromBase = 10) {
  const num = parseInt(String(valStr).trim(), Number(fromBase));
  if (Number.isNaN(num)) throw new Error('Invalid number for selected base.');
  return { binary: num.toString(2), octal: num.toString(8), decimal: num.toString(10), hex: num.toString(16).toUpperCase() };
}

export function convertRoman(input = '2026') {
  const raw = String(input).trim().toUpperCase();
  const pairs = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  if (/^\d+$/.test(raw)) {
    let n = Number(raw);
    if (n < 1 || n > 3999) throw new Error('Integer must be between 1 and 3999.');
    let out = '';
    for (const [val, sym] of pairs) { while (n >= val) { out += sym; n -= val; } }
    return { roman: out, integer: Number(raw) };
  }
  const map = { I:1, V:5, X:10, L:50, C:100, D:500, M:1000 };
  let total = 0;
  for (let i = 0; i < raw.length; i++) {
    const cur = map[raw[i]], nxt = map[raw[i + 1]] || 0;
    if (!cur) throw new Error('Invalid Roman numeral character.');
    total += cur < nxt ? -cur : cur;
  }
  return { roman: raw, integer: total };
}

export function convertTimezone(isoOrLocal, targetTz = 'America/New_York') {
  const d = isoOrLocal ? new Date(isoOrLocal) : new Date();
  if (Number.isNaN(d.getTime())) throw new Error('Invalid date/time.');
  return {
    targetTimeZone: targetTz,
    formatted: new Intl.DateTimeFormat('en-US', { timeZone: targetTz, dateStyle: 'full', timeStyle: 'long' }).format(d),
    utc: d.toISOString(),
  };
}

/* ===================== 13. DATA & FILE CONVERTERS ===================== */
export function parseCsvRows(csvText = '', delimiter = ',') {
  const rows = [];
  let row = [], cur = '', inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

export function csvToJson(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) throw new Error('CSV needs a header row and at least one data row.');
  const headers = rows[0].map((h) => h.trim());
  return JSON.stringify(rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? '']))), null, 2);
}

export function jsonToCsv(jsonText) {
  const arr = JSON.parse(jsonText);
  if (!Array.isArray(arr) || !arr.length) throw new Error('JSON must be a non-empty array of objects.');
  const keys = [...new Set(arr.flatMap((o) => Object.keys(o || {})))];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [keys.map(esc).join(','), ...arr.map((o) => keys.map((k) => esc(o?.[k])).join(','))].join('\n');
}

export function jsonToYaml(jsonText) {
  const obj = JSON.parse(jsonText);
  const dump = (val, indent = 0) => {
    const pad = '  '.repeat(indent);
    if (val === null || typeof val !== 'object') return JSON.stringify(val);
    if (Array.isArray(val)) return val.map((v) => `${pad}- ${typeof v === 'object' && v !== null ? '\n' + dump(v, indent + 1) : dump(v, 0)}`).join('\n');
    return Object.entries(val).map(([k, v]) => (typeof v === 'object' && v !== null ? `${pad}${k}:\n${dump(v, indent + 1)}` : `${pad}${k}: ${v}`)).join('\n');
  };
  return dump(obj, 0);
}

export function yamlToJson(yamlText) {
  const lines = yamlText.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  const obj = {};
  for (const line of lines) {
    const m = line.match(/^([\w.-]+)\s*:\s*(.*)$/);
    if (m) {
      const val = m[2].trim();
      obj[m[1]] = val === 'true' ? true : val === 'false' ? false : !Number.isNaN(Number(val)) && val !== '' ? Number(val) : val.replace(/^["']|["']$/g, '');
    }
  }
  return JSON.stringify(obj, null, 2);
}

export function jsonToXml(jsonText, root = 'root') {
  const obj = JSON.parse(jsonText);
  const toXml = (v, tag) => {
    if (Array.isArray(v)) return v.map((item) => toXml(item, tag)).join('');
    if (v && typeof v === 'object') return `<${tag}>${Object.entries(v).map(([k, val]) => toXml(val, k)).join('')}</${tag}>`;
    return `<${tag}>${String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</${tag}>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(obj, root)}`;
}

export function csvToMarkdownTable(csvText) {
  const rows = parseCsvRows(csvText);
  if (!rows.length) throw new Error('Enter CSV rows.');
  const head = `| ${rows[0].join(' | ')} |`;
  const sep = `| ${rows[0].map(() => '---').join(' | ')} |`;
  const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
  return [head, sep, ...body].join('\n');
}

export function jsonToTypeScript(jsonText, name = 'RootObject') {
  const obj = JSON.parse(jsonText);
  const sample = Array.isArray(obj) ? obj[0] || {} : obj;
  const lines = [`export interface ${name} {`];
  for (const [k, v] of Object.entries(sample)) {
    const t = v === null ? 'null' : Array.isArray(v) ? 'unknown[]' : typeof v;
    lines.push(`  ${k}: ${t};`);
  }
  lines.push('}');
  return lines.join('\n');
}

/* ===================== 14. SOCIAL MEDIA ===================== */
export function extractYoutubeThumbnails(url = '') {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
  if (!m) throw new Error('Enter a valid YouTube video or Shorts URL.');
  const id = m[1];
  return {
    videoId: id,
    thumbnails: [
      { label: 'Max Resolution (1280x720)', url: `https://img.youtube.com/vi/${id}/maxresdefault.jpg` },
      { label: 'SD Quality (640x480)', url: `https://img.youtube.com/vi/${id}/sddefault.jpg` },
      { label: 'High Quality (480x360)', url: `https://img.youtube.com/vi/${id}/hqdefault.jpg` },
    ],
  };
}

export function styleBioFonts(text = '') {
  const shift = (str, upperBase, lowerBase) =>
    [...str].map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperBase + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerBase + (code - 97));
      return ch;
    }).join('');
  return {
    Bold: shift(text, 0x1d400, 0x1d41a),
    Italic: shift(text, 0x1d434, 0x1d44e),
    BoldItalic: shift(text, 0x1d468, 0x1d482),
    Monospace: shift(text, 0x1d670, 0x1d68a),
    SansBold: shift(text, 0x1d5d4, 0x1d5ee),
  };
}

export function splitTwitterThread(text = '', maxLen = 270) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const tweets = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxLen) { tweets.push(cur.trim()); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) tweets.push(cur.trim());
  return tweets.map((t, i) => `${i + 1}/${tweets.length} ${t}`);
}

export function buildUtmUrl({ baseUrl = 'https://example.com', source = 'instagram', medium = 'social', campaign = 'launch', term = '' }) {
  const u = new URL(baseUrl);
  if (source) u.searchParams.set('utm_source', source);
  if (medium) u.searchParams.set('utm_medium', medium);
  if (campaign) u.searchParams.set('utm_campaign', campaign);
  if (term) u.searchParams.set('utm_term', term);
  return u.toString();
}

/* ===================== 15. FINANCE & BUSINESS ===================== */
export function calcCagrRoi({ initial = 10000, finalVal = 18000, years = 3 }) {
  const i = Number(initial), f = Number(finalVal), y = Math.max(0.01, Number(years));
  if (i <= 0) throw new Error('Initial value must be positive.');
  const roi = ((f - i) / i) * 100;
  const cagr = (Math.pow(f / i, 1 / y) - 1) * 100;
  return { netProfit: Number((f - i).toFixed(2)), totalROI: `${roi.toFixed(2)}%`, CAGR: `${cagr.toFixed(2)}%` };
}

export function calcSalaryInHand({ annualCtc = 1200000, pfPct = 12, taxPct = 10 }) {
  const ctc = Number(annualCtc);
  const annualPf = (ctc * 0.4) * (Number(pfPct) / 100);
  const annualTax = ctc * (Number(taxPct) / 100);
  const netAnnual = Math.max(0, ctc - annualPf - annualTax);
  return { monthlyGross: Math.round(ctc / 12), monthlyPF: Math.round(annualPf / 12), estimatedMonthlyTax: Math.round(annualTax / 12), estimatedMonthlyInHand: Math.round(netAnnual / 12) };
}

export function calcBreakEven({ fixedCosts = 50000, pricePerUnit = 500, variableCost = 200 }) {
  const contrib = Number(pricePerUnit) - Number(variableCost);
  if (contrib <= 0) throw new Error('Selling price must exceed variable cost per unit.');
  const units = Math.ceil(Number(fixedCosts) / contrib);
  return { breakEvenUnits: units, breakEvenRevenue: units * Number(pricePerUnit), contributionMargin: contrib };
}

/* ===================== 16. HEALTH & FITNESS ===================== */
export function calcMacros({ calories = 2200, goal = 'balanced' }) {
  const cal = Number(calories);
  const split = goal === 'cut' ? [0.4, 0.35, 0.25] : goal === 'bulk' ? [0.3, 0.45, 0.25] : [0.3, 0.4, 0.3];
  return { proteinGrams: Math.round((cal * split[0]) / 4), carbsGrams: Math.round((cal * split[1]) / 4), fatGrams: Math.round((cal * split[2]) / 9) };
}

export function calcBodyFatNavy({ gender = 'male', waistCm = 85, neckCm = 38, heightCm = 175, hipCm = 95 }) {
  const w = Number(waistCm), n = Number(neckCm), h = Number(heightCm), hip = Number(hipCm);
  const bf = gender === 'male'
    ? 495 / (1.0324 - 0.19077 * Math.log10(Math.max(1, w - n)) + 0.15456 * Math.log10(h)) - 450
    : 495 / (1.29579 - 0.35004 * Math.log10(Math.max(1, w + hip - n)) + 0.221 * Math.log10(h)) - 450;
  return { bodyFatPct: `${Math.max(2, bf).toFixed(1)}%` };
}

/* ===================== 17. PRODUCTIVITY ===================== */
export function explainCron(expr = '0 9 * * 1-5') {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error('Standard cron requires exactly 5 fields: min hour dom month dow.');
  const [min, hr, dom, mon, dow] = parts;
  return {
    expression: expr.trim(),
    minute: min === '*' ? 'Every minute' : `At minute ${min}`,
    hour: hr === '*' ? 'Every hour' : `At hour ${hr}`,
    dayOfMonth: dom === '*' ? 'Every day of month' : `On day ${dom}`,
    month: mon === '*' ? 'Every month' : `In month ${mon}`,
    dayOfWeek: dow === '*' ? 'Every day of week' : `On weekday(s) ${dow}`,
  };
}

export function countWorkingDays(startStr, endStr) {
  const s = new Date(startStr), e = new Date(endStr);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) throw new Error('Enter valid dates.');
  let cur = new Date(Math.min(s, e)), end = new Date(Math.max(s, e));
  let work = 0, weekend = 0;
  while (cur <= end) {
    const d = cur.getDay();
    if (d === 0 || d === 6) weekend++; else work++;
    cur.setDate(cur.getDate() + 1);
  }
  return { workingDays: work, weekendDays: weekend, totalDays: work + weekend };
}

/* ===================== 18. MATH & STATISTICS ===================== */
export function calcStatistics(numsText = '10, 20, 20, 30, 40') {
  const nums = numsText.split(/[\s,;]+/).map(Number).filter((n) => !Number.isNaN(n));
  if (!nums.length) throw new Error('Enter comma- or space-separated numbers.');
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / nums.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const variance = nums.reduce((a, x) => a + (x - mean) ** 2, 0) / nums.length;
  return { count: nums.length, sum: Number(sum.toFixed(4)), mean: Number(mean.toFixed(4)), median, min: sorted[0], max: sorted[sorted.length - 1], stdDev: Number(Math.sqrt(variance).toFixed(4)), variance: Number(variance.toFixed(4)) };
}

export function primeFactorize(nInput) {
  let n = Math.floor(Math.abs(Number(nInput)));
  if (n < 2) return { number: n, isPrime: false, factors: [] };
  const factors = [];
  let d = 2, temp = n;
  while (d * d <= temp) { while (temp % d === 0) { factors.push(d); temp /= d; } d++; }
  if (temp > 1) factors.push(temp);
  return { number: n, isPrime: factors.length === 1, factors: factors.join(' × ') };
}

export function solveQuadratic(a, b, c) {
  const A = Number(a), B = Number(b), C = Number(c);
  if (A === 0) throw new Error('Coefficient a cannot be 0.');
  const disc = B * B - 4 * A * C;
  if (disc >= 0) {
    const r1 = (-B + Math.sqrt(disc)) / (2 * A), r2 = (-B - Math.sqrt(disc)) / (2 * A);
    return { discriminant: disc, roots: `x1 = ${r1.toFixed(4)}, x2 = ${r2.toFixed(4)}` };
  }
  const real = (-B / (2 * A)).toFixed(4), imag = (Math.sqrt(-disc) / (2 * A)).toFixed(4);
  return { discriminant: disc, roots: `x1 = ${real} + ${imag}i, x2 = ${real} - ${imag}i` };
}

export function calcLinearRegression(pairsText = '1,2\n2,4\n3,5\n4,8') {
  const pts = pairsText.trim().split(/\r?\n/).map((l) => l.split(/[\s,]+/).map(Number)).filter((p) => p.length >= 2 && !Number.isNaN(p[0]) && !Number.isNaN(p[1]));
  if (pts.length < 2) throw new Error('Enter at least 2 X,Y pairs (one per line).');
  const n = pts.length;
  const sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
  const sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0);
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const b = (sy - m * sx) / n;
  const my = sy / n;
  const ssTot = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0);
  const ssRes = pts.reduce((a, p) => a + (p[1] - (m * p[0] + b)) ** 2, 0);
  return { equation: `y = ${m.toFixed(4)}x + ${b.toFixed(4)}`, slope: Number(m.toFixed(4)), intercept: Number(b.toFixed(4)), rSquared: ssTot ? Number((1 - ssRes / ssTot).toFixed(4)) : 1 };
}

/* ===================== 19. NETWORK & WEB ===================== */
export function calcIpv4Subnet(cidr = '192.168.1.0/24') {
  const m = cidr.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/);
  if (!m) throw new Error('Enter valid IPv4 CIDR notation (e.g. 192.168.1.0/24).');
  const octets = m.slice(1, 5).map(Number), prefix = Number(m[5]);
  if (octets.some((o) => o > 255) || prefix > 32) throw new Error('Invalid IPv4 octet or prefix length.');
  const ip = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const net = (ip & mask) >>> 0;
  const bcast = (net | (~mask >>> 0)) >>> 0;
  const fmt = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
  const usable = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.pow(2, 32 - prefix) - 2;
  return { network: fmt(net), broadcast: fmt(bcast), subnetMask: fmt(mask), firstHost: fmt(prefix >= 31 ? net : (net + 1) >>> 0), lastHost: fmt(prefix >= 31 ? bcast : (bcast - 1) >>> 0), usableHosts: usable };
}

/* ===================== 20. AI & PROMPT UTILITIES ===================== */
export function estimateLlmTokens(text = '') {
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estTokens = Math.ceil(chars / 4);
  return {
    characters: chars,
    words,
    estimatedTokens: estTokens,
    geminiFlashInputCostUSD: `$${((estTokens / 1e6) * 0.1).toFixed(6)}`,
    gpt4oInputCostUSD: `$${((estTokens / 1e6) * 2.5).toFixed(6)}`,
    claudeSonnetInputCostUSD: `$${((estTokens / 1e6) * 3.0).toFixed(6)}`,
  };
}

export function chunkTextForRag(text = '', chunkSize = 500, overlap = 50) {
  const size = Math.max(50, Number(chunkSize) || 500);
  const ov = Math.max(0, Math.min(size - 10, Number(overlap) || 50));
  const chunks = [];
  for (let i = 0; i < text.length; i += size - ov) {
    chunks.push(text.slice(i, i + size));
    if (i + size >= text.length) break;
  }
  return chunks;
}

/* ===================== 21. STUDENT & WRITING ===================== */
export function calcAttendance({ attended = 42, total = 60, targetPct = 75 }) {
  const a = Number(attended), t = Number(total), tgt = Number(targetPct);
  if (t <= 0 || a < 0 || a > t) throw new Error('Enter valid attended and total classes.');
  const current = (a / t) * 100;
  if (current >= tgt) {
    const canBunk = Math.floor((a * 100) / tgt - t);
    return { currentAttendance: `${current.toFixed(2)}%`, status: 'Safe (On Track)', classesYouCanMiss: Math.max(0, canBunk) };
  }
  const need = Math.ceil((tgt * t - 100 * a) / (100 - tgt));
  return { currentAttendance: `${current.toFixed(2)}%`, status: `Short of ${tgt}%`, consecutiveClassesNeeded: Math.max(1, need) };
}

export const PERIODIC_ELEMENTS = [
  [1,'H','Hydrogen',1.008],[2,'He','Helium',4.0026],[3,'Li','Lithium',6.94],[4,'Be','Beryllium',9.0122],[5,'B','Boron',10.81],[6,'C','Carbon',12.011],[7,'N','Nitrogen',14.007],[8,'O','Oxygen',15.999],[9,'F','Fluorine',18.998],[10,'Ne','Neon',20.18],
  [11,'Na','Sodium',22.99],[12,'Mg','Magnesium',24.305],[13,'Al','Aluminum',26.982],[14,'Si','Silicon',28.085],[15,'P','Phosphorus',30.974],[16,'S','Sulfur',32.06],[17,'Cl','Chlorine',35.45],[18,'Ar','Argon',39.948],[19,'K','Potassium',39.098],[20,'Ca','Calcium',40.078],
  [26,'Fe','Iron',55.845],[29,'Cu','Copper',63.546],[30,'Zn','Zinc',65.38],[47,'Ag','Silver',107.87],[50,'Sn','Tin',118.71],[53,'I','Iodine',126.9],[78,'Pt','Platinum',195.08],[79,'Au','Gold',196.97],[80,'Hg','Mercury',200.59],[82,'Pb','Lead',207.2],[92,'U','Uranium',238.03]
];
