import "server-only";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Locale } from "@/lib/i18n";
import type { MuseumEvent } from "@/schemas/event";

/** Every tool answers with JSON text: easy for any model to read, and easy to show in the Inspector. */
export const ok = (data: unknown): CallToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
});

export const fail = (message: string): CallToolResult => ({
  isError: true,
  content: [{ type: "text", text: message }],
});

/** The museum is a single immersive page per language. */
export const museumUrl = (baseUrl: string, lang: Locale) => `${baseUrl}/${lang}`;

/** Short form for lists. `era` keeps real history and imagined futures impossible to confuse. */
export const eventCard = (e: MuseumEvent, lang: Locale) => ({
  slug: e.slug,
  date: e.date,
  era: e.kind === "historical" ? "real history" : "SPECULATIVE future (imagined, not real)",
  title: e.title[lang],
  summary: e.summary[lang],
  domains: e.domains,
});
