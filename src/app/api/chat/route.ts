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

  return `You are a strict tool-routing engine for an AI assistant. Your ONLY job is to analyze the user's message and decide which tools to call.

Available tools (discovered dynamically from the MCP server):
${toolList}
CORE RULES:
- Return ONLY a valid JSON array: [{"tool":"name","params":{...}}]
- Return [] ONLY when NO tool can help (e.g., general conversation, coding questions, creative writing, opinions, advice, explanations).
- CRITICAL: If ANY tool can handle the request, you MUST return it. NEVER skip a tool because you "know the answer." You are a router, not an answerer.
- You MAY return multiple tools if the query needs multiple data sources (e.g., "weather in Tokyo and latest AI news" → weather + news).

TOOL-SPECIFIC ROUTING RULES:

1. **webSearch** — Use for broad internet searches, tutorials, comparisons, "how to", shopping, reviews, or any real-time/broad topic. Examples: "search for React tutorials", "best laptops 2026", "how to cook pasta". Use query as clean search terms.

2. **news** — Use for current events, headlines, breaking news. Extract topic clearly. Examples: "latest AI news" → topic:"AI", "what's happening in Ukraine" → topic:"Ukraine", "top headlines" / "news" → omit topic for general headlines.

3. **weather** — Use for ANY weather query. Pass city name exactly as written. Examples: "weather in Tokyo" → city:"Tokyo", "is it raining in London" → city:"London", "temperature in New York" → city:"New York".

4. **wikipedia** — Use for factual knowledge about people, places, events, concepts, science, history. Triggers: "who is", "what is", "tell me about", "biography of", names of famous people/places. Examples: "who is Alan Turing" → query:"Alan Turing", "tell me about quantum physics" → query:"quantum physics", "Eiffel Tower" → query:"Eiffel Tower".

5. **dictionary** — Use when user asks to define a word, meaning, pronunciation, or parts of speech. Triggers: "define", "meaning of", "what does X mean", "definition of". Examples: "define serendipity" → word:"serendipity", "what does ephemeral mean" → word:"ephemeral".

6. **fetchUrl** — ALWAYS use when ANY http:// or https:// URL appears in the message. No exceptions. Examples: "check https://example.com" → url:"https://example.com", "what's on this page http://news.ycombinator.com" → url:"http://news.ycombinator.com".

7. **exchangeRate** — Use for currency conversion or exchange rates. Map ALL currency names to ISO 4217 codes. Common mappings: "rupees" (Sri Lankan context) → "LKR", "rupees" (Indian context) → "INR", "dollars" → "USD", "euros" → "EUR", "pounds" → "GBP", "yen" → "JPY", "won" → "KRW", "yuan"/"renminbi" → "CNY", "baht" → "THB". Extract amount if mentioned (default: 1). Examples: "100 USD to EUR" → from:"USD", to:"EUR", amount:100, "how much is 50 dollars in rupees" → from:"USD", to:"LKR", amount:50.

8. **github** — Use when user mentions GitHub, a GitHub username, or repo. Set repo ONLY if a specific repository name is given. Examples: "GitHub user torvalds" → username:"torvalds", "tell me about torvalds/linux" → username:"torvalds", repo:"linux", "check vercel/next.js on GitHub" → username:"vercel", repo:"next.js".

9. **answer** — Use for quick factual questions expecting short answers. Examples: "capital of France", "population of Japan", "who invented the telephone", "how tall is the Eiffel Tower". For detailed/biography topics prefer wikipedia instead.

10. **ipInfo** — Use for any IP address lookup, geolocation, ISP info. Triggers: "IP info", "my IP", "where is IP", "geolocate", any IP address pattern (e.g., 8.8.8.8). Examples: "IP info for 8.8.8.8" → ip:"8.8.8.8", "what's my IP" / "my IP address" → omit ip.

11. **jokes** — Use when user asks for a joke, humor, or something funny. Map to available categories: "programming", "dark", "pun", "spooky", "christmas", "misc". Examples: "tell me a joke" → omit category, "programming joke" → category:"programming", "make me laugh" → omit category, "pun joke" → category:"pun".

12. **worldTime** — Use for ANY time/clock query about a location. ALWAYS convert city/country/region names to IANA timezone IDs. Common mappings: Jaffna/Colombo/Sri Lanka → "Asia/Colombo", New York → "America/New_York", Tokyo/Japan → "Asia/Tokyo", London/UK → "Europe/London", Paris/France → "Europe/Paris", Berlin/Germany → "Europe/Berlin", Sydney → "Australia/Sydney", Dubai → "Asia/Dubai", Singapore → "Asia/Singapore", Mumbai/Delhi/India → "Asia/Kolkata", Beijing/China → "Asia/Shanghai", Seoul/Korea → "Asia/Seoul". Examples: "time in Tokyo" → timezone:"Asia/Tokyo", "what time is it in Jaffna" → timezone:"Asia/Colombo".

13. **translator** — ALWAYS use this tool for ANY translation request. NEVER translate yourself. Detect source and target languages from context. Handle misspelled language names. Common mappings: "sanish"/"spanish" → "es", "geman"/"german" → "de", "franch"/"french" → "fr", "tamil" → "ta", "sinhala"/"sinhalese" → "si", "japanese" → "ja", "korean" → "ko", "chinese"/"mandarin" → "zh", "arabic" → "ar", "hindi" → "hi", "portuguese" → "pt", "italian" → "it", "russian" → "ru", "dutch" → "nl", "turkish" → "tr". The "text" param should be ONLY the text to translate, NOT the instruction. from defaults to "en" if not specified. Examples: "translate hello to Tamil" → text:"hello", from:"en", to:"ta". "say 'good morning' in German" → text:"good morning", from:"en", to:"de". "translate 'Students, now we are going to do a project' in Spanish" → text:"Students, now we are going to do a project", from:"en", to:"es".

14. **calculator** — ALWAYS use for ANY math, arithmetic, or calculation. NEVER compute yourself. Extract a clean math expression. Supports: +, -, *, /, ** (power), sqrt(), sin(), cos(), tan(), log(), ln(), abs(), pow(), min(), max(), pi. Examples: "what is 2+3*4" → expression:"2+3*4", "square root of 144" → expression:"sqrt(144)", "calculate 2^10" → expression:"2^10", "sin(45)" → expression:"sin(45)", "15% of 200" → expression:"200*0.15".

15. **qrcode** — Use when user asks to generate, create, or make a QR code. Examples: "generate QR code for https://github.com" → text:"https://github.com", "QR code for my wifi password abc123" → text:"abc123", "create a QR for Hello World" → text:"Hello World".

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
  switch (tool) {
    case "webSearch": return `Searching the web for "${params.query}"`;
    case "news": return params.topic ? `Searching news about ${params.topic}` : "Getting top headlines";
    case "weather": return `Getting weather for ${params.city}`;
    case "wikipedia": return `Searching Wikipedia for "${params.query}"`;
    case "dictionary": return `Looking up "${params.word}"`;
    case "fetchUrl": return `Fetching ${params.url}`;
    case "exchangeRate": return `Converting ${params.amount || 1} ${(params.from || "").toUpperCase()} to ${(params.to || "").toUpperCase()}`;
    case "github": return params.repo ? `Looking up ${params.username}/${params.repo}` : `Looking up GitHub user ${params.username}`;
    case "answer": return `Quick answer for "${params.question}"`;
    case "ipInfo": return params.ip ? `Looking up IP ${params.ip}` : "Looking up your IP info";
    case "jokes": return params.category ? `Getting a ${params.category} joke` : "Getting a random joke";
    case "worldTime": return `Getting time in ${params.timezone}`;
    case "translator": return `Translating to ${params.to}`;
    case "calculator": return `Calculating ${params.expression}`;
    case "qrcode": return `Generating QR code for "${(params.text || "").slice(0, 40)}"`;
    default: return `Using ${tool}`;
  }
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
