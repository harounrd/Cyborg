import { connection } from "next/server";
import { getPublishedMessages } from "@/server/queries/messages";

/** Public, read-only feed of the "Messages to 2050" wall, shown on the museum's ending screen. */
export async function GET(): Promise<Response> {
  await connection(); // live data: never prerendered
  try {
    return Response.json({ messages: await getPublishedMessages(30) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ messages: [], unavailable: true }, { status: 503 });
  }
}
