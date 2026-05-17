"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles, Mail, Loader2, AlertTriangle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n";

function LoginInner() {
  const t = useT();
  const params = useSearchParams();
  const initialError = params.get("error");
  const next = params.get("next") ?? "/";

  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError === "link_invalid" ? t.auth.linkInvalid : null
  );

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.sendFailed);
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
          <p className="text-sm text-muted-foreground">{t.auth.headline}</p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center gap-3 rounded-md border border-emerald-500/40 bg-emerald-500/5 p-4 text-center">
              <Check className="h-6 w-6 text-emerald-500" />
              <p className="text-sm font-medium">{t.auth.sentTo(email)}</p>
              <p className="text-xs text-muted-foreground">{t.auth.sentBody}</p>
            </div>
          ) : (
            <form onSubmit={send} className="flex flex-col gap-3">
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
                />
              </label>
              <Button type="submit" disabled={sending || !email.trim()} className="w-full">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {t.auth.submit}
              </Button>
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

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[80vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin" /></div>}>
      <LoginInner />
    </Suspense>
  );
}
