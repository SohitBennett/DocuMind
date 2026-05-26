import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { User, Sparkles } from 'lucide-react';
import SourceCitation from './SourceCitation.jsx';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';

  // Replace [^1] markers with clickable chips.
  const rendered = useMemo(() => {
    if (isUser) return message.content;
    return message.content.replace(/\[\^(\d+)\]/g, (_, n) => `<sup class="citation-chip" data-cite="${n}">${n}</sup>`);
  }, [message.content, isUser]);

  if (isUser) {
    return (
      <div className="flex justify-end animate-fade-in">
        <div className="max-w-[80%] flex items-start gap-3 flex-row-reverse">
          <div className="w-7 h-7 rounded-full bg-ink-900 text-white flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5" />
          </div>
          <div className="rounded-2xl rounded-tr-md bg-ink-900 text-white px-4 py-2.5 text-[15px] whitespace-pre-wrap leading-7">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-in">
      <div className="flex items-start gap-3 w-full">
        <div className="w-7 h-7 rounded-full bg-accent/15 text-accent flex items-center justify-center shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className={`prose-doc ${message.streaming ? 'caret' : ''}`}>
            {message.content ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
                components={{
                  sup: ({ node, ...props }) => <sup {...props} />,
                }}
              >
                {rendered}
              </ReactMarkdown>
            ) : (
              <div className="flex items-center gap-1 py-2">
                <Dot delay={0} />
                <Dot delay={150} />
                <Dot delay={300} />
              </div>
            )}
          </div>
          {!!message.sources?.length && (
            <SourceCitation sources={message.sources} />
          )}
        </div>
      </div>
    </div>
  );
}

function Dot({ delay }) {
  return (
    <span
      className="w-1.5 h-1.5 rounded-full bg-ink-400 animate-pulse-soft"
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}
