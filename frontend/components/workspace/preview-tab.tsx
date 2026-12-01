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
import { ApiError, previewAnalysis } from "@/lib/api";
import { formatShortDate } from "@/lib/repo-url";
import type { AnalysisPreviewResponse } from "@/lib/types";
import { AlertCircle, Cpu, Loader2, Terminal } from "lucide-react";
import { useState } from "react";
import { CopyDownloadActions } from "./copy-download-bar";

export function PreviewTab({
  repoUrl,
  token,
}: {
  repoUrl: string;
  token: string;
}) {
  const [preview, setPreview] = useState<AnalysisPreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runPreview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await previewAnalysis(repoUrl, token);
      setPreview(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to run pipeline preview.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Terminal className="size-4" />
              Deterministic Pipeline Preview (No LLM Call)
            </CardTitle>
            <CardDescription>
              Inspects all 9 processing steps from GitHub data and shows the
              exact prompt constructed for the LLM.
            </CardDescription>
          </div>
          <Button type="button" onClick={runPreview} disabled={loading}>
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Cpu className="size-4" />
            )}
            <span>
              {loading ? "Running Pipeline..." : "Run Pipeline Preview"}
            </span>
          </Button>
        </CardHeader>
        {error && (
          <CardContent>
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          </CardContent>
        )}
      </Card>

      {preview && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pipeline Telemetry</CardTitle>
              <CardDescription>{preview._description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="rounded-lg border border-border p-3">
                  <div className="text-muted-foreground">Commits Fetched</div>
                  <div className="text-lg font-bold">
                    {preview.pipeline.step2_commitStats.totalFetched}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-muted-foreground">Significant</div>
                  <div className="text-lg font-bold">
                    {
                      preview.pipeline.step2_commitStats
                        .significantCommitsSelected
                    }
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-muted-foreground">Detailed Diffs</div>
                  <div className="text-lg font-bold">
                    {preview.pipeline.step2_commitStats.detailedCommitsFetched}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-muted-foreground">Quality Score</div>
                  <div className="text-lg font-bold">
                    {preview.pipeline.step9_qualityScore} / 100
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-muted-foreground">Cap Status</div>
                  <div className="text-lg font-bold">
                    {preview.pipeline.step2_commitStats.isCapped
                      ? `Capped (${preview.pipeline.step2_commitStats.capLimit})`
                      : "Uncapped"}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Sample Fetched Commits (Top 10)
                </h4>
                <div className="space-y-1.5">
                  {preview.pipeline.step3_sampleCommits.map((c) => (
                    <div
                      key={c.sha}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {c.sha}
                        </Badge>
                        <span className="truncate font-medium">
                          {c.message}
                        </span>
                      </div>
                      <span className="text-muted-foreground shrink-0">
                        {c.author} • {formatShortDate(c.date)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Exact LLM Prompt</CardTitle>
                <CardDescription>
                  Prompt generated by backend prompt builder
                </CardDescription>
              </div>
              <CopyDownloadActions
                content={preview.llmPrompt}
                filename="llm-prompt.txt"
              />
            </CardHeader>
            <CardContent>
              <pre className="max-h-[30rem] overflow-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {preview.llmPrompt}
              </pre>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
