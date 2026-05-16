"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/lib/i18n";

interface DailyPoint {
  date: string;
  reviews: number;
  newCards: number;
}

export function ActivityChart() {
  const t = useT();
  const [data, setData] = useState<DailyPoint[] | null>(null);

  useEffect(() => {
    fetch("/api/stats/daily?days=30")
      .then((r) => r.json())
      .then((d) => setData(d.days ?? []))
      .catch(() => setData([]));
  }, []);

  return (
    <Card className="neon-card">
      <CardHeader>
        <CardTitle className="text-base">{t.progress.chartTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          {!data ? (
            <div className="grid h-full place-items-center text-xs text-muted-foreground">…</div>
          ) : data.every((d) => d.reviews === 0 && d.newCards === 0) ? (
            <div className="grid h-full place-items-center text-xs text-muted-foreground">
              {t.progress.chartEmpty}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(d) => d.slice(5)} // MM-DD
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="reviews" name={t.progress.chartReviews} fill="hsl(var(--primary))" />
                <Bar dataKey="newCards" name={t.progress.chartNewCards} fill="hsl(var(--accent))" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
