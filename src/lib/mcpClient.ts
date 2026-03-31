/**
 * MCP Client — connects to the NexusAI MCP server via stdio transport.
 *
 * Provides:
 *  - listTools()  → discover available tools dynamically from the server
 *  - callTool()   → execute a tool by name with params via MCP protocol
 *  - getClient()  → get/create the singleton MCP client connection
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "path";

let clientInstance: Client | null = null;
let transportInstance: StdioClientTransport | null = null;
let connecting = false;
let connectPromise: Promise<Client> | null = null;

/**
 * Get or create the singleton MCP client connection.
 * Spawns the MCP server as a child process using stdio transport.
 */
export async function getClient(): Promise<Client> {
  if (clientInstance) return clientInstance;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    if (connecting) throw new Error("MCP client already connecting");
    connecting = true;

    try {
      const serverPath = path.resolve(
        process.cwd(),
        "src/mcp-server/index.ts"
      );

      // Resolve the actual tsx CLI file (not the .bin symlink which Vercel doesn't preserve)
      const tsxDir = path.dirname(require.resolve('tsx/package.json'));
      const tsxCli = path.join(tsxDir, 'dist', 'cli.mjs');

      transportInstance = new StdioClientTransport({
        command: process.execPath, // node binary
        args: [tsxCli, serverPath],
        env: {
          ...process.env,
          // Pass through API keys to the MCP server process
          NEWS_API_KEY: process.env.NEWS_API_KEY || "",
          GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
        },
      });

      const client = new Client({
        name: "nexus-ai-web",
        version: "2.0.0",
      });

      await client.connect(transportInstance);
      clientInstance = client;
      console.log("[MCP Client] Connected to MCP server");
      return client;
    } catch (err) {
      connecting = false;
      connectPromise = null;
      throw err;
    }
  })();

  return connectPromise;
}

/**
 * List all available tools from the MCP server.
 * Returns tool names, descriptions, and JSON schemas.
 */
export async function listTools() {
  const client = await getClient();
  const result = await client.listTools();
  return result.tools;
}

/**
 * Call a tool on the MCP server by name.
 * Returns the text content from the tool result.
 */
export async function callTool(
  name: string,
  args: Record<string, unknown>
): Promise<string> {
  const client = await getClient();
  const result = await client.callTool({ name, arguments: args });

  // Extract text from the MCP content blocks
  const textParts = (result.content as Array<{ type: string; text?: string }>)
    .filter((c) => c.type === "text" && c.text)
    .map((c) => c.text!);

  return textParts.join("\n\n") || "(No content returned)";
}

/**
 * Disconnect the MCP client and kill the server process.
 */
export async function disconnect(): Promise<void> {
  if (clientInstance) {
    await clientInstance.close();
    clientInstance = null;
  }
  if (transportInstance) {
    await transportInstance.close();
    transportInstance = null;
  }
  connecting = false;
  connectPromise = null;
  console.log("[MCP Client] Disconnected");
}
