import { useCallback, useRef, useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import clsx from 'clsx';

export default function DocumentUpload({ onUpload }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const handleFiles = useCallback(
    async (files) => {
      if (!files?.length) return;
      setError(null);
      setBusy(true);
      try {
        for (const f of files) {
          setProgress(0);
          await onUpload(f, setProgress);
        }
      } catch (e) {
        setError(e.message || 'Upload failed');
      } finally {
        setBusy(false);
        setProgress(0);
      }
    },
    [onUpload]
  );

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handleFiles(Array.from(e.dataTransfer.files).filter((f) => f.name.toLowerCase().endsWith('.pdf')));
        }}
        className={clsx(
          'block cursor-pointer rounded-lg border border-dashed bg-white px-3 py-3 transition-colors',
          drag ? 'border-accent bg-accent/5' : 'border-ink-200 hover:border-ink-300',
          busy && 'pointer-events-none opacity-80'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(Array.from(e.target.files || []))}
        />
        <div className="flex items-center gap-2.5 text-sm text-ink-700">
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
          ) : (
            <Upload className="w-4 h-4 text-ink-500" />
          )}
          <div className="flex-1 min-w-0">
            <div className="font-medium text-[13px] truncate">
              {busy ? 'Uploading…' : 'Upload PDF'}
            </div>
            <div className="text-[11px] text-ink-500 truncate">
              {busy ? `${Math.round(progress * 100)}%` : 'Drop a file or click to browse'}
            </div>
          </div>
        </div>
        {busy && (
          <div className="mt-2 h-[3px] w-full rounded-full bg-ink-100 overflow-hidden">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${Math.max(5, Math.round(progress * 100))}%` }}
            />
          </div>
        )}
      </label>
      {error && (
        <div className="mt-2 text-[11px] text-red-700 bg-red-50 border border-red-100 rounded px-2 py-1">
          {error}
        </div>
      )}
    </div>
  );
}
