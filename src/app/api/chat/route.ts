import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { callTool, listTools } from "@/lib/mcpClient";
import { streamChatWithGemini, buildHistory } from "@/lib/gemini";

// ── Tool routing types ──
interface LLMToolCall {
  tool: string;
  params: Record<string, any>;
  label: string;
}

interface McpToolSchema {
  name: string;
  description?: string;
  inputSchema?: {
    type?: string;
    properties?: Record<string, { type?: string; description?: string; enum?: string[] }>;
    required?: string[];
  };
}

// ── Build Gemini routing prompt dynamically from MCP tool schemas ──
function buildRoutingPrompt(tools: McpToolSchema[]): string {
  let toolList = "";
  tools.forEach((tool, i) => {
    const params: Record<string, string> = {};
    const props = tool.inputSchema?.properties || {};
    for (const [key, val] of Object.entries(props)) {
      let desc = val.description || val.type || "any";
      if (val.enum) desc += ` (one of: ${val.enum.join(", ")})`;
      params[key] = desc;
    }
    const required = tool.inputSchema?.required || [];
    const paramLines = Object.entries(params)
      .map(([k, v]) => `    "${k}": ${required.includes(k) ? "(required)" : "(optional)"} ${v}`)
      .join("\n");
    toolList += `${i + 1}. **${tool.name}** — ${tool.description || "No description"}\n`;
    if (paramLines) toolList += `   Params:\n${paramLines}\n`;
    toolList += "\n";
  });

  return `You are a strict tool-routing engine for an AI assistant. Your ONLY job is to analyze the user's message and decide which tools to call from the list below.

All tools are discovered dynamically from the MCP server. Use the tool name, description, and parameter schemas to decide routing.

Available tools:
${toolList}
RULES:
1. Return ONLY a valid JSON array: [{"tool":"<tool_name>","params":{<key>:<value>,...}}]
2. Return [] when NO tool can help (e.g., general conversation, coding questions, creative writing, opinions, advice).
3. CRITICAL: If ANY tool can handle the request, you MUST call it. NEVER skip a tool because you "know the answer." You are a router, not an answerer.
4. You MAY return multiple tools if the query needs multiple data sources (e.g., "weather in Tokyo and latest AI news" → weather + news).
5. Match tool parameters carefully from the user's message. Use the parameter descriptions to determine correct values.
6. For parameters with enum values, only use the listed options.
7. If a URL (http:// or https://) appears in the message, ALWAYS use fetchUrl.
8. For translation requests, ALWAYS use the translator tool — never skip it.
9. For math/calculations, ALWAYS use the calculator tool — never compute yourself.
10. Convert natural language values to the expected parameter format (e.g., city names for weather, IANA timezone IDs for time, ISO currency codes for exchange rates, ISO language codes for translation).

RESPOND WITH ONLY THE JSON ARRAY. No explanation, no markdown, no code blocks.`;
}

// ── Route a message using Gemini + MCP tool schemas ──
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_ROUTER_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${GEMINI_API_KEY}`;

async function routeWithGemini(
  message: string,
  mcpTools: McpToolSchema[]
): Promise<LLMToolCall[]> {
  if (!GEMINI_API_KEY || mcpTools.length === 0) return [];

  const validToolNameSet = new Set(mcpTools.map((t) => t.name));
  const routingPrompt = buildRoutingPrompt(mcpTools);

  try {
    const res = await fetch(GEMINI_ROUTER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: routingPrompt }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0.05,
          maxOutputTokens: 1024,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("[Router] Gemini API error:", res.status, errText);
      return [];
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "[]";
    console.log("[Router] Gemini response:", text);
    const parsed = JSON.parse(text);
    // Support both {"tools": [...]} and plain [...]
    const calls = Array.isArray(parsed) ? parsed : parsed.tools;
    if (!Array.isArray(calls)) {
      console.log("[Router] No tools array found, parsed:", JSON.stringify(parsed));
      return [];
    }

    return calls
      .filter(
        (c: any) =>
          c.tool && typeof c.tool === "string" &&
          validToolNameSet.has(c.tool) &&
          c.params && typeof c.params === "object"
      )
      .map((c: any) => ({
        tool: c.tool,
        params: c.params,
        label: generateLabel(c.tool, c.params),
      }));
  } catch (err: any) {
    console.error("[Router] Exception in routeWithGemini:", err.message);
    return [];
  }
}

function generateLabel(tool: string, params: Record<string, any>): string {
  // Build a human-readable label from the tool name and first meaningful param
  const firstValue = Object.values(params).find(
    (v) => typeof v === "string" && v.length > 0
  );
  const toolName = tool.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();
  if (firstValue) {
    const display = String(firstValue).slice(0, 50);
    return `${toolName}: ${display}`;
  }
  return `Using ${toolName}`;
}

export async function POST(req: NextRequest) {
  let body: { sessionId?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { sessionId, message } = body;
  if (!sessionId || !message?.trim()) {
    return Response.json(
      { error: "sessionId and message are required" },
      { status: 400 }
    );
  }

  // Verify session exists
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
  });
  if (!session) {
    return Response.json({ error: "Session not found" }, { status: 404 });
  }

  // Save user message
  await prisma.message.create({
    data: { sessionId, role: "user", content: message },
  });

  // Auto-title the session from first message
  if (session.title === "New Chat") {
    await prisma.session.update({
      where: { id: sessionId },
      data: { title: message.slice(0, 60) },
    });
  }

  // ── MCP: Discover tools dynamically from the MCP server ──
  let mcpTools: { name: string; description?: string; inputSchema?: any }[] = [];
  try {
    mcpTools = await listTools();
    console.log("[MCP] Discovered tools:", mcpTools.map((t) => t.name).join(", "));
  } catch (err: any) {
    console.error("[MCP] Failed to list tools:", err.message);
  }

  // ── Route: Ask Gemini which MCP tools to call (prompt built from MCP schemas) ──
  const toolCalls = await routeWithGemini(message, mcpTools);
  console.log("[Chat] Tool calls:", toolCalls.map((c) => `${c.tool}(${JSON.stringify(c.params)})`).join(", ") || "(none — Gemini only)");

  // Load conversation history for Gemini context
  const previousMessages = await prisma.message.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
    select: { role: true, content: true },
    take: 20,
  });
  const history = buildHistory(
    previousMessages.filter((m) => m.content.length < 5000)
  );

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (data: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };

      const toolResults: { tool: string; result: string; success: boolean }[] =
        [];

      // ── MCP: Execute tools via the MCP client (JSON-RPC to the server) ──
      for (const call of toolCalls) {
        send({ type: "tool_start", tool: call.tool, label: call.label });

        try {
          const result = await callTool(call.tool, call.params);
          const success = !result.startsWith("⚠️");
          send({
            type: "tool_end",
            tool: call.tool,
            success,
            summary: result.slice(0, 120),
          });
          toolResults.push({ tool: call.tool, result, success });
        } catch (err: any) {
          send({
            type: "tool_end",
            tool: call.tool,
            success: false,
            summary: err.message,
          });
          toolResults.push({
            tool: call.tool,
            result: `⚠️ Error: ${err.message}`,
            success: false,
          });
        }
      }

      // Build context from tool results (if any)
      const toolContext =
        toolResults.length > 0
          ? toolResults.map((r) => r.result).join("\n\n---\n\n")
          : undefined;

      // Stream Gemini response
      let fullAnswer = "";
      try {
        send({ type: "stream_start" });
        for await (const chunk of streamChatWithGemini(
          history,
          message,
          toolContext
        )) {
          fullAnswer += chunk;
          send({ type: "stream_chunk", content: chunk });
        }
        send({ type: "stream_end" });
      } catch (err: any) {
        // Fallback: if Gemini fails and we have tool results, use them raw
        if (toolContext) {
          fullAnswer = toolContext;
        } else {
          fullAnswer = `⚠️ I encountered an error: ${err.message}. Please try again.`;
        }
        send({ type: "stream_end" });
      }

      send({ type: "answer", content: fullAnswer });

      // Save assistant message to DB
      const saved = await prisma.message.create({
        data: {
          sessionId,
          role: "assistant",
          content: fullAnswer,
          toolCalls: toolCalls.map((c, i) => ({
            tool: c.tool,
            label: c.label,
            params: c.params,
            success: toolResults[i]?.success ?? false,
          })),
        },
      });

      // Touch session updatedAt
      await prisma.session.update({
        where: { id: sessionId },
        data: { updatedAt: new Date() },
      });

      send({ type: "done", messageId: saved.id });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
