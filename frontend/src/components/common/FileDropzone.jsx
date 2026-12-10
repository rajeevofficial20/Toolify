import React, { useRef, useState } from 'react';
import { Upload, File as FileIcon, X } from 'lucide-react';

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

export default function FileDropzone({ accept, multiple = false, maxMb = 50, files = [], onFilesChange, label = 'Drop files here or click to browse' }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleList = (fileList) => {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    onFilesChange(multiple ? [...files, ...arr] : [arr[0]]);
  };

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleList(e.dataTransfer.files); }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${dragging ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30' : 'border-slate-300 bg-slate-50/60 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900/50'}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => { handleList(e.target.files); e.target.value = ''; }}
        />
        <Upload className="mx-auto mb-2 h-8 w-8 text-brand-600" />
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{label}</p>
        <p className="mt-1 text-xs text-slate-500">
          Max recommended browser size: {maxMb} MB · Processed locally on your device
        </p>
      </div>

      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, idx) => (
            <li key={`${f.name}-${idx}`} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
              <div className="flex min-w-0 items-center gap-2">
                <FileIcon className="h-4 w-4 shrink-0 text-brand-600" />
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">{f.name}</span>
                <span className="shrink-0 text-xs text-slate-500">({formatBytes(f.size)})</span>
              </div>
              <button
                type="button"
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
                className="ml-2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                aria-label="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
