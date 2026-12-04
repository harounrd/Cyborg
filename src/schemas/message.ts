import { z } from "zod";
import { locales } from "@/lib/i18n";

/** Links, markup and control characters are refused: the wall shows plain text only. */
const plainText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((text) => !/[\u0000-\u0008\u000B-\u001F\u007F<>]/.test(text), "Plain text only (no markup or control characters)")
    .refine((text) => !/(https?:\/\/|www\.)/i.test(text), "Links are not allowed");

/** What a visitor (or an AI acting for one) may submit to the time capsule. */
export const CapsuleInput = z.object({
  author: plainText(40),
  text: plainText(280),
  lang: z.enum(locales),
});
export type CapsuleInput = z.infer<typeof CapsuleInput>;

/** A message as stored: pending until a human confirms it, then published on /[lang]/messages. */
export const CapsuleMessage = CapsuleInput.extend({
  status: z.enum(["pending", "published"]),
  confirmationId: z.string().min(1),
  createdAt: z.date(),
  /** Set only while pending: MongoDB's TTL index deletes unconfirmed drafts. */
  expiresAt: z.date().optional(),
});
export type CapsuleMessage = z.infer<typeof CapsuleMessage>;
