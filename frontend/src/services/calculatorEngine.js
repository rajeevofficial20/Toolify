export function evaluateMathExpression(expr = '', angleMode = 'deg') {
  const cleaned = String(expr).trim();
  if (!cleaned) throw new Error('Enter a mathematical expression.');
  const fact = (n) => {
    if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error('Factorial requires integer 0–170.');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const toRad = (x) => (angleMode === 'deg' ? (x * Math.PI) / 180 : x);
  const scope = {
    sin: (x) => Math.sin(toRad(x)),
    cos: (x) => Math.cos(toRad(x)),
    tan: (x) => Math.tan(toRad(x)),
    asin: (x) => (angleMode === 'deg' ? (Math.asin(x) * 180) / Math.PI : Math.asin(x)),
    acos: (x) => (angleMode === 'deg' ? (Math.acos(x) * 180) / Math.PI : Math.acos(x)),
    atan: (x) => (angleMode === 'deg' ? (Math.atan(x) * 180) / Math.PI : Math.atan(x)),
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    log: Math.log10,
    ln: Math.log,
    exp: Math.exp,
    pow: Math.pow,
    fact,
    PI: Math.PI,
    E: Math.E,
  };
  let jsExpr = cleaned
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**')
    .replace(/π/g, 'PI')
    .replace(/(\d+)!/g, 'fact($1)');
  if (!/^[0-9a-zA-Z_+\-*/().,\s%]+$/.test(jsExpr)) {
    throw new Error('Expression contains unsupported characters.');
  }
  const fn = new Function(...Object.keys(scope), `"use strict"; return (${jsExpr});`);
  const val = fn(...Object.values(scope));
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new Error('Calculation resulted in an invalid or infinite number.');
  }
  return Number(val.toPrecision(12));
}

export function calcPercentage({ mode = 'of', a = 0, b = 0 }) {
  const x = Number(a); const y = Number(b);
  if (mode === 'of') return { result: (x / 100) * y, label: `${x}% of ${y}` };
  if (mode === 'isWhat') {
    if (y === 0) throw new Error('Denominator cannot be zero.');
    return { result: (x / y) * 100, label: `${x} is what % of ${y}`, suffix: '%' };
  }
  if (x === 0) throw new Error('Starting value cannot be zero.');
  return { result: ((y - x) / x) * 100, label: `% change from ${x} to ${y}`, suffix: '%' };
}

export function calcAge(dobStr, targetStr) {
  const dob = new Date(dobStr);
  const target = targetStr ? new Date(targetStr) : new Date();
  if (Number.isNaN(dob.getTime())) throw new Error('Please enter a valid date of birth.');
  if (dob > target) throw new Error('Date of birth cannot be in the future.');
  let years = target.getFullYear() - dob.getFullYear();
  let months = target.getMonth() - dob.getMonth();
  let days = target.getDate() - dob.getDate();
  if (days < 0) {
    months--;
    const prevMonthDays = new Date(target.getFullYear(), target.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) { years--; months += 12; }
  const totalDays = Math.floor((target - dob) / 86400000);
  const nextBday = new Date(target.getFullYear(), dob.getMonth(), dob.getDate());
  if (nextBday < target) nextBday.setFullYear(target.getFullYear() + 1);
  const daysToNextBirthday = Math.ceil((nextBday - target) / 86400000);
  return { years, months, days, totalDays, totalWeeks: Math.floor(totalDays / 7), daysToNextBirthday };
}

export function calcDateDiff(startStr, endStr, addDays = 0, mode = 'diff') {
  const start = new Date(startStr);
  if (Number.isNaN(start.getTime())) throw new Error('Enter a valid start date.');
  if (mode === 'add') {
    const out = new Date(start.getTime() + Number(addDays) * 86400000);
    return { resultingDate: out.toISOString().slice(0, 10), weekday: out.toLocaleDateString('en-US', { weekday: 'long' }) };
  }
  const end = new Date(endStr);
  if (Number.isNaN(end.getTime())) throw new Error('Enter a valid end date.');
  const diffMs = Math.abs(end - start);
  const days = Math.round(diffMs / 86400000);
  return { days, weeks: Number((days / 7).toFixed(2)), monthsApprox: Number((days / 30.4375).toFixed(2)), yearsApprox: Number((days / 365.25).toFixed(2)) };
}

export function calcTime({ h1 = 0, m1 = 0, s1 = 0, h2 = 0, m2 = 0, s2 = 0, op = 'add' }) {
  const t1 = Number(h1) * 3600 + Number(m1) * 60 + Number(s1);
  const t2 = Number(h2) * 3600 + Number(m2) * 60 + Number(s2);
  const raw = op === 'sub' ? t1 - t2 : t1 + t2;
  const sign = raw < 0 ? '-' : '';
  const abs = Math.abs(raw);
  const hours = Math.floor(abs / 3600);
  const minutes = Math.floor((abs % 3600) / 60);
  const seconds = abs % 60;
  return { formatted: `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`, totalSeconds: raw, totalMinutes: Number((raw / 60).toFixed(2)) };
}

export function calcBMI({ weightKg, heightCm }) {
  const w = Number(weightKg); const h = Number(heightCm) / 100;
  if (w <= 0 || h <= 0) throw new Error('Weight and height must be positive.');
  const bmi = Number((w / (h * h)).toFixed(2));
  const category = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obese';
  return { bmi, category, healthyMinKg: Number((18.5 * h * h).toFixed(1)), healthyMaxKg: Number((24.9 * h * h).toFixed(1)) };
}

export function calcBMR({ gender = 'male', weightKg = 70, heightCm = 175, age = 28 }) {
  const w = Number(weightKg); const h = Number(heightCm); const a = Number(age);
  if (w <= 0 || h <= 0 || a <= 0) throw new Error('Enter positive values for weight, height, and age.');
  const mifflin = gender === 'male' ? 10 * w + 6.25 * h - 5 * a + 5 : 10 * w + 6.25 * h - 5 * a - 161;
  const harris = gender === 'male' ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * a : 447.593 + 9.247 * w + 3.098 * h - 4.33 * a;
  return { mifflin: Math.round(mifflin), harris: Math.round(harris) };
}

export function calcCalories({ gender = 'male', weightKg = 70, heightCm = 175, age = 28, activity = 1.55 }) {
  const { mifflin } = calcBMR({ gender, weightKg, heightCm, age });
  const maintenance = Math.round(mifflin * Number(activity));
  return { bmr: mifflin, maintenance, mildLoss: maintenance - 250, weightLoss: maintenance - 500, mildGain: maintenance + 250, weightGain: maintenance + 500 };
}

export function calcGST({ amount = 1000, rate = 18, mode = 'exclusive' }) {
  const a = Number(amount); const r = Number(rate);
  if (a < 0 || r < 0) throw new Error('Amount and GST rate must be non-negative.');
  if (mode === 'inclusive') {
    const net = a / (1 + r / 100);
    const gst = a - net;
    return { netAmount: Number(net.toFixed(2)), gstAmount: Number(gst.toFixed(2)), cgst: Number((gst / 2).toFixed(2)), sgst: Number((gst / 2).toFixed(2)), totalAmount: Number(a.toFixed(2)) };
  }
  const gst = (a * r) / 100;
  return { netAmount: Number(a.toFixed(2)), gstAmount: Number(gst.toFixed(2)), cgst: Number((gst / 2).toFixed(2)), sgst: Number((gst / 2).toFixed(2)), totalAmount: Number((a + gst).toFixed(2)) };
}

export function calcDiscount({ originalPrice = 100, discountPct = 20, extraDiscountPct = 0 }) {
  const p = Number(originalPrice); const d1 = Number(discountPct); const d2 = Number(extraDiscountPct);
  if (p < 0) throw new Error('Price must be non-negative.');
  const afterFirst = p * (1 - d1 / 100);
  const finalPrice = afterFirst * (1 - d2 / 100);
  const savings = p - finalPrice;
  return { finalPrice: Number(finalPrice.toFixed(2)), savings: Number(savings.toFixed(2)), effectiveDiscountPct: p ? Number(((savings / p) * 100).toFixed(2)) : 0 };
}

export function calcProfitLoss({ costPrice = 100, sellingPrice = 125 }) {
  const cp = Number(costPrice); const sp = Number(sellingPrice);
  if (cp <= 0) throw new Error('Cost price must be greater than zero.');
  const diff = sp - cp;
  const pct = (diff / cp) * 100;
  const margin = sp > 0 ? (diff / sp) * 100 : 0;
  return { status: diff >= 0 ? 'Profit' : 'Loss', amount: Number(Math.abs(diff).toFixed(2)), percentage: Number(Math.abs(pct).toFixed(2)), marginPct: Number(margin.toFixed(2)) };
}

export function calcSimpleInterest({ principal = 10000, rate = 8, years = 5 }) {
  const p = Number(principal); const r = Number(rate); const t = Number(years);
  const interest = (p * r * t) / 100;
  return { principal: p, interest: Number(interest.toFixed(2)), total: Number((p + interest).toFixed(2)) };
}

export function calcCompoundInterest({ principal = 10000, rate = 8, years = 5, frequency = 4 }) {
  const p = Number(principal); const r = Number(rate) / 100; const t = Number(years); const n = Number(frequency);
  const total = p * Math.pow(1 + r / n, n * t);
  return { principal: p, interest: Number((total - p).toFixed(2)), total: Number(total.toFixed(2)) };
}

export function calcEMI({ principal = 500000, annualRate = 9, months = 60 }) {
  const p = Number(principal); const n = Math.max(1, Math.round(Number(months)));
  const r = Number(annualRate) / 12 / 100;
  const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - p;
  let balance = p;
  const schedule = [];
  for (let m = 1; m <= Math.min(n, 360); m++) {
    const interest = balance * r;
    const principalPaid = emi - interest;
    balance = Math.max(0, balance - principalPaid);
    schedule.push({ month: m, emi: Number(emi.toFixed(2)), principal: Number(principalPaid.toFixed(2)), interest: Number(interest.toFixed(2)), balance: Number(balance.toFixed(2)) });
  }
  return { emi: Number(emi.toFixed(2)), totalInterest: Number(totalInterest.toFixed(2)), totalPayment: Number(totalPayment.toFixed(2)), schedule };
}

export function calcSIP({ monthlyInvestment = 5000, annualReturn = 12, years = 10 }) {
  const p = Number(monthlyInvestment); const i = Number(annualReturn) / 12 / 100; const n = Number(years) * 12;
  const invested = p * n;
  const maturity = i === 0 ? invested : p * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
  return { invested: Number(invested.toFixed(2)), wealthGain: Number((maturity - invested).toFixed(2)), maturity: Number(maturity.toFixed(2)) };
}

export function calcFD({ principal = 100000, annualRate = 7.2, years = 5, compounding = 4 }) {
  return calcCompoundInterest({ principal, rate: annualRate, years, frequency: compounding });
}

export function calcRD({ monthlyDeposit = 2000, annualRate = 7, months = 36 }) {
  const p = Number(monthlyDeposit); const r = Number(annualRate) / 100; const n = Math.max(1, Math.round(Number(months)));
  let maturity = 0;
  for (let k = 1; k <= n; k++) {
    const remainingQuarters = ((n - k + 1) / 3);
    maturity += p * Math.pow(1 + r / 4, remainingQuarters);
  }
  const invested = p * n;
  return { invested: Number(invested.toFixed(2)), interest: Number((maturity - invested).toFixed(2)), maturity: Number(maturity.toFixed(2)) };
}

export const FALLBACK_RATES_USD = {
  USD: 1, EUR: 0.92, GBP: 0.79, INR: 84.5, JPY: 153.2, CAD: 1.39, AUD: 1.52, CHF: 0.88, CNY: 7.24, AED: 3.67, SGD: 1.34,
};

export async function convertCurrency({ amount = 100, from = 'USD', to = 'INR' }) {
  const amt = Number(amount);
  try {
    if (typeof fetch !== 'undefined') {
      const res = await fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      if (res.ok) {
        const data = await res.json();
        const rate = data.rates?.[to];
        if (rate) return { converted: Number((amt * rate).toFixed(4)), rate, source: `Live Frankfurter ECB (${data.date})` };
      }
    }
  } catch { /* fallback below */ }
  const rFrom = FALLBACK_RATES_USD[from] || 1;
  const rTo = FALLBACK_RATES_USD[to] || 1;
  const rate = rTo / rFrom;
  return { converted: Number((amt * rate).toFixed(4)), rate: Number(rate.toFixed(6)), source: 'Offline Reference Rates (enable internet for live ECB rates)' };
}

const UNIT_TABLES = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254, nm: 1852 },
  weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, t: 1000 },
  speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444, mach: 343 },
};

export function convertUnit(type, value, from, to) {
  const v = Number(value);
  if (type === 'temperature') {
    let c = v;
    if (from === 'F') c = (v - 32) * (5 / 9);
    else if (from === 'K') c = v - 273.15;
    if (to === 'C') return Number(c.toFixed(4));
    if (to === 'F') return Number((c * (9 / 5) + 32).toFixed(4));
    if (to === 'K') return Number((c + 273.15).toFixed(4));
    throw new Error('Unknown temperature unit.');
  }
  const table = UNIT_TABLES[type];
  if (!table || !table[from] || !table[to]) throw new Error('Unsupported unit selection.');
  return Number(((v * table[from]) / table[to]).toPrecision(10));
}

export function calcArea(shape, dims) {
  const a = Number(dims.a || 0); const b = Number(dims.b || 0); const h = Number(dims.h || 0);
  switch (shape) {
    case 'rectangle': return Number((a * b).toFixed(4));
    case 'circle': return Number((Math.PI * a * a).toFixed(4));
    case 'triangle': return Number((0.5 * a * h).toFixed(4));
    case 'trapezoid': return Number((0.5 * (a + b) * h).toFixed(4));
    case 'ellipse': return Number((Math.PI * a * b).toFixed(4));
    default: throw new Error('Unsupported shape.');
  }
}

export function calcVolume(shape, dims) {
  const a = Number(dims.a || 0); const b = Number(dims.b || 0); const h = Number(dims.h || 0);
  switch (shape) {
    case 'cube': return Number((a * a * a).toFixed(4));
    case 'prism': return Number((a * b * h).toFixed(4));
    case 'sphere': return Number(((4 / 3) * Math.PI * a * a * a).toFixed(4));
    case 'cylinder': return Number((Math.PI * a * a * h).toFixed(4));
    case 'cone': return Number(((1 / 3) * Math.PI * a * a * h).toFixed(4));
    default: throw new Error('Unsupported solid.');
  }
}
