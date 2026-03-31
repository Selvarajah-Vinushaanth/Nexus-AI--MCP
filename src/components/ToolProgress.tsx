"use client";

import { Loader2, Check, X, Sparkles } from "lucide-react";

const TOOL_INFO: Record<string, { name: string; icon: string; gradient: string; bg: string }> =
  {
    webSearch: { name: "Web Search", icon: "🔍", gradient: "from-blue-500 to-blue-600", bg: "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30" },
    news: { name: "News", icon: "📰", gradient: "from-red-500 to-rose-600", bg: "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30" },
    weather: { name: "Weather", icon: "🌤️", gradient: "from-amber-400 to-orange-500", bg: "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30" },
    wikipedia: { name: "Wikipedia", icon: "📚", gradient: "from-emerald-500 to-green-600", bg: "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30" },
    dictionary: { name: "Dictionary", icon: "📖", gradient: "from-purple-500 to-violet-600", bg: "bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/30" },
    fetchUrl: { name: "URL Fetch", icon: "🌐", gradient: "from-cyan-500 to-teal-600", bg: "bg-cyan-50 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/30" },
    exchangeRate: { name: "Currency", icon: "💱", gradient: "from-green-500 to-emerald-600", bg: "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30" },
    github: { name: "GitHub", icon: "🐙", gradient: "from-gray-600 to-gray-800", bg: "bg-gray-50 dark:bg-gray-500/10 border-gray-200 dark:border-gray-500/30" },
    answer: { name: "Quick Answer", icon: "💬", gradient: "from-indigo-500 to-blue-600", bg: "bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30" },
    ipInfo: { name: "IP Lookup", icon: "🌍", gradient: "from-teal-500 to-cyan-600", bg: "bg-teal-50 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/30" },
    jokes: { name: "Jokes", icon: "😄", gradient: "from-yellow-400 to-amber-500", bg: "bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/30" },
    worldTime: { name: "World Time", icon: "🕐", gradient: "from-sky-500 to-blue-600", bg: "bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30" },
    translator: { name: "Translator", icon: "🌐", gradient: "from-rose-500 to-pink-600", bg: "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30" },
    calculator: { name: "Calculator", icon: "🧮", gradient: "from-orange-500 to-amber-600", bg: "bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/30" },
    qrcode: { name: "QR Code", icon: "📱", gradient: "from-fuchsia-500 to-pink-600", bg: "bg-fuchsia-50 dark:bg-fuchsia-500/10 border-fuchsia-200 dark:border-fuchsia-500/30" },
  };

interface ToolStatus {
  tool: string;
  label: string;
  status: "running" | "done" | "error";
}

export default function ToolProgress({ tools }: { tools: ToolStatus[] }) {
  const done = tools.filter((t) => t.status !== "running").length;
  const total = tools.length;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const allDone = done === total;

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-slate-700/50 bg-white dark:bg-slate-900/80 shadow-lg shadow-black/5 dark:shadow-black/20 overflow-hidden">
      {/* Header with progress bar */}
      <div className="px-4 pt-3 pb-2">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-indigo-500" />
            <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">
              {allDone ? "Tools completed" : "Running tools..."}
            </span>
          </div>
          <span className="text-[11px] font-mono text-gray-400 dark:text-slate-500">
            {done}/{total}
          </span>
        </div>
        {/* Progress bar */}
        <div className="h-1.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              allDone
                ? "bg-gradient-to-r from-green-400 to-emerald-500"
                : "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-gradient"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Tool cards */}
      <div className="px-3 pb-3 space-y-1.5">
        {tools.map((t, i) => {
          const info = TOOL_INFO[t.tool] || {
            name: t.tool,
            icon: "🔧",
            gradient: "from-gray-500 to-gray-600",
            bg: "bg-gray-50 dark:bg-gray-500/10 border-gray-200 dark:border-gray-500/30",
          };
          return (
            <div
              key={i}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl border transition-all duration-300 ${info.bg} ${
                t.status === "running" ? "animate-pulse" : ""
              }`}
            >
              {/* Tool icon with gradient background */}
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${info.gradient} flex items-center justify-center text-sm shadow-sm flex-shrink-0`}>
                {info.icon}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-slate-200">
                  {info.name}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">
                  {t.label}
                </p>
              </div>

              {/* Status indicator */}
              <div className="flex-shrink-0">
                {t.status === "running" && (
                  <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
                    <Loader2 size={13} className="animate-spin text-indigo-500" />
                  </div>
                )}
                {t.status === "done" && (
                  <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center">
                    <Check size={13} className="text-green-600 dark:text-green-400" />
                  </div>
                )}
                {t.status === "error" && (
                  <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                    <X size={13} className="text-red-500" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
