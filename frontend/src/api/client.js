import { fetchEventSource } from '@microsoft/fetch-event-source';

const BASE = '';

async function jsonFetch(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

// Documents
export const listDocuments = () => jsonFetch('/api/documents');

export async function uploadDocument(file, onProgress) {
  const form = new FormData();
  form.append('file', file);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/documents');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch (e) {
          reject(e);
        }
      } else {
        reject(new Error(`${xhr.status}: ${xhr.responseText}`));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(form);
  });
}

export const deleteDocument = (id) =>
  jsonFetch(`/api/documents/${id}`, { method: 'DELETE' });

// Conversations
export const listConversations = () => jsonFetch('/api/conversations');
export const createConversation = (title) =>
  jsonFetch('/api/conversations', {
    method: 'POST',
    body: JSON.stringify({ title: title ?? null }),
  });
export const listMessages = (id) =>
  jsonFetch(`/api/conversations/${id}/messages`);
export const deleteConversation = (id) =>
  jsonFetch(`/api/conversations/${id}`, { method: 'DELETE' });

// Chat (SSE streaming)
export function streamChat({ conversationId, message, documentIds, onSources, onToken, onDone, onError, signal }) {
  return fetchEventSource('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({
      conversation_id: conversationId,
      message,
      document_ids: documentIds || [],
    }),
    signal,
    openWhenHidden: true,
    onmessage(ev) {
      if (ev.event === 'sources') {
        try {
          onSources?.(JSON.parse(ev.data));
        } catch {
          /* ignore */
        }
      } else if (ev.event === 'token') {
        onToken?.(ev.data);
      } else if (ev.event === 'done') {
        onDone?.();
      } else if (ev.event === 'error') {
        onError?.(new Error(ev.data));
      }
    },
    onerror(err) {
      onError?.(err);
      throw err; // stop retries
    },
  });
}
