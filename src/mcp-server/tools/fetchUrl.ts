const BLOCKED_HOSTS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
  /^169\.254\./,
  /^\[::1\]$/,
  /^\[fe80:/i,
  /^\[fc/i,
  /^\[fd/i,
];

interface FetchResult {
  content?: string;
  title?: string;
  metaDesc?: string;
  error?: string;
}

export async function fetchUrl(url: string): Promise<FetchResult> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { error: "Invalid URL provided." };
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return { error: "Only HTTP and HTTPS URLs are supported." };
  }

  if (BLOCKED_HOSTS.some((p) => p.test(parsed.hostname))) {
    return { error: "Cannot fetch internal/private URLs." };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "identity",
      },
      redirect: "follow",
    });

    clearTimeout(timeout);

    if (!res.ok)
      return {
        error: `Failed to fetch URL: ${res.status} ${res.statusText}`,
      };

    const contentType = res.headers.get("content-type") || "";

    // Handle JSON responses
    if (contentType.includes("application/json")) {
      const json = await res.text();
      return {
        content: json.slice(0, 4000),
        title: parsed.hostname,
        metaDesc: "JSON response",
      };
    }

    if (
      !contentType.includes("text/") &&
      !contentType.includes("application/xml") &&
      !contentType.includes("application/xhtml")
    ) {
      return {
        error: `Cannot process content type: ${contentType}. Only text content is supported.`,
      };
    }

    const html = await res.text();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch
      ? titleMatch[1].replace(/\s+/g, " ").trim()
      : parsed.hostname;

    // Extract meta description
    const metaMatch =
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*?)["']/i
      ) ||
      html.match(
        /<meta[^>]+content=["']([^"']*?)["'][^>]+name=["']description["']/i
      ) ||
      html.match(
        /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*?)["']/i
      );
    const metaDesc = metaMatch ? metaMatch[1].trim() : "";

    // Extract body text — remove scripts, styles, nav, header, footer
    const text = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, "")
      .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, "")
      .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 4000);

    return {
      content: text || "(No text content extracted)",
      title,
      metaDesc,
    };
  } catch (err: any) {
    if (err.name === "AbortError")
      return { error: "URL fetch request timed out (15s)." };
    return { error: `URL fetch failed: ${err.message}` };
  }
}

export function formatFetchUrl(url: string, data: FetchResult): string {
  if (data.error) return `⚠️ Fetch Error: ${data.error}`;

  let text = `🌐 **Content from [${data.title || url}](${url})**\n\n`;
  if (data.metaDesc) text += `> ${data.metaDesc}\n\n`;
  text += data.content || "(No text content found)";
  return text;
}