import React, { useState, useEffect, useRef } from 'react';
import { Copy, RotateCcw, Download, Play, Pause, RefreshCw } from 'lucide-react';
import QRCode from 'qrcode';
import * as ext from '../../services/extendedEngine';
import * as textEngine from '../../services/textEngine';

export default function ExtendedToolUI({ tool }) {
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [numA, setNumA] = useState('100');
  const [numB, setNumB] = useState('20');
  const [numC, setNumC] = useState('5');
  const [selA, setSelA] = useState('');
  const [selB, setSelB] = useState('');
  const [colorA, setColorA] = useState('#2563eb');
  const [colorB, setColorB] = useState('#0f172a');
  const [file, setFile] = useState(null);
  const [output, setOutput] = useState('');
  const [structured, setStructured] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [svgPreview, setSvgPreview] = useState('');
  const [liveCss, setLiveCss] = useState(null);
  const [thumbs, setThumbs] = useState([]);
  const [error, setError] = useState('');

  // Interactive timer & typing state
  const [timerSec, setTimerSec] = useState(1500);
  const [timerRunning, setTimerRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const [typingSample] = useState('The quick brown fox jumps over the lazy dog while building fast browser utilities with Toolify.');
  const [typingStart, setTypingStart] = useState(null);
  const [nowClock, setNowClock] = useState(new Date());
  const timerRef = useRef(null);

  useEffect(() => {
    setOutput(''); setStructured(null); setQrDataUrl(''); setSvgPreview(''); setLiveCss(null); setThumbs([]); setError('');
    setTimerRunning(false); setLaps([]); setTypingStart(null);
    if (tool.action === 'pomodoro') setTimerSec(1500);
    if (tool.action === 'countdown') setTimerSec(300);
    if (tool.action === 'stopwatch') setTimerSec(0);
  }, [tool.slug, tool.action]);

  useEffect(() => {
    if (!timerRunning) { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(() => {
      setTimerSec((prev) => {
        if (tool.action === 'stopwatch') return prev + 1;
        if (prev <= 1) { setTimerRunning(false); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerRunning, tool.action]);

  useEffect(() => {
    if (tool.action !== 'worldClock') return;
    const id = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(id);
  }, [tool.action]);

  const run = async () => {
    setError(''); setOutput(''); setStructured(null); setQrDataUrl(''); setSvgPreview(''); setLiveCss(null); setThumbs([]);
    try {
      const a = tool.action;
      // 9. Security
      if (a === 'pwdStrength') setStructured(ext.analyzePasswordStrength(textA));
      else if (a === 'aesEncrypt') setOutput(await ext.aesEncryptText(textA, textB));
      else if (a === 'aesDecrypt') setOutput(await ext.aesDecryptText(textA, textB));
      else if (a === 'hmacGen') setOutput(await ext.generateHmacSha256(textA, textB));
      else if (a === 'pbkdf2') setOutput(await ext.derivePbkdf2Hex(textA, textB || 'toolify-salt', Number(numA) || 100000));
      else if (a === 'totp') setStructured(await ext.generateTotpCode(textA || 'JBSWY3DPEHPK3PXP'));
      else if (a === 'pinGen') setOutput(ext.generateSecurePin(Number(numA) || 6, Number(numB) || 5));
      else if (a === 'passphrase') setOutput(ext.generatePassphrase(Number(numA) || 5, textB || '-'));
      else if (a === 'piiRedact') setStructured(ext.redactPiiText(textA));
      else if (a === 'fileChecksum') {
        if (!file) throw new Error('Select a file to compute its SHA-256 checksum.');
        const buf = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        const hex = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
        setStructured({ fileName: file.name, sizeBytes: file.size, sha256: hex, matchesExpected: textA.trim() ? hex.toLowerCase() === textA.trim().toLowerCase() : 'No expected hash provided' });
      }
      // 10. Design
      else if (a === 'paletteGen') {
        const colors = ext.generateColorPalette(colorA, selA || 'triadic');
        setStructured({ base: colorA, palette: colors });
      } else if (a === 'twShades') setStructured(ext.generateTailwindShades(colorA));
      else if (a === 'wcagContrast') setStructured(ext.checkWcagContrast(colorA, colorB));
      else if (a === 'cssGradient') {
        const css = `background: linear-gradient(${Number(numA) || 135}deg, ${colorA}, ${colorB});`;
        setOutput(css); setLiveCss({ background: `linear-gradient(${Number(numA) || 135}deg, ${colorA}, ${colorB})` });
      } else if (a === 'cssShadow') {
        const val = `${numA || 0}px ${numB || 10}px ${numC || 25}px rgba(15, 23, 42, 0.2)`;
        setOutput(`box-shadow: ${val};`); setLiveCss({ boxShadow: val, background: '#ffffff' });
      } else if (a === 'cssGlass') {
        const blur = Number(numA) || 12;
        setOutput(`background: rgba(255, 255, 255, 0.25);\nbackdrop-filter: blur(${blur}px);\nborder: 1px solid rgba(255, 255, 255, 0.35);\nborder-radius: 16px;`);
        setLiveCss({ background: 'rgba(37, 99, 235, 0.14)', backdropFilter: `blur(${blur}px)`, border: '1px solid rgba(37,99,235,0.3)' });
      } else if (a === 'cssRadius') {
        const r = `${numA || 16}px ${numB || 16}px ${numC || 16}px ${numA || 16}px`;
        setOutput(`border-radius: ${r};`); setLiveCss({ borderRadius: r, background: colorA });
      } else if (a === 'randomColor') {
        const hex = '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0').toUpperCase();
        setColorA(hex); setStructured({ hex }); setLiveCss({ background: hex });
      } else if (a === 'cssClamp') setOutput(`font-size: ${ext.calcCssClamp({ minPx: Number(numA) || 16, maxPx: Number(numB) || 36 })};`);
      else if (a === 'svgPattern') {
        const css = `background-color: #f8fafc;\nbackground-image: radial-gradient(${colorA} 1.2px, transparent 1.2px);\nbackground-size: ${Number(numA) || 20}px ${Number(numA) || 20}px;`;
        setOutput(css); setLiveCss({ backgroundColor: '#f8fafc', backgroundImage: `radial-gradient(${colorA} 1.2px, transparent 1.2px)`, backgroundSize: `${Number(numA) || 20}px ${Number(numA) || 20}px` });
      }
      // 11. QR & Barcode
      else if (['qrText','qrWifi','qrVcard','qrEmail','qrWhatsapp','qrUpi','qrEvent','qrSms'].includes(a)) {
        const payload = ext.buildQrPayload(a, { text: textA, ssid: textA, password: textB, name: textA, phone: textB, email: textA, upiId: textA, amount: numA, message: textB, title: textA });
        const url = await QRCode.toDataURL(payload, { width: 320, margin: 2, color: { dark: colorB, light: '#ffffff' } });
        setQrDataUrl(url); setOutput(payload);
      } else if (a === 'barcode128') setSvgPreview(ext.renderCode39Svg(textA || 'TOOLIFY-2026'));
      else if (a === 'ean13') {
        const res = ext.computeEan13CheckDigit(textA || '890105800029');
        setStructured(res); setSvgPreview(ext.renderCode39Svg(res.code));
      }
      // 12. Units
      else if (['unitData','unitPressure','unitEnergy','unitPower','unitAngle','unitFreq','unitFuel'].includes(a)) {
        const defaults = { unitData: ['GB','MB'], unitPressure: ['bar','psi'], unitEnergy: ['kWh','kJ'], unitPower: ['kW','hp'], unitAngle: ['deg','rad'], unitFreq: ['MHz','kHz'], unitFuel: ['km/L','MPG (US)'] };
        const [f, t] = [selA || defaults[a][0], selB || defaults[a][1]];
        setStructured({ input: `${numA} ${f}`, converted: `${ext.convertExtraUnit(a, numA, f, t)} ${t}` });
      } else if (a === 'baseConvert') setStructured(ext.convertNumberBase(textA || '255', Number(selA) || 10));
      else if (a === 'romanConvert') setStructured(ext.convertRoman(textA || '2026'));
      else if (a === 'tzConvert') setStructured(ext.convertTimezone(textA, selA || 'America/New_York'));
      // 13. Data Converters
      else if (a === 'csvToJson') setOutput(ext.csvToJson(textA));
      else if (a === 'jsonToCsv') setOutput(ext.jsonToCsv(textA));
      else if (a === 'jsonToYaml') setOutput(ext.jsonToYaml(textA));
      else if (a === 'yamlToJson') setOutput(ext.yamlToJson(textA));
      else if (a === 'jsonToXml') setOutput(ext.jsonToXml(textA));
      else if (a === 'xmlToJson') {
        const doc = new DOMParser().parseFromString(textA, 'application/xml');
        if (doc.querySelector('parsererror')) throw new Error('Invalid XML input.');
        const walk = (node) => {
          const kids = [...node.children];
          if (!kids.length) return node.textContent;
          const obj = {};
          kids.forEach((k) => { obj[k.tagName] = walk(k); });
          return obj;
        };
        setOutput(JSON.stringify({ [doc.documentElement.tagName]: walk(doc.documentElement) }, null, 2));
      } else if (a === 'csvToMd') setOutput(ext.csvToMarkdownTable(textA));
      else if (a === 'jsonToTs') setOutput(ext.jsonToTypeScript(textA));
      else if (a === 'tsvToCsv') setOutput(ext.parseCsvRows(textA, '\t').map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n'));
      else if (a === 'csvColumn') {
        const rows = ext.parseCsvRows(textA);
        const colIdx = Math.max(0, Number(numA) || 0);
        setOutput(rows.map((r) => r[colIdx] ?? '').join('\n'));
      }
      // 14. Social Media
      else if (a === 'ytThumb') { const res = ext.extractYoutubeThumbnails(textA); setThumbs(res.thumbnails); setStructured({ videoId: res.videoId }); }
      else if (a === 'bioFonts') setStructured(ext.styleBioFonts(textA || 'Toolify Creator'));
      else if (a === 'threadSplit') setOutput(ext.splitTwitterThread(textA).join('\n\n---\n\n'));
      else if (a === 'hashtagTool') {
        const tags = [...new Set((textA.match(/[a-zA-Z0-9_]+/g) || []).map((w) => '#' + w.toLowerCase()))];
        setOutput(tags.join(' ')); setStructured({ count: tags.length });
      } else if (a === 'utmBuilder') setOutput(ext.buildUtmUrl({ baseUrl: textA || 'https://toolify-six-alpha.vercel.app', source: textB || 'instagram', medium: selA || 'social', campaign: selB || 'launch' }));
      else if (a === 'engagementRate') {
        const rate = ((Number(numA) + Number(numB)) / Math.max(1, Number(numC))) * 100;
        setStructured({ engagementRate: `${rate.toFixed(2)}%` });
      } else if (a === 'ytChapters') {
        const lines = textA.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        setOutput(lines.map((l, i) => (/^\d{1,2}:\d{2}/.test(l) ? l : `0${i}:00 ${l}`)).join('\n'));
      } else if (a === 'socialLimits') {
        const len = textA.length;
        setStructured({ chars: len, X_Twitter_280: `${280 - len} left`, Instagram_2200: `${2200 - len} left`, LinkedIn_3000: `${3000 - len} left`, YouTubeTitle_100: `${100 - len} left` });
      } else if (a === 'linkInBio') {
        setOutput(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${textA || 'My Links'}</title><style>body{font-family:Inter,sans-serif;max-width:440px;margin:48px auto;padding:16px;text-align:center}a{display:block;margin:12px 0;padding:14px;background:#2563eb;color:#fff;border-radius:10px;text-decoration:none;font-weight:600}</style></head><body><h1>${textA || 'My Links'}</h1><a href="${textB || 'https://toolify-six-alpha.vercel.app'}">Primary Link</a></body></html>`);
      } else if (a === 'handleFormat') {
        const clean = textA.toLowerCase().replace(/[^a-z0-9]/g, '');
        setStructured({ handle: `@${clean}`, underscore: `@${textA.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, dot: `@${textA.toLowerCase().replace(/[^a-z0-9]+/g, '.')}` });
      }
      // 15. Finance
      else if (a === 'invoiceGen') {
        const subtotal = Number(numA) * Number(numB);
        const tax = subtotal * (Number(numC) / 100);
        setOutput(`INVOICE\nClient: ${textA || 'Client Name'}\nItem: ${textB || 'Consulting Services'}\nQty: ${numA} × Rate: ${numB} = ${subtotal.toFixed(2)}\nTax (${numC}%): ${tax.toFixed(2)}\nTOTAL DUE: ${(subtotal + tax).toFixed(2)}`);
      } else if (a === 'salaryEst') setStructured(ext.calcSalaryInHand({ annualCtc: numA, pfPct: numB, taxPct: numC }));
      else if (a === 'freelanceRate') {
        const annual = Number(numA) || 60000, hrs = Math.max(1, (Number(numB) || 30) * 48);
        setStructured({ targetHourlyRate: Number((annual / hrs).toFixed(2)), dailyRate8h: Number(((annual / hrs) * 8).toFixed(2)) });
      } else if (a === 'breakEven') setStructured(ext.calcBreakEven({ fixedCosts: numA, pricePerUnit: numB, variableCost: numC }));
      else if (a === 'cagrRoi') setStructured(ext.calcCagrRoi({ initial: numA, finalVal: numB, years: numC }));
      else if (a === 'gatewayFee') {
        const amt = Number(numA), pct = Number(numB) || 2.9, fixed = Number(numC) || 0.3;
        const fee = amt * (pct / 100) + fixed;
        setStructured({ grossAmount: amt, gatewayFee: Number(fee.toFixed(2)), netPayout: Number((amt - fee).toFixed(2)), askCustomerToPay: Number(((amt + fixed) / (1 - pct / 100)).toFixed(2)) });
      } else if (a === 'markupMargin') {
        const cost = Number(numA), sell = Number(numB);
        const profit = sell - cost;
        setStructured({ profit, marginPct: `${((profit / Math.max(1e-6, sell)) * 100).toFixed(2)}%`, markupPct: `${((profit / Math.max(1e-6, cost)) * 100).toFixed(2)}%` });
      } else if (a === 'tipSplit') {
        const bill = Number(numA), tip = bill * (Number(numB) / 100), people = Math.max(1, Number(numC));
        setStructured({ tipAmount: Number(tip.toFixed(2)), totalBill: Number((bill + tip).toFixed(2)), perPerson: Number(((bill + tip) / people).toFixed(2)) });
      } else if (a === 'runway') {
        const cash = Number(numA), burn = Number(numB), rev = Number(numC);
        const netBurn = burn - rev;
        setStructured({ monthlyNetBurn: netBurn, runwayMonths: netBurn <= 0 ? 'Cash-flow positive (Infinite)' : Number((cash / netBurn).toFixed(1)) });
      } else if (a === 'vatCalc') {
        const amt = Number(numA), rate = Number(numB);
        const vat = amt * (rate / 100);
        setStructured({ netAmount: amt, vatAmount: Number(vat.toFixed(2)), grossTotal: Number((amt + vat).toFixed(2)) });
      }
      // 16. Health
      else if (a === 'idealWeight') {
        const hIn = (Number(numA) || 175) / 2.54;
        const devineM = 50 + 2.3 * Math.max(0, hIn - 60);
        const devineF = 45.5 + 2.3 * Math.max(0, hIn - 60);
        setStructured({ maleIdealKg: Number(devineM.toFixed(1)), femaleIdealKg: Number(devineF.toFixed(1)) });
      } else if (a === 'bodyFat') setStructured(ext.calcBodyFatNavy({ waistCm: numA, neckCm: numB, heightCm: numC }));
      else if (a === 'waterIntake') {
        const liters = (Number(numA) || 70) * 0.033 + (Number(numB) || 30) * 0.012;
        setStructured({ dailyLiters: Number(liters.toFixed(2)), glasses250ml: Math.ceil(liters * 4) });
      } else if (a === 'macros') setStructured(ext.calcMacros({ calories: numA, goal: selA || 'balanced' }));
      else if (a === 'runPace') {
        const distKm = Math.max(0.1, Number(numA) || 5), mins = Number(numB) || 25;
        const pace = mins / distKm;
        setStructured({ minPerKm: pace.toFixed(2), minPerMile: (pace * 1.60934).toFixed(2), est10K_min: (pace * 10).toFixed(1) });
      } else if (a === 'hrZones') {
        const maxHr = 220 - (Number(numA) || 25);
        setStructured({ maxHR: maxHr, Zone2_FatBurn: `${Math.round(maxHr * 0.6)}–${Math.round(maxHr * 0.7)} bpm`, Zone3_Aerobic: `${Math.round(maxHr * 0.7)}–${Math.round(maxHr * 0.8)} bpm`, Zone4_Threshold: `${Math.round(maxHr * 0.8)}–${Math.round(maxHr * 0.9)} bpm` });
      } else if (a === 'dueDate') {
        const lmp = new Date(textA || '2026-06-01');
        const due = new Date(lmp.getTime() + 280 * 86400000);
        setStructured({ estimatedDueDate: due.toISOString().slice(0, 10) });
      } else if (a === 'sleepCycle') {
        const [h, m] = (textA || '07:00').split(':').map(Number);
        const wakeMin = (h || 7) * 60 + (m || 0);
        const fmt = (mins) => { const t = ((mins % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
        setStructured({ cycles6_9h: fmt(wakeMin - 555), cycles5_7h30m: fmt(wakeMin - 465), cycles4_6h: fmt(wakeMin - 375) });
      } else if (a === 'leanMass') {
        const w = Number(numA) || 70, h = Number(numB) || 175;
        setStructured({ boerMaleKg: Number((0.407 * w + 0.267 * h - 19.2).toFixed(1)), boerFemaleKg: Number((0.252 * w + 0.473 * h - 48.3).toFixed(1)) });
      } else if (a === 'oneRepMax') {
        const w = Number(numA) || 80, r = Math.max(1, Number(numB) || 5);
        setStructured({ epley1RM: Number((w * (1 + r / 30)).toFixed(1)), brzycki1RM: Number((w * (36 / Math.max(1, 37 - r))).toFixed(1)) });
      }
      // 17. Productivity
      else if (a === 'workDays') setStructured(ext.countWorkingDays(textA || '2026-01-01', textB || '2026-01-31'));
      else if (a === 'cronExplain') setStructured(ext.explainCron(textA || '0 9 * * 1-5'));
      else if (a === 'speakTime') {
        const words = textA.trim() ? textA.trim().split(/\s+/).length : 0;
        setStructured({ words, slow110wpm: `${(words / 110).toFixed(1)} min`, normal140wpm: `${(words / 140).toFixed(1)} min`, fast170wpm: `${(words / 170).toFixed(1)} min` });
      } else if (a === 'meetingOverlap') {
        const off1 = Number(numA) || 5.5, off2 = Number(numB) || -5;
        const diff = off1 - off2;
        setStructured({ hourDifference: `${diff} hours`, suggestedUTCWindow: '13:00–16:00 UTC' });
      } else if (a === 'weekNum') {
        const d = new Date(textA || new Date().toISOString().slice(0, 10));
        const start = new Date(d.getFullYear(), 0, 1);
        const dayOfYear = Math.floor((d - start) / 86400000) + 1;
        setStructured({ date: d.toISOString().slice(0, 10), dayOfYear, isoWeek: Math.ceil(dayOfYear / 7), quarter: `Q${Math.ceil((d.getMonth() + 1) / 3)}` });
      }
      // 18. Math & Stats
      else if (a === 'statsCalc') setStructured(ext.calcStatistics(textA || '10, 20, 20, 30, 40'));
      else if (a === 'primeFactor') setStructured(ext.primeFactorize(numA));
      else if (a === 'gcdLcm') {
        const gcd = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
        const x = Math.round(Number(numA)), y = Math.round(Number(numB));
        const g = gcd(x, y);
        setStructured({ GCD: g, LCM: g ? Math.abs(x * y) / g : 0 });
      } else if (a === 'quadratic') setStructured(ext.solveQuadratic(numA, numB, numC));
      else if (a === 'matrixCalc') {
        const rows = (textA || '1,2\n3,4').trim().split(/\r?\n/).map((r) => r.split(/[\s,]+/).map(Number));
        if (rows.length === 2 && rows[0].length === 2) {
          const det = rows[0][0] * rows[1][1] - rows[0][1] * rows[1][0];
          setStructured({ size: '2x2', determinant: det, trace: rows[0][0] + rows[1][1], transpose: [[rows[0][0], rows[1][0]], [rows[0][1], rows[1][1]]] });
        } else throw new Error('Enter a 2x2 matrix (two lines of two comma-separated numbers, e.g. 1,2 and 3,4).');
      } else if (a === 'permComb') {
        const n = Math.min(100, Math.max(0, Math.round(Number(numA)))), r = Math.min(n, Math.max(0, Math.round(Number(numB))));
        const fact = (k) => { let res = 1n; for (let i = 2n; i <= BigInt(k); i++) res *= i; return res; };
        setStructured({ nPr: (fact(n) / fact(n - r)).toString(), nCr: (fact(n) / (fact(r) * fact(n - r))).toString() });
      } else if (a === 'fractionSimp') {
        const gcd = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
        const n = Math.round(Number(numA)), d = Math.round(Number(numB));
        if (d === 0) throw new Error('Denominator cannot be 0.');
        const g = gcd(n, d);
        setStructured({ simplified: `${n / g}/${d / g}`, decimal: Number((n / d).toFixed(6)), percentage: `${((n / d) * 100).toFixed(2)}%` });
      } else if (a === 'linReg') setStructured(ext.calcLinearRegression(textA || '1,2\n2,4\n3,5\n4,8'));
      else if (a === 'randNum') {
        const lo = Math.ceil(Number(numA) || 1), hi = Math.floor(Number(numB) || 100), cnt = Math.min(50, Math.max(1, Number(numC) || 5));
        setOutput(Array.from({ length: cnt }, () => Math.floor(Math.random() * (hi - lo + 1)) + lo).join(', '));
      } else if (a === 'ratioSolver') {
        const gcd = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
        const x = Number(numA), y = Number(numB), g = gcd(x, y) || 1;
        setStructured({ simplifiedRatio: `${x / g}:${y / g}`, decimal: Number((x / Math.max(1e-6, y)).toFixed(4)) });
      }
      // 19. Network & Web
      else if (a === 'cidrCalc') setStructured(ext.calcIpv4Subnet(textA || '192.168.1.0/24'));
      else if (a === 'ipInspect') {
        const ip = (textA || '192.168.1.1').trim();
        const isV4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(ip);
        const isPriv = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
        setStructured({ ip, version: isV4 ? 'IPv4' : ip.includes(':') ? 'IPv6' : 'Invalid', scope: ip === '127.0.0.1' ? 'Loopback' : isPriv ? 'Private (RFC 1918)' : 'Public / Unicast' });
      } else if (a === 'urlParse') {
        const u = new URL(textA || 'https://toolify-six-alpha.vercel.app/tools?cat=pdf#top');
        setStructured({ protocol: u.protocol, host: u.host, pathname: u.pathname, hash: u.hash, params: Object.fromEntries(u.searchParams.entries()) });
      } else if (a === 'httpStatus') {
        const map = { 200:'OK', 201:'Created', 204:'No Content', 301:'Moved Permanently', 302:'Found', 304:'Not Modified', 400:'Bad Request', 401:'Unauthorized', 403:'Forbidden', 404:'Not Found', 429:'Too Many Requests', 500:'Internal Server Error', 502:'Bad Gateway', 503:'Service Unavailable' };
        const code = Number(numA) || 200;
        setStructured({ status: code, meaning: map[code] || 'Custom / Less Common Status Code', class: `${Math.floor(code / 100)}xx` });
      } else if (a === 'uaParse') {
        const ua = textA || navigator.userAgent;
        setStructured({ userAgent: ua, mobile: /Mobile|Android|iPhone/i.test(ua), browser: /Edg/i.test(ua) ? 'Edge' : /Chrome/i.test(ua) ? 'Chrome' : /Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Other' });
      } else if (a === 'mimeLookup') {
        const mimes = { pdf:'application/pdf', png:'image/png', jpg:'image/jpeg', webp:'image/webp', mp4:'video/mp4', mp3:'audio/mpeg', wav:'audio/wav', json:'application/json', csv:'text/csv', html:'text/html', svg:'image/svg+xml', zip:'application/zip' };
        const key = (textA || 'pdf').toLowerCase().replace(/^\./, '');
        setStructured({ extension: `.${key}`, mimeType: mimes[key] || 'application/octet-stream' });
      } else if (a === 'emailValidate') {
        const list = textA.split(/[\s,;]+/).filter(Boolean);
        const valid = list.filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
        setStructured({ total: list.length, validCount: valid.length, invalidCount: list.length - valid.length, validEmails: [...new Set(valid)] });
      } else if (a === 'dnsAuth') {
        const dom = textA || 'example.com';
        setOutput(`SPF TXT (@):\nv=spf1 include:_spf.google.com ~all\n\nDMARC TXT (_dmarc.${dom}):\nv=DMARC1; p=quarantine; rua=mailto:dmarc@${dom}`);
      } else if (a === 'corsGen') {
        const origin = textA || 'https://toolify-six-alpha.vercel.app';
        setOutput(`Access-Control-Allow-Origin: ${origin}\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\nAccess-Control-Allow-Headers: Content-Type, Authorization`);
      } else if (a === 'htaccessGen') {
        setOutput(`RewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]\nRedirect 301 ${textA || '/old-page'} ${textB || '/new-page'}`);
      }
      // 20. AI & Prompts
      else if (a === 'llmTokens') setStructured(ext.estimateLlmTokens(textA));
      else if (a === 'sysPrompt') setOutput(`You are an expert ${textA || 'Software Architect'}.\n\nGoal: ${textB || 'Deliver accurate, concise answers.'}\n\nConstraints:\n- Be direct and structured\n- Never fabricate facts`);
      else if (a === 'ragChunk') {
        const chunks = ext.chunkTextForRag(textA, Number(numA) || 500, Number(numB) || 50);
        setStructured({ chunkCount: chunks.length, chunks });
      } else if (a === 'promptVars') {
        const pairs = Object.fromEntries((textB || 'topic=AI').split(/\r?\n/).map((l) => l.split('=').map((s) => s.trim())).filter((p) => p[0]));
        setOutput(textA.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => pairs[k] ?? `{{${k}}}`));
      } else if (a === 'fewShot') setOutput(`### Example 1\nInput: ${textA || 'Happy'}\nOutput: ${textB || 'Positive'}\n\n### Now Process\nInput: {{query}}\nOutput:`);
      else if (a === 'jsonPrompt') {
        const fields = (textA || 'title, summary, tags').split(',').map((s) => s.trim()).filter(Boolean);
        setOutput(`Respond ONLY with valid JSON matching this schema:\n${JSON.stringify(Object.fromEntries(fields.map((f) => [f, `<${f}>`])), null, 2)}`);
      } else if (a === 'imgPrompt') setOutput(`${textA || 'A minimalist workspace desk'}, ${selA || 'photorealistic editorial style'}, ${textB || 'soft natural morning lighting'}, ultra-crisp detail, clean composition`);
      else if (a === 'mdClean') setOutput(textA.replace(/[*_`#>]/g, '').replace(/\n{3,}/g, '\n\n').trim());
      else if (a === 'promptDiff') setStructured({ diff: textEngine.diffTextLines(textA, textB), tokenDelta: Math.ceil((textB.length - textA.length) / 4) });
      else if (a === 'stopStrip') {
        const stop = new Set(['the','is','at','which','on','a','an','and','or','in','to','of','for','with','that','this']);
        setOutput(textA.split(/\s+/).filter((w) => !stop.has(w.toLowerCase())).join(' '));
      }
      // 21. Student & Writing
      else if (a === 'cgpaCalc') {
        const cgpa = Number(numA) || 8.5;
        setStructured({ CGPA: cgpa, estimatedPercentage_9_5: `${(cgpa * 9.5).toFixed(2)}%`, scale4GPA: Number(((cgpa / 10) * 4).toFixed(2)) });
      } else if (a === 'attendance') setStructured(ext.calcAttendance({ attended: numA, total: numB, targetPct: numC || 75 }));
      else if (a === 'citationGen') {
        const author = textA || 'Smith, J.', title = textB || 'Modern Web Engineering', year = numA || '2026';
        setOutput(`APA: ${author} (${year}). ${title}.\nMLA: ${author} "${title}." ${year}.\nChicago: ${author} ${title}. ${year}.`);
      } else if (a === 'weightedGrade') {
        const cur = Number(numA) || 82, weight = Math.min(99, Number(numB) || 30), target = Number(numC) || 85;
        const needed = (target - cur * (1 - weight / 100)) / (weight / 100);
        setStructured({ scoreNeededOnFinal: `${needed.toFixed(2)}%` });
      } else if (a === 'periodicTable') {
        const q = (textA || 'Fe').trim().toLowerCase();
        const matches = ext.PERIODIC_ELEMENTS.filter(([num, sym, name]) => String(num) === q || sym.toLowerCase() === q || name.toLowerCase().includes(q));
        setStructured(matches.map(([atomicNumber, symbol, name, atomicMass]) => ({ atomicNumber, symbol, name, atomicMass })));
      } else if (a === 'essayOutline') {
        setOutput(`1. Introduction & Thesis: ${textA || 'Topic'}\n2. Body Paragraph 1: Core Argument & Evidence\n3. Body Paragraph 2: Supporting Analysis\n4. Counterargument & Rebuttal\n5. Conclusion & Final Takeaway`);
      } else if (a === 'trigSolver') {
        const deg = Number(numA) || 45, rad = (deg * Math.PI) / 180;
        setStructured({ degrees: deg, radians: Number(rad.toFixed(5)), sin: Number(Math.sin(rad).toFixed(5)), cos: Number(Math.cos(rad).toFixed(5)), tan: Number(Math.tan(rad).toFixed(5)) });
      } else if (a === 'mnemonic') {
        const words = (textA || 'Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune').split(/[\s,]+/).filter(Boolean);
        setStructured({ acronym: words.map((w) => w[0].toUpperCase()).join(''), terms: words });
      }
    } catch (e) {
      setError(e.message || 'Tool execution failed.');
    }
  };

  // Special interactive widgets (Pomodoro / Stopwatch / Countdown / World Clock / Typing / Flashcards / Scratchpad)
  if (['pomodoro', 'stopwatch', 'countdown'].includes(tool.action)) {
    const mins = String(Math.floor(timerSec / 60)).padStart(2, '0');
    const secs = String(timerSec % 60).padStart(2, '0');
    return (
      <div className="space-y-6 text-center">
        <div className="font-mono text-6xl font-extrabold text-brand-600">{mins}:{secs}</div>
        <div className="flex justify-center gap-3">
          <button type="button" onClick={() => setTimerRunning((r) => !r)} className="btn-primary">
            {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {timerRunning ? 'Pause' : 'Start'}
          </button>
          {tool.action === 'stopwatch' && <button type="button" onClick={() => setLaps((l) => [...l, `${mins}:${secs}`])} className="btn-secondary">Lap</button>}
          <button type="button" onClick={() => { setTimerRunning(false); setTimerSec(tool.action === 'pomodoro' ? 1500 : tool.action === 'countdown' ? 300 : 0); setLaps([]); }} className="btn-secondary"><RefreshCw className="h-4 w-4" /> Reset</button>
        </div>
        {laps.length > 0 && <div className="mx-auto max-w-xs space-y-1 text-left text-sm">{laps.map((l, i) => <div key={i} className="rounded bg-slate-100 px-3 py-1 dark:bg-slate-800">Lap {i + 1}: <strong>{l}</strong></div>)}</div>}
      </div>
    );
  }

  if (tool.action === 'worldClock') {
    const zones = [['New Delhi (IST)', 'Asia/Kolkata'], ['London (GMT/BST)', 'Europe/London'], ['New York (EST/EDT)', 'America/New_York'], ['Tokyo (JST)', 'Asia/Tokyo'], ['Dubai (GST)', 'Asia/Dubai'], ['Sydney (AEST)', 'Australia/Sydney']];
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {zones.map(([label, tz]) => (
          <div key={tz} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs font-medium text-slate-500">{label}</div>
            <div className="mt-1 font-mono text-2xl font-bold">{new Intl.DateTimeFormat('en-US', { timeZone: tz, timeStyle: 'medium' }).format(nowClock)}</div>
          </div>
        ))}
      </div>
    );
  }

  if (tool.action === 'typingTest') {
    const elapsedMin = typingStart ? Math.max(0.01, (Date.now() - typingStart) / 60000) : 0;
    const wordsTyped = textA.trim() ? textA.trim().split(/\s+/).length : 0;
    const wpm = elapsedMin ? Math.round(wordsTyped / elapsedMin) : 0;
    let correct = 0;
    for (let i = 0; i < textA.length; i++) if (textA[i] === typingSample[i]) correct++;
    const acc = textA.length ? Math.round((correct / textA.length) * 100) : 100;
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-base dark:border-slate-800 dark:bg-slate-950">{typingSample}</div>
        <textarea rows={3} value={textA} onChange={(e) => { if (!typingStart) setTypingStart(Date.now()); setTextA(e.target.value); }} placeholder="Start typing the sentence above..." className="input-field font-mono" />
        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-lg bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700">WPM: {wpm}</div>
          <div className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">Accuracy: {acc}%</div>
          <button type="button" onClick={() => { setTextA(''); setTypingStart(null); }} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Restart</button>
        </div>
      </div>
    );
  }

  if (tool.action === 'scratchpad' || tool.action === 'flashcards') {
    return (
      <div className="space-y-4">
        <textarea rows={8} value={textA} onChange={(e) => setTextA(e.target.value)} placeholder={tool.action === 'flashcards' ? 'Enter one Q | A per line (e.g. H2O | Water)' : 'Write your quick notes or checklist here...'} className="input-field font-mono text-sm" />
        {tool.action === 'flashcards' && textA.trim() && (
          <div className="grid gap-3 sm:grid-cols-2">
            {textA.split(/\r?\n/).filter((l) => l.includes('|')).map((line, i) => {
              const [q, ans] = line.split('|');
              return (
                <details key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <summary className="cursor-pointer font-semibold">{q.trim()}</summary>
                  <p className="mt-2 text-sm text-brand-700 dark:text-brand-300">{ans.trim()}</p>
                </details>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const needsColor = tool.category === 'design' || tool.category === 'qrcode';
  const needsNumbers = ['finance', 'health', 'math', 'units', 'student'].includes(tool.category) || ['pinGen', 'passphrase', 'pbkdf2', 'cssGradient', 'cssShadow', 'cssGlass', 'cssRadius', 'cssClamp', 'svgPattern', 'qrUpi', 'csvColumn', 'engagementRate', 'meetingOverlap', 'httpStatus', 'ragChunk'].includes(tool.action);

  return (
    <div className="space-y-5">
      {tool.action === 'fileChecksum' && (
        <div><label className="mb-1 block text-xs font-medium text-slate-600">Select Local File</label><input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="input-field text-xs" /></div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-600">Primary Input (Text / URL / Data / Secret)</label>
          <textarea rows={3} value={textA} onChange={(e) => setTextA(e.target.value)} className="input-field font-mono text-sm" placeholder={`Enter input for ${tool.name}...`} />
        </div>
        {['aesEncrypt','aesDecrypt','hmacGen','pbkdf2','passphrase','qrWifi','qrVcard','qrEmail','qrWhatsapp','qrSms','utmBuilder','linkInBio','invoiceGen','workDays','htaccessGen','sysPrompt','promptVars','fewShot','imgPrompt','promptDiff','citationGen'].includes(tool.action) && (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">Secondary Input (Key / Password / Value B)</label>
            <input value={textB} onChange={(e) => setTextB(e.target.value)} className="input-field font-mono text-sm" placeholder="Optional secondary value..." />
          </div>
        )}
        {needsNumbers && (
          <>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Value A / Parameter 1</label><input type="number" step="any" value={numA} onChange={(e) => setNumA(e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Value B / Parameter 2</label><input type="number" step="any" value={numB} onChange={(e) => setNumB(e.target.value)} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Value C / Parameter 3</label><input type="number" step="any" value={numC} onChange={(e) => setNumC(e.target.value)} className="input-field" /></div>
          </>
        )}
        {needsColor && (
          <div className="flex items-center gap-4">
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Color 1</label><input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="h-10 w-16 rounded border" /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Color 2</label><input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="h-10 w-16 rounded border" /></div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={run} className="btn-primary">Run {tool.name}</button>
        <button type="button" onClick={() => { setTextA(''); setTextB(''); setOutput(''); setStructured(null); setQrDataUrl(''); setSvgPreview(''); setError(''); }} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {liveCss && <div className="h-32 w-full rounded-xl border border-slate-200" style={liveCss} />}

      {qrDataUrl && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-6">
          <img src={qrDataUrl} alt="Generated QR Code" className="h-56 w-56 rounded-lg border" />
          <a href={qrDataUrl} download={`${tool.slug}.png`} className="btn-primary"><Download className="h-4 w-4" /> Download PNG QR</a>
        </div>
      )}

      {svgPreview && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-6">
          <div dangerouslySetInnerHTML={{ __html: svgPreview }} />
          <a href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgPreview)}`} download={`${tool.slug}.svg`} className="btn-primary"><Download className="h-4 w-4" /> Download SVG Barcode</a>
        </div>
      )}

      {thumbs.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {thumbs.map((t) => (
            <div key={t.label} className="rounded-xl border border-slate-200 p-3">
              <img src={t.url} alt={t.label} className="mb-2 w-full rounded-lg" />
              <div className="flex items-center justify-between text-xs"><span className="font-medium">{t.label}</span><a href={t.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-600 hover:underline">Open HD</a></div>
            </div>
          ))}
        </div>
      )}

      {output && (
        <div className="space-y-2">
          <div className="flex justify-end"><button type="button" onClick={() => navigator.clipboard?.writeText(output)} className="btn-secondary py-1 text-xs"><Copy className="h-3.5 w-3.5" /> Copy</button></div>
          <textarea rows={6} readOnly value={output} className="input-field bg-slate-50 font-mono text-xs dark:bg-slate-950" />
        </div>
      )}

      {structured && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <pre className="overflow-auto font-mono text-xs text-slate-800 dark:text-slate-200">{JSON.stringify(structured, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
