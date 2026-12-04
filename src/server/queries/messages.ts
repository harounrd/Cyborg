import "server-only";
import { randomUUID } from "node:crypto";
import type { CapsuleInput } from "@/schemas/message";
import { connectToDatabase } from "@/server/db";
import { MessageModel } from "@/server/models/Message";

/** How long a draft waits for the visitor's confirmation before MongoDB deletes it. */
export const PENDING_TTL_MS = 15 * 60_000;

export type PublicMessage = { author: string; text: string; lang: string; createdAt: string };

const toPublic = (m: { author: string; text: string; lang: string; createdAt: Date }): PublicMessage => ({
  author: m.author,
  text: m.text,
  lang: m.lang,
  createdAt: m.createdAt.toISOString(),
});

/** Step 1: stores an unpublished draft and returns the id needed to publish it. */
export async function draftMessage(input: CapsuleInput) {
  await connectToDatabase();
  const now = new Date();
  const doc = await MessageModel.create({
    ...input,
    status: "pending",
    confirmationId: randomUUID(),
    createdAt: now,
    expiresAt: new Date(now.getTime() + PENDING_TTL_MS),
  });
  return { confirmationId: doc.confirmationId, expiresAt: doc.expiresAt!.toISOString() };
}

/** Step 2: publishes a pending draft. Returns null if the id is unknown, expired or already used. */
export async function confirmMessage(confirmationId: string): Promise<PublicMessage | null> {
  await connectToDatabase();
  const doc = await MessageModel.findOneAndUpdate(
    { confirmationId, status: "pending", expiresAt: { $gt: new Date() } },
    { $set: { status: "published" }, $unset: { expiresAt: 1 } },
    { new: true, runValidators: false },
  ).lean();
  return doc ? toPublic(doc) : null;
}

/** Latest published messages, newest first. */
export async function getPublishedMessages(limit = 50): Promise<PublicMessage[]> {
  await connectToDatabase();
  const docs = await MessageModel.find({ status: "published" }).sort({ createdAt: -1 }).limit(limit).lean();
  return docs.map(toPublic);
}
