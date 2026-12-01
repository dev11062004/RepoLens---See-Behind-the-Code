import {
  CpuIcon,
  DatabaseIcon,
  GitCommitHorizontalIcon,
  KeyRoundIcon,
  PlusIcon,
  TerminalIcon,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function FaqSection() {
  const items = [
    {
      icon: GitCommitHorizontalIcon,
      title: "What repositories can OceanLab analyze?",
      content:
        "Any public GitHub repository (or private repository accessible via the configured GITHUB_TOKEN) with at least 10 commits. OceanLab fetches up to 1,000 commits per analysis, selects significant commits and tags for detailed diff inspection, and scores commit message quality.",
    },
    {
      icon: DatabaseIcon,
      title: "How are analyses cached and kept fresh?",
      content:
        "Analyses are stored per authenticated user in PostgreSQL via Prisma. Subsequent visits return cached results immediately while checking GitHub for new commits since the last run. When staleness is detected, you can trigger a Force Refresh to recompute.",
    },
    {
      icon: CpuIcon,
      title: "How does Repository Q&A work?",
      content:
        "When an analysis is saved, OceanLab indexes commit summaries, phases, and milestones as vector embeddings in PostgreSQL (pgvector). Questions sent to /api/qa retrieve the top matching chunks and answer strictly from that repository context with up to 5 turns of history.",
    },
    {
      icon: TerminalIcon,
      title: "What does the Digest & README Studio do?",
      content:
        "The ingest pipeline invokes Python gitingest with optional include/exclude glob patterns and max file size limits to build a clean tree and file digest, which can then be turned into a structured README.md or role-targeted developer onboarding guide.",
    },
    {
      icon: KeyRoundIcon,
      title: "Can I inspect raw pipeline data without calling the LLM?",
      content:
        "Yes. The Pipeline Preview mode calls POST /api/analyze/preview, returning all 9 deterministic steps (repo metadata, commit stats, sample commits, contributors, phases, milestones, tags, commit type breakdown, quality score) plus the exact prompt that would be sent to the LLM.",
    },
  ];

  return (
    <div id="faq" className="py-20 sm:py-24">
      <div className="text-center mb-14">
        <h2 className="text-3xl md:text-5xl font-bold mb-4 text-foreground">
          Frequently Asked Questions
        </h2>
        <p className="text-base md:text-lg text-muted-foreground max-w-3xl mx-auto">
          Technical details on how OceanLab processes repositories, stores
          embeddings, and generates documentation.
        </p>
      </div>
      <Accordion className="max-w-4xl mx-auto" defaultValue={["item-1"]}>
        {items.map((item, index) => (
          <AccordionItem key={index} value={`item-${index + 1}`}>
            <AccordionTrigger className="py-4 **:data-[slot=accordion-trigger-icon]:hidden">
              <span className="flex items-center gap-4 text-left">
                <item.icon className="size-4 shrink-0 text-muted-foreground" />
                <span>{item.title}</span>
              </span>
              <PlusIcon className="text-muted-foreground pointer-events-none ml-auto size-4 shrink-0 transition-transform duration-200 group-aria-expanded/accordion-trigger:rotate-45" />
            </AccordionTrigger>
            <AccordionContent className="text-muted-foreground leading-relaxed">
              {item.content}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
