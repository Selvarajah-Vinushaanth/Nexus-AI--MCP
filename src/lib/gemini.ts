const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${GEMINI_API_KEY}`;
const GEMINI_STREAM_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:streamGenerateContent?alt=sse&key=${GEMINI_API_KEY}`;

const SYSTEM_INSTRUCTION = `You are NexusAI, a helpful, friendly, and knowledgeable AI assistant. You can help with coding, writing, math, general knowledge, creative tasks, and more.

Guidelines:
- Be concise but thorough
- Use markdown formatting: **bold**, _italic_, code blocks with language tags
- For code, always use fenced code blocks with the language specified (e.g. \`\`\`python)
- IMPORTANT: When tool results are provided, you MUST include ALL the tool data in your response. Preserve the original formatting, numbers, and details from tools. You may add a brief intro sentence and helpful context around the data, but NEVER omit or summarize away the actual tool results.
- If tool results contain errors, acknowledge the error and try to help using your own knowledge as a supplement.
- Be helpful and direct — avoid unnecessary filler`;

interface GeminiMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

export async function chatWithGemini(
  history: GeminiMessage[],
  userMessage: string,
  toolContext?: string
): Promise<string> {
  if (!GEMINI_API_KEY) return toolContext || userMessage;

  const contents: GeminiMessage[] = [
    ...history,
    {
      role: "user",
      parts: [
        {
          text: toolContext
            ? `User asked: "${userMessage}"\n\nHere are the results from my tools — include ALL of this data in your response, preserving formatting and details. Add a brief helpful intro and any additional context, but do NOT remove or rewrite the tool data:\n\n${toolContext}`
            : userMessage,
        },
      ],
    },
  ];

  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  return (
    data.candidates?.[0]?.content?.parts?.[0]?.text ||
    "I couldn't generate a response."
  );
}

export async function* streamChatWithGemini(
  history: GeminiMessage[],
  userMessage: string,
  toolContext?: string
): AsyncGenerator<string> {
  if (!GEMINI_API_KEY) {
    yield toolContext || userMessage;
    return;
  }

  const contents: GeminiMessage[] = [
    ...history,
    {
      role: "user",
      parts: [
        {
          text: toolContext
            ? `User asked: "${userMessage}"\n\nHere are the results from my tools — include ALL of this data in your response, preserving formatting and details. Add a brief helpful intro and any additional context, but do NOT remove or rewrite the tool data:\n\n${toolContext}`
            : userMessage,
        },
      ],
    },
  ];

  const res = await fetch(GEMINI_STREAM_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${err}`);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) yield text;
        } catch {
          // Skip malformed chunks
        }
      }
    }
  }
}

export function buildHistory(
  messages: { role: string; content: string }[]
): GeminiMessage[] {
  // Convert DB messages to Gemini format, keep last 20 messages for context
  return messages
    .slice(-20)
    .map((m) => ({
      role: (m.role === "user" ? "user" : "model") as "user" | "model",
      parts: [{ text: m.content }],
    }));
}
