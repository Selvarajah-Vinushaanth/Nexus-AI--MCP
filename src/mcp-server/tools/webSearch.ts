export interface WebSearchResult {
  title: string;
  url: string;
  description: string;
}

export async function webSearch(
  query: string
): Promise<{ results?: WebSearchResult[]; error?: string }> {
  try {
    // DuckDuckGo HTML Lite — completely free, no API key needed
    const res = await fetch("https://html.duckduckgo.com/html/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `q=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return { error: `DuckDuckGo error: ${res.status}` };

    const html = await res.text();
    const results: WebSearchResult[] = [];

    // Parse result blocks from DuckDuckGo HTML lite
    const linkRegex =
      /<a[^>]+class="result__a"[^>]+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
    const snippetRegex =
      /<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

    const links: { url: string; title: string }[] = [];
    let match;
    while ((match = linkRegex.exec(html)) !== null) {
      const rawUrl = match[1];
      const title = match[2].replace(/<[^>]+>/g, "").trim();
      // DuckDuckGo wraps URLs in a redirect — extract the real URL
      const uddg = new URLSearchParams(rawUrl.split("?")[1] || "").get("uddg");
      links.push({ url: uddg ? decodeURIComponent(uddg) : rawUrl, title });
    }

    const snippets: string[] = [];
    while ((match = snippetRegex.exec(html)) !== null) {
      snippets.push(
        match[1]
          .replace(/<[^>]+>/g, "")
          .replace(/\s+/g, " ")
          .trim()
      );
    }

    for (let i = 0; i < Math.min(links.length, 5); i++) {
      results.push({
        title: links[i].title,
        url: links[i].url,
        description: snippets[i] || "",
      });
    }

    if (results.length === 0) return { error: `No results found for "${query}".` };

    return { results };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Search request timed out." };
    return { error: `Search failed: ${err.message}` };
  }
}

export function formatWebSearch(
  query: string,
  data: { results?: WebSearchResult[]; error?: string }
): string {
  if (data.error) return `⚠️ Web Search Error: ${data.error}`;
  if (!data.results?.length) return `No results found for "${query}".`;

  let text = `🔍 **Web Search Results for "${query}"**\n\n`;
  data.results.forEach((r, i) => {
    text += `${i + 1}. **${r.title}**\n   ${r.description}\n   ${r.url}\n\n`;
  });
  return text.trim();
}
