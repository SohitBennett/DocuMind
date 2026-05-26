import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import clsx from 'clsx';

export default function ChatInput({ onSend, onStop, streaming, disabled, disabledHint }) {
  const [value, setValue] = useState('');
  const taRef = useRef(null);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [value]);

  const submit = () => {
    const text = value.trim();
    if (!text || disabled || streaming) return;
    onSend(text);
    setValue('');
  };

  return (
    <div
      className={clsx(
        'relative rounded-2xl border bg-white transition-colors',
        'border-ink-200 focus-within:border-ink-400 focus-within:shadow-soft',
        disabled && 'opacity-60'
      )}
    >
      <textarea
        ref={taRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={
          disabled
            ? disabledHint || 'No documents available yet.'
            : 'Ask a question about your documents…'
        }
        disabled={disabled}
        rows={1}
        className="w-full resize-none bg-transparent px-4 pt-3.5 pb-12 text-[15px] leading-6
                   placeholder:text-ink-400 focus:outline-none disabled:cursor-not-allowed"
      />

      <div className="absolute left-4 bottom-3 text-[11px] text-ink-400 select-none">
        <kbd className="font-mono bg-ink-100 text-ink-600 rounded px-1.5 py-0.5">Enter</kbd> to send ·{' '}
        <kbd className="font-mono bg-ink-100 text-ink-600 rounded px-1.5 py-0.5">Shift+Enter</kbd> new line
      </div>

      {streaming ? (
        <button
          onClick={onStop}
          className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-xl bg-ink-900 text-white flex items-center justify-center hover:bg-ink-800 transition-colors"
          title="Stop"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
        </button>
      ) : (
        <button
          onClick={submit}
          disabled={disabled || !value.trim()}
          className={clsx(
            'absolute right-2.5 bottom-2.5 w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
            !disabled && value.trim()
              ? 'bg-ink-900 text-white hover:bg-ink-800'
              : 'bg-ink-100 text-ink-400 cursor-not-allowed'
          )}
          title="Send"
        >
          <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}
