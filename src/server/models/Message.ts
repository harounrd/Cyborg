import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import { locales } from "@/lib/i18n";
import { CapsuleMessage } from "@/schemas/message";

/** Mirrors src/schemas/message.ts; Zod stays the source of truth (see the validate hook). */
const messageSchema = new Schema<CapsuleMessage>(
  {
    author: { type: String, required: true, maxlength: 40 },
    text: { type: String, required: true, maxlength: 280 },
    lang: { type: String, required: true, enum: locales },
    status: { type: String, required: true, enum: ["pending", "published"] },
    confirmationId: { type: String, required: true, unique: true },
    createdAt: { type: Date, required: true },
    expiresAt: { type: Date },
  },
  { collection: "messages", versionKey: false, strict: "throw" },
);

messageSchema.index({ status: 1, createdAt: -1 });
// Unconfirmed drafts disappear on their own; published messages have no expiresAt.
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

messageSchema.pre("validate", function () {
  const result = CapsuleMessage.safeParse(this.toObject());
  if (!result.success) throw new Error(`Invalid message: ${result.error.issues[0]?.message}`);
});

export const MessageModel: Model<CapsuleMessage> =
  mongoose.models.Message ?? mongoose.model<CapsuleMessage>("Message", messageSchema);
