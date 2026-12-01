"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ApiError, getContributorProfile } from "@/lib/api";
import { formatShortDate } from "@/lib/repo-url";
import type {
  AnalysisFilters,
  CommitDetail,
  ContributorProfile,
  NormalizedContributor,
} from "@/lib/types";
import {
  AlertCircle,
  Filter,
  GitCommitHorizontal,
  Loader2,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import React, { useState } from "react";

const IMPACT_BADGES: Record<CommitDetail["impactLabel"], string> = {
  Critical:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  High: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Medium:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  Low: "border-border bg-muted text-muted-foreground",
};

export function ContributorsTab({
  repoUrl,
  contributors,
  token,
}: {
  repoUrl: string;
  contributors: NormalizedContributor[];
  token: string;
}) {
  const [selectedLogin, setSelectedLogin] = useState<string>(
    contributors[0]?.login || "",
  );
  const [customLogin, setCustomLogin] = useState<string>("");
  const [dateRangeType, setDateRangeType] = useState<
    AnalysisFilters["dateRange"]["type"]
  >("all");
  const [months, setMonths] = useState<string>("6");
  const [commitCount, setCommitCount] = useState<string>("30");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [excludeMergeCommits, setExcludeMergeCommits] = useState<boolean>(true);
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [pathFilter, setPathFilter] = useState<string>("");
  const [minLinesChanged, setMinLinesChanged] = useState<string>("");
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const [profile, setProfile] = useState<ContributorProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const buildFilters = (): AnalysisFilters => {
    const filters: AnalysisFilters = {
      dateRange: { type: dateRangeType },
      excludeMergeCommits,
    };

    if (dateRangeType === "last_n_months") {
      const m = Number.parseInt(months, 10);
      if (Number.isFinite(m) && m > 0) filters.dateRange.months = m;
    } else if (dateRangeType === "last_n_commits") {
      const c = Number.parseInt(commitCount, 10);
      if (Number.isFinite(c) && c > 0) filters.dateRange.commitCount = c;
    } else if (dateRangeType === "custom") {
      if (fromDate) filters.dateRange.from = fromDate;
      if (toDate) filters.dateRange.to = toDate;
    }

    if (branchFilter.trim()) filters.branchFilter = branchFilter.trim();
    if (pathFilter.trim()) filters.pathFilter = pathFilter.trim();

    const minLines = Number.parseInt(minLinesChanged, 10);
    if (Number.isFinite(minLines) && minLines > 0) {
      filters.minLinesChanged = minLines;
    }

    return filters;
  };

  const inspectContributor = async (loginToInspect: string) => {
    const targetLogin = loginToInspect.trim();
    if (!targetLogin) return;

    setSelectedLogin(targetLogin);
    setLoading(true);
    setError(null);
    try {
      const res = await getContributorProfile(
        repoUrl,
        targetLogin,
        token,
        buildFilters(),
      );
      setProfile(res.profile);
    } catch (err) {
      setProfile(null);
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to generate contributor profile.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    inspectContributor(customLogin || selectedLogin);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Contributors Roster */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="text-base">
            Top Contributors ({contributors.length})
          </CardTitle>
          <CardDescription>
            Select a contributor to generate an impact profile and commit audit
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground pointer-events-none" />
              <Input
                value={customLogin}
                onChange={(e) => setCustomLogin(e.target.value)}
                placeholder="Or enter GitHub login..."
                className="pl-8"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              className="h-9"
              disabled={loading || (!customLogin.trim() && !selectedLogin)}
            >
              Inspect
            </Button>
          </form>

          <div className="space-y-2 max-h-[34rem] overflow-y-auto pr-1">
            {contributors.map((c) => {
              const active = selectedLogin === c.login;
              return (
                <button
                  key={`${c.login}-${c.name}`}
                  type="button"
                  onClick={() => inspectContributor(c.login)}
                  className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-muted/60"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-sm text-foreground truncate">
                        {c.name}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground truncate">
                        @{c.login}
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {c.commitCount} commits
                    </Badge>
                  </div>
                  {c.primaryAreas.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.primaryAreas.slice(0, 4).map((area) => (
                        <span
                          key={area}
                          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 text-[11px] text-muted-foreground">
                    {formatShortDate(c.firstCommitDate)} –{" "}
                    {formatShortDate(c.lastCommitDate)}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Right: Filters + Deep Profile */}
      <div className="lg:col-span-7 space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Filter className="size-4" />
                Contributor Analysis Filters
              </CardTitle>
              <CardDescription>
                Applies to{" "}
                <span className="font-mono text-foreground">
                  @{selectedLogin || "select a contributor"}
                </span>
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFilters((v) => !v)}
              >
                {showFilters ? "Hide Filters" : "Configure Filters"}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={loading || !selectedLogin}
                onClick={() => inspectContributor(selectedLogin)}
              >
                {loading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <UserCheck className="size-3.5" />
                )}
                <span>Run Profile</span>
              </Button>
            </div>
          </CardHeader>

          {showFilters && (
            <CardContent className="space-y-4 pt-2 border-t border-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Date Range</label>
                  <select
                    value={dateRangeType}
                    onChange={(e) =>
                      setDateRangeType(
                        e.target.value as AnalysisFilters["dateRange"]["type"],
                      )
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm dark:bg-input/30"
                  >
                    <option value="all">All commits</option>
                    <option value="last_n_months">Last N months</option>
                    <option value="last_n_commits">Last N commits</option>
                    <option value="custom">Custom dates</option>
                  </select>
                </div>

                {dateRangeType === "last_n_months" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Months</label>
                    <Input
                      type="number"
                      min={1}
                      value={months}
                      onChange={(e) => setMonths(e.target.value)}
                    />
                  </div>
                )}

                {dateRangeType === "last_n_commits" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Commit Count</label>
                    <Input
                      type="number"
                      min={1}
                      value={commitCount}
                      onChange={(e) => setCommitCount(e.target.value)}
                    />
                  </div>
                )}

                {dateRangeType === "custom" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium">From Date</label>
                      <Input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium">To Date</label>
                      <Input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium">
                    Branch Filter (optional)
                  </label>
                  <Input
                    placeholder="e.g. main"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium">
                    Path Filter (optional)
                  </label>
                  <Input
                    placeholder="e.g. src/services"
                    value={pathFilter}
                    onChange={(e) => setPathFilter(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium">
                    Min Lines Changed (optional)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="e.g. 20"
                    value={minLinesChanged}
                    onChange={(e) => setMinLinesChanged(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="exclude-merges"
                    type="checkbox"
                    checked={excludeMergeCommits}
                    onChange={(e) => setExcludeMergeCommits(e.target.checked)}
                    className="size-4 rounded border-border"
                  />
                  <label htmlFor="exclude-merges" className="text-xs font-medium">
                    Exclude merge commits
                  </label>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {loading && (
          <Card>
            <CardContent className="py-16 flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="size-6 animate-spin" />
              <p className="text-sm">
                Fetching commit diffs and building AI profile for @
                {selectedLogin}...
              </p>
            </CardContent>
          </Card>
        )}

        {!loading && error && (
          <Card>
            <CardContent className="py-10 flex items-start gap-3 text-destructive">
              <AlertCircle className="size-5 shrink-0 mt-0.5" />
              <div className="text-sm">{error}</div>
            </CardContent>
          </Card>
        )}

        {!loading && !error && !profile && (
          <Card>
            <CardContent className="py-14 text-center text-sm text-muted-foreground">
              Click any contributor on the left to inspect their code impact,
              specializations, and commit-by-commit breakdown.
            </CardContent>
          </Card>
        )}

        {!loading && profile && (
          <Card>
            <CardHeader className="gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar size="lg">
                    <AvatarImage src={profile.avatarUrl} alt={profile.login} />
                    <AvatarFallback>
                      {profile.login.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg font-bold">
                      @{profile.login}
                    </CardTitle>
                    <CardDescription>
                      {profile.commitFrequency} • Peak:{" "}
                      {profile.peakActivityPeriod}
                    </CardDescription>
                  </div>
                </div>
                <Badge className="text-xs px-3 py-1">
                  Impact Score: {profile.overallImpactScore}
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg border border-border p-2.5">
                  <div className="text-muted-foreground">Commits</div>
                  <div className="text-base font-bold text-foreground">
                    {profile.totalCommits}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-2.5">
                  <div className="text-muted-foreground">Lines Added</div>
                  <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    +{profile.totalLinesAdded.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-2.5">
                  <div className="text-muted-foreground">Lines Deleted</div>
                  <div className="text-base font-bold text-rose-600 dark:text-rose-400">
                    -{profile.totalLinesDeleted.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-2.5">
                  <div className="text-muted-foreground">Files Changed</div>
                  <div className="text-base font-bold text-foreground">
                    {profile.totalFilesChanged.toLocaleString()}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Sparkles className="size-3.5 text-primary" />
                  AI Contributor Summary
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {profile.aiContributorSummary}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold mb-2">
                    Primary Work Areas
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.primaryWorkAreas.map((area) => (
                      <Badge
                        key={area}
                        variant="outline"
                        className="font-mono text-[11px]"
                      >
                        {area}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold mb-2">
                    Specializations
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.specializations.map((spec) => (
                      <Badge
                        key={spec}
                        variant="secondary"
                        className="text-[11px]"
                      >
                        {spec}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold flex items-center gap-1.5">
                    <GitCommitHorizontal className="size-4" />
                    Commit Impact Breakdown ({profile.commits.length})
                  </h4>
                  <span className="text-xs text-muted-foreground">
                    {formatShortDate(profile.firstCommitDate)} –{" "}
                    {formatShortDate(profile.lastCommitDate)}
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[28rem] overflow-y-auto pr-1">
                  {profile.commits.map((commit) => (
                    <div
                      key={commit.sha}
                      className="rounded-lg border border-border p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="text-sm font-medium text-foreground break-words">
                            {commit.message}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="font-mono">
                              {commit.sha.slice(0, 7)}
                            </span>
                            <span>•</span>
                            <span>{formatShortDate(commit.date)}</span>
                            <span>•</span>
                            <span>{commit.filesChanged} files</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              +{commit.linesAdded}
                            </span>
                            <span className="text-rose-600 dark:text-rose-400">
                              -{commit.linesDeleted}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${IMPACT_BADGES[commit.impactLabel]}`}
                        >
                          {commit.impactLabel} ({commit.impactScore})
                        </span>
                      </div>

                      {commit.aiImpactSummary && (
                        <p className="text-xs text-muted-foreground">
                          {commit.aiImpactSummary}
                        </p>
                      )}

                      {commit.filesAffected.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {commit.filesAffected.slice(0, 5).map((f) => (
                            <span
                              key={f}
                              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
