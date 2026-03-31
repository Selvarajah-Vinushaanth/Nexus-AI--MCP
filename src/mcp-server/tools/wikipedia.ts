export interface WikiResult {
  title: string;
  extract: string;
  url: string;
}

export async function wikipediaSearch(
  query: string
): Promise<{ data?: WikiResult; error?: string }> {
  try {
    // First, use OpenSearch to find the best matching article title
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&format=json`;
    const searchRes = await fetch(searchUrl, {
      signal: AbortSignal.timeout(10000),
    });

    if (searchRes.ok) {
      const [, titles] = await searchRes.json();
      if (titles && titles.length > 0) {
        const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0])}`;
        const summaryRes = await fetch(summaryUrl, {
          signal: AbortSignal.timeout(10000),
        });
        if (summaryRes.ok) {
          const d = await summaryRes.json();
          return {
            data: {
              title: d.title,
              extract: d.extract || d.description || "",
              url:
                d.content_urls?.desktop?.page ||
                `https://en.wikipedia.org/wiki/${encodeURIComponent(titles[0])}`,
            },
          };
        }
      }
    }

    // Fallback: try direct summary lookup
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) {
      if (res.status === 404)
        return { error: `No Wikipedia article found for "${query}".` };
      return { error: `Wikipedia API error: ${res.status}` };
    }

    const d = await res.json();
    return {
      data: {
        title: d.title,
        extract: d.extract || d.description || "",
        url:
          d.content_urls?.desktop?.page ||
          `https://en.wikipedia.org/wiki/${encodeURIComponent(query)}`,
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Wikipedia request timed out." };
    return { error: `Wikipedia fetch failed: ${err.message}` };
  }
}

export function formatWikipedia(data: {
  data?: WikiResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ Wikipedia: ${data.error}`;
  const w = data.data!;
  return `📚 **${w.title}**

${w.extract}

[Read more on Wikipedia](${w.url})`;
}
