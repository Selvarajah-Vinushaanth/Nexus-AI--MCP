#!/usr/bin/env node
/**
 * NexusAI MCP Server
 *
 * Exposes all 15 tools via the Model Context Protocol (stdio transport).
 * Any MCP-compatible client can connect to this server to discover and call tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Import all tool functions
import { webSearch, formatWebSearch } from "./tools/webSearch";
import { getNews, formatNews } from "./tools/news";
import { getWeather, formatWeather } from "./tools/weather";
import { wikipediaSearch, formatWikipedia } from "./tools/wikipedia";
import { defineWord, formatDictionary } from "./tools/dictionary";
import { fetchUrl, formatFetchUrl } from "./tools/fetchUrl";
import {
  getExchangeRate,
  formatExchangeRate,
} from "./tools/exchangeRate";
import { githubLookup, formatGitHub } from "./tools/github";
import { answerQuestion, formatAnswer } from "./tools/answer";
import { getIpInfo, formatIpInfo } from "./tools/ipInfo";
import { getRandomJoke, formatJoke } from "./tools/jokes";
import { getWorldTime, formatWorldTime } from "./tools/worldTime";
import { translateText, formatTranslation } from "./tools/translator";
import { calculate, formatCalculation } from "./tools/calculator";
import { generateQRCode, formatQRCode } from "./tools/qrcode";

// Create the MCP server
const server = new McpServer({
  name: "nexus-ai-tools",
  version: "2.0.0",
});

// ── 1. Web Search ──
server.tool(
  "webSearch",
  "Search the internet using DuckDuckGo. Returns top 5 results with titles, URLs, and descriptions.",
  { query: z.string().describe("Search terms / keywords") },
  async ({ query }) => {
    const data = await webSearch(query);
    return { content: [{ type: "text", text: formatWebSearch(query, data) }] };
  }
);

// ── 2. News ──
server.tool(
  "news",
  "Get latest news headlines. Optionally filter by topic.",
  {
    topic: z
      .string()
      .optional()
      .describe("News topic to search for (optional, omit for top headlines)"),
  },
  async ({ topic }) => {
    const data = await getNews(topic);
    return { content: [{ type: "text", text: formatNews(topic, data) }] };
  }
);

// ── 3. Weather ──
server.tool(
  "weather",
  "Get current weather for any city worldwide. Uses Open-Meteo (free, no API key).",
  { city: z.string().describe("City name (e.g. 'Tokyo', 'New York')") },
  async ({ city }) => {
    const data = await getWeather(city);
    return { content: [{ type: "text", text: formatWeather(data) }] };
  }
);

// ── 4. Wikipedia ──
server.tool(
  "wikipedia",
  "Search Wikipedia for article summaries on any topic.",
  { query: z.string().describe("Topic to search Wikipedia for") },
  async ({ query }) => {
    const data = await wikipediaSearch(query);
    return { content: [{ type: "text", text: formatWikipedia(data) }] };
  }
);

// ── 5. Dictionary ──
server.tool(
  "dictionary",
  "Look up English word definitions, phonetics, and parts of speech.",
  { word: z.string().describe("English word to define") },
  async ({ word }) => {
    const data = await defineWord(word);
    return { content: [{ type: "text", text: formatDictionary(data) }] };
  }
);

// ── 6. Fetch URL ──
server.tool(
  "fetchUrl",
  "Fetch and extract text content from any public webpage. Supports HTML and JSON.",
  { url: z.string().url().describe("The URL to fetch (must be http/https)") },
  async ({ url }) => {
    const data = await fetchUrl(url);
    return { content: [{ type: "text", text: formatFetchUrl(url, data) }] };
  }
);

// ── 7. Exchange Rate ──
server.tool(
  "exchangeRate",
  "Convert currency and get exchange rates. Uses 3-letter ISO currency codes.",
  {
    from: z.string().describe("Source currency ISO code (e.g. 'USD')"),
    to: z.string().describe("Target currency ISO code (e.g. 'EUR')"),
    amount: z
      .number()
      .optional()
      .default(1)
      .describe("Amount to convert (default: 1)"),
  },
  async ({ from, to, amount }) => {
    const data = await getExchangeRate(from, to, amount);
    return { content: [{ type: "text", text: formatExchangeRate(data) }] };
  }
);

// ── 8. GitHub ──
server.tool(
  "github",
  "Look up GitHub user profiles or repository details.",
  {
    username: z.string().describe("GitHub username"),
    repo: z
      .string()
      .optional()
      .describe("Repository name (optional — omit for user profile)"),
  },
  async ({ username, repo }) => {
    const data = await githubLookup(username, repo);
    return { content: [{ type: "text", text: formatGitHub(data) }] };
  }
);

// ── 9. Quick Answer ──
server.tool(
  "answer",
  "Get a quick factual answer using DuckDuckGo Instant Answer API.",
  { question: z.string().describe("Factual question to answer") },
  async ({ question }) => {
    const data = await answerQuestion(question);
    return { content: [{ type: "text", text: formatAnswer(data) }] };
  }
);

// ── 10. IP Info ──
server.tool(
  "ipInfo",
  "Get geolocation and ISP information for an IP address.",
  {
    ip: z
      .string()
      .optional()
      .describe("IP address to look up (optional — omit for your own IP)"),
  },
  async ({ ip }) => {
    const data = await getIpInfo(ip);
    return { content: [{ type: "text", text: formatIpInfo(data) }] };
  }
);

// ── 11. Jokes ──
server.tool(
  "jokes",
  "Get a random joke. Optionally specify a category.",
  {
    category: z
      .enum(["programming", "dark", "pun", "spooky", "christmas", "misc"])
      .optional()
      .describe("Joke category (optional)"),
  },
  async ({ category }) => {
    const data = await getRandomJoke(category);
    return { content: [{ type: "text", text: formatJoke(data) }] };
  }
);

// ── 12. World Time ──
server.tool(
  "worldTime",
  "Get the current time in any timezone. Use IANA timezone IDs (e.g. 'Asia/Tokyo', 'America/New_York').",
  {
    timezone: z
      .string()
      .optional()
      .describe(
        "IANA timezone ID (e.g. 'Asia/Colombo', 'Europe/London'). Defaults to UTC."
      ),
  },
  async ({ timezone }) => {
    const data = await getWorldTime(timezone);
    return { content: [{ type: "text", text: formatWorldTime(data) }] };
  }
);

// ── 13. Translator ──
server.tool(
  "translator",
  "Translate text between 40+ languages using ISO 639-1 codes.",
  {
    text: z.string().describe("Text to translate"),
    from: z
      .string()
      .optional()
      .default("en")
      .describe("Source language code (e.g. 'en')"),
    to: z.string().describe("Target language code (e.g. 'ta', 'es', 'ja')"),
  },
  async ({ text, from, to }) => {
    const data = await translateText(text, from, to);
    return { content: [{ type: "text", text: formatTranslation(data) }] };
  }
);

// ── 14. Calculator ──
server.tool(
  "calculator",
  "Evaluate math expressions. Supports: +, -, *, /, ^, sqrt(), sin(), cos(), tan(), log(), ln(), abs(), pow(), pi.",
  {
    expression: z
      .string()
      .describe("Math expression to evaluate (e.g. 'sqrt(144) + 2^10')"),
  },
  async ({ expression }) => {
    const data = calculate(expression);
    return { content: [{ type: "text", text: formatCalculation(data) }] };
  }
);

// ── 15. QR Code ──
server.tool(
  "qrcode",
  "Generate a QR code image for any text, URL, or data.",
  {
    text: z.string().describe("Content to encode in the QR code"),
    size: z
      .number()
      .optional()
      .default(300)
      .describe("QR code image size in pixels (default: 300)"),
  },
  async ({ text, size }) => {
    const data = generateQRCode(text, size);
    return { content: [{ type: "text", text: formatQRCode(data) }] };
  }
);

// ── Start the server ──
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[MCP Server] NexusAI tools server running on stdio");
}

main().catch((err) => {
  console.error("[MCP Server] Fatal error:", err);
  process.exit(1);
});
