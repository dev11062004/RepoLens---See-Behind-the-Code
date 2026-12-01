import Link from "next/link";

export const Footer = () => {
  return (
    <footer className="border-t border-border mt-20">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1">
            <h3 className="text-xl font-bold text-foreground mb-3">
              RepoLens
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              See behind the code—repository intelligence, commit phase
              narration, pgvector RAG Q&amp;A, and developer onboarding powered
              by Express, Prisma, and gitingest.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">
              Platform
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/workspace"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Analysis Workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Capabilities
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Architecture FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">
              Workflows
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Repo Story &amp; Phases</li>
              <li>52-Week Commit Heatmap</li>
              <li>Contributor Impact Profiles</li>
              <li>Digest &amp; README Studio</li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">
              Account
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/login"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/signup"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>
            &copy; {new Date().getFullYear()} RepoLens. Built for engineering
            teams and open-source maintainers.
          </p>
          <p>Express + Prisma + pgvector + Next.js</p>
        </div>
      </div>
    </footer>
  );
};
