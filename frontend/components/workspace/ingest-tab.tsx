"use client";

import { MarkdownViewer } from "@/components/markdown-viewer";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiError, fetchRepoDigest, generateReadme } from "@/lib/api";
import type { GitingestResult, IngestOptions } from "@/lib/types";
import {
  AlertCircle,
  Code,
  Eye,
  FileCode2,
  FolderTree,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { CopyDownloadActions } from "./copy-download-bar";

export function IngestTab({
  repoUrl,
  token,
}: {
  repoUrl: string;
  token: string;
}) {
  const [includeInput, setIncludeInput] = useState("");
  const [excludeInput, setExcludeInput] = useState(
    "node_modules/*,*.lock,dist/*,build/*,*.min.js",
  );
  const [maxFileSize, setMaxFileSize] = useState("51200");

  const [digest, setDigest] = useState<GitingestResult | null>(null);
  const [readme, setReadme] = useState<string | null>(null);
  const [readmeMode, setReadmeMode] = useState<"preview" | "raw">("preview");
  const [digestView, setDigestView] = useState<"tree" | "content">("tree");
  const [contentFilter, setContentFilter] = useState("");

  const [fetchingDigest, setFetchingDigest] = useState(false);
  const [generatingReadme, setGeneratingReadme] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildOptions = (): IngestOptions => {
    const parseGlobs = (val: string) =>
      val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

    const inc = parseGlobs(includeInput);
    const exc = parseGlobs(excludeInput);
    const maxBytes = Number.parseInt(maxFileSize, 10);

    return {
      includePatterns: inc.length > 0 ? inc : undefined,
      excludePatterns: exc.length > 0 ? exc : undefined,
      maxFileSize:
        Number.isFinite(maxBytes) && maxBytes > 0 ? maxBytes : undefined,
    };
  };

  const handleFetchDigest = async () => {
    setFetchingDigest(true);
    setError(null);
    try {
      const res = await fetchRepoDigest(repoUrl, token, buildOptions());
      setDigest(res.digest);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to fetch repository digest.");
      }
    } finally {
      setFetchingDigest(false);
    }
  };

  const handleGenerateReadme = async () => {
    setGeneratingReadme(true);
    setError(null);
    try {
      const res = await generateReadme(repoUrl, token, digest ?? undefined);
      setReadme(res.readme);
      if (!digest) {
        setDigest(res.digest);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to generate README.md.");
      }
    } finally {
      setGeneratingReadme(false);
    }
  };

  const displayedContent =
    digest && contentFilter.trim()
      ? digest.content
          .split("\n")
          .filter((line) =>
            line.toLowerCase().includes(contentFilter.trim().toLowerCase()),
          )
          .join("\n")
      : digest?.content || "";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileCode2 className="size-4" />
            gitingest Digest &amp; README Studio
          </CardTitle>
          <CardDescription>
            Extract repository tree &amp; source files via Python gitingest and
            generate a production README.md.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                Include Patterns (comma-separated)
              </label>
              <Input
                placeholder="e.g. src/**,package.json"
                value={includeInput}
                onChange={(e) => setIncludeInput(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                Exclude Patterns (comma-separated)
              </label>
              <Input
                placeholder="node_modules/*,*.lock"
                value={excludeInput}
                onChange={(e) => setExcludeInput(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                Max File Size (bytes)
              </label>
              <Input
                type="number"
                min={512}
                value={maxFileSize}
                onChange={(e) => setMaxFileSize(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleFetchDigest}
              disabled={fetchingDigest || generatingReadme}
            >
              {fetchingDigest ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FolderTree className="size-4" />
              )}
              <span>
                {fetchingDigest ? "Running gitingest..." : "Fetch Repo Digest"}
              </span>
            </Button>

            <Button
              type="button"
              onClick={handleGenerateReadme}
              disabled={fetchingDigest || generatingReadme}
            >
              {generatingReadme ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              <span>
                {generatingReadme
                  ? "Generating README.md..."
                  : digest
                    ? "Generate README from Digest"
                    : "Fetch & Generate README.md"}
              </span>
            </Button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generated README */}
      {readme && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <CardTitle className="text-base">Generated README.md</CardTitle>
              <CardDescription>
                Structured documentation inferred from repository tree &amp;
                config files
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={readmeMode === "preview" ? "default" : "outline"}
                onClick={() => setReadmeMode("preview")}
              >
                <Eye className="size-3.5" />
                <span>Preview</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant={readmeMode === "raw" ? "default" : "outline"}
                onClick={() => setReadmeMode("raw")}
              >
                <Code className="size-3.5" />
                <span>Raw Markdown</span>
              </Button>
              <CopyDownloadActions content={readme} filename="README.md" />
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {readmeMode === "preview" ? (
              <MarkdownViewer content={readme} />
            ) : (
              <pre className="max-h-[36rem] overflow-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {readme}
              </pre>
            )}
          </CardContent>
        </Card>
      )}

      {/* Repository Digest */}
      {digest && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-base">Repository Digest</CardTitle>
              <CardDescription className="font-mono text-xs whitespace-pre-wrap">
                {digest.summary}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                variant={digestView === "tree" ? "default" : "outline"}
                onClick={() => setDigestView("tree")}
              >
                Directory Tree
              </Button>
              <Button
                type="button"
                size="sm"
                variant={digestView === "content" ? "default" : "outline"}
                onClick={() => setDigestView("content")}
              >
                File Contents
              </Button>
              <CopyDownloadActions
                content={
                  digestView === "tree" ? digest.tree : digest.content
                }
                filename={digestView === "tree" ? "tree.txt" : "digest.txt"}
              />
            </div>
          </CardHeader>

          <CardContent className="pt-4 space-y-3">
            {digestView === "content" && (
              <Input
                placeholder="Filter lines in digest content..."
                value={contentFilter}
                onChange={(e) => setContentFilter(e.target.value)}
              />
            )}
            <pre className="max-h-[32rem] overflow-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre">
              {digestView === "tree"
                ? digest.tree
                : displayedContent || "(no matching lines)"}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
