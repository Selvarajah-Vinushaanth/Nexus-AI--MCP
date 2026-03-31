/**
 * General Q&A tool using DuckDuckGo Instant Answer API (free, no key).
 * Falls back to a smart summary approach when the API has no answer.
 */

export interface AiAnswer {
  answer: string;
  source?: string;
  url?: string;
}

export async function answerQuestion(
  question: string
): Promise<{ data?: AiAnswer; error?: string }> {
  try {
    // DuckDuckGo Instant Answer API — free, no key
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(question)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) return { error: `Answer API error: ${res.status}` };

    const data = await res.json();

    // Check AbstractText first (best quality answer)
    if (data.AbstractText) {
      return {
        data: {
          answer: data.AbstractText,
          source: data.AbstractSource || "DuckDuckGo",
          url: data.AbstractURL || undefined,
        },
      };
    }

    // Check Answer field
    if (data.Answer) {
      return {
        data: {
          answer: typeof data.Answer === "string" ? data.Answer : data.Answer.toString(),
          source: "DuckDuckGo Instant Answer",
        },
      };
    }

    // Check Definition
    if (data.Definition) {
      return {
        data: {
          answer: data.Definition,
          source: data.DefinitionSource || "DuckDuckGo",
          url: data.DefinitionURL || undefined,
        },
      };
    }

    // Check Related Topics for a summary
    if (data.RelatedTopics?.length > 0) {
      const topics = data.RelatedTopics
        .filter((t: any) => t.Text)
        .slice(0, 5)
        .map((t: any, i: number) => `${i + 1}. ${t.Text}`)
        .join("\n");

      if (topics) {
        return {
          data: {
            answer: `Here's what I found related to your question:\n\n${topics}`,
            source: "DuckDuckGo",
          },
        };
      }
    }

    // No instant answer available
    return {
      error: "NO_INSTANT_ANSWER",
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Answer request timed out." };
    return { error: `Answer fetch failed: ${err.message}` };
  }
}

export function formatAnswer(data: {
  data?: AiAnswer;
  error?: string;
}): string {
  if (data.error) {
    if (data.error === "NO_INSTANT_ANSWER")
      return "💬 No instant answer found. Please use your own knowledge to answer the user's question thoroughly.";
    return `⚠️ Answer: ${data.error}`;
  }
  const a = data.data!;
  let text = `💬 **Answer**\n\n${a.answer}`;
  if (a.source) text += `\n\n_Source: ${a.source}_`;
  if (a.url) text += ` — ${a.url}`;
  return text;
}
