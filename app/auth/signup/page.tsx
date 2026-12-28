"use client";

import { useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Sparkles, Loader2, AlertTriangle, Check, UserPlus } from "lucide-react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n";
import { safeNext } from "@/lib/auth/redirectGuard";

const HCAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ??
  "10000000-ffff-ffff-ffff-000000000001";

function SignupInner() {
  const t = useT();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<HCaptcha>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(t.auth.weakPassword);
      return;
    }
    if (password !== confirm) {
      setError(t.auth.passwordMismatch);
      return;
    }
    if (HCAPTCHA_SITE_KEY && !captchaToken) return;
    setSending(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          // After confirmation, Supabase will redirect through /auth/callback
          // which already handles the code→session exchange.
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          captchaToken: captchaToken ?? undefined,
        },
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      // With "Allow new users to sign up" off in Supabase, accounts are
      // created by invitation only — say so instead of the raw API text.
      const code = (err as { code?: string } | null)?.code;
      setError(
        code === "signup_disabled"
          ? t.auth.signupInviteOnly
          : err instanceof Error
            ? err.message
            : t.auth.signupFailed
      );
      captchaRef.current?.resetCaptcha();
      setCaptchaToken(null);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid min-h-[80vh] place-items-center px-4">
      <Card className="neon-card w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full brand-gradient-bg text-white">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-semibold tracking-tight">
            <span className="brand-gradient">Bärnard</span>
          </h1>
          <p className="text-sm text-muted-foreground">{t.auth.signupHeadline}</p>
          <p className="text-xs text-muted-foreground">{t.auth.signupInviteOnly}</p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center gap-3 rounded-md border border-emerald-500/40 bg-emerald-500/5 p-4 text-center">
              <Check className="h-6 w-6 text-emerald-500" />
              <p className="text-sm font-semibold">{t.auth.signupConfirmTitle}</p>
              <p className="text-xs text-muted-foreground">{t.auth.signupConfirmBody}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">{t.auth.emailLabel}</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  autoFocus
                  required
                  disabled={sending}
                  aria-label={t.auth.emailLabel}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">{t.auth.passwordLabel}</span>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  required
                  minLength={8}
                  disabled={sending}
                  aria-label={t.auth.passwordLabel}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">{t.auth.passwordConfirmLabel}</span>
                <Input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  minLength={8}
                  disabled={sending}
                  aria-label={t.auth.passwordConfirmLabel}
                />
              </label>
              {HCAPTCHA_SITE_KEY && (
                <div className="flex justify-center">
                  <HCaptcha
                    ref={captchaRef}
                    sitekey={HCAPTCHA_SITE_KEY}
                    onVerify={(token) => setCaptchaToken(token)}
                    onExpire={() => setCaptchaToken(null)}
                    theme="dark"
                  />
                </div>
              )}
              <Button
                type="submit"
                disabled={
                  sending ||
                  !email.trim() ||
                  !password ||
                  !confirm ||
                  (HCAPTCHA_SITE_KEY && !captchaToken) ||
                  undefined
                }
                className="w-full"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                {t.auth.signupSubmit}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {t.auth.alreadyAccount}{" "}
                <Link href="/auth/login" className="font-semibold text-primary hover:underline">
                  {t.auth.loginLink}
                </Link>
              </p>
              {error && (
                <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[80vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin" /></div>}>
      <SignupInner />
    </Suspense>
  );
}
