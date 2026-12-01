"use client";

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
import { ContributorsTab } from "@/components/workspace/contributors-tab";
import { HeatmapTab } from "@/components/workspace/heatmap-tab";
import { IngestTab } from "@/components/workspace/ingest-tab";
import { OnboardTab } from "@/components/workspace/onboard-tab";
import { OverviewTab } from "@/components/workspace/overview-tab";
import { PreviewTab } from "@/components/workspace/preview-tab";
import { QATab } from "@/components/workspace/qa-tab";
import {
  analyzeRepo,
  ApiError,
  getHistory,
  getStatus,
  refreshAnalysis,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatRelativeDate, parseGitHubRepoUrl } from "@/lib/repo-url";
import type {
  AnalysisResponse,
  HistoryItem,
  RateLimitStatus,
} from "@/lib/types";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BookOpen,
  FileCode2,
  GitBranch,
  History,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  Terminal,
  Users,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";

type WorkspaceTabId =
  | "overview"
  | "heatmap"
  | "contributors"
  | "qa"
  | "ingest"
  | "onboard"
  | "preview";

const TABS: Array<{
  id: WorkspaceTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresAnalysis: boolean;
}> = [
  {
    id: "overview",
    label: "Overview & Story",
    icon: LayoutDashboard,
    requiresAnalysis: true,
  },
  {
    id: "heatmap",
    label: "Heatmap",
    icon: Activity,
    requiresAnalysis: true,
  },
  {
    id: "contributors",
    label: "Contributors",
    icon: Users,
    requiresAnalysis: true,
  },
  {
    id: "qa",
    label: "Repo Q&A",
    icon: MessageSquare,
    requiresAnalysis: true,
  },
  {
    id: "ingest",
    label: "Digest & README",
    icon: FileCode2,
    requiresAnalysis: false,
  },
  {
    id: "onboard",
    label: "Onboarding",
    icon: BookOpen,
    requiresAnalysis: true,
  },
  {
    id: "preview",
    label: "Pipeline Preview",
    icon: Terminal,
    requiresAnalysis: false,
  },
];

function WorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, token, isLoading: authLoading, clearSession } = useAuth();

  const [repoInput, setRepoInput] = useState(
    searchParams.get("repo") || "",
  );
  const [activeRepoUrl, setActiveRepoUrl] = useState("");
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>("overview");

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [rateLimit, setRateLimit] = useState<RateLimitStatus | null>(null);

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const autoTriggeredRef = useRef<string | null>(null);

  const loadSidebarData = useCallback(async () => {
    if (!token) return;
    setHistoryLoading(true);
    try {
      const [histRes, statusRes] = await Promise.all([
        getHistory(token),
        getStatus().catch(() => null),
      ]);
      setHistory(histRes.history);
      if (statusRes) setRateLimit(statusRes.rateLimit);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login?next=/workspace");
      }
    } finally {
      setHistoryLoading(false);
    }
  }, [clearSession, router, token]);

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      const repoParam = searchParams.get("repo");
      const nextPath = repoParam
        ? `/workspace?repo=${encodeURIComponent(repoParam)}`
        : "/workspace";
      router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    let active = true;
    Promise.all([getHistory(token), getStatus().catch(() => null)])
      .then(([histRes, statusRes]) => {
        if (!active) return;
        setHistory(histRes.history);
        if (statusRes) setRateLimit(statusRes.rateLimit);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace("/login?next=/workspace");
        }
      });

    return () => {
      active = false;
    };
  }, [authLoading, clearSession, router, searchParams, token]);

  const runAnalysisForUrl = useCallback(
    async (rawUrl: string, forceRefresh = false) => {
      if (!token) return;
      const parsed = parseGitHubRepoUrl(rawUrl);
      if (!parsed) {
        setError(
          "Please enter a valid GitHub repository URL (e.g. https://github.com/owner/repo)",
        );
        return;
      }

      setError(null);
      setRepoInput(parsed.normalizedUrl);
      setActiveRepoUrl(parsed.normalizedUrl);
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setAnalyzing(true);
      }

      try {
        const res = forceRefresh
          ? await refreshAnalysis(parsed.normalizedUrl, token)
          : await analyzeRepo(parsed.normalizedUrl, token);
        setAnalysis(res);
        setActiveTab((prev) =>
          prev === "preview" || prev === "ingest" ? prev : "overview",
        );
        loadSidebarData();
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401 && err.code.startsWith("AUTH_")) {
            clearSession();
            router.replace("/login?next=/workspace");
            return;
          }
          setError(err.message);
        } else {
          setError("Failed to analyze repository.");
        }
      } finally {
        setAnalyzing(false);
        setRefreshing(false);
      }
    },
    [clearSession, loadSidebarData, router, token],
  );

  useEffect(() => {
    const repoParam = searchParams.get("repo");
    if (
      !authLoading &&
      token &&
      repoParam &&
      autoTriggeredRef.current !== repoParam
    ) {
      autoTriggeredRef.current = repoParam;
      runAnalysisForUrl(repoParam);
    }
  }, [authLoading, runAnalysisForUrl, searchParams, token]);

  const handleAnalyzeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysisForUrl(repoInput, false);
  };

  if (authLoading || !token) {
    return (
      <main className="min-h-[calc(100vh-12rem)] flex items-center justify-center pt-28">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  const parsedFromInput = parseGitHubRepoUrl(repoInput);
  const parsedCurrent = parseGitHubRepoUrl(
    analysis?.repoMeta.htmlUrl || activeRepoUrl || repoInput,
  );
  const currentOwner = parsedCurrent?.owner || "";
  const currentRepo = parsedCurrent?.repo || "";
  const effectiveRepoUrl =
    analysis?.repoMeta.htmlUrl ||
    parsedCurrent?.normalizedUrl ||
    activeRepoUrl;
  const standaloneRepoUrl =
    parsedFromInput?.normalizedUrl || effectiveRepoUrl;

  return (
    <main className="min-h-screen bg-background pt-24 pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        {/* Top Command Bar */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <GitBranch className="size-5 text-primary" />
                  Repository Intelligence Workspace
                </CardTitle>
                <CardDescription>
                  Signed in as{" "}
                  <span className="font-medium text-foreground">
                    {user?.email || "Authenticated User"}
                  </span>
                  {rateLimit && (
                    <span className="ml-2">
                      • GitHub Quota:{" "}
                      <strong
                        className={
                          rateLimit.isLow
                            ? "text-destructive"
                            : "text-foreground"
                        }
                      >
                        {rateLimit.remaining.toLocaleString()} /{" "}
                        {rateLimit.limit.toLocaleString()}
                      </strong>
                    </span>
                  )}
                </CardDescription>
              </div>
              {analysis && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={analyzing || refreshing}
                  onClick={() => runAnalysisForUrl(effectiveRepoUrl, true)}
                >
                  <RefreshCw
                    className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                  />
                  <span>
                    {refreshing ? "Refreshing..." : "Force Refresh"}
                  </span>
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            <form
              onSubmit={handleAnalyzeSubmit}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none" />
                <Input
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="https://github.com/owner/repository"
                  className="pl-9 h-10"
                />
              </div>
              <Button
                type="submit"
                className="h-10 px-5"
                disabled={analyzing || refreshing || !repoInput.trim()}
              >
                {analyzing ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Analyzing Repo...</span>
                  </>
                ) : (
                  <span>Analyze Repository</span>
                )}
              </Button>
            </form>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {analysis?.staleness?.isStale && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    Cached analysis is stale:{" "}
                    <strong>{analysis.staleness.newCommitsSince}</strong> new
                    commits on GitHub since last run (stored{" "}
                    {analysis.staleness.storedCommitCount}, current{" "}
                    {analysis.staleness.currentCommitCount}).
                  </span>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={refreshing}
                  onClick={() => runAnalysisForUrl(effectiveRepoUrl, true)}
                >
                  Refresh Now
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Main Grid: Sidebar History + Workspace Tabs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* History Sidebar */}
          <Card className="lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <History className="size-4" />
                Saved Analyses
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={loadSidebarData}
                disabled={historyLoading}
                title="Reload history"
              >
                <RefreshCw
                  className={`size-3.5 ${historyLoading ? "animate-spin" : ""}`}
                />
              </Button>
            </CardHeader>
            <CardContent>
              {historyLoading && history.length === 0 ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                </div>
              ) : history.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  No analyzed repositories yet. Enter any public GitHub URL above
                  to start.
                </p>
              ) : (
                <div className="space-y-2 max-h-[34rem] overflow-y-auto pr-1">
                  {history.map((item) => {
                    const url = `https://github.com/${item.fullName}`;
                    const isSelected =
                      analysis?.repoMeta.fullName.toLowerCase() ===
                      item.fullName.toLowerCase();
                    return (
                      <button
                        key={item.fullName}
                        type="button"
                        disabled={analyzing || refreshing}
                        onClick={() => runAnalysisForUrl(url, false)}
                        className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed space-y-1.5 ${
                          isSelected
                            ? "border-primary bg-muted/60"
                            : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-xs text-foreground truncate">
                            {item.fullName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
                            <Star className="size-3" />
                            {item.stars}
                          </span>
                        </div>
                        {item.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            {item.language && (
                              <Badge
                                variant="outline"
                                className="h-4 px-1.5 text-[10px]"
                              >
                                {item.language}
                              </Badge>
                            )}
                            <span>{item.commitCount} commits</span>
                          </div>
                          <span>{formatRelativeDate(item.analyzedAt)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right Workspace Panel */}
          <div className="lg:col-span-9 space-y-4">
            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card p-1.5">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const disabled =
                  (tab.requiresAnalysis && !analysis) ||
                  (!tab.requiresAnalysis && !standaloneRepoUrl);
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Analyzing Skeleton State */}
            {(analyzing || refreshing) && (
              <Card>
                <CardContent className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="size-7 animate-spin text-primary" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">
                      {refreshing
                        ? "Running fresh repository analysis..."
                        : "Analyzing repository history & generating story..."}
                    </p>
                    <p className="text-xs text-muted-foreground max-w-md">
                      Fetching GitHub metadata, commits, diffs, phases,
                      milestones, and indexing RAG chunks.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Empty State when no repo selected/analyzed yet */}
            {!analyzing &&
              !refreshing &&
              !analysis &&
              activeTab !== "ingest" &&
              activeTab !== "preview" && (
                <Card>
                  <CardContent className="py-16 text-center space-y-3">
                    <GitBranch className="size-8 mx-auto text-muted-foreground" />
                    <div className="space-y-1 max-w-md mx-auto">
                      <h3 className="text-base font-semibold">
                        Ready to Analyze a Repository
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Paste a public GitHub repository URL above (with at
                        least 10 commits) or pick one from Saved Analyses on the
                        left.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

            {/* Tab Views */}
            {!analyzing && !refreshing && analysis && activeTab === "overview" && (
              <OverviewTab key={effectiveRepoUrl} analysis={analysis} />
            )}

            {!analyzing &&
              !refreshing &&
              analysis &&
              currentOwner &&
              currentRepo &&
              activeTab === "heatmap" && (
                <HeatmapTab
                  key={`${currentOwner}/${currentRepo}`}
                  owner={currentOwner}
                  repo={currentRepo}
                  token={token}
                />
              )}

            {!analyzing &&
              !refreshing &&
              analysis &&
              activeTab === "contributors" && (
                <ContributorsTab
                  key={effectiveRepoUrl}
                  repoUrl={effectiveRepoUrl}
                  contributors={analysis.summary.topContributors}
                  token={token}
                />
              )}

            {!analyzing &&
              !refreshing &&
              analysis &&
              currentOwner &&
              currentRepo &&
              activeTab === "qa" && (
                <QATab
                  key={`${currentOwner}/${currentRepo}`}
                  owner={currentOwner}
                  repo={currentRepo}
                  token={token}
                />
              )}

            {standaloneRepoUrl && activeTab === "ingest" && (
              <IngestTab
                key={standaloneRepoUrl}
                repoUrl={standaloneRepoUrl}
                token={token}
              />
            )}

            {!analyzing &&
              !refreshing &&
              analysis &&
              activeTab === "onboard" && (
                <OnboardTab
                  key={effectiveRepoUrl}
                  repoUrl={effectiveRepoUrl}
                  token={token}
                />
              )}

            {standaloneRepoUrl && activeTab === "preview" && (
              <PreviewTab
                key={standaloneRepoUrl}
                repoUrl={standaloneRepoUrl}
                token={token}
              />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100vh-12rem)] flex items-center justify-center pt-28">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </main>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}
