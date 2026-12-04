import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { readCaller } from "@/server/mcp/security";
import { createMuseumServer } from "@/server/mcp/server";

/**
 * MCP endpoint (Streamable HTTP, stateless): POST /api/mcp.
 * Read tools are public; write tools need `Authorization: Bearer <MCP_WRITE_TOKEN>` (see README).
 */
async function handle(request: Request): Promise<Response> {
  const baseUrl = process.env.SITE_URL?.replace(/\/$/, "") ?? new URL(request.url).origin;
  const server = createMuseumServer(baseUrl, readCaller(request));
  // No session ids: each request is self-contained, which suits serverless hosting.
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export const POST = handle;

/** Stateless server: no standalone SSE stream (GET) and no session to end (DELETE). 405 is what the spec expects. */
const notAllowed = () =>
  Response.json(
    { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed: use POST." }, id: null },
    { status: 405, headers: { Allow: "POST" } },
  );
export const GET = notAllowed;
export const DELETE = notAllowed;
