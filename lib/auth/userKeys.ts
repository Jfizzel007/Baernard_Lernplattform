import { prisma } from "@/lib/db/client";
import { decrypt, encrypt } from "./encryption";

export type ProviderKey = "anthropic" | "openai";

/**
 * Resolves a user's API key for a given provider:
 *   1. If the user has stored their own key in Settings, decrypt + return it.
 *   2. Otherwise fall back to the process env var (Phase-1 BYOK transition —
 *      lets the user keep working until he saves his keys in Settings).
 *   3. Return null if neither is set; the route handler turns that into a
 *      400 `missing_xxx_key` response so the UI can prompt the user.
 */
export async function getUserKey(
  user: { id: string },
  provider: ProviderKey
): Promise<string | null> {
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      anthropicKey: true,
      anthropicKeyIv: true,
      openaiKey: true,
      openaiKeyIv: true,
    },
  });

  const ciphertext = provider === "anthropic" ? row?.anthropicKey : row?.openaiKey;
  const iv = provider === "anthropic" ? row?.anthropicKeyIv : row?.openaiKeyIv;

  if (ciphertext && iv) {
    try {
      return decrypt({ ciphertext, iv });
    } catch {
      // Stored key is corrupt or the master secret rotated — fall through.
    }
  }

  // Env fallback (Phase-1 transition). Phase-2 with strict BYOK should remove
  // this and the routes should respond with missing_*_key instead.
  if (provider === "anthropic") return process.env.ANTHROPIC_API_KEY ?? null;
  return process.env.OPENAI_API_KEY ?? null;
}

/** Persist (or clear) a user's API key for a provider. */
export async function setUserKey(
  userId: string,
  provider: ProviderKey,
  plainKey: string | null
): Promise<void> {
  if (plainKey === null) {
    // Explicit "delete my key".
    await prisma.user.update({
      where: { id: userId },
      data: {
        ...(provider === "anthropic"
          ? { anthropicKey: null, anthropicKeyIv: null }
          : { openaiKey: null, openaiKeyIv: null }),
        keysUpdatedAt: new Date(),
      },
    });
    return;
  }
  const enc = encrypt(plainKey);
  await prisma.user.update({
    where: { id: userId },
    data: {
      ...(provider === "anthropic"
        ? { anthropicKey: enc.ciphertext, anthropicKeyIv: enc.iv }
        : { openaiKey: enc.ciphertext, openaiKeyIv: enc.iv }),
      keysUpdatedAt: new Date(),
    },
  });
}

/** Lightweight presence check (no decryption). */
export async function hasUserKey(
  userId: string,
  provider: ProviderKey
): Promise<boolean> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { anthropicKey: true, openaiKey: true },
  });
  if (!row) return false;
  return provider === "anthropic" ? !!row.anthropicKey : !!row.openaiKey;
}
