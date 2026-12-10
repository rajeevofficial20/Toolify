import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import * as calc from '../../services/calculatorEngine';

export default function CalculatorToolUI({ tool }) {
  const [expr, setExpr] = useState('25 * 4 + 12');
  const [angleMode, setAngleMode] = useState('deg');
  const [fields, setFields] = useState({
    a: 20, b: 250, mode: 'of',
    dob: '1998-05-15', target: new Date().toISOString().slice(0, 10),
    startDate: '2026-01-01', endDate: '2026-12-31', addDays: 30, dateMode: 'diff',
    h1: 2, m1: 45, s1: 30, h2: 1, m2: 20, s2: 45, timeOp: 'add',
    weightKg: 70, heightCm: 175, age: 28, gender: 'male', activity: 1.55,
    amount: 10000, rate: 18, gstMode: 'exclusive',
    originalPrice: 1200, discountPct: 20, extraDiscountPct: 5,
    costPrice: 500, sellingPrice: 650,
    principal: 500000, annualRate: 9, years: 5, months: 60, frequency: 4, monthly: 5000,
    fromCurrency: 'USD', toCurrency: 'INR',
    unitVal: 10, fromUnit: 'km', toUnit: 'mi',
    shape: 'circle', dimA: 5, dimB: 8, dimH: 10,
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const setF = (k, v) => setFields((prev) => ({ ...prev, [k]: v }));

  const run = async () => {
    setError('');
    try {
      switch (tool.action) {
        case 'basic':
        case 'scientific':
          setResult({ Answer: calc.evaluateMathExpression(expr, angleMode) });
          break;
        case 'percentage': {
          const r = calc.calcPercentage({ mode: fields.mode, a: fields.a, b: fields.b });
          setResult({ [r.label]: `${Number(r.result.toFixed(4))}${r.suffix || ''}` });
          break;
        }
        case 'age': setResult(calc.calcAge(fields.dob, fields.target)); break;
        case 'date': setResult(calc.calcDateDiff(fields.startDate, fields.endDate, fields.addDays, fields.dateMode)); break;
        case 'time': setResult(calc.calcTime({ h1: fields.h1, m1: fields.m1, s1: fields.s1, h2: fields.h2, m2: fields.m2, s2: fields.s2, op: fields.timeOp })); break;
        case 'bmi': setResult(calc.calcBMI({ weightKg: fields.weightKg, heightCm: fields.heightCm })); break;
        case 'bmr': setResult(calc.calcBMR({ gender: fields.gender, weightKg: fields.weightKg, heightCm: fields.heightCm, age: fields.age })); break;
        case 'calorie': setResult(calc.calcCalories({ gender: fields.gender, weightKg: fields.weightKg, heightCm: fields.heightCm, age: fields.age, activity: fields.activity })); break;
        case 'gst': setResult(calc.calcGST({ amount: fields.amount, rate: fields.rate, mode: fields.gstMode })); break;
        case 'discount': setResult(calc.calcDiscount({ originalPrice: fields.originalPrice, discountPct: fields.discountPct, extraDiscountPct: fields.extraDiscountPct })); break;
        case 'profitLoss': setResult(calc.calcProfitLoss({ costPrice: fields.costPrice, sellingPrice: fields.sellingPrice })); break;
        case 'simpleInterest': setResult(calc.calcSimpleInterest({ principal: fields.principal, rate: fields.annualRate, years: fields.years })); break;
        case 'compoundInterest': setResult(calc.calcCompoundInterest({ principal: fields.principal, rate: fields.annualRate, years: fields.years, frequency: fields.frequency })); break;
        case 'emi': setResult(calc.calcEMI({ principal: fields.principal, annualRate: fields.annualRate, months: fields.months })); break;
        case 'sip': setResult(calc.calcSIP({ monthlyInvestment: fields.monthly, annualReturn: fields.annualRate, years: fields.years })); break;
        case 'fd': setResult(calc.calcFD({ principal: fields.principal, annualRate: fields.annualRate, years: fields.years, compounding: fields.frequency })); break;
        case 'rd': setResult(calc.calcRD({ monthlyDeposit: fields.monthly, annualRate: fields.annualRate, months: fields.months })); break;
        case 'currency': setResult(await calc.convertCurrency({ amount: fields.amount, from: fields.fromCurrency, to: fields.toCurrency })); break;
        case 'length':
        case 'weight':
        case 'temperature':
        case 'speed': {
          const defaultUnits = { length: ['km', 'mi'], weight: ['kg', 'lb'], temperature: ['C', 'F'], speed: ['km/h', 'mph'] };
          const [duFrom, duTo] = defaultUnits[tool.action];
          const uFrom = fields[`${tool.action}From`] || duFrom;
          const uTo = fields[`${tool.action}To`] || duTo;
          setResult({ Converted: `${calc.convertUnit(tool.action, fields.unitVal, uFrom, uTo)} ${uTo}` });
          break;
        }
        case 'area': setResult({ Area: calc.calcArea(fields.shape, { a: fields.dimA, b: fields.dimB, h: fields.dimH }) }); break;
        case 'volume': setResult({ Volume: calc.calcVolume(fields.shape === 'circle' ? 'sphere' : fields.shape, { a: fields.dimA, b: fields.dimB, h: fields.dimH }) }); break;
        default: break;
      }
    } catch (e) {
      setError(e.message || 'Calculation error.');
    }
  };

  const numInput = (label, key) => (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">{label}</label>
      <input type="number" step="any" value={fields[key]} onChange={(e) => setF(key, e.target.value)} className="input-field" />
    </div>
  );

  const unitOpts = {
    length: ['m', 'km', 'cm', 'mm', 'mi', 'yd', 'ft', 'in', 'nm'],
    weight: ['kg', 'g', 'mg', 'lb', 'oz', 't'],
    temperature: ['C', 'F', 'K'],
    speed: ['km/h', 'mph', 'm/s', 'knot', 'mach'],
  };

  return (
    <div className="space-y-5">
      {['basic', 'scientific'].includes(tool.action) && (
        <div className="space-y-3">
          <input type="text" value={expr} onChange={(e) => setExpr(e.target.value)} className="input-field font-mono text-lg" placeholder="e.g. sin(30) + sqrt(144) * 2" />
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {['7','8','9','/','(',' )','4','5','6','*','^','sqrt(','1','2','3','-','PI','!','0','.','+','sin(','cos(','log('].map((tok) => (
              <button key={tok} type="button" onClick={() => setExpr((p) => p + tok.trim())} className="rounded-lg border border-slate-200 bg-slate-50 py-2 font-mono text-sm font-medium hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-800">
                {tok.trim()}
              </button>
            ))}
          </div>
          {tool.action === 'scientific' && (
            <div className="flex gap-3 text-xs">
              <label className="flex items-center gap-1"><input type="radio" checked={angleMode === 'deg'} onChange={() => setAngleMode('deg')} /> Degrees</label>
              <label className="flex items-center gap-1"><input type="radio" checked={angleMode === 'rad'} onChange={() => setAngleMode('rad')} /> Radians</label>
            </div>
          )}
        </div>
      )}

      {tool.action === 'percentage' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Mode</label>
            <select value={fields.mode} onChange={(e) => setF('mode', e.target.value)} className="input-field">
              <option value="of">X% of Y</option>
              <option value="isWhat">X is what % of Y</option>
              <option value="change">% Change (X to Y)</option>
            </select>
          </div>
          {numInput('Value X', 'a')}
          {numInput('Value Y', 'b')}
        </div>
      )}

      {tool.action === 'age' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Date of Birth</label><input type="date" value={fields.dob} onChange={(e) => setF('dob', e.target.value)} className="input-field" /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Age at Date</label><input type="date" value={fields.target} onChange={(e) => setF('target', e.target.value)} className="input-field" /></div>
        </div>
      )}

      {tool.action === 'date' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Mode</label>
            <select value={fields.dateMode} onChange={(e) => setF('dateMode', e.target.value)} className="input-field">
              <option value="diff">Difference Between Dates</option>
              <option value="add">Add / Subtract Days</option>
            </select>
          </div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Start Date</label><input type="date" value={fields.startDate} onChange={(e) => setF('startDate', e.target.value)} className="input-field" /></div>
          {fields.dateMode === 'diff'
            ? <div><label className="mb-1 block text-xs font-medium text-slate-600">End Date</label><input type="date" value={fields.endDate} onChange={(e) => setF('endDate', e.target.value)} className="input-field" /></div>
            : numInput('Days (+ or -)', 'addDays')}
        </div>
      )}

      {tool.action === 'time' && (
        <div className="grid gap-3 sm:grid-cols-4">
          {numInput('Hours 1', 'h1')} {numInput('Minutes 1', 'm1')} {numInput('Seconds 1', 's1')}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Operation</label>
            <select value={fields.timeOp} onChange={(e) => setF('timeOp', e.target.value)} className="input-field">
              <option value="add">Add (+)</option><option value="sub">Subtract (-)</option>
            </select>
          </div>
          {numInput('Hours 2', 'h2')} {numInput('Minutes 2', 'm2')} {numInput('Seconds 2', 's2')}
        </div>
      )}

      {['bmi', 'bmr', 'calorie'].includes(tool.action) && (
        <div className="grid gap-4 sm:grid-cols-3">
          {numInput('Weight (kg)', 'weightKg')}
          {numInput('Height (cm)', 'heightCm')}
          {tool.action !== 'bmi' && numInput('Age (years)', 'age')}
          {tool.action !== 'bmi' && (
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Gender</label>
              <select value={fields.gender} onChange={(e) => setF('gender', e.target.value)} className="input-field"><option value="male">Male</option><option value="female">Female</option></select>
            </div>
          )}
          {tool.action === 'calorie' && (
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Activity Level</label>
              <select value={fields.activity} onChange={(e) => setF('activity', e.target.value)} className="input-field">
                <option value={1.2}>Sedentary (1.2x)</option><option value={1.375}>Lightly Active (1.375x)</option>
                <option value={1.55}>Moderately Active (1.55x)</option><option value={1.725}>Very Active (1.725x)</option>
              </select>
            </div>
          )}
        </div>
      )}

      {tool.action === 'gst' && (
        <div className="grid gap-4 sm:grid-cols-3">
          {numInput('Amount', 'amount')} {numInput('GST Rate (%)', 'rate')}
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Calculation Mode</label>
            <select value={fields.gstMode} onChange={(e) => setF('gstMode', e.target.value)} className="input-field">
              <option value="exclusive">Add GST (Exclusive)</option><option value="inclusive">Remove GST (Inclusive)</option>
            </select>
          </div>
        </div>
      )}

      {tool.action === 'discount' && <div className="grid gap-4 sm:grid-cols-3">{numInput('Original Price', 'originalPrice')}{numInput('Discount (%)', 'discountPct')}{numInput('Extra Discount (%)', 'extraDiscountPct')}</div>}
      {tool.action === 'profitLoss' && <div className="grid gap-4 sm:grid-cols-2">{numInput('Cost Price', 'costPrice')}{numInput('Selling Price', 'sellingPrice')}</div>}
      {['simpleInterest', 'compoundInterest', 'fd'].includes(tool.action) && (
        <div className="grid gap-4 sm:grid-cols-4">
          {numInput('Principal Amount', 'principal')}{numInput('Annual Rate (%)', 'annualRate')}{numInput('Duration (Years)', 'years')}
          {tool.action !== 'simpleInterest' && (
            <div><label className="mb-1 block text-xs font-medium text-slate-600">Compounding</label>
              <select value={fields.frequency} onChange={(e) => setF('frequency', e.target.value)} className="input-field">
                <option value={1}>Yearly</option><option value={2}>Half-Yearly</option><option value={4}>Quarterly</option><option value={12}>Monthly</option>
              </select>
            </div>
          )}
        </div>
      )}
      {tool.action === 'emi' && <div className="grid gap-4 sm:grid-cols-3">{numInput('Loan Amount', 'principal')}{numInput('Annual Interest Rate (%)', 'annualRate')}{numInput('Tenure (Months)', 'months')}</div>}
      {tool.action === 'sip' && <div className="grid gap-4 sm:grid-cols-3">{numInput('Monthly SIP Amount', 'monthly')}{numInput('Expected Annual Return (%)', 'annualRate')}{numInput('Investment Years', 'years')}</div>}
      {tool.action === 'rd' && <div className="grid gap-4 sm:grid-cols-3">{numInput('Monthly Deposit', 'monthly')}{numInput('Annual Interest Rate (%)', 'annualRate')}{numInput('Tenure (Months)', 'months')}</div>}

      {tool.action === 'currency' && (
        <div className="grid gap-4 sm:grid-cols-3">
          {numInput('Amount', 'amount')}
          {['fromCurrency', 'toCurrency'].map((k) => (
            <div key={k}><label className="mb-1 block text-xs font-medium text-slate-600">{k === 'fromCurrency' ? 'From' : 'To'}</label>
              <select value={fields[k]} onChange={(e) => setF(k, e.target.value)} className="input-field">
                {Object.keys(calc.FALLBACK_RATES_USD).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}

      {unitOpts[tool.action] && (
        <div className="grid gap-4 sm:grid-cols-3">
          {numInput('Value', 'unitVal')}
          <div><label className="mb-1 block text-xs font-medium text-slate-600">From</label>
            <select value={fields[`${tool.action}From`] || unitOpts[tool.action][0]} onChange={(e) => setF(`${tool.action}From`, e.target.value)} className="input-field">
              {unitOpts[tool.action].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">To</label>
            <select value={fields[`${tool.action}To`] || unitOpts[tool.action][1]} onChange={(e) => setF(`${tool.action}To`, e.target.value)} className="input-field">
              {unitOpts[tool.action].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>
      )}

      {['area', 'volume'].includes(tool.action) && (
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Shape</label>
            <select value={fields.shape} onChange={(e) => setF('shape', e.target.value)} className="input-field">
              {tool.action === 'area'
                ? <><option value="circle">Circle (a = radius)</option><option value="rectangle">Rectangle (a × b)</option><option value="triangle">Triangle (a = base, h = height)</option><option value="trapezoid">Trapezoid (a, b, h)</option><option value="ellipse">Ellipse (a, b)</option></>
                : <><option value="sphere">Sphere (a = radius)</option><option value="cube">Cube (a = side)</option><option value="prism">Rectangular Prism (a, b, h)</option><option value="cylinder">Cylinder (a = radius, h)</option><option value="cone">Cone (a = radius, h)</option></>}
            </select>
          </div>
          {numInput('Dimension a / radius', 'dimA')}
          {numInput('Dimension b', 'dimB')}
          {numInput('Height h', 'dimH')}
        </div>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={run} className="btn-primary">Calculate</button>
        <button type="button" onClick={() => { setResult(null); setError(''); }} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(result).filter(([k]) => k !== 'schedule').map(([k, v]) => (
              <div key={k} className="rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-900 dark:bg-brand-950/30">
                <div className="text-xs font-medium capitalize text-slate-500">{k.replace(/([A-Z])/g, ' $1')}</div>
                <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{String(v)}</div>
              </div>
            ))}
          </div>
          {Array.isArray(result.schedule) && result.schedule.length > 0 && (
            <div className="max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <tr><th className="p-2.5">Month</th><th className="p-2.5">EMI</th><th className="p-2.5">Principal</th><th className="p-2.5">Interest</th><th className="p-2.5">Balance</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {result.schedule.slice(0, 60).map((row) => (
                    <tr key={row.month}><td className="p-2.5">{row.month}</td><td className="p-2.5">{row.emi}</td><td className="p-2.5">{row.principal}</td><td className="p-2.5">{row.interest}</td><td className="p-2.5">{row.balance}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
