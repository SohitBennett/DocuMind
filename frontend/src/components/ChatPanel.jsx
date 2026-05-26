import { useEffect, useMemo, useRef } from 'react';
import { Files } from 'lucide-react';
import { useChat } from '../hooks/useChat.js';
import MessageList from './MessageList.jsx';
import ChatInput from './ChatInput.jsx';

export default function ChatPanel({ conversationId, documents, selectedDocIds }) {
  const { messages, streaming, error, send, stop } = useChat(conversationId, selectedDocIds);
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const scopeLabel = useMemo(() => {
    if (!selectedDocIds.length) {
      const ready = documents.filter((d) => d.status === 'ready').length;
      return `All documents · ${ready} ready`;
    }
    if (selectedDocIds.length === 1) {
      const doc = documents.find((d) => d.id === selectedDocIds[0]);
      return doc ? doc.filename : '1 document';
    }
    return `${selectedDocIds.length} documents selected`;
  }, [selectedDocIds, documents]);

  const readyDocs = documents.filter((d) => d.status === 'ready');
  const noDocs = readyDocs.length === 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <header className="h-14 px-6 border-b border-ink-200/70 flex items-center justify-between bg-white/80 backdrop-blur">
        <div className="flex items-center gap-2 text-[13px] text-ink-600">
          <Files className="w-4 h-4 text-ink-500" />
          <span className="truncate">{scopeLabel}</span>
        </div>
        <div className="text-[11px] uppercase tracking-[0.14em] text-ink-400">
          DocuMind chat
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-8">
          <MessageList messages={messages} streaming={streaming} />
          {error && (
            <div className="mt-4 rounded-md border border-red-100 bg-red-50 text-red-800 text-sm px-3 py-2">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-ink-200/70 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <ChatInput
            onSend={send}
            onStop={stop}
            streaming={streaming}
            disabled={noDocs}
            disabledHint="Upload and wait for at least one document to finish indexing."
          />
        </div>
      </div>
    </div>
  );
}
