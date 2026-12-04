"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useEffectEvent, useState } from "react";
import { hud } from "@/config/museum";
import { ending } from "@/config/space";
import type { MuseumExhibit } from "@/lib/corridor";
import type { Locale } from "@/lib/i18n";
import { PRESENT_YEAR } from "@/lib/timeline";
import { CapsuleWall } from "./CapsuleWall";
import { Clock2046 } from "./Clock2046";
import { useGuide } from "./guide";
import { MuseumFallback } from "./MuseumFallback";

type Labels = {
  first: string;
  second: string;
  revisit: string;
  archives: string;
  archivesIntro: string;
  sources: string;
  messages: string;
  messagesIntro: string;
  messagesEmpty: string;
  messagesUnavailable: string;
  messagesLoading: string;
};
type Props = {
  lang: Locale;
  exhibits: MuseumExhibit[];
  labels: Labels;
  clockLabel: string;
  onRevisit: () => void;
  onSpeak: () => void;
};

export function Ending({ lang, exhibits, labels, clockLabel, onRevisit, onSpeak }: Props) {
  const reduce = useReducedMotion();
  const [view, setView] = useState<"words" | "archive" | "messages">("words");
  const { subtitle } = useGuide();
  const reveal = (step: number) => ({
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { delay: ending.silence + step * ending.line, duration: reduce ? ending.reducedReveal : ending.reveal, ease: hud.ease },
  });

  const speakLine = useEffectEvent(onSpeak);

  useEffect(() => {
    const id = setTimeout(() => speakLine(), (ending.silence + 2 * ending.line) * 1000);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col bg-void">
      <div className="flex justify-end p-4 sm:p-8">
        <Clock2046 year={PRESENT_YEAR} lang={lang} label={clockLabel} />
      </div>
      {view === "archive" ? (
        <div className="min-h-0 flex-1">
          <MuseumFallback exhibits={exhibits} intro={labels.archivesIntro} sources={labels.sources} />
        </div>
      ) : view === "messages" ? (
        <div className="min-h-0 flex-1">
          <CapsuleWall labels={labels} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
          <motion.p {...reveal(0)} className="font-display text-h1 font-extralight text-fg-0">
            {labels.first}
          </motion.p>
          <motion.p {...reveal(1)} className="font-display text-h1 font-extralight text-era-history">
            {labels.second}
          </motion.p>
        </div>
      )}
      <p aria-live="polite" className="mx-auto min-h-12 max-w-reading px-6 text-center text-lede text-fg-1">
        {subtitle}
      </p>
      <motion.div {...reveal(2)} className="flex flex-wrap items-center justify-center gap-6 p-6 sm:p-8">
        <button
          type="button"
          onClick={onRevisit}
          className="flex min-h-11 items-center rounded-label border border-era-history px-8 font-mono text-label uppercase text-fg-0 transition-colors hover:bg-era-history-tint"
        >
          {labels.revisit}
        </button>
        {view !== "archive" && (
          <button
            type="button"
            onClick={() => setView("archive")}
            className="flex min-h-11 items-center font-mono text-label uppercase text-fg-1 underline-offset-4 hover:text-fg-0 hover:underline"
          >
            {labels.archives}
          </button>
        )}
        {view !== "messages" && (
          <button
            type="button"
            onClick={() => setView("messages")}
            className="flex min-h-11 items-center font-mono text-label uppercase text-fg-1 underline-offset-4 hover:text-fg-0 hover:underline"
          >
            {labels.messages}
          </button>
        )}
      </motion.div>
      <motion.div
        aria-hidden
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: reduce ? ending.reducedReveal : ending.flash, ease: hud.ease }}
        className="pointer-events-none absolute inset-0 bg-museum-present"
      />
    </div>
  );
}
