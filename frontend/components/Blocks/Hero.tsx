"use client";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { getHealth, getStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { parseGitHubRepoUrl } from "@/lib/repo-url";
import type { RateLimitStatus } from "@/lib/types";
import {
  Activity,
  ArrowRight,
  GitBranch,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.08,
    },
  },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

const Hero = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [repoInput, setRepoInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [healthStatus, setHealthStatus] = useState<"checking" | "ok" | "down">(
    "checking",
  );
  const [rateLimit, setRateLimit] = useState<RateLimitStatus | null>(null);

  useEffect(() => {
    let active = true;
    async function loadTelemetry() {
      try {
        await getHealth();
        if (!active) return;
        setHealthStatus("ok");
        const st = await getStatus();
        if (active) setRateLimit(st.rateLimit);
      } catch {
        if (active) setHealthStatus("down");
      }
    }
    loadTelemetry();
    return () => {
      active = false;
    };
  }, []);

  const handleAnalyzeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    const trimmed = repoInput.trim();
    if (!trimmed) {
      if (user) {
        router.push("/workspace");
      } else {
        router.push("/signup");
      }
      return;
    }

    const parsed = parseGitHubRepoUrl(trimmed);
    if (!parsed) {
      setUrlError(
        "Enter a valid GitHub repository URL (e.g. https://github.com/vercel/next.js)",
      );
      return;
    }

    const target = `/workspace?repo=${encodeURIComponent(parsed.normalizedUrl)}`;
    if (user) {
      router.push(target);
    } else {
      router.push(`/login?next=${encodeURIComponent(target)}`);
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="pb-12"
    >
      <motion.div
        className="flex items-center justify-center"
        variants={fadeUpVariants}
      >
        <Badge
          className="h-auto text-xs sm:text-sm font-medium px-4 py-1.5 gap-2"
          variant="outline"
        >
          <Sparkles className="size-3.5" />
          <span>Repository Intelligence &amp; Developer Onboarding</span>
        </Badge>
      </motion.div>

      <div className="text-center mt-8">
        <motion.h1
          className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl max-w-4xl mx-auto leading-[1.1]"
          variants={fadeUpVariants}
        >
          Turn Any GitHub Repo Into Actionable Engineering Intelligence.
        </motion.h1>
        <motion.p
          className="mt-6 text-base sm:text-lg leading-7 text-muted-foreground max-w-3xl mx-auto"
          variants={fadeUpVariants}
        >
          Analyze commit history, detect development phases &amp; milestones,
          inspect contributor impact profiles, query repositories with pgvector
          RAG, extract gitingest codebases, and generate README or onboarding
          guides.
        </motion.p>
      </div>

      <motion.form
        onSubmit={handleAnalyzeSubmit}
        className="mt-10 max-w-2xl mx-auto"
        variants={fadeUpVariants}
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 rounded-2xl border border-border bg-card p-2 shadow-sm ring-1 ring-foreground/5">
          <div className="relative flex-1 flex items-center">
            <Search className="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              value={repoInput}
              onChange={(e) => {
                setRepoInput(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="https://github.com/owner/repository"
              aria-label="GitHub repository URL"
              className="border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0 dark:bg-transparent h-11 text-sm sm:text-base"
            />
          </div>
          <ShimmerButton
            type="submit"
            className="h-11 px-6 text-sm font-medium rounded-xl"
          >
            <span className="flex items-center gap-2">
              {user ? "Analyze in Workspace" : "Launch Workspace"}
              <ArrowRight className="size-4" />
            </span>
          </ShimmerButton>
        </div>

        {urlError && (
          <p className="mt-2 text-xs text-destructive text-center">
            {urlError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="size-3.5" />
            Backend:{" "}
            <strong className="text-foreground">
              {healthStatus === "ok"
                ? "Online"
                : healthStatus === "down"
                  ? "Unreachable"
                  : "Checking..."}
            </strong>
          </span>
          {rateLimit && (
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="size-3.5" />
              GitHub Quota:{" "}
              <strong className="text-foreground">
                {rateLimit.remaining.toLocaleString()} /{" "}
                {rateLimit.limit.toLocaleString()}
              </strong>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" />
            {user ? (
              <>
                Signed in as{" "}
                <strong className="text-foreground">{user.email}</strong>
              </>
            ) : (
              <Link
                href="/login"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Sign in to access saved analyses
              </Link>
            )}
          </span>
        </div>
      </motion.form>
    </motion.div>
  );
};

export default Hero;
