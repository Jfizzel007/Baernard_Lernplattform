import { prisma } from "@/lib/db/client";
import { decrypt, encrypt } from "./encryption";

export type ProviderKey = "anthropic" | "openai";

/**
 * Resolves a user's API key for a given provider. Strict BYOK: only returns
 * a key when the user has stored one in Settings. Returns null otherwise — the
 * route handler turns that into a 400 `missing_xxx_key` response and the UI
 * shows a "Trage deinen Key in Settings ein" prompt.
 *
 * The env-var fallback that existed during Phase-1 was removed once the user
 * entered his own keys; we never want a misconfigured DB to silently bill
 * the platform owner's account.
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
      // Stored key is corrupt or the master secret rotated — surface as null.
    }
  }

  return null;
}

/**
 * Standard 400 response when a route needs a provider key the user hasn't
 * saved yet. Error codes are stable strings the frontend keys off to render
 * a "go to Settings" prompt.
 */
export function missingKeyResponse(provider: ProviderKey): Response {
  const code = provider === "anthropic" ? "missing_anthropic_key" : "missing_openai_key";
  return Response.json({ error: code }, { status: 400 });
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
