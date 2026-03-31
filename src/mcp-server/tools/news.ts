export interface NewsArticle {
  title: string;
  source: string;
  description: string;
  url: string;
  publishedAt: string;
}

export async function getNews(
  topic?: string,
  country?: string
): Promise<{ articles?: NewsArticle[]; error?: string }> {
  const key = process.env.NEWS_API_KEY;
  if (!key)
    return {
      error:
        "NEWS_API_KEY not configured. Get a free key at https://newsapi.org/register",
    };

  try {
    let url: string;
    if (topic) {
      url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(topic)}&pageSize=5&sortBy=publishedAt`;
    } else {
      url = `https://newsapi.org/v2/top-headlines?country=${encodeURIComponent(country || "us")}&pageSize=5`;
    }

    const res = await fetch(url, {
      headers: { "X-Api-Key": key },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return { error: `NewsAPI error: ${res.status}` };

    const data = await res.json();
    if (data.status !== "ok")
      return { error: data.message || "NewsAPI returned an error." };

    const articles: NewsArticle[] = (data.articles || []).map((a: any) => ({
      title: a.title,
      source: a.source?.name || "Unknown",
      description: a.description || "",
      url: a.url,
      publishedAt: a.publishedAt,
    }));

    return { articles };
  } catch (err: any) {
    if (err.name === "TimeoutError") return { error: "News request timed out." };
    return { error: `News fetch failed: ${err.message}` };
  }
}

export function formatNews(
  topic: string | undefined,
  data: { articles?: NewsArticle[]; error?: string }
): string {
  if (data.error) return `⚠️ News Error: ${data.error}`;
  if (!data.articles?.length)
    return topic ? `No news found about "${topic}".` : "No headlines available.";

  const heading = topic
    ? `📰 **News about "${topic}"**`
    : "📰 **Top Headlines**";
  let text = heading + "\n\n";
  data.articles.forEach((a, i) => {
    const date = new Date(a.publishedAt).toLocaleDateString();
    text += `${i + 1}. **${a.title}** — _${a.source}_\n   ${a.description}\n   ${date} · ${a.url}\n\n`;
  });
  return text.trim();
}
