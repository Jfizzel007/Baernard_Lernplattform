"use client";

import { useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Sparkles, Loader2, AlertTriangle, Check, Mail } from "lucide-react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n";

const HCAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ??
  "10000000-ffff-ffff-ffff-000000000001";

function ResetInner() {
  const t = useT();
  const params = useSearchParams();
  const presetEmail = params.get("email") ?? "";

  const [email, setEmail] = useState(presetEmail);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<HCaptcha>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    if (HCAPTCHA_SITE_KEY && !captchaToken) return;
    setSending(true);
    setError(null);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/update-password`,
        captchaToken: captchaToken ?? undefined,
      });
    } catch (err) {
      // Swallow the error on purpose. Surfacing it leaks account-existence:
      // Supabase only returns a rate-limit error for addresses that are
      // actually registered + hit repeatedly, so an attacker could probe
      // emails and watch for the error to enumerate valid accounts. We log
      // for our own debugging but never tell the client whether it worked.
      console.error("[reset-password]", err);
    } finally {
      // Always show the same success state regardless of outcome — this is
      // the whole anti-enumeration point.
      setSent(true);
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
          <h1 className="mt-3 text-xl font-semibold tracking-tight">{t.auth.resetTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.auth.resetHeadline}</p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center gap-3 rounded-md border border-emerald-500/40 bg-emerald-500/5 p-4 text-center">
              <Check className="h-6 w-6 text-emerald-500" />
              <p className="text-xs text-muted-foreground">{t.auth.resetSentBody}</p>
              <Link href="/auth/login" className="text-xs font-semibold text-primary hover:underline">
                {t.auth.backToLogin}
              </Link>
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
                  (HCAPTCHA_SITE_KEY && !captchaToken) ||
                  undefined
                }
                className="w-full"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                {t.auth.resetSubmit}
              </Button>
              <Link href="/auth/login" className="text-center text-xs text-muted-foreground hover:text-primary">
                {t.auth.backToLogin}
              </Link>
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

export default function ResetPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[80vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin" /></div>}>
      <ResetInner />
    </Suspense>
  );
}
