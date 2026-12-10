import React, { useState } from 'react';
import { Copy, RotateCcw, Download, Check } from 'lucide-react';
import * as textEngine from '../../services/textEngine';

export default function TextToolUI({ tool }) {
  const [input, setInput] = useState('');
  const [inputB, setInputB] = useState('');
  const [output, setOutput] = useState('');
  const [diffRows, setDiffRows] = useState([]);
  const [caseMode, setCaseMode] = useState('title');
  const [reverseMode, setReverseMode] = useState('chars');
  const [sortOrder, setSortOrder] = useState('asc');
  const [repeatCount, setRepeatCount] = useState(5);
  const [repeatSep, setRepeatSep] = useState('\\n');
  const [findStr, setFindStr] = useState('');
  const [replaceStr, setReplaceStr] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [genCount, setGenCount] = useState(3);
  const [genUnit, setGenUnit] = useState('paragraphs');
  const [randMode, setRandMode] = useState('alphanumeric');
  const [metaNote, setMetaNote] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = textEngine.analyzeTextStats(input);
  const isCounter = ['wordCounter', 'charCounter', 'sentenceCounter', 'paragraphCounter'].includes(tool.action);

  const run = () => {
    setError('');
    setMetaNote('');
    try {
      switch (tool.action) {
        case 'caseConverter': setOutput(textEngine.convertCase(input, caseMode)); break;
        case 'uppercase': setOutput(textEngine.convertCase(input, 'upper')); break;
        case 'lowercase': setOutput(textEngine.convertCase(input, 'lower')); break;
        case 'titleCase': setOutput(textEngine.convertCase(input, 'title')); break;
        case 'reverse': setOutput(textEngine.reverseText(input, reverseMode)); break;
        case 'removeSpaces': setOutput(textEngine.removeExtraSpaces(input)); break;
        case 'removeDuplicates': {
          const r = textEngine.removeDuplicateLines(input, caseSensitive);
          setOutput(r.output);
          setMetaNote(`Removed ${r.removedCount} duplicate line(s).`);
          break;
        }
        case 'sortLines': setOutput(textEngine.sortLines(input, sortOrder, !caseSensitive)); break;
        case 'textToSlug': setOutput(textEngine.textToSlug(input)); break;
        case 'slugToText': setOutput(textEngine.slugToText(input)); break;
        case 'diff': setDiffRows(textEngine.diffTextLines(input, inputB)); break;
        case 'repeat': setOutput(textEngine.repeatText(input, repeatCount, repeatSep)); break;
        case 'replace':
        case 'findReplace': {
          const r = textEngine.findAndReplace(input, findStr, replaceStr, { useRegex: tool.action === 'findReplace' && useRegex, caseSensitive });
          setOutput(r.output);
          setMetaNote(`Replaced ${r.replacements} occurrence(s).`);
          break;
        }
        case 'loremIpsum': setOutput(textEngine.generateLoremIpsum(genCount, genUnit)); break;
        case 'randomText': setOutput(textEngine.generateRandomText(genCount, randMode)); break;
        case 'textToBinary': setOutput(textEngine.textToBinary(input)); break;
        case 'binaryToText': setOutput(textEngine.binaryToText(input)); break;
        case 'textToMorse': setOutput(textEngine.textToMorse(input)); break;
        case 'morseToText': setOutput(textEngine.morseToText(input)); break;
        case 'markdownToHtml': setOutput(textEngine.markdownToHtml(input)); break;
        default: break;
      }
    } catch (e) {
      setError(e.message || 'Processing failed.');
    }
  };

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(output); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  const handleDownload = () => {
    const ext = tool.action === 'markdownToHtml' ? 'html' : 'txt';
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${tool.slug}.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleReset = () => {
    setInput(''); setInputB(''); setOutput(''); setDiffRows([]); setError(''); setMetaNote('');
  };

  return (
    <div className="space-y-5">
      {!['loremIpsum', 'randomText'].includes(tool.action) && (
        <div className={tool.action === 'diff' ? 'grid gap-4 md:grid-cols-2' : ''}>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {tool.action === 'diff' ? 'Original Text' : 'Input Text'}
            </label>
            <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type or paste your text here..." className="input-field font-mono text-sm" />
          </div>
          {tool.action === 'diff' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Modified Text</label>
              <textarea rows={7} value={inputB} onChange={(e) => setInputB(e.target.value)} placeholder="Paste the second text to compare..." className="input-field font-mono text-sm" />
            </div>
          )}
        </div>
      )}

      {isCounter && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Words', stats.words],
            ['Characters', stats.charsWithSpaces],
            ['Chars (no spaces)', stats.charsWithoutSpaces],
            ['Sentences', stats.sentences],
            ['Paragraphs', stats.paragraphs],
            ['Lines', stats.lines],
            ['Reading Time', `${stats.readingTimeMin} min`],
            ['Avg Words/Sentence', stats.avgSentenceLen],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-xs font-medium text-slate-500">{label}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tool-specific controls */}
      <div className="flex flex-wrap items-end gap-3">
        {tool.action === 'caseConverter' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Case Mode</label>
            <select value={caseMode} onChange={(e) => setCaseMode(e.target.value)} className="input-field w-48">
              <option value="title">Title Case</option>
              <option value="upper">UPPERCASE</option>
              <option value="lower">lowercase</option>
              <option value="sentence">Sentence case</option>
              <option value="camel">camelCase</option>
              <option value="snake">snake_case</option>
              <option value="kebab">kebab-case</option>
              <option value="toggle">tOGGLE cASE</option>
            </select>
          </div>
        )}
        {tool.action === 'reverse' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Reverse Mode</label>
            <select value={reverseMode} onChange={(e) => setReverseMode(e.target.value)} className="input-field w-44">
              <option value="chars">Characters</option>
              <option value="words">Words</option>
              <option value="lines">Lines</option>
            </select>
          </div>
        )}
        {tool.action === 'sortLines' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Sort Order</label>
            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="input-field w-44">
              <option value="asc">A → Z</option>
              <option value="desc">Z → A</option>
              <option value="length">By Line Length</option>
              <option value="reverse">Reverse Order</option>
            </select>
          </div>
        )}
        {tool.action === 'repeat' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Repetitions</label>
              <input type="number" min={1} max={1000} value={repeatCount} onChange={(e) => setRepeatCount(e.target.value)} className="input-field w-28" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Separator</label>
              <input type="text" value={repeatSep} onChange={(e) => setRepeatSep(e.target.value)} className="input-field w-32" />
            </div>
          </>
        )}
        {['replace', 'findReplace'].includes(tool.action) && (
          <>
            <div className="flex-1 min-w-[160px]">
              <label className="mb-1 block text-xs font-medium text-slate-600">Find</label>
              <input type="text" value={findStr} onChange={(e) => setFindStr(e.target.value)} className="input-field" placeholder="Text or pattern..." />
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="mb-1 block text-xs font-medium text-slate-600">Replace With</label>
              <input type="text" value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} className="input-field" placeholder="Replacement..." />
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} /> Case sensitive
            </label>
            {tool.action === 'findReplace' && (
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} /> Regex
              </label>
            )}
          </>
        )}
        {tool.action === 'loremIpsum' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Count</label>
              <input type="number" min={1} max={50} value={genCount} onChange={(e) => setGenCount(e.target.value)} className="input-field w-28" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Unit</label>
              <select value={genUnit} onChange={(e) => setGenUnit(e.target.value)} className="input-field w-40">
                <option value="paragraphs">Paragraphs</option>
                <option value="sentences">Sentences</option>
                <option value="words">Words</option>
              </select>
            </div>
          </>
        )}
        {tool.action === 'randomText' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Length / Count</label>
              <input type="number" min={1} max={2000} value={genCount} onChange={(e) => setGenCount(e.target.value)} className="input-field w-28" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Format</label>
              <select value={randMode} onChange={(e) => setRandMode(e.target.value)} className="input-field w-44">
                <option value="alphanumeric">Alphanumeric</option>
                <option value="letters">Letters Only</option>
                <option value="hex">Hexadecimal</option>
                <option value="words">Random Words</option>
              </select>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {!isCounter && <button type="button" onClick={run} className="btn-primary">Process Text</button>}
        <button type="button" onClick={handleReset} className="btn-secondary"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {metaNote && <div className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">{metaNote}</div>}

      {tool.action === 'diff' && diffRows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 font-mono text-xs dark:border-slate-800">
          {diffRows.map((row, idx) => (
            <div key={idx} className={`flex gap-3 px-3 py-1 ${row.type === 'added' ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' : row.type === 'removed' ? 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200' : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}>
              <span className="w-6 shrink-0 select-none font-bold">{row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' '}</span>
              <span className="whitespace-pre-wrap break-all">{row.text}</span>
            </div>
          ))}
        </div>
      )}

      {output && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">Output</label>
            <div className="flex gap-2">
              <button type="button" onClick={handleCopy} className="btn-secondary py-1.5 text-xs">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={handleDownload} className="btn-secondary py-1.5 text-xs">
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            </div>
          </div>
          <textarea rows={7} readOnly value={output} className="input-field bg-slate-50 font-mono text-sm dark:bg-slate-950" />
          {tool.action === 'markdownToHtml' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 prose prose-slate max-w-none dark:border-slate-800 dark:bg-slate-900" dangerouslySetInnerHTML={{ __html: output }} />
          )}
        </div>
      )}
    </div>
  );
}
