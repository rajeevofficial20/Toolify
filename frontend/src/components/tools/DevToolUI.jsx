import React, { useState } from 'react';
import { Copy, RotateCcw, Check } from 'lucide-react';
import * as dev from '../../services/devEngine';

export default function DevToolUI({ tool }) {
  const [input, setInput] = useState('');
  const [pattern, setPattern] = useState('\\b[A-Z][a-z]+\\b');
  const [flags, setFlags] = useState('g');
  const [indent, setIndent] = useState(2);
  const [count, setCount] = useState(5);
  const [pwdLen, setPwdLen] = useState(16);
  const [colorHex, setColorHex] = useState('#2563eb');
  const [output, setOutput] = useState('');
  const [structured, setStructured] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const run = async () => {
    setError('');
    setOutput('');
    setStructured(null);
    try {
      switch (tool.action) {
        case 'jsonFormat': setOutput(dev.formatJSON(input, indent)); break;
        case 'jsonValidate': setStructured(dev.validateJSON(input)); break;
        case 'jsonMinify': setOutput(dev.minifyJSON(input)); break;
        case 'xmlFormat': setOutput(dev.formatXML(input, indent)); break;
        case 'xmlValidate': setStructured(dev.validateXML(input)); break;
        case 'htmlFormat': setOutput(dev.formatHTML(input, indent)); break;
        case 'htmlMinify': setOutput(dev.minifyHTML(input)); break;
        case 'cssFormat': setOutput(dev.formatCSS(input, indent)); break;
        case 'cssMinify': setOutput(dev.minifyCSS(input)); break;
        case 'jsFormat': setOutput(dev.formatJS(input, indent)); break;
        case 'jsMinify': setOutput(dev.minifyJS(input)); break;
        case 'sqlFormat': setOutput(dev.formatSQL(input)); break;
        case 'base64Encode': setOutput(dev.encodeBase64(input)); break;
        case 'base64Decode': setOutput(dev.decodeBase64(input)); break;
        case 'urlEncode': setOutput(dev.encodeURL(input)); break;
        case 'urlDecode': setOutput(dev.decodeURL(input)); break;
        case 'htmlEntityEncode': setOutput(dev.encodeHtmlEntities(input)); break;
        case 'htmlEntityDecode': setOutput(dev.decodeHtmlEntities(input)); break;
        case 'uuid': setOutput(dev.generateUUIDs(count).join('\n')); break;
        case 'password': setStructured(dev.generatePassword({ length: pwdLen })); break;
        case 'hash': setStructured(await dev.generateHashes(input)); break;
        case 'jwtDecode': setStructured(dev.decodeJWT(input)); break;
        case 'regex': setStructured(dev.testRegex(pattern, flags, input)); break;
        case 'timestamp': setStructured(dev.convertTimestamp(input)); break;
        case 'color': setStructured(dev.convertColor(colorHex)); break;
        default: break;
      }
    } catch (e) {
      setError(e.message || 'Execution failed.');
    }
  };

  const copyText = async (txt) => {
    try { await navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  return (
    <div className="space-y-5">
      {tool.action === 'regex' && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-3"><label className="mb-1 block text-xs font-medium text-slate-600">Regular Expression Pattern</label><input value={pattern} onChange={(e) => setPattern(e.target.value)} className="input-field font-mono" /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Flags</label><input value={flags} onChange={(e) => setFlags(e.target.value)} className="input-field font-mono" /></div>
        </div>
      )}

      {tool.action === 'color' && (
        <div className="flex items-center gap-4">
          <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#2563eb'} onChange={(e) => setColorHex(e.target.value)} className="h-12 w-16 cursor-pointer rounded-lg border border-slate-300" />
          <input type="text" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="input-field w-44 font-mono" placeholder="#2563eb" />
        </div>
      )}

      {tool.action === 'uuid' && (
        <div><label className="mb-1 block text-xs font-medium text-slate-600">Quantity</label><input type="number" min={1} max={100} value={count} onChange={(e) => setCount(e.target.value)} className="input-field w-32" /></div>
      )}

      {tool.action === 'password' && (
        <div><label className="mb-1 block text-xs font-medium text-slate-600">Password Length ({pwdLen})</label><input type="range" min={8} max={64} value={pwdLen} onChange={(e) => setPwdLen(Number(e.target.value))} className="w-64" /></div>
      )}

      {!['uuid', 'password', 'color'].includes(tool.action) && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            {tool.action === 'timestamp' ? 'Unix Timestamp or ISO Date (leave empty for current time)' : 'Input'}
          </label>
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} className="input-field font-mono text-sm" placeholder="Paste code, JSON, JWT, or text..." />
        </div>
      )}

      {['jsonFormat', 'xmlFormat', 'htmlFormat', 'cssFormat', 'jsFormat'].includes(tool.action) && (
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Indentation Spaces</label>
          <select value={indent} onChange={(e) => setIndent(Number(e.target.value))} className="input-field w-32"><option value={2}>2 spaces</option><option value={4}>4 spaces</option></select>
        </div>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={run} className="btn-primary">Run Tool</button>
        <button type="button" onClick={() => { setInput(''); setOutput(''); setStructured(null); setError(''); }} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {output && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Output</span>
            <button type="button" onClick={() => copyText(output)} className="btn-secondary py-1.5 text-xs">
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <textarea rows={8} readOnly value={output} className="input-field bg-slate-50 font-mono text-sm dark:bg-slate-950" />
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
