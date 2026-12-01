"use client";

import { cn } from "@/lib/utils";
import {
  Activity,
  BookOpen,
  FileCode2,
  GitCommitHorizontal,
  MessageSquareCode,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import React from "react";

export function FeaturesSection() {
  const features = [
    {
      title: "Commit Story & Phase Detection",
      description:
        "Fetches repository commits, tags, and diffs to classify commit quality, detect engineering phases, highlight milestones, and generate AI narratives.",
      icon: <GitCommitHorizontal />,
    },
    {
      title: "52-Week Activity Heatmap",
      description:
        "Builds a calendar activity heatmap with streak tracking, active-day stats, peak day insights, and average daily commit cadence from stored analyses.",
      icon: <Activity />,
    },
    {
      title: "Contributor Impact Profiles",
      description:
        "Inspect individual contributors with date range, branch, path, and merge-commit filters, plus impact scores, specializations, and commit breakdowns.",
      icon: <Users />,
    },
    {
      title: "RAG-Powered Repository Q&A",
      description:
        "Ask natural-language questions grounded in indexed commit chunks via pgvector retrieval and multi-turn conversation history.",
      icon: <MessageSquareCode />,
    },
    {
      title: "gitingest Digest & README Studio",
      description:
        "Extract clean repository summaries, trees, and bounded file contents with include/exclude globs, then generate structured README.md docs.",
      icon: <FileCode2 />,
    },
    {
      title: "AI Developer Onboarding Guides",
      description:
        "Combine stored commit analytics, RAG chunks, and repo structure to create role-tailored onboarding playbooks for new team members.",
      icon: <BookOpen />,
    },
  ];

  return (
    <div id="features" className="max-w-7xl mx-auto py-16">
      <motion.div
        className="text-center mb-14"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2 className="text-3xl md:text-5xl font-bold mb-4 text-foreground">
          Built Around the Full Analysis Pipeline
        </h2>
        <p className="text-base md:text-lg text-muted-foreground max-w-3xl mx-auto">
          Every workflow maps directly to RepoLens&apos;s backend services—from
          deterministic commit mining and pipeline inspection to pgvector RAG
          and gitingest.
        </p>
      </motion.div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 relative z-10 border-t border-b border-border">
        {features.map((feature, index) => (
          <Feature key={feature.title} {...feature} index={index} />
        ))}
      </div>
    </div>
  );
}

const Feature = ({
  title,
  description,
  icon,
  index,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  index: number;
}) => {
  return (
    <motion.div
      className={cn(
        "flex flex-col lg:border-r py-10 relative group/feature border-border",
        (index === 0 || index === 3) && "lg:border-l border-border",
        index < 3 && "lg:border-b border-border",
      )}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{
        duration: 0.45,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {index < 3 && (
        <div className="opacity-0 group-hover/feature:opacity-100 transition duration-200 absolute inset-0 h-full w-full bg-linear-to-t from-muted/60 to-transparent pointer-events-none" />
      )}
      {index >= 3 && (
        <div className="opacity-0 group-hover/feature:opacity-100 transition duration-200 absolute inset-0 h-full w-full bg-linear-to-b from-muted/60 to-transparent pointer-events-none" />
      )}
      <div className="mb-4 relative z-10 px-10 text-muted-foreground group-hover/feature:text-primary transition duration-200">
        {icon}
      </div>
      <div className="text-lg font-bold mb-2 relative z-10 px-10">
        <div className="absolute left-0 inset-y-0 h-6 group-hover/feature:h-8 w-1 rounded-tr-full rounded-br-full bg-border group-hover/feature:bg-primary transition-all duration-200 origin-center" />
        <span className="group-hover/feature:translate-x-2 transition duration-200 inline-block text-foreground">
          {title}
        </span>
      </div>
      <p className="text-sm text-muted-foreground max-w-xs relative z-10 px-10 leading-relaxed">
        {description}
      </p>
    </motion.div>
  );
};
