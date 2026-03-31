"use client";

import { useState, useRef, useEffect } from "react";
import { Send, PanelLeft, Loader2, Sparkles, ArrowDown } from "lucide-react";
import MessageBubble from "./MessageBubble";
import ToolProgress from "./ToolProgress";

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

interface ChatAreaProps {
  messages: Message[];
  isLoading: boolean;
  toolProgress: ToolStatus[];
  onSendMessage: (text: string) => void;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
  activeSessionId: string | null;
}

const SUGGESTIONS = [
  { icon: "✨", text: "Explain how neural networks work" },
  { icon: "🔍", text: "Search for latest AI trends" },
  { icon: "📰", text: "News about technology" },
  { icon: "🌤️", text: "Weather in Tokyo" },
  { icon: "📚", text: "Wikipedia: Quantum Computing" },
  { icon: "📖", text: "Define serendipity" },
  { icon: "🌐", text: "Fetch https://example.com" },
  { icon: "💱", text: "Convert 100 USD to EUR" },
  { icon: "🐙", text: "GitHub user torvalds" },
  { icon: "💬", text: "Quick answer: population of Japan" },
  { icon: "🌍", text: "IP info for 8.8.8.8" },
  { icon: "😄", text: "Tell me a programming joke" },
  { icon: "🕐", text: "What time is it in Jaffna?" },
  { icon: "🌐", text: "Translate hello to Tamil" },
  { icon: "🧮", text: "Calculate sqrt(144) + 2^10" },
  { icon: "📱", text: "Generate QR code for https://github.com" },
];

const ALL_TOOLS = [
  { icon: "✨", name: "Gemini AI", desc: "Code, Math, Creative Writing", gradient: "from-violet-500 to-purple-600" },
  { icon: "🔍", name: "Web Search", desc: "Search the internet", gradient: "from-blue-500 to-blue-600" },
  { icon: "📰", name: "News", desc: "Latest headlines & articles", gradient: "from-red-500 to-rose-600" },
  { icon: "🌤️", name: "Weather", desc: "Real-time weather data", gradient: "from-amber-400 to-orange-500" },
  { icon: "📚", name: "Wikipedia", desc: "Encyclopedia lookups", gradient: "from-emerald-500 to-green-600" },
  { icon: "📖", name: "Dictionary", desc: "Word definitions", gradient: "from-purple-500 to-violet-600" },
  { icon: "🌐", name: "URL Fetch", desc: "Fetch any webpage", gradient: "from-cyan-500 to-teal-600" },
  { icon: "💱", name: "Currency", desc: "Exchange rates & convert", gradient: "from-green-500 to-emerald-600" },
  { icon: "🐙", name: "GitHub", desc: "Users & repositories", gradient: "from-gray-600 to-gray-800" },
  { icon: "😄", name: "Jokes", desc: "Random fun jokes", gradient: "from-yellow-400 to-amber-500" },
  { icon: "🕐", name: "World Time", desc: "Time in any timezone", gradient: "from-sky-500 to-blue-600" },
  { icon: "🌍", name: "IP Lookup", desc: "IP geolocation info", gradient: "from-teal-500 to-cyan-600" },
  { icon: "💬", name: "Quick Answer", desc: "Instant fact answers", gradient: "from-indigo-500 to-blue-600" },
  { icon: "🌐", name: "Translator", desc: "40+ languages supported", gradient: "from-rose-500 to-pink-600" },
  { icon: "🧮", name: "Calculator", desc: "Math & expressions", gradient: "from-orange-500 to-amber-600" },
  { icon: "📱", name: "QR Code", desc: "Generate scannable codes", gradient: "from-fuchsia-500 to-pink-600" },
];

export default function ChatArea({
  messages,
  isLoading,
  toolProgress,
  onSendMessage,
  onToggleSidebar,
  sidebarOpen,
  activeSessionId,
}: ChatAreaProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, toolProgress]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 200);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + "px";
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 relative">
      {/* Top bar */}
      <header className="flex items-center gap-3 px-4 h-[53px] border-b border-gray-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md flex-shrink-0">
        {!sidebarOpen && (
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            title="Open sidebar"
          >
            <PanelLeft size={20} className="text-gray-500 dark:text-slate-400" />
          </button>
        )}
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h2 className="font-medium truncate text-sm text-gray-700 dark:text-slate-300">
            {activeSessionId ? "Chat" : "New Chat"}
          </h2>
        </div>
      </header>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto relative" ref={scrollContainerRef} onScroll={handleScroll}>
        {messages.length === 0 ? (
          /* ── Welcome screen ── */
          <div className="flex flex-col items-center p-6 pt-12 pb-20 overflow-y-auto h-full">
            {/* Hero */}
            <div className="text-center mb-10">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-3xl mb-4 shadow-lg shadow-indigo-500/25 mx-auto ring-4 ring-white dark:ring-slate-900">
                <span className="text-white text-xl font-bold">N</span>
              </div>
              <h2 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">
                How can I help you today?
              </h2>
              <p className="text-gray-500 dark:text-slate-400 max-w-md text-sm mx-auto">
                Powered by Gemini AI with 15 integrated MCP tools
              </p>
            </div>

            {/* Tools showcase */}
            <div className="w-full max-w-3xl mb-8">
              <div className="flex items-center gap-2 mb-3 px-1">
                <Sparkles size={14} className="text-indigo-500" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  Integrated Tools
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {ALL_TOOLS.map((tool, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-gray-100 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-600 transition-all group"
                  >
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${tool.gradient} flex items-center justify-center text-sm shadow-sm flex-shrink-0 group-hover:scale-110 transition-transform`}>
                      {tool.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-slate-200 truncate">
                        {tool.name}
                      </p>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500 truncate">
                        {tool.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Suggestions */}
            <div className="w-full max-w-3xl">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3 px-1">
                Try asking
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTIONS.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setInput(s.text);
                      inputRef.current?.focus();
                    }}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 dark:bg-slate-900 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 text-sm text-left transition-colors"
                  >
                    <span className="text-lg">{s.icon}</span>
                    <span className="truncate">{s.text}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* ── Messages ── */
          <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}

            {/* Tool progress cards */}
            {toolProgress.length > 0 && (
              <ToolProgress tools={toolProgress} />
            )}

            {/* Typing indicator */}
            {isLoading && toolProgress.length === 0 && (
              <div className="flex items-center gap-2 text-gray-400 dark:text-slate-500 px-2">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Analyzing your request...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && messages.length > 0 && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10">
          <button
            onClick={scrollToBottom}
            className="p-2 rounded-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-all"
            title="Scroll to bottom"
          >
            <ArrowDown size={18} className="text-gray-600 dark:text-slate-300" />
          </button>
        </div>
      )}

      {/* ── Input area ── */}
      <div className="bg-white dark:bg-slate-950 px-3 sm:px-4 pt-3 pb-4">
        <form
          onSubmit={handleSubmit}
          className="max-w-5xl mx-auto relative"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-gray-200 dark:border-slate-700/80 bg-gray-50 dark:bg-slate-900 shadow-sm focus-within:ring-2 focus-within:ring-indigo-500/40 focus-within:border-indigo-500/40 transition-shadow">
            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Message NexusAI..."
              rows={1}
              className="flex-1 resize-none bg-transparent px-4 py-3 text-sm focus:outline-none placeholder:text-gray-400 dark:placeholder:text-slate-500 min-h-[44px]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="flex-shrink-0 m-1.5 p-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white transition-all active:scale-95"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </form>
        <p className="text-center text-[11px] text-gray-400 dark:text-slate-600 mt-2.5">
          NexusAI may make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}
