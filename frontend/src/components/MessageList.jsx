import MessageBubble from './MessageBubble.jsx';

export default function MessageList({ messages, streaming }) {
  if (!messages.length) {
    return (
      <div className="text-center py-20">
        <div className="font-display text-3xl text-ink-900 italic">Ask anything.</div>
        <p className="mt-3 text-ink-600 text-[15px]">
          Pose a question and DocuMind will answer using only what's in your documents.
        </p>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto text-left">
          {SUGGESTIONS.map((s, i) => (
            <div
              key={i}
              className="px-4 py-3 rounded-lg border border-ink-200 bg-ink-50/60 text-[13px] text-ink-700"
            >
              <span className="text-ink-400 mr-2">{(i + 1).toString().padStart(2, '0')}</span>
              {s}
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} />
      ))}
    </div>
  );
}

const SUGGESTIONS = [
  'Summarise the document in five bullet points.',
  'What are the key findings or recommendations?',
  'Extract every defined term and its definition.',
  'What dates, parties, or amounts are mentioned?',
];
