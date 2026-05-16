"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Volume2,
  Sparkles,
  Trash2,
  Download,
  Loader2,
  Database,
  GraduationCap,
  Settings as SettingsIcon,
  Gauge,
  Globe,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import {
  useUserStore,
  TTS_VOICES,
  TTS_SPEEDS,
  TTS_ACCENTS,
  type TtsVoice,
  type TtsSpeed,
  type TtsAccent,
} from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CostEstimate } from "@/components/shared/CostEstimate";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "audio", icon: Volume2, key: "audioTitle" },
  { id: "learning", icon: GraduationCap, key: "learningTitle" },
  { id: "data", icon: Database, key: "dataTitle" },
  { id: "advanced", icon: SettingsIcon, key: "miscTitle" },
] as const;

export default function SettingsPage() {
  const t = useT();
  const { toast } = useToast();
  const ttsVoice = useUserStore((s) => s.ttsVoice);
  const setTtsVoice = useUserStore((s) => s.setTtsVoice);
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const setTtsSpeed = useUserStore((s) => s.setTtsSpeed);
  const ttsAccent = useUserStore((s) => s.ttsAccent);
  const setTtsAccent = useUserStore((s) => s.setTtsAccent);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const setDailyNewLimit = useUserStore((s) => s.setDailyNewLimit);
  const setOnboardingDone = useUserStore((s) => s.setOnboardingDone);
  const [previewing, setPreviewing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restaggering, setRestaggering] = useState(false);

  const previewVoice = async () => {
    if (previewing) return;
    setPreviewing(true);
    try {
      const sample =
        "Hello! This is a quick preview of the selected voice. I hope it sounds natural to you.";
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: sample,
          voice: ttsVoice,
          speed: ttsSpeed,
          accent: ttsAccent,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setPreviewing(false);
      };
      audio.onerror = () => setPreviewing(false);
      void audio.play();
    } catch (err) {
      setPreviewing(false);
      toast({
        variant: "error",
        title: t.settings.previewFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 10);
      a.download = `fluentpath-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ variant: "success", title: t.settings.exportDone });
    } catch (err) {
      toast({
        variant: "error",
        title: t.settings.exportFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setExporting(false);
    }
  };

  const resetOnboarding = () => {
    setOnboardingDone(false);
    toast({ variant: "success", title: t.settings.onboardingReset });
  };

  const restagger = async () => {
    setRestaggering(true);
    try {
      const res = await fetch("/api/vocab/restagger", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dailyLimit: dailyNewLimit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Restagger failed");
      toast({
        variant: "success",
        title: t.vocabExtra.restaggerDone(data.updated as number),
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Restagger failed",
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setRestaggering(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.settings.title}</h1>
        <p className="text-sm text-muted-foreground">{t.settings.subtitle}</p>
      </header>

      {/* Quick navigation chips */}
      <nav className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <Icon className="h-3 w-3" />
              {(t.settings as unknown as Record<string, string>)[s.key]}
            </a>
          );
        })}
      </nav>

      {/* Audio — voice + speed + accent in one place */}
      <SettingsCard
        id="audio"
        icon={Volume2}
        title={t.settings.audioTitle}
        desc={t.settings.audioDesc}
      >
        <Field label={t.settings.voiceLabel}>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={ttsVoice} onValueChange={(v) => setTtsVoice(v as TtsVoice)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TTS_VOICES.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={previewVoice} disabled={previewing}>
              {previewing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              {t.settings.preview}
            </Button>
          </div>
        </Field>

        <Field label={t.settings.speedLabel} icon={Gauge}>
          <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
            {(TTS_SPEEDS as readonly TtsSpeed[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTtsSpeed(s)}
                className={cn(
                  "rounded px-2.5 py-1 transition-colors",
                  ttsSpeed === s
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {s}×
              </button>
            ))}
          </div>
        </Field>

        <Field label={t.settings.accentLabel} icon={Globe}>
          <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
            {(TTS_ACCENTS as readonly TtsAccent[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setTtsAccent(a)}
                className={cn(
                  "rounded px-3 py-1 transition-colors",
                  ttsAccent === a
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {a === "us" ? "🇺🇸 US" : "🇬🇧 UK"}
              </button>
            ))}
          </div>
        </Field>
      </SettingsCard>

      {/* Learning */}
      <SettingsCard
        id="learning"
        icon={GraduationCap}
        title={t.settings.learningTitle}
        desc={t.settings.learningDesc}
      >
        <Field label={`${t.settings.dailyLimitLabel}: ${dailyNewLimit}`}>
          <input
            type="range"
            min={5}
            max={100}
            step={1}
            value={dailyNewLimit}
            onChange={(e) => setDailyNewLimit(Number(e.target.value))}
            className="w-full"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {t.settings.dailyLimitHint}
          </p>
        </Field>
        <div className="rounded-md border bg-muted/20 p-3">
          <p className="text-xs text-muted-foreground">{t.settings.restaggerHint}</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={restagger}
            disabled={restaggering}
          >
            {restaggering ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {t.vocabExtra.restagger}
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          💡 {t.settings.goalsLink}
        </p>
      </SettingsCard>

      {/* Data & costs */}
      <SettingsCard
        id="data"
        icon={Database}
        title={t.settings.dataTitle}
        desc={t.settings.dataDesc}
      >
        <Button onClick={exportData} disabled={exporting}>
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {t.settings.exportBtn}
        </Button>
        <div className="pt-3">
          <CostEstimate />
        </div>
      </SettingsCard>

      {/* Advanced */}
      <SettingsCard
        id="advanced"
        icon={SettingsIcon}
        title={t.settings.miscTitle}
        desc={t.settings.miscDesc}
        warning
      >
        <Button variant="outline" onClick={resetOnboarding}>
          <Trash2 className="h-4 w-4" />
          {t.settings.replayOnboarding}
        </Button>
      </SettingsCard>
    </div>
  );
}

function SettingsCard({
  id,
  icon: Icon,
  title,
  desc,
  warning,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  warning?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card id={id} className={cn("neon-card scroll-mt-20", warning && "border-rose-500/30")}>
      <CardHeader>
        <div
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-lg text-white",
            warning ? "bg-rose-500/80" : "brand-gradient-bg"
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <CardTitle className="mt-3">{title}</CardTitle>
        <CardDescription>{desc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </label>
      {children}
    </div>
  );
}
