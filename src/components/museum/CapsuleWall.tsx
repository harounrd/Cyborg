"use client";

import { useEffect, useState } from "react";

type Message = { author: string; text: string; lang: string; createdAt: string };
type Labels = { messagesIntro: string; messagesEmpty: string; messagesUnavailable: string; messagesLoading: string };
type State = { status: "loading" } | { status: "ready"; messages: Message[] } | { status: "unavailable" };

/** The "Messages to 2050" wall: written by visitors through the MCP server (see src/server/mcp), read from /api/messages. */
export function CapsuleWall({ labels }: { labels: Labels }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/messages", { signal: controller.signal, cache: "no-store" })
      .then((res) => res.json() as Promise<{ messages?: Message[]; unavailable?: boolean }>)
      .then((data) => setState(data.unavailable || !data.messages ? { status: "unavailable" } : { status: "ready", messages: data.messages }))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setState({ status: "unavailable" });
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="hud-safe mx-auto flex h-full max-w-reading flex-col gap-10 overflow-y-auto">
      <p className="text-lede text-fg-1">{labels.messagesIntro}</p>
      <div aria-live="polite">
        {state.status === "loading" && <p className="font-mono text-label uppercase text-fg-2">{labels.messagesLoading}</p>}
        {state.status === "unavailable" && <p className="text-lede text-fg-1">{labels.messagesUnavailable}</p>}
        {state.status === "ready" && state.messages.length === 0 && <p className="text-lede text-fg-1">{labels.messagesEmpty}</p>}
        {state.status === "ready" && state.messages.length > 0 && (
          <ul className="flex flex-col gap-6">
            {state.messages.map((m) => (
              <li key={`${m.createdAt}-${m.author}`} className="flex flex-col gap-2 border-b border-line pb-6">
                {/* Plain text rendered by React: visitor input can never become markup. */}
                <blockquote lang={m.lang} className="font-display text-h3 font-light text-fg-0">
                  {m.text}
                </blockquote>
                <p className="font-mono text-label text-fg-2">
                  — {m.author} · <time dateTime={m.createdAt}>{m.createdAt.slice(0, 10)}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
