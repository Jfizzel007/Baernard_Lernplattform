"use client";

import { useUserStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/cefr";

export function CefrLevelSwitcher() {
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const setCefrLevel = useUserStore((s) => s.setCefrLevel);
  const t = useT();

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-xs uppercase text-muted-foreground sm:inline">
        {t.level.label}
      </span>
      <Select
        value={cefrLevel}
        onValueChange={(v) => setCefrLevel(v as CefrLevel)}
      >
        <SelectTrigger className="w-[120px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CEFR_LEVELS.map((lvl) => (
            <SelectItem key={lvl} value={lvl}>
              {t.level.labels[lvl]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
