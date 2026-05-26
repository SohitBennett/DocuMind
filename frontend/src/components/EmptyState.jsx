import { ArrowRight, Sparkles, FileUp, MessageSquareText } from 'lucide-react';

export default function EmptyState({ readyDocCount, onNewChat }) {
  return (
    <div className="h-full w-full flex items-center justify-center p-10">
      <div className="max-w-2xl text-center">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-ink-100 text-ink-700 text-[11px] uppercase tracking-[0.14em] mb-6">
          <Sparkles className="w-3 h-3" />
          RAG · Streaming · Citations
        </div>

        <h1 className="font-display text-[56px] leading-[1.05] text-ink-900">
          Chat with your <em className="italic text-accent">documents.</em>
        </h1>

        <p className="mt-5 text-[17px] text-ink-600 max-w-xl mx-auto leading-relaxed">
          DocuMind turns any PDF into a queryable knowledge base. Ask questions in plain
          English and get grounded answers with page-level citations — no hallucinations.
        </p>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <Step
            n="01"
            icon={FileUp}
            title="Upload a PDF"
            body="Drag a document into the sidebar. We chunk and embed it locally."
          />
          <Step
            n="02"
            icon={MessageSquareText}
            title="Start a chat"
            body="Begin a new session — your history is saved and resumable."
          />
          <Step
            n="03"
            icon={Sparkles}
            title="Ask anything"
            body="Get streamed answers, citations, and source snippets."
          />
        </div>

        <div className="mt-10">
          <button
            onClick={onNewChat}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-ink-900 text-white text-sm font-medium hover:bg-ink-800 transition-colors"
          >
            New chat
            <ArrowRight className="w-4 h-4" />
          </button>
          {readyDocCount === 0 && (
            <div className="mt-3 text-[12px] text-ink-500">
              Tip: upload at least one PDF before starting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Step({ n, icon: Icon, title, body }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] tabular-nums text-ink-400">{n}</span>
        <Icon className="w-4 h-4 text-ink-500" />
      </div>
      <div className="text-[14px] font-medium text-ink-900">{title}</div>
      <div className="text-[12.5px] text-ink-600 mt-1 leading-5">{body}</div>
    </div>
  );
}
