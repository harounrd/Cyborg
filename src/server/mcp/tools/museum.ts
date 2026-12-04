import "server-only";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { yearOf } from "@/lib/date";
import { locales } from "@/lib/i18n";
import { Slug } from "@/schemas/common";
import { Domain, EventKind, type MuseumEvent } from "@/schemas/event";
import { loadEvents } from "@/server/queries/source";
import { eventCard, fail, museumUrl, ok } from "../format";

const Lang = z.enum(locales).default("fr").describe("Language of the returned text: 'fr' (default) or 'en'.");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Read-only tools over the museum's real records (MongoDB, or the validated seed when the database is down). */
export function registerMuseumTools(server: McpServer, baseUrl: string) {
  server.registerTool(
    "search_museum_events",
    {
      title: "Search the museum archive",
      description:
        "Search the HUMANITY 2050 museum's records (2006–2046). Real history covers 2006–2026; 2027–2046 are " +
        "speculative futures. Filter by keywords, era, domain and year range. Returns short cards with a slug: call " +
        "get_museum_event with that slug for the full text, sources and links across time.",
      inputSchema: {
        query: z.string().max(100).default("").describe("Keywords, accent-insensitive (e.g. 'Mars', 'climat'). Empty = everything."),
        era: EventKind.optional().describe("'historical' = real events, 'speculative' = imagined futures."),
        domain: Domain.optional().describe("Theme filter."),
        from_year: z.number().int().min(2000).max(2050).optional(),
        to_year: z.number().int().min(2000).max(2050).optional(),
        limit: z.number().int().min(1).max(30).default(10),
        lang: Lang,
      },
      annotations: readOnly,
    },
    async ({ query, era, domain, from_year, to_year, limit, lang }) => {
      const terms = normalize(query).split(/\s+/).filter(Boolean);
      const results = (await loadEvents()).filter((e) => {
        const year = yearOf(e.date);
        if (era && e.kind !== era) return false;
        if (domain && !e.domains.includes(domain)) return false;
        if (from_year !== undefined && year < from_year) return false;
        if (to_year !== undefined && year > to_year) return false;
        const haystack = normalize([e.date, e.title[lang], e.summary[lang], e.body[lang]].join(" "));
        return terms.every((term) => haystack.includes(term));
      });
      return ok({
        total: results.length,
        events: results.slice(0, limit).map((e) => eventCard(e, lang)),
        visit: museumUrl(baseUrl, lang),
      });
    },
  );

  server.registerTool(
    "get_museum_event",
    {
      title: "Open one museum record",
      description:
        "Full record of one event: text, sources, and its links across time: for a speculative event, the real events " +
        "it is 'based on'; for a real event, the futures it 'inspired'. Use it to explain how the past leads to an " +
        "imagined future, and 'previous'/'next' to walk the timeline in order.",
      inputSchema: { slug: Slug.describe("Event slug from search_museum_events or get_museum_timeline."), lang: Lang },
      annotations: readOnly,
    },
    async ({ slug, lang }) => {
      const events = await loadEvents();
      const index = events.findIndex((e) => e.slug === slug);
      if (index === -1) return fail(`No event with slug "${slug}". Use search_museum_events to find valid slugs.`);
      const event = events[index]!;
      const bySlug = new Map(events.map((e) => [e.slug, e]));
      const brief = (e: MuseumEvent | undefined) => e && { slug: e.slug, date: e.date, title: e.title[lang] };
      return ok({
        ...eventCard(event, lang),
        body: event.body[lang],
        status: event.status,
        confidence: event.confidence,
        regions: event.regions,
        sources: event.sources.map(({ title, publisher, url, date }) => ({ title, publisher, url, date })),
        basedOn: (event.basedOn ?? []).flatMap((s) => {
          const e = bySlug.get(s);
          return e ? [eventCard(e, lang)] : [];
        }),
        inspired: events.filter((e) => e.basedOn?.includes(slug)).map((e) => eventCard(e, lang)),
        previous: brief(events[index - 1]) ?? null,
        next: brief(events[index + 1]) ?? null,
        visit: museumUrl(baseUrl, lang),
      });
    },
  );

  server.registerTool(
    "get_museum_timeline",
    {
      title: "Walk the whole museum",
      description:
        "The full path of the immersive museum in visiting order: the gallery of real history (2006–2026), then the " +
        "journey through space into imagined futures (2027–2046). Returns every record (slug, year, title, era) plus " +
        "counts per era and per domain. Use it to plan a guided visit or answer 'what is in the museum?'.",
      inputSchema: { lang: Lang },
      annotations: readOnly,
    },
    async ({ lang }) => {
      const events = await loadEvents();
      const domains: Record<string, number> = {};
      for (const e of events) for (const d of e.domains) domains[d] = (domains[d] ?? 0) + 1;
      const stage = (kind: MuseumEvent["kind"]) =>
        events.filter((e) => e.kind === kind).map((e) => ({ slug: e.slug, year: yearOf(e.date), title: e.title[lang] }));
      const gallery = stage("historical");
      const space = stage("speculative");
      return ok({
        visit: museumUrl(baseUrl, lang),
        total: events.length,
        domains,
        path: [
          { part: "1. The gallery: real history (2006–2026)", era: "real history", records: gallery },
          { part: "2. The journey through space: imagined futures (2027–2046)", era: "SPECULATIVE future (imagined, not real)", records: space },
        ],
      });
    },
  );
}
