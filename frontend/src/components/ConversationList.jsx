import { Trash2 } from 'lucide-react';
import clsx from 'clsx';

export default function ConversationList({ conversations, activeId, onSelect, onDelete }) {
  if (!conversations.length) {
    return (
      <div className="px-3 py-3 text-[12px] text-ink-500 italic">No conversations yet.</div>
    );
  }
  return (
    <ul className="space-y-0.5">
      {conversations.map((c) => {
        const active = c.id === activeId;
        return (
          <li
            key={c.id}
            className={clsx(
              'group flex items-center gap-2 pl-3 pr-2 py-2 rounded-md cursor-pointer text-sm transition-colors',
              active ? 'bg-ink-900 text-white' : 'hover:bg-ink-900/5 text-ink-800'
            )}
            onClick={() => onSelect(c.id)}
          >
            <span className="flex-1 truncate">{c.title}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('Delete this conversation?')) onDelete(c.id);
              }}
              className={clsx(
                'opacity-0 group-hover:opacity-100 transition-opacity p-1',
                active ? 'text-white/60 hover:text-white' : 'text-ink-500 hover:text-red-700'
              )}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
