const MORSE_MAP = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.',
  '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.',
  '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.',
  '@': '.--.-.', ' ': '/',
};
const REVERSE_MORSE = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

const LOREM_WORDS = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ' +
  'ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure ' +
  'dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat ' +
  'non proident sunt in culpa qui officia deserunt mollit anim id est laborum'
).split(' ');

export function analyzeTextStats(text = '') {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const charsWithSpaces = text.length;
  const charsWithoutSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean)
    : [];
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean)
    : [];
  const lines = text ? text.split(/\r?\n/) : [];
  const readingTimeMin = Math.max(1, Math.ceil(words.length / 200));
  const avgWordLen = words.length
    ? Number((words.reduce((a, w) => a + w.replace(/[^a-zA-Z0-9]/g, '').length, 0) / words.length).toFixed(2))
    : 0;
  const avgSentenceLen = sentences.length
    ? Number((words.length / sentences.length).toFixed(1))
    : 0;
  return {
    words: words.length,
    charsWithSpaces,
    charsWithoutSpaces,
    sentences: sentences.length,
    paragraphs: paragraphs.length,
    lines: lines.length,
    readingTimeMin: words.length ? readingTimeMin : 0,
    avgWordLen,
    avgSentenceLen,
  };
}

export function convertCase(text = '', mode = 'title') {
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'sentence':
      return text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case 'camel':
      return text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[A-Z]/, (c) => c.toLowerCase());
    case 'snake':
      return text
        .trim()
        .replace(/([a-z])([A-Z])/g, '$1_$2')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .toLowerCase();
    case 'kebab':
      return text
        .trim()
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
    case 'toggle':
      return [...text].map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase())).join('');
    case 'title':
    default: {
      const small = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'per', 'the', 'to', 'via']);
      return text
        .toLowerCase()
        .split(/(\s+)/)
        .map((tok, i, arr) => {
          if (/^\s+$/.test(tok)) return tok;
          if (i !== 0 && i !== arr.length - 1 && small.has(tok)) return tok;
          return tok.charAt(0).toUpperCase() + tok.slice(1);
        })
        .join('');
    }
  }
}

export function reverseText(text = '', mode = 'chars') {
  if (mode === 'words') return text.split(/(\s+)/).reverse().join('');
  if (mode === 'lines') return text.split(/\r?\n/).reverse().join('\n');
  return [...text].reverse().join('');
}

export function removeExtraSpaces(text = '', trimLines = true, collapseNewlines = true) {
  let out = text.replace(/[ \t]+/g, ' ');
  if (trimLines) out = out.split(/\r?\n/).map((l) => l.trim()).join('\n');
  if (collapseNewlines) out = out.replace(/\n{3,}/g, '\n\n');
  return out.trim();
}

export function removeDuplicateLines(text = '', caseSensitive = true) {
  const seen = new Set();
  const lines = text.split(/\r?\n/);
  const kept = [];
  for (const line of lines) {
    const key = caseSensitive ? line : line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      kept.push(line);
    }
  }
  return { output: kept.join('\n'), removedCount: lines.length - kept.length };
}

export function sortLines(text = '', order = 'asc', ignoreCase = true) {
  const lines = text.split(/\r?\n/);
  if (order === 'length') {
    return [...lines].sort((a, b) => a.length - b.length).join('\n');
  }
  if (order === 'reverse') {
    return [...lines].reverse().join('\n');
  }
  return [...lines]
    .sort((a, b) => {
      const A = ignoreCase ? a.toLowerCase() : a;
      const B = ignoreCase ? b.toLowerCase() : b;
      return order === 'desc' ? B.localeCompare(A) : A.localeCompare(B);
    })
    .join('\n');
}

export function textToSlug(text = '', separator = '-') {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(new RegExp(`^[${separator}]+|[${separator}]+$`, 'g'), '');
}

export function slugToText(slug = '') {
  return convertCase(slug.replace(/[-_]+/g, ' ').trim(), 'title');
}

export function diffTextLines(leftText = '', rightText = '') {
  const a = leftText.split(/\r?\n/);
  const b = rightText.split(/\r?\n/);
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const result = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'same', text: a[i], leftLine: i + 1, rightLine: j + 1 });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', text: a[i], leftLine: i + 1, rightLine: null });
      i++;
    } else {
      result.push({ type: 'added', text: b[j], leftLine: null, rightLine: j + 1 });
      j++;
    }
  }
  while (i < m) { result.push({ type: 'removed', text: a[i], leftLine: i + 1, rightLine: null }); i++; }
  while (j < n) { result.push({ type: 'added', text: b[j], leftLine: null, rightLine: j + 1 }); j++; }
  return result;
}

export function repeatText(text = '', count = 3, separator = '\n') {
  const n = Math.max(1, Math.min(10000, Number(count) || 1));
  const sep = separator === '\\n' ? '\n' : separator;
  return Array.from({ length: n }, () => text).join(sep);
}

export function findAndReplace(text = '', find = '', replaceWith = '', { useRegex = false, caseSensitive = false } = {}) {
  if (!find) return { output: text, replacements: 0 };
  const flags = caseSensitive ? 'g' : 'gi';
  const pattern = useRegex ? new RegExp(find, flags) : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
  let count = 0;
  const output = text.replace(pattern, (...args) => {
    count++;
    return useRegex ? args[0].replace(new RegExp(find, caseSensitive ? '' : 'i'), replaceWith) : replaceWith;
  });
  return { output, replacements: count };
}

export function generateLoremIpsum(count = 3, unit = 'paragraphs') {
  const n = Math.max(1, Math.min(100, Number(count) || 3));
  const makeSentence = (seed) => {
    const len = 10 + (seed % 9);
    const words = [];
    for (let i = 0; i < len; i++) words.push(LOREM_WORDS[(seed * 7 + i * 3) % LOREM_WORDS.length]);
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
    return words.join(' ') + '.';
  };
  if (unit === 'words') {
    return Array.from({ length: n }, (_, i) => LOREM_WORDS[i % LOREM_WORDS.length]).join(' ');
  }
  if (unit === 'sentences') {
    return Array.from({ length: n }, (_, i) => makeSentence(i)).join(' ');
  }
  return Array.from({ length: n }, (_, p) =>
    Array.from({ length: 4 }, (_, s) => makeSentence(p * 4 + s)).join(' ')
  ).join('\n\n');
}

export function generateRandomText(length = 32, mode = 'alphanumeric') {
  const n = Math.max(1, Math.min(5000, Number(length) || 32));
  if (mode === 'words') {
    return Array.from({ length: n }, () => LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)]).join(' ');
  }
  const charset = mode === 'letters'
    ? 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
    : mode === 'hex'
    ? '0123456789abcdef'
    : 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < n; i++) out += charset[Math.floor(Math.random() * charset.length)];
  return out;
}

export function textToBinary(text = '') {
  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' ');
}

export function binaryToText(binary = '') {
  const tokens = binary.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return '';
  if (tokens.some((t) => !/^[01]{1,8}$/.test(t))) {
    throw new Error('Invalid binary input: use space-separated 8-bit sequences of 0s and 1s.');
  }
  const bytes = new Uint8Array(tokens.map((t) => parseInt(t, 2)));
  return new TextDecoder().decode(bytes);
}

export function textToMorse(text = '') {
  return [...text.toUpperCase()]
    .map((ch) => MORSE_MAP[ch] ?? '')
    .filter(Boolean)
    .join(' ');
}

export function morseToText(morse = '') {
  return morse
    .trim()
    .split(/\s+/)
    .map((code) => (code === '/' ? ' ' : REVERSE_MORSE[code] ?? '?'))
    .join('');
}

export function markdownToHtml(md = '') {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;
  let inUl = false;
  let inOl = false;

  const inline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  const closeLists = () => {
    if (inUl) { out.push('</ul>'); inUl = false; }
    if (inOl) { out.push('</ol>'); inOl = false; }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeLists();
      if (!inCode) { out.push('<pre><code>'); inCode = true; }
      else { out.push('</code></pre>'); inCode = false; }
      continue;
    }
    if (inCode) { out.push(esc(line)); continue; }
    if (!line.trim()) { closeLists(); continue; }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { closeLists(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    const bq = line.match(/^>\s?(.*)$/);
    if (bq) { closeLists(); out.push(`<blockquote>${inline(bq[1])}</blockquote>`); continue; }
    const ul = line.match(/^[-*]\s+(.*)$/);
    if (ul) {
      if (inOl) { out.push('</ol>'); inOl = false; }
      if (!inUl) { out.push('<ul>'); inUl = true; }
      out.push(`<li>${inline(ul[1])}</li>`);
      continue;
    }
    const ol = line.match(/^\d+\.\s+(.*)$/);
    if (ol) {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (!inOl) { out.push('<ol>'); inOl = true; }
      out.push(`<li>${inline(ol[1])}</li>`);
      continue;
    }
    closeLists();
    out.push(`<p>${inline(line)}</p>`);
  }
  closeLists();
  if (inCode) out.push('</code></pre>');
  return out.join('\n');
}
