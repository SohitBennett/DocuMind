import { useCallback, useEffect, useRef, useState } from 'react';
import { listMessages, streamChat } from '../api/client';

export function useChat(conversationId, selectedDocumentIds) {
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setError(null);
    listMessages(conversationId)
      .then((msgs) => {
        if (!cancelled) setMessages(msgs);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  const send = useCallback(
    async (text) => {
      if (!conversationId || !text.trim() || streaming) return;
      setError(null);

      const userMsg = {
        id: `tmp-${Date.now()}`,
        role: 'user',
        content: text,
        sources: [],
        created_at: new Date().toISOString(),
      };
      const assistantMsg = {
        id: `tmp-${Date.now() + 1}`,
        role: 'assistant',
        content: '',
        sources: [],
        created_at: new Date().toISOString(),
        streaming: true,
      };
      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamChat({
          conversationId,
          message: text,
          documentIds: selectedDocumentIds,
          signal: controller.signal,
          onSources: (sources) => {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant') next[next.length - 1] = { ...last, sources };
              return next;
            });
          },
          onToken: (chunk) => {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant') {
                next[next.length - 1] = { ...last, content: last.content + chunk };
              }
              return next;
            });
          },
          onDone: () => {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant') next[next.length - 1] = { ...last, streaming: false };
              return next;
            });
            setStreaming(false);
          },
          onError: (e) => {
            setError(e.message || 'Streaming error');
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant') next[next.length - 1] = { ...last, streaming: false };
              return next;
            });
            setStreaming(false);
          },
        });
      } catch (e) {
        if (e.name !== 'AbortError') setError(e.message || 'Request failed');
        setStreaming(false);
      }
    },
    [conversationId, selectedDocumentIds, streaming]
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
  }, []);

  return { messages, streaming, error, send, stop };
}
