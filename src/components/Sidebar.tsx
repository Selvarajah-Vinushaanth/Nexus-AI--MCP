"use client";

import { useState } from "react";
import {
  Plus,
  Pin,
  Trash2,
  Edit3,
  PanelLeftClose,
  MessageSquare,
  Search,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";

interface Session {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

interface SidebarProps {
  sessions: Session[];
  activeSessionId: string | null;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (session: Session) => void;
  onPinSession: (id: string, pinned: boolean) => void;
  onRenameSession: (id: string, title: string) => void;
}

export default function Sidebar({
  sessions,
  activeSessionId,
  sidebarOpen,
  onToggleSidebar,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onPinSession,
  onRenameSession,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [search, setSearch] = useState("");

  const filtered = sessions.filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase())
  );

  const pinnedSessions = filtered.filter((s) => s.pinned);
  const unpinnedSessions = filtered.filter((s) => !s.pinned);

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-sm"
          onClick={onToggleSidebar}
        />
      )}

      <aside
        className={`sidebar-panel fixed md:relative z-50 flex flex-col h-full bg-gray-50/95 dark:bg-slate-900/95 backdrop-blur-md border-r border-gray-200/80 dark:border-slate-800/80 ${
          sidebarOpen ? "sidebar-open" : "sidebar-closed"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm shadow-indigo-500/20">
              <span className="text-white text-xs font-bold">N</span>
            </div>
            <h1 className="font-semibold text-[15px] text-gray-800 dark:text-slate-200">
              NexusAI
            </h1>
          </div>
          <div className="flex items-center gap-0.5">
            <ThemeToggle />
            <button
              onClick={onToggleSidebar}
              className="p-2 rounded-lg hover:bg-gray-200/80 dark:hover:bg-slate-800 transition-colors"
              title="Close sidebar"
            >
              <PanelLeftClose size={18} className="text-gray-500 dark:text-slate-400" />
            </button>
          </div>
        </div>

        {/* New Chat + Search */}
        <div className="p-3 space-y-2">
          <button
            onClick={onCreateSession}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white text-sm font-medium transition-all shadow-sm shadow-indigo-500/20 active:scale-[0.98]"
          >
            <Plus size={16} strokeWidth={2.5} /> New Chat
          </button>
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
            <input
              type="text"
              placeholder="Search chats..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 placeholder:text-gray-400 dark:placeholder:text-slate-500 transition-shadow"
            />
          </div>
        </div>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {/* Pinned section */}
          {pinnedSessions.length > 0 && (
            <div className="mb-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500 px-3 py-1.5">
                Pinned
              </p>
              <div className="space-y-0.5">
                {pinnedSessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    isActive={activeSessionId === session.id}
                    isEditing={editingId === session.id}
                    editTitle={editTitle}
                    onSelect={() => onSelectSession(session.id)}
                    onStartEdit={() => {
                      setEditingId(session.id);
                      setEditTitle(session.title);
                    }}
                    onChangeEdit={setEditTitle}
                    onFinishEdit={() => {
                      if (editTitle.trim()) onRenameSession(session.id, editTitle.trim());
                      setEditingId(null);
                    }}
                    onCancelEdit={() => setEditingId(null)}
                    onPin={() => onPinSession(session.id, !session.pinned)}
                    onDelete={() => onDeleteSession(session)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* All chats */}
          {unpinnedSessions.length > 0 && (
            <div>
              {pinnedSessions.length > 0 && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500 px-3 py-1.5">
                  Chats
                </p>
              )}
              <div className="space-y-0.5">
                {unpinnedSessions.map((session) => (
                  <SessionItem
                    key={session.id}
                    session={session}
                    isActive={activeSessionId === session.id}
                    isEditing={editingId === session.id}
                    editTitle={editTitle}
                    onSelect={() => onSelectSession(session.id)}
                    onStartEdit={() => {
                      setEditingId(session.id);
                      setEditTitle(session.title);
                    }}
                    onChangeEdit={setEditTitle}
                    onFinishEdit={() => {
                      if (editTitle.trim()) onRenameSession(session.id, editTitle.trim());
                      setEditingId(null);
                    }}
                    onCancelEdit={() => setEditingId(null)}
                    onPin={() => onPinSession(session.id, !session.pinned)}
                    onDelete={() => onDeleteSession(session)}
                  />
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 && (
            <p className="text-center text-sm text-gray-400 dark:text-slate-500 py-8">
              {search ? "No matching chats" : "No chats yet. Start a new one!"}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-2.5 border-t border-gray-200/80 dark:border-slate-800/80 text-[11px] text-center text-gray-400 dark:text-slate-600">
          NexusAI v2.0 · Powered by MCP
        </div>
      </aside>
    </>
  );
}

/* ── Session Item ── */

function SessionItem({
  session,
  isActive,
  isEditing,
  editTitle,
  onSelect,
  onStartEdit,
  onChangeEdit,
  onFinishEdit,
  onCancelEdit,
  onPin,
  onDelete,
}: {
  session: { id: string; title: string; pinned: boolean };
  isActive: boolean;
  isEditing: boolean;
  editTitle: string;
  onSelect: () => void;
  onStartEdit: () => void;
  onChangeEdit: (title: string) => void;
  onFinishEdit: () => void;
  onCancelEdit: () => void;
  onPin: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
        isActive
          ? "bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300"
          : "hover:bg-gray-100 dark:hover:bg-slate-800"
      }`}
      onClick={onSelect}
    >
      {session.pinned && (
        <Pin size={12} className="text-amber-500 flex-shrink-0 fill-amber-500" />
      )}
      <MessageSquare size={15} className="flex-shrink-0 opacity-40" />

      {isEditing ? (
        <input
          autoFocus
          value={editTitle}
          onChange={(e) => onChangeEdit(e.target.value)}
          onBlur={onFinishEdit}
          onKeyDown={(e) => {
            if (e.key === "Enter") onFinishEdit();
            if (e.key === "Escape") onCancelEdit();
          }}
          className="flex-1 bg-transparent border-b border-indigo-500 outline-none text-sm min-w-0"
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="flex-1 text-sm truncate">{session.title}</span>
      )}

      {/* Hover action buttons */}
      <div className="hidden group-hover:flex items-center gap-0.5 flex-shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onStartEdit();
          }}
          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-slate-700"
          title="Rename"
        >
          <Edit3 size={13} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPin();
          }}
          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-slate-700"
          title={session.pinned ? "Unpin" : "Pin"}
        >
          <Pin
            size={13}
            className={session.pinned ? "text-amber-500 fill-amber-500" : ""}
          />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-500/20 text-red-500"
          title="Delete"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}
