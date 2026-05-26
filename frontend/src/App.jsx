import { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import EmptyState from './components/EmptyState.jsx';
import {
  createConversation,
  deleteConversation,
  deleteDocument,
  listConversations,
  listDocuments,
  uploadDocument,
} from './api/client';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [selectedDocIds, setSelectedDocIds] = useState([]); // [] = all docs

  const refreshDocuments = useCallback(async () => {
    try {
      setDocuments(await listDocuments());
    } catch (e) {
      console.error(e);
    }
  }, []);

  const refreshConversations = useCallback(async () => {
    try {
      const convos = await listConversations();
      setConversations(convos);
      return convos;
    } catch (e) {
      console.error(e);
      return [];
    }
  }, []);

  useEffect(() => {
    refreshDocuments();
    refreshConversations();
  }, [refreshDocuments, refreshConversations]);

  // Poll documents while any are processing.
  useEffect(() => {
    const anyProcessing = documents.some(
      (d) => d.status === 'pending' || d.status === 'processing'
    );
    if (!anyProcessing) return;
    const id = setInterval(refreshDocuments, 2500);
    return () => clearInterval(id);
  }, [documents, refreshDocuments]);

  const handleNewChat = useCallback(async () => {
    const convo = await createConversation(null);
    setConversations((prev) => [convo, ...prev]);
    setActiveConversationId(convo.id);
  }, []);

  const handleDeleteConversation = useCallback(
    async (id) => {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) setActiveConversationId(null);
    },
    [activeConversationId]
  );

  const handleUpload = useCallback(
    async (file, onProgress) => {
      const doc = await uploadDocument(file, onProgress);
      setDocuments((prev) => [doc, ...prev]);
    },
    []
  );

  const handleDeleteDocument = useCallback(
    async (id) => {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setSelectedDocIds((prev) => prev.filter((x) => x !== id));
    },
    []
  );

  const toggleDocSelection = useCallback((id) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const readyDocCount = useMemo(
    () => documents.filter((d) => d.status === 'ready').length,
    [documents]
  );

  return (
    <div className="h-screen w-screen flex bg-ink-50 text-ink-900 overflow-hidden">
      <Sidebar
        documents={documents}
        conversations={conversations}
        activeConversationId={activeConversationId}
        selectedDocIds={selectedDocIds}
        onSelectConversation={setActiveConversationId}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onUploadDocument={handleUpload}
        onDeleteDocument={handleDeleteDocument}
        onToggleDoc={toggleDocSelection}
      />
      <main className="flex-1 flex flex-col min-w-0 bg-white">
        {activeConversationId ? (
          <ChatPanel
            conversationId={activeConversationId}
            documents={documents}
            selectedDocIds={selectedDocIds}
          />
        ) : (
          <EmptyState
            readyDocCount={readyDocCount}
            onNewChat={handleNewChat}
          />
        )}
      </main>
    </div>
  );
}
