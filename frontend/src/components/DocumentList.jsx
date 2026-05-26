import { Check, FileText, Loader2, Trash2, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

const STATUS_COPY = {
  pending: 'Queued',
  processing: 'Indexing…',
  ready: 'Ready',
  failed: 'Failed',
};

export default function DocumentList({ documents, selectedIds, onToggle, onDelete }) {
  if (!documents.length) {
    return (
      <div className="px-3 py-3 text-[12px] text-ink-500 italic">
        No documents yet. Upload a PDF to begin.
      </div>
    );
  }

  return (
    <ul className="space-y-0.5">
      {documents.map((d) => {
        const selected = selectedIds.includes(d.id);
        const isReady = d.status === 'ready';
        return (
          <li
            key={d.id}
            className={clsx(
              'group flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors',
              selected ? 'bg-ink-900/5' : 'hover:bg-ink-900/5'
            )}
          >
            <button
              onClick={() => isReady && onToggle(d.id)}
              disabled={!isReady}
              title={isReady ? 'Include in retrieval' : 'Not ready yet'}
              className={clsx(
                'w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors',
                selected
                  ? 'bg-ink-900 border-ink-900 text-white'
                  : 'bg-white border-ink-300 hover:border-ink-400',
                !isReady && 'opacity-40 cursor-not-allowed'
              )}
            >
              {selected && <Check className="w-3 h-3" strokeWidth={3} />}
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-ink-500 shrink-0" />
                <span className="truncate text-[13px] text-ink-900">{d.filename}</span>
              </div>
              <div className="text-[11px] text-ink-500 flex items-center gap-1.5 mt-0.5">
                <StatusDot status={d.status} />
                <span>{STATUS_COPY[d.status] || d.status}</span>
                {isReady && (
                  <>
                    <span>·</span>
                    <span className="tabular-nums">{d.num_pages}p · {d.num_chunks} chunks</span>
                  </>
                )}
                {d.status === 'failed' && d.error && (
                  <span className="ml-1 inline-flex items-center gap-0.5 text-red-700">
                    <AlertCircle className="w-3 h-3" />
                    error
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={() => onDelete(d.id)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-ink-500 hover:text-red-700 p-1"
              title="Remove document"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function StatusDot({ status }) {
  if (status === 'processing' || status === 'pending') {
    return <Loader2 className="w-3 h-3 animate-spin text-accent" />;
  }
  return (
    <span
      className={clsx(
        'w-1.5 h-1.5 rounded-full',
        status === 'ready' && 'bg-emerald-500',
        status === 'failed' && 'bg-red-500'
      )}
    />
  );
}
