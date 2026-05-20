"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sparkles,
  Briefcase,
  Plane,
  Coffee,
  Newspaper,
  X,
  Drama,
  Stethoscope,
  Store,
  PartyPopper,
  Building2,
  MapPinned,
  PhoneCall,
  Users,
  CreditCard,
  UtensilsCrossed,
  Heart,
} from "lucide-react";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { ROLEPLAY_PRESETS } from "@/lib/ai/prompts/conversationSystemPrompt";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface TopicPickerProps {
  level: CefrLevel;
  onStart: (topic: string | null) => void;
}

type Mode = "chat" | "roleplay";

const ROLEPLAY_ICONS: Record<string, typeof Coffee> = {
  cafe_waiter: Coffee,
  job_interview: Briefcase,
  doctor_visit: Stethoscope,
  shop_returns: Store,
  host_party: PartyPopper,
  hotel_checkin: Building2,
  asking_directions: MapPinned,
  phone_complaint: PhoneCall,
  business_meeting: Users,
  bank_call: CreditCard,
  restaurant_complaint: UtensilsCrossed,
  first_date: Heart,
};

export function TopicPicker({ level, onStart }: TopicPickerProps) {
  const t = useT();
  const [custom, setCustom] = useState("");
  const [mode, setMode] = useState<Mode>("chat");

  const presets = [
    { value: "free chat", label: t.conversation.topicPicker.free, icon: Coffee, isFree: true },
    { value: "travel", label: t.conversation.topicPicker.travel, icon: Plane, isFree: false },
    { value: "work", label: t.conversation.topicPicker.work, icon: Briefcase, isFree: false },
    { value: "small talk", label: t.conversation.topicPicker.smallTalk, icon: Sparkles, isFree: false },
    { value: "current events", label: t.conversation.topicPicker.currentEvents, icon: Newspaper, isFree: false },
  ];

  return (
    <Card className="neon-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t.conversation.topicPicker.title}</CardTitle>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
              CEFR_LEVEL_COLORS[level]
            )}
          >
            {level}
          </span>
        </div>
        <CardDescription>{t.conversation.topicPicker.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
          <button
            onClick={() => setMode("chat")}
            className={cn(
              "rounded px-3 py-1 transition-colors",
              mode === "chat" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            )}
          >
            {t.conversation.topicPicker.modeChat}
          </button>
          <button
            onClick={() => setMode("roleplay")}
            className={cn(
              "inline-flex items-center gap-1 rounded px-3 py-1 transition-colors",
              mode === "roleplay" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            )}
          >
            <Drama className="h-3 w-3" />
            {t.conversation.topicPicker.modeRoleplay}
          </button>
        </div>

        {mode === "chat" ? (
          <>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {presets.map((p) => (
                <Button
                  key={p.value}
                  variant="outline"
                  className="justify-start"
                  onClick={() => onStart(p.isFree ? null : p.value)}
                >
                  <p.icon className="h-4 w-4" />
                  {p.label}
                </Button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const tx = custom.trim();
                if (tx) onStart(tx);
              }}
            >
              <Input
                placeholder={t.conversation.topicPicker.customPlaceholder}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <Button type="submit" disabled={!custom.trim()}>
                {t.conversation.topicPicker.startBtn}
              </Button>
              {custom && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCustom("")}
                  aria-label={t.conversation.topicPicker.clearAria}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </form>
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {t.conversation.topicPicker.roleplayDesc}
            </p>
            <div className="grid gap-2">
              {ROLEPLAY_PRESETS.map((preset) => {
                const Icon = ROLEPLAY_ICONS[preset.id] ?? Drama;
                const label =
                  t.conversation.topicPicker.roleplayLabels[
                    preset.id as keyof typeof t.conversation.topicPicker.roleplayLabels
                  ] ?? preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => onStart(`roleplay:${preset.prompt}`)}
                    className="flex items-start gap-3 rounded-lg border border-input bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/30"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                );
              })}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const tx = custom.trim();
                if (tx) onStart(`roleplay:${tx}`);
              }}
            >
              <Input
                placeholder={t.conversation.topicPicker.roleplayCustomPlaceholder}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <Button type="submit" disabled={!custom.trim()}>
                {t.conversation.topicPicker.startBtn}
              </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
