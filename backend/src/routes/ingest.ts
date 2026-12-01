import { Router, Response, NextFunction } from "express";
import {
  AuthenticatedRequest,
  getAuthUserId,
  requireAuth,
} from "../middleware/auth";
import { parseGitHubUrl } from "../utils/urlParser";
import { fetchRepoDigest } from "../utils/gitingestFetcher";
import { generateReadmeFromDigest } from "../services/readmeGenerator";

export const ingestRouter = Router();

interface IngestOptions {
  includePatterns?: string[];
  excludePatterns?: string[];
  maxFileSize?: number;
}

function parseOptions(input: unknown): IngestOptions | undefined {
  if (!input || typeof input !== "object") return undefined;
  const raw = input as IngestOptions;
  const parsedMax =
    typeof raw.maxFileSize === "number" &&
    Number.isFinite(raw.maxFileSize) &&
    raw.maxFileSize > 0
      ? Math.min(Math.max(Math.trunc(raw.maxFileSize), 512), 5 * 1024 * 1024)
      : undefined;

  return {
    includePatterns: Array.isArray(raw.includePatterns)
      ? raw.includePatterns.filter((x) => typeof x === "string")
      : undefined,
    excludePatterns: Array.isArray(raw.excludePatterns)
      ? raw.excludePatterns.filter((x) => typeof x === "string")
      : undefined,
    maxFileSize: parsedMax,
  };
}

ingestRouter.post(
  "/ingest/fetch",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      getAuthUserId(req);
      const { repoUrl, options } = req.body as {
        repoUrl?: string;
        options?: IngestOptions;
      };

      if (!repoUrl || typeof repoUrl !== "string") {
        throw new Error("INVALID_URL");
      }

      const { owner, repo } = parseGitHubUrl(repoUrl);
      const safeRepoUrl = `https://github.com/${owner}/${repo}`;

      const digest = await fetchRepoDigest(safeRepoUrl, parseOptions(options));
      return res.json({ success: true, digest });
    } catch (err) {
      next(err);
    }
  },
);

ingestRouter.post(
  "/ingest/readme",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      getAuthUserId(req);
      const { repoUrl, digest } = req.body as {
        repoUrl?: string;
        digest?: { summary: string; tree: string; content: string };
      };

      if (!repoUrl || typeof repoUrl !== "string") {
        throw new Error("INVALID_URL");
      }

      const { owner, repo } = parseGitHubUrl(repoUrl);
      const safeRepoUrl = `https://github.com/${owner}/${repo}`;

      const activeDigest =
        digest &&
        typeof digest.summary === "string" &&
        typeof digest.tree === "string" &&
        typeof digest.content === "string"
          ? digest
          : await fetchRepoDigest(safeRepoUrl, {
              maxFileSize: 51200,
            });

      const readme = await generateReadmeFromDigest(safeRepoUrl, activeDigest);
      return res.json({ success: true, readme, digest: activeDigest });
    } catch (err) {
      next(err);
    }
  },
);
