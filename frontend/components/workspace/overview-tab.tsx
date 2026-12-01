"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatShortDate } from "@/lib/repo-url";
import type { AnalysisResponse, CommitType } from "@/lib/types";
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Code2,
  ExternalLink,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  Layers,
  Milestone as MilestoneIcon,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";

const COMMIT_TYPE_COLORS: Record<CommitType, string> = {
  feat: "bg-emerald-500",
  fix: "bg-rose-500",
  refactor: "bg-amber-500",
  infra: "bg-sky-500",
  test: "bg-violet-500",
  docs: "bg-indigo-400",
  deps: "bg-cyan-500",
  unknown: "bg-zinc-400",
};

const VELOCITY_BADGE: Record<"high" | "medium" | "low", string> = {
  high: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  low: "border-border bg-muted text-muted-foreground",
};

export function OverviewTab({ analysis }: { analysis: AnalysisResponse }) {
  const { repoMeta, summary, narrative, fromCache, analyzedAt } = analysis;

  const commitTypes = Object.entries(summary.commitTypeBreakdown) as Array<
    [CommitType, number]
  >;
  const totalTyped = commitTypes.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="space-y-6">
      {/* Repo Header Card */}
      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-xl font-bold">
                  {repoMeta.fullName}
                </CardTitle>
                {repoMeta.language && (
                  <Badge variant="secondary">{repoMeta.language}</Badge>
                )}
                <Badge variant="outline">
                  {fromCache ? "Cached" : "Fresh Run"}
                </Badge>
                <Badge variant="outline">
                  Confidence: {summary.dataConfidenceLevel}
                </Badge>
                {summary.isCapped && (
                  <Badge variant="destructive">Capped at 1,000 commits</Badge>
                )}
              </div>
              <CardDescription className="max-w-3xl">
                {repoMeta.description || "No repository description provided."}
              </CardDescription>
            </div>

            <a
              href={repoMeta.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
            >
              <span>View on GitHub</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Star className="size-3.5" />
              <strong className="text-foreground">
                {repoMeta.stars.toLocaleString()}
              </strong>{" "}
              stars
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GitFork className="size-3.5" />
              <strong className="text-foreground">
                {repoMeta.forks.toLocaleString()}
              </strong>{" "}
              forks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="size-3.5" />
              Branch:{" "}
              <strong className="text-foreground">
                {repoMeta.defaultBranch}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5" />
              History: {formatShortDate(summary.dateRange.first)} –{" "}
              {formatShortDate(summary.dateRange.last)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              Analyzed: {formatShortDate(analyzedAt)}
            </span>
          </div>

          {repoMeta.topics && repoMeta.topics.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {repoMeta.topics.map((topic) => (
                <Badge key={topic} variant="outline" className="text-[11px]">
                  #{topic}
                </Badge>
              ))}
            </div>
          )}
        </CardHeader>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <GitCommitHorizontal className="size-3.5" />
              Analyzed Commits
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {summary.analyzedCommitCount.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.detailedCommitCount} commits with full diff inspection
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Award className="size-3.5" />
              Commit Quality Score
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {summary.commitQualityScore}
              <span className="text-sm font-normal text-muted-foreground">
                {" "}
                / 100
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Derived from commit structure &amp; clarity
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <Layers className="size-3.5" />
              Development Phases
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {summary.phases.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.topContributors.length} normalized contributors
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardDescription className="text-xs flex items-center gap-1.5">
              <MilestoneIcon className="size-3.5" />
              Milestones &amp; Tags
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {summary.milestones.length}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {summary.tags.length} tags
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Key releases, refactors &amp; inflections
          </CardContent>
        </Card>
      </div>

      {/* Commit Type Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commit Type Distribution</CardTitle>
          <CardDescription>
            Deterministic classification across {totalTyped.toLocaleString()}{" "}
            commits
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
            {commitTypes.map(([type, count]) => {
              if (!count || totalTyped === 0) return null;
              const pct = (count / totalTyped) * 100;
              return (
                <div
                  key={type}
                  title={`${type}: ${count} (${pct.toFixed(1)}%)`}
                  style={{ width: `${pct}%` }}
                  className={COMMIT_TYPE_COLORS[type]}
                />
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {commitTypes.map(([type, count]) => {
              const pct =
                totalTyped > 0 ? Math.round((count / totalTyped) * 100) : 0;
              return (
                <div
                  key={type}
                  className="rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-1.5 font-medium">
                    <span
                      className={`size-2 rounded-full ${COMMIT_TYPE_COLORS[type]}`}
                    />
                    <span className="capitalize">{type}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-foreground">
                    {count}
                    <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                      ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* AI Narrative Synthesis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              Project Overview &amp; Current State
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p className="text-foreground">{narrative.projectOverview}</p>
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-1.5">
                  Current State
                </h4>
                <p>{narrative.currentState}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-1.5">
                  Architectural Observations
                </h4>
                <p>{narrative.architecturalObservations}</p>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-1.5">
                  Contributor Insights
                </h4>
                <p>{narrative.contributorInsights}</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1">
                  {summary.dataConfidenceLevel === "low" ? (
                    <AlertTriangle className="size-3.5 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                  )}
                  Data Confidence Note ({summary.dataConfidenceLevel})
                </div>
                <p>{narrative.dataConfidenceNote}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Narrative Chapters */}
      {narrative.narrativeChapters && narrative.narrativeChapters.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Engineering Story Chapters</CardTitle>
            <CardDescription>
              Chronological narrative synthesized from repository evolution
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {narrative.narrativeChapters.map((chapter, idx) => (
              <div
                key={`${chapter.title}-${idx}`}
                className="relative pl-6 border-l-2 border-border space-y-2"
              >
                <span className="absolute -left-[7px] top-1 size-3 rounded-full bg-primary ring-4 ring-background" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold text-sm text-foreground">
                    {chapter.title}
                  </h4>
                  <Badge variant="outline" className="text-[11px]">
                    {chapter.period}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {chapter.story}
                </p>
                {chapter.keyEvents && chapter.keyEvents.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-xs text-muted-foreground">
                    {chapter.keyEvents.map((ev, eIdx) => (
                      <li key={eIdx}>{ev}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Development Phases */}
      {summary.phases.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Detected Development Phases</CardTitle>
            <CardDescription>
              Algorithmically clustered intervals of engineering focus
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.phases.map((phase, idx) => (
              <div
                key={`${phase.name}-${idx}`}
                className="rounded-xl border border-border bg-muted/20 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      {phase.label}
                    </div>
                    <h4 className="font-semibold text-sm text-foreground">
                      {phase.name}
                    </h4>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${VELOCITY_BADGE[phase.velocity]}`}
                  >
                    {phase.velocity} velocity
                  </span>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span>
                    {formatShortDate(phase.startDate)} –{" "}
                    {formatShortDate(phase.endDate)}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-foreground">
                      {phase.commitCount}
                    </strong>{" "}
                    commits
                  </span>
                  <span>•</span>
                  <span>
                    Dominant:{" "}
                    <strong className="text-foreground">
                      {phase.dominantType}
                    </strong>
                  </span>
                </div>

                {phase.keyFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {phase.keyFiles.slice(0, 5).map((file) => (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                      >
                        <Code2 className="size-3" />
                        {file}
                      </span>
                    ))}
                  </div>
                )}

                {phase.contributors.length > 0 && (
                  <div className="text-[11px] text-muted-foreground">
                    Contributors: {phase.contributors.join(", ")}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Milestones & Tags */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Key Milestones</CardTitle>
            <CardDescription>
              Significant inflection points and release commits
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.milestones.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No distinct milestones detected in analyzed commit window.
              </p>
            ) : (
              summary.milestones.map((m, idx) => (
                <div
                  key={`${m.sha}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 rounded-lg border border-border p-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm text-foreground">
                        {m.title}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {m.type.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {m.significance}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-muted-foreground">
                    <div>{formatShortDate(m.date)}</div>
                    <div className="font-mono text-[11px]">
                      {m.sha.slice(0, 7)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Tag className="size-4" />
              Git Tags ({summary.tags.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.tags.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No repository tags found.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-72 overflow-y-auto">
                {summary.tags.map((tag) => (
                  <Badge
                    key={`${tag.name}-${tag.sha}`}
                    variant="outline"
                    className="font-mono text-[11px]"
                    title={tag.sha}
                  >
                    {tag.name}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
