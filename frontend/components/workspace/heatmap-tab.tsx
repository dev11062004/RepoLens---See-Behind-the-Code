"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiError, getHeatmap } from "@/lib/api";
import type { HeatmapDay, HeatmapResponse } from "@/lib/types";
import {
  Activity,
  AlertCircle,
  Calendar,
  Flame,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-muted border-border/50",
  1: "bg-emerald-200 dark:bg-emerald-950 border-emerald-300/60 dark:border-emerald-800/60",
  2: "bg-emerald-400 dark:bg-emerald-800 border-emerald-500/60 dark:border-emerald-700/60",
  3: "bg-emerald-600 dark:bg-emerald-600 border-emerald-700/60 dark:border-emerald-500/60",
  4: "bg-emerald-800 dark:bg-emerald-400 border-emerald-900/60 dark:border-emerald-300/60",
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function HeatmapTab({
  owner,
  repo,
  token,
}: {
  owner: string;
  repo: string;
  token: string;
}) {
  const [data, setData] = useState<HeatmapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);

  const loadHeatmap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getHeatmap(owner, repo, token);
      setData(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load commit heatmap.");
      }
    } finally {
      setLoading(false);
    }
  }, [owner, repo, token]);

  useEffect(() => {
    let active = true;
    getHeatmap(owner, repo, token)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Failed to load commit heatmap.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [owner, repo, token]);

  if (loading && !data) {
    return (
      <Card>
        <CardContent className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
          <p className="text-sm">Building 52-week commit activity heatmap...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 flex flex-col items-center gap-4 text-center">
          <AlertCircle className="size-8 text-destructive" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">{error}</p>
            <p className="text-xs text-muted-foreground">
              Heatmaps are derived from the stored repository analysis.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadHeatmap}>
            <RefreshCw className="size-3.5" />
            <span>Retry</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const { stats, weeks, year } = data;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Activity className="size-3.5" />
              {year} Heatmap Commits
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {stats.totalCommits.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across {stats.activeDays} active days (avg{" "}
            {stats.averageCommitsPerActiveDay}/day)
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Flame className="size-3.5" />
              Longest Streak
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {stats.longestStreak}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                days
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Current streak: {stats.currentStreak} days
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Calendar className="size-3.5" />
              Most Active Date
            </CardDescription>
            <CardTitle className="text-xl font-bold">
              {stats.mostActiveDay || "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {stats.mostActiveDayCount} commits on peak day
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs">
              Peak Day of Week
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {stats.mostActiveDayOfWeek}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Highest weekly cadence
          </CardContent>
        </Card>
      </div>

      {/* Heatmap Matrix */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base">
              {year} Contribution Activity ({owner}/{repo})
            </CardTitle>
            <CardDescription>
              {hoveredDay
                ? `${hoveredDay.date}: ${hoveredDay.count} commit${hoveredDay.count === 1 ? "" : "s"}`
                : "Hover any cell to inspect daily commit activity"}
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadHeatmap}
            disabled={loading}
          >
            <RefreshCw
              className={`size-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="overflow-x-auto pb-2">
            <div className="inline-flex gap-1.5 items-start">
              <div className="grid grid-rows-7 gap-1 pr-1.5 text-[10px] text-muted-foreground">
                {DAY_LABELS.map((label, idx) => (
                  <div
                    key={label}
                    className="h-3.5 flex items-center justify-end"
                  >
                    {idx % 2 === 1 ? label : ""}
                  </div>
                ))}
              </div>

              <div className="flex gap-1">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1">
                    {week.days.map((day) => (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHoveredDay(day)}
                        onFocus={() => setHoveredDay(day)}
                        title={`${day.date}: ${day.count} commits`}
                        aria-label={`${day.date}: ${day.count} commits`}
                        className={`size-3.5 rounded-[3px] border transition-transform hover:scale-125 focus:outline-none focus:ring-2 focus:ring-ring ${LEVEL_CLASSES[day.level]}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
            <span>52-week grid derived from phases &amp; milestones</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={`size-3 rounded-[2px] border ${LEVEL_CLASSES[lvl]}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
