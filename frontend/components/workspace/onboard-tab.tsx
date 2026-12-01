"use client";

import { MarkdownViewer } from "@/components/markdown-viewer";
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
import { ApiError, generateOnboardingGuide } from "@/lib/api";
import { formatShortDate } from "@/lib/repo-url";
import type { OnboardingGuideResponse } from "@/lib/types";
import { AlertCircle, BookOpen, Code, Eye, Loader2, Sparkles } from "lucide-react";
import React, { useState } from "react";
import { CopyDownloadActions } from "./copy-download-bar";

const ROLE_SUGGESTIONS = [
  "Backend Engineer",
  "Frontend Engineer",
  "Full-Stack Engineer",
  "DevOps / Infrastructure",
  "New Open-Source Contributor",
];

export function OnboardTab({
  repoUrl,
  token,
}: {
  repoUrl: string;
  token: string;
}) {
  const [roleHint, setRoleHint] = useState("");
  const [result, setResult] = useState<OnboardingGuideResponse | null>(null);
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await generateOnboardingGuide(repoUrl, token, roleHint);
      setResult(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to generate developer onboarding guide.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="size-4" />
            AI Developer Onboarding Guide
          </CardTitle>
          <CardDescription>
            Synthesizes stored commit analysis, pgvector RAG chunks, and
            gitingest directory structure into a tailored onboarding guide.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form
            onSubmit={handleGenerate}
            className="flex flex-col sm:flex-row gap-3"
          >
            <Input
              placeholder="Optional target role (e.g. Backend Engineer, Frontend Engineer)"
              value={roleHint}
              onChange={(e) => setRoleHint(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={loading}>
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              <span>
                {loading ? "Generating Guide..." : "Generate Onboarding Guide"}
              </span>
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground mr-1">
              Role presets:
            </span>
            {ROLE_SUGGESTIONS.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleHint(role)}
                className={`rounded-full border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  roleHint === role
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {role}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">
                  Onboarding Guide — {result.repoFullName}
                </CardTitle>
                {result.fromStoredAnalysis && (
                  <Badge variant="secondary">From Stored Analysis</Badge>
                )}
              </div>
              <CardDescription>
                Generated {formatShortDate(result.generatedAt)}
                {roleHint.trim() ? ` • Tailored for ${roleHint.trim()}` : ""}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={viewMode === "preview" ? "default" : "outline"}
                onClick={() => setViewMode("preview")}
              >
                <Eye className="size-3.5" />
                <span>Preview</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === "raw" ? "default" : "outline"}
                onClick={() => setViewMode("raw")}
              >
                <Code className="size-3.5" />
                <span>Raw Markdown</span>
              </Button>
              <CopyDownloadActions
                content={result.guide}
                filename="ONBOARDING.md"
              />
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {viewMode === "preview" ? (
              <MarkdownViewer content={result.guide} />
            ) : (
              <pre className="max-h-[36rem] overflow-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {result.guide}
              </pre>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
