"use client";

import { useState } from "react";
import { Check, X, Copy, CheckCheck } from "lucide-react";

const TOOL_INFO: Record<string, { name: string; icon: string; color: string }> = {
  webSearch: { name: "Web Search", icon: "🔍", color: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300" },
  news: { name: "News", icon: "📰", color: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300" },
  weather: { name: "Weather", icon: "🌤️", color: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300" },
  wikipedia: { name: "Wikipedia", icon: "📚", color: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300" },
  dictionary: { name: "Dictionary", icon: "📖", color: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300" },
  fetchUrl: { name: "URL Fetch", icon: "🌐", color: "bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300" },
  exchangeRate: { name: "Currency", icon: "💱", color: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300" },
  github: { name: "GitHub", icon: "🐙", color: "bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300" },
  answer: { name: "Quick Answer", icon: "💬", color: "bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300" },
  ipInfo: { name: "IP Lookup", icon: "🌍", color: "bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300" },
  jokes: { name: "Jokes", icon: "😄", color: "bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300" },
  worldTime: { name: "World Time", icon: "🕐", color: "bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300" },
  translator: { name: "Translator", icon: "🌐", color: "bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300" },
  calculator: { name: "Calculator", icon: "🧮", color: "bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300" },
  qrcode: { name: "QR Code", icon: "📱", color: "bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300" },
  gemini: { name: "Gemini AI", icon: "✨", color: "bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300" },
};

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: { tool: string; label: string; success?: boolean }[];
  createdAt: string;
}

export default function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const copyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const copyMessage = () => {
    navigator.clipboard.writeText(message.content);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2000);
  };

  const renderContent = (text: string) => {
    // Split by fenced code blocks: ```lang\ncode\n```
    const parts = text.split(/(```[\s\S]*?```)/g);
    let codeBlockIndex = 0;

    return parts.map((part, i) => {
      // Fenced code block
      const codeMatch = part.match(/^```(\w*)\n?([\s\S]*?)```$/);
      if (codeMatch) {
        const lang = codeMatch[1] || "text";
        const code = codeMatch[2].replace(/\n$/, "");
        const idx = codeBlockIndex++;
        return (
          <div key={i} className="my-3 rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700">
            <div className="flex items-center justify-between px-3 py-1.5 bg-gray-200 dark:bg-slate-700 text-[11px] font-mono text-gray-600 dark:text-slate-400">
              <span>{lang}</span>
              <button
                onClick={() => copyCode(code, idx)}
                className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-slate-200 transition-colors"
              >
                {copiedIdx === idx ? (
                  <><CheckCheck size={12} /> Copied</>
                ) : (
                  <><Copy size={12} /> Copy</>
                )}
              </button>
            </div>
            <pre className="p-3 overflow-x-auto bg-gray-50 dark:bg-slate-900 text-[13px] leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      // Regular text — render line by line
      return part.split("\n").map((line, j) => {
        // Inline code
        let processed = line.replace(
          /`([^`]+)`/g,
          '<code class="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-slate-700 text-[13px] font-mono">$1</code>'
        );
        // Bold
        processed = processed.replace(
          /\*\*(.+?)\*\*/g,
          '<strong class="font-semibold">$1</strong>'
        );
        // Italic
        processed = processed.replace(/_(.+?)_/g, "<em>$1</em>");
        // Markdown links [text](url)
        processed = processed.replace(
          /\[(.+?)\]\((.+?)\)/g,
          '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-500 dark:text-blue-400 hover:underline underline-offset-2">$1</a>'
        );
        // Auto-link plain URLs
        processed = processed.replace(
          /(?<!href="|">)(https?:\/\/[^\s<"]+)/g,
          '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-500 dark:text-blue-400 hover:underline underline-offset-2 break-all">$1</a>'
        );

        if (line.trim() === "---") {
          return <hr key={`${i}-${j}`} className="my-3 border-gray-200 dark:border-slate-700" />;
        }
        if (line.trim() === "") {
          return <div key={`${i}-${j}`} className="h-2" />;
        }
        return (
          <p
            key={`${i}-${j}`}
            dangerouslySetInnerHTML={{ __html: processed }}
            className="leading-relaxed"
          />
        );
      });
    });
  };

  const toolCalls = message.toolCalls;

  return (
    <div className={`group flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`rounded-2xl px-4 py-3 ${
          isUser
            ? "max-w-[90%] sm:max-w-[85%] bg-indigo-500 text-white rounded-br-md"
            : "w-full text-gray-900 dark:text-slate-100"
        }`}
      >
        {/* Tool badges — shown above the message content for assistant messages */}
        {!isUser && toolCalls && toolCalls.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {toolCalls.map((tc, idx) => {
              const info = TOOL_INFO[tc.tool] || {
                name: tc.tool,
                icon: "🔧",
                color: "bg-gray-100 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300",
              };
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${info.color}`}
                  title={tc.label}
                >
                  <span>{info.icon}</span>
                  <span>{info.name}</span>
                  {tc.success === true && <Check size={10} className="text-green-600 dark:text-green-400" />}
                  {tc.success === false && <X size={10} className="text-red-500" />}
                </span>
              );
            })}
          </div>
        )}

        <div className="text-sm space-y-1">{renderContent(message.content)}</div>

        {/* Copy message + timestamp row */}
        <div className={`flex items-center gap-2 mt-2 ${isUser ? "justify-between" : "justify-between"}`}>
          {message.content && (
            <button
              onClick={copyMessage}
              className={`flex items-center gap-1 text-[11px] transition-colors ${
                isUser
                  ? "text-indigo-200 hover:text-white opacity-0 group-hover:opacity-100"
                  : "text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300"
              }`}
              title="Copy message"
            >
              {copiedMsg ? (
                <><CheckCheck size={11} /> Copied</>
              ) : (
                <><Copy size={11} /> Copy</>
              )}
            </button>
          )}
          <p
            className={`text-[11px] ${
              isUser
                ? "text-indigo-200"
                : "text-gray-400 dark:text-slate-500"
            }`}
          >
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
