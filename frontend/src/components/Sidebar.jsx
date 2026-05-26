import { Plus, MessageSquareText, FileText } from 'lucide-react';
import DocumentUpload from './DocumentUpload.jsx';
import DocumentList from './DocumentList.jsx';
import ConversationList from './ConversationList.jsx';

export default function Sidebar({
  documents,
  conversations,
  activeConversationId,
  selectedDocIds,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onUploadDocument,
  onDeleteDocument,
  onToggleDoc,
}) {
  return (
    <aside className="w-[320px] shrink-0 h-full border-r border-ink-200/70 bg-ink-50 flex flex-col">
      {/* Brand */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-ink-900 flex items-center justify-center">
            <span className="font-display italic text-white text-lg leading-none">D</span>
          </div>
          <div className="leading-tight">
            <div className="font-display text-[20px] text-ink-900">DocuMind</div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-ink-500">
              Document intelligence
            </div>
          </div>
        </div>
      </div>

      {/* New chat */}
      <div className="px-5 pb-4">
        <button
          onClick={onNewChat}
          className="w-full h-10 rounded-lg bg-ink-900 hover:bg-ink-800 text-white text-sm font-medium
                     flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New chat
        </button>
      </div>

      {/* Documents */}
      <div className="px-5">
        <SectionHeader icon={FileText} label="Documents" count={documents.length} />
      </div>
      <div className="px-5 pb-3">
        <DocumentUpload onUpload={onUploadDocument} />
      </div>
      <div className="px-2 flex-shrink-0 max-h-[34vh] overflow-y-auto">
        <DocumentList
          documents={documents}
          selectedIds={selectedDocIds}
          onToggle={onToggleDoc}
          onDelete={onDeleteDocument}
        />
      </div>

      {/* Conversations */}
      <div className="px-5 mt-4">
        <SectionHeader
          icon={MessageSquareText}
          label="Conversations"
          count={conversations.length}
        />
      </div>
      <div className="px-2 flex-1 min-h-0 overflow-y-auto pb-4">
        <ConversationList
          conversations={conversations}
          activeId={activeConversationId}
          onSelect={onSelectConversation}
          onDelete={onDeleteConversation}
        />
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-ink-200/70 text-[11px] text-ink-500 flex items-center justify-between">
        <span>v1.0 · Gemini + Chroma</span>
        <a
          href="https://github.com"
          target="_blank"
          rel="noreferrer"
          className="hover:text-ink-900 transition-colors"
        >
          source ↗
        </a>
      </div>
    </aside>
  );
}

function SectionHeader({ icon: Icon, label, count }) {
  return (
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-ink-500 font-medium">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <span className="text-[11px] text-ink-400 tabular-nums">{count}</span>
    </div>
  );
}
