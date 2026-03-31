"use client";

import { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";

interface Session {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: any[];
  createdAt: string;
}

interface ToolStatus {
  tool: string;
  label: string;
  status: "running" | "done" | "error";
}

export default function Home() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toolProgress, setToolProgress] = useState<ToolStatus[]>([]);

  // ── Load sessions on mount ──
  useEffect(() => {
    loadSessions();
  }, []);

  // ── Load messages when active session changes ──
  useEffect(() => {
    setToolProgress([]);
    if (activeSessionId) {
      loadMessages(activeSessionId);
    } else {
      setMessages([]);
    }
  }, [activeSessionId]);

  async function loadSessions() {
    try {
      const res = await fetch("/api/sessions");
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
    }
  }

  async function loadMessages(sessionId: string) {
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  }

  async function createSession() {
    // Don't create a DB session immediately — just reset to clean state.
    // The session will be auto-created when the user sends the first message.
    setActiveSessionId(null);
    setMessages([]);
    setToolProgress([]);
  }

  async function deleteSession(id: string) {
    try {
      await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
    setDeleteTarget(null);
  }

  async function pinSession(id: string, pinned: boolean) {
    try {
      await fetch(`/api/sessions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned }),
      });
      setSessions((prev) =>
        prev
          .map((s) => (s.id === id ? { ...s, pinned } : s))
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return (
              new Date(b.updatedAt).getTime() -
              new Date(a.updatedAt).getTime()
            );
          })
      );
    } catch (err) {
      console.error("Failed to pin session:", err);
    }
  }

  async function renameSession(id: string, title: string) {
    try {
      await fetch(`/api/sessions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      setSessions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, title } : s))
      );
    } catch (err) {
      console.error("Failed to rename session:", err);
    }
  }

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      let sessionId = activeSessionId;

      // Auto-create session if needed
      if (!sessionId) {
        try {
          const res = await fetch("/api/sessions", { method: "POST" });
          if (!res.ok) return;
          const session = await res.json();
          setSessions((prev) => [session, ...prev]);
          setActiveSessionId(session.id);
          sessionId = session.id;
        } catch {
          return;
        }
      }

      // Optimistically add user message
      const userMsg: Message = {
        id: `temp-${Date.now()}`,
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);
      setToolProgress([]);

      // Track tool calls for this message to embed them in the answer
      const currentToolCalls: { tool: string; label: string; success?: boolean }[] = [];

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, message: text }),
        });

        if (!res.ok || !res.body) {
          throw new Error("Chat request failed");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const event = JSON.parse(line);

              switch (event.type) {
                case "tool_start":
                  currentToolCalls.push({
                    tool: event.tool,
                    label: event.label,
                  });
                  setToolProgress((prev) => [
                    ...prev,
                    {
                      tool: event.tool,
                      label: event.label,
                      status: "running",
                    },
                  ]);
                  break;

                case "tool_end":
                  // Update the tracked tool call with success status
                  const tc = currentToolCalls.find((c) => c.tool === event.tool);
                  if (tc) tc.success = event.success;
                  setToolProgress((prev) =>
                    prev.map((t) =>
                      t.tool === event.tool
                        ? { ...t, status: event.success ? "done" : "error" }
                        : t
                    )
                  );
                  break;

                case "stream_start":
                  // Add a placeholder assistant message for streaming
                  setToolProgress([]);
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: `streaming-${Date.now()}`,
                      role: "assistant",
                      content: "",
                      toolCalls: [...currentToolCalls],
                      createdAt: new Date().toISOString(),
                    },
                  ]);
                  break;

                case "stream_chunk":
                  // Append chunk to the last (streaming) message
                  setMessages((prev) => {
                    const updated = [...prev];
                    const last = updated[updated.length - 1];
                    if (last && last.role === "assistant") {
                      updated[updated.length - 1] = {
                        ...last,
                        content: last.content + event.content,
                      };
                    }
                    return updated;
                  });
                  break;

                case "stream_end":
                  // Streaming complete, nothing extra needed
                  break;

                case "answer":
                  // Final answer — replace streaming message with final content
                  setMessages((prev) => {
                    const updated = [...prev];
                    const lastIdx = updated.length - 1;
                    if (lastIdx >= 0 && updated[lastIdx].role === "assistant") {
                      updated[lastIdx] = {
                        ...updated[lastIdx],
                        content: event.content,
                        toolCalls: [...currentToolCalls],
                      };
                    } else {
                      updated.push({
                        id: `answer-${Date.now()}`,
                        role: "assistant",
                        content: event.content,
                        toolCalls: [...currentToolCalls],
                        createdAt: new Date().toISOString(),
                      });
                    }
                    return updated;
                  });
                  setToolProgress([]);
                  break;

                case "done":
                  // Reload real data from DB (toolCalls are persisted there too)
                  if (sessionId) loadMessages(sessionId);
                  loadSessions();
                  break;
              }
            } catch {
              // Skip malformed JSON lines
            }
          }
        }
      } catch (err) {
        console.error("Send message error:", err);
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: "⚠️ Something went wrong. Please try again.",
            createdAt: new Date().toISOString(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [activeSessionId, isLoading]
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-white dark:bg-slate-950">
      {/* Sidebar */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          // Only close on mobile
          if (window.innerWidth < 768) setSidebarOpen(false);
        }}
        onCreateSession={createSession}
        onDeleteSession={(session) => setDeleteTarget(session)}
        onPinSession={pinSession}
        onRenameSession={renameSession}
      />

      {/* Main Chat Area */}
      <ChatArea
        messages={messages}
        isLoading={isLoading}
        toolProgress={toolProgress}
        onSendMessage={sendMessage}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
        activeSessionId={activeSessionId}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteConfirmModal
          sessionTitle={deleteTarget.title}
          onConfirm={() => deleteSession(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
