# NexusAI

A full-stack AI-powered assistant web application built with **Next.js 14**, **PostgreSQL**, **Prisma ORM**, and **Google Gemini AI**. Features LLM-powered smart tool routing, real-time streaming progress, 15 integrated tools, and multi-turn chat sessions.

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC)
![Gemini AI](https://img.shields.io/badge/Gemini_AI-3_Flash-8E44AD)

---

## Features

- **15 Integrated Tools** — Web Search, News, Weather, Wikipedia, Dictionary, URL Fetch, Currency Exchange, GitHub, Quick Answer, IP Lookup, Jokes, World Time, Translator, Calculator, QR Code Generator
- **Gemini AI Powered** — General conversation, coding help, creative writing, and tool result synthesis via Google Gemini
- **Smart LLM Routing** — Gemini AI analyzes your message and determines which tools to call with correct parameters (falls back to regex routing)
- **Real-time Streaming** — See tool execution progress with animated gradient progress bar, then streamed AI responses
- **Multi-turn Context** — Conversation history (last 20 messages) sent to Gemini for contextual responses
- **Chat Sessions** — Create, rename, pin, and delete conversations
- **Dark/Light Mode** — System-aware theme toggle with smooth transitions
- **Mobile Responsive** — Collapsible sidebar, touch-friendly UI
- **Copy Buttons** — Copy code blocks or full assistant messages with one click
- **Scroll to Bottom** — Floating button when scrolled up in long conversations
- **PostgreSQL + Prisma** — All chat history and tool calls persisted in a relational database

---

## Tools & APIs

| Tool | API | API Key Required? | Free Tier |
|------|-----|-------------------|-----------|
| ✨ Gemini AI | [Google Gemini](https://ai.google.dev/) | Yes (`GEMINI_API_KEY`) | Free tier available |
| 🔍 Web Search | [DuckDuckGo](https://duckduckgo.com/) | No | Unlimited |
| 📰 News | [NewsAPI](https://newsapi.org/) | Yes (`NEWS_API_KEY`) | 100 requests/day |
| 🌤️ Weather | [Open-Meteo](https://open-meteo.com/) | No | Unlimited |
| 📚 Wikipedia | [Wikipedia REST API](https://en.wikipedia.org/api/rest_v1/) | No | Unlimited |
| 📖 Dictionary | [Free Dictionary API](https://dictionaryapi.dev/) | No | Unlimited |
| 🌐 URL Fetch | Direct HTTP | No | Unlimited |
| 💱 Currency | [Open Exchange Rates](https://open.er-api.com/) | No | Unlimited |
| 🐙 GitHub | [GitHub REST API](https://docs.github.com/en/rest) | No | 60 req/hr |
| 💬 Quick Answer | [DuckDuckGo Instant Answer](https://duckduckgo.com/) | No | Unlimited |
| 🌍 IP Lookup | [ip-api.com](http://ip-api.com/) | No | 45 req/min |
| 😄 Jokes | [JokeAPI](https://jokeapi.dev/) | No | Unlimited |
| 🕐 World Time | [TimeAPI.io](https://timeapi.io/) | No | Unlimited |
| 🌐 Translator | [MyMemory](https://mymemory.translated.net/) | No | 5000 chars/day |
| 🧮 Calculator | Local evaluation | No | Unlimited |
| 📱 QR Code | [goQR.me](https://goqr.me/api/) | No | Unlimited |

---

## How It Works

1. **User types a question** in the chat interface
2. **MCP Discovery** — The app connects to the MCP server (via stdio) and discovers all available tools dynamically using `listTools()`
3. **Gemini Routing** — The user's message + MCP tool schemas are sent to Gemini, which decides which tool(s) to call and with what parameters
4. **MCP Tool Execution** — Selected tools are called via the MCP protocol (`callTool()`) through JSON-RPC over stdio
5. **Gemini Synthesis** — Tool results are sent to Gemini which composes a natural, complete response
6. **Response streams** — The AI response streams token-by-token to the frontend via NDJSON
7. **Everything is saved** — Messages, tool calls, and results are persisted to PostgreSQL via Prisma

---

## Prerequisites

- **Node.js** 18.17 or later
- **PostgreSQL** running locally (or any accessible PostgreSQL instance)
- **Gemini API Key** (free from [Google AI Studio](https://aistudio.google.com/))

---

## Setup

### 1. Clone & Install

```bash
cd vinushaanth-assistant
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and fill in:

```env
# Required — your PostgreSQL connection string
DATABASE_URL="postgresql://postgres:password@localhost:5432/nexus_ai"

# Required — Gemini AI (free from Google AI Studio)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional — only News requires a separate API key
NEWS_API_KEY=your_newsapi_key_here
```

> 13 out of 15 tools require **no API key at all**. Only News needs a NewsAPI key, and Gemini needs a Google AI key (both free tier).

### 3. Create Database

```bash
createdb nexus_ai
# Or via psql: CREATE DATABASE nexus_ai;
```

### 4. Push Schema

```bash
npx prisma db push
```

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```
nexus-ai/├── prisma/
│   └── schema.prisma          # Database schema (Session + Message models)
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with theme provider
│   │   ├── page.tsx            # Main page — chat state management
│   │   ├── globals.css         # Tailwind + custom styles + animations
│   │   └── api/
│   │       ├── sessions/       # CRUD for chat sessions
│   │       │   ├── route.ts
│   │       │   └── [id]/route.ts
│   │       └── chat/
│   │           └── route.ts    # Streaming chat endpoint (MCP tools + Gemini routing + streaming)
│   ├── components/
│   │   ├── ChatArea.tsx        # Message list + input + welcome screen with tools showcase
│   │   ├── Sidebar.tsx         # Session list + controls
│   │   ├── MessageBubble.tsx   # Message display with code blocks, copy button, tool badges
│   │   ├── ToolProgress.tsx    # Animated tool execution progress bar
│   │   ├── ThemeToggle.tsx     # Dark/light mode switch
│   │   ├── ThemeProvider.tsx   # next-themes wrapper
│   │   └── DeleteConfirmModal.tsx
│   ├── mcp-server/
│   │   ├── index.ts            # MCP server — exposes all 15 tools via stdio
│   │   └── tools/
│   │       ├── webSearch.ts    # DuckDuckGo web search
│   │       ├── news.ts         # NewsAPI headlines
│   │       ├── weather.ts      # Open-Meteo weather
│   │       ├── wikipedia.ts    # Wikipedia article lookup
│   │       ├── dictionary.ts   # English word definitions
│   │       ├── fetchUrl.ts     # HTTP page fetcher
│   │       ├── exchangeRate.ts # Currency conversion
│   │       ├── github.ts       # GitHub user/repo lookup
│   │       ├── answer.ts       # DuckDuckGo instant answers
│   │       ├── ipInfo.ts       # IP geolocation
│   │       ├── jokes.ts        # Random jokes
│   │       ├── worldTime.ts    # World timezone clock
│   │       ├── translator.ts   # Text translation (40+ languages)
│   │       ├── calculator.ts   # Safe math expression evaluator
│   │       └── qrcode.ts       # QR code image generator
│   └── lib/
│       ├── prisma.ts           # Prisma client singleton
│       ├── gemini.ts           # Gemini AI client (streaming + non-streaming)
│       └── mcpClient.ts        # MCP client (connects to MCP server via stdio)
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## How It Works

1. **User types a question** in the chat interface
2. **MCP Discovery** — The app connects to the MCP server (via stdio) and discovers all available tools dynamically using `listTools()`
3. **Gemini Routing** — The user's message + MCP tool schemas are sent to Gemini, which decides which tool(s) to call and with what parameters
4. **MCP Tool Execution** — Selected tools are called via the MCP protocol (`callTool()`) through JSON-RPC over stdio
5. **Gemini Synthesis** — Tool results are sent to Gemini which composes a natural, complete response
6. **Response streams** — The AI response streams token-by-token to the frontend via NDJSON
7. **Everything is saved** — Messages, tool calls, and results are persisted to PostgreSQL via Prisma

---

## Example Queries

| Query | Tools Triggered |
|-------|----------------|
| "Weather in Tokyo" | 🌤️ Weather |
| "Latest news about AI" | 📰 News |
| "Define serendipity" | 📖 Dictionary |
| "Who is Alan Turing" | 📚 Wikipedia |
| "Convert 100 USD to EUR" | 💱 Currency |
| "GitHub user torvalds" | 🐙 GitHub |
| "Search for Next.js tutorials" | 🔍 Web Search |
| "https://example.com" | 🌐 URL Fetch |
| "What time is it in Jaffna?" | 🕐 World Time |
| "Tell me a programming joke" | 😄 Jokes |
| "IP info for 8.8.8.8" | 🌍 IP Lookup |
| "Translate hello to Tamil" | 🌐 Translator |
| "Calculate sqrt(144) + 2^10" | 🧮 Calculator |
| "Generate QR code for https://github.com" | 📱 QR Code |
| "Explain how neural networks work" | ✨ Gemini AI (no tools) |
| "Weather in London and latest tech news" | 🌤️ Weather + 📰 News |

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run db:push` | Push Prisma schema to database |
| `npm run db:studio` | Open Prisma Studio (database GUI) |

---

## License

ISC
