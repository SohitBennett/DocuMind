import { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import clsx from 'clsx';

export default function SourceCitation({ sources }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 border-t border-ink-200/70 pt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-[12px] text-ink-600 hover:text-ink-900 transition-colors"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span className="uppercase tracking-[0.14em] font-medium">
          {sources.length} source{sources.length === 1 ? '' : 's'}
        </span>
        <ChevronDown className={clsx('w-3.5 h-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ol className="mt-3 space-y-2">
          {sources.map((s, i) => (
            <li
              key={i}
              className="flex gap-3 rounded-md bg-ink-50 border border-ink-200/70 px-3 py-2"
            >
              <span className="text-[11px] font-semibold text-accent shrink-0 mt-0.5 tabular-nums">
                [{i + 1}]
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-medium text-ink-900 flex items-center gap-1.5">
                  <span className="truncate">{s.filename}</span>
                  {s.page != null && (
                    <span className="text-ink-500 font-normal">· p.{s.page}</span>
                  )}
                </div>
                <div className="text-[12px] text-ink-600 mt-0.5 leading-5">{s.snippet}</div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
