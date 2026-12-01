import { Analysis, Prisma } from "@prisma/client";
import { prisma } from "./client";
import { RepoMeta, AnalysisSummary, GeneratedNarrative } from "../types";
import { indexAnalysis } from "../services/ragService";

export async function getStoredAnalysis(
  userId: string,
  owner: string,
  repo: string,
): Promise<Analysis | null> {
  try {
    return await prisma.analysis.findFirst({
      where: {
        userId,
        owner: { equals: owner, mode: "insensitive" },
        repo: { equals: repo, mode: "insensitive" },
      },
    });
  } catch (error) {
    console.error("[DB] getStoredAnalysis failed:", error);
    return null;
  }
}

export async function saveAnalysis(
  userId: string,
  owner: string,
  repo: string,
  commitCount: number,
  repoMeta: RepoMeta,
  summary: AnalysisSummary,
  narrative: GeneratedNarrative,
): Promise<void> {
  try {
    const canonicalOwner = owner.toLowerCase();
    const canonicalRepo = repo.toLowerCase();

    const existing = await prisma.analysis.findFirst({
      where: {
        userId,
        owner: { equals: owner, mode: "insensitive" },
        repo: { equals: repo, mode: "insensitive" },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.analysis.update({
        where: { id: existing.id },
        data: {
          owner: canonicalOwner,
          repo: canonicalRepo,
          fullName: repoMeta.fullName || `${owner}/${repo}`,
          analyzedAt: new Date(),
          commitCount,
          repoMeta: repoMeta as unknown as Prisma.InputJsonValue,
          summary: summary as unknown as Prisma.InputJsonValue,
          narrative: narrative as unknown as Prisma.InputJsonValue,
        },
      });
    } else {
      await prisma.analysis.create({
        data: {
          userId,
          owner: canonicalOwner,
          repo: canonicalRepo,
          fullName: repoMeta.fullName || `${owner}/${repo}`,
          commitCount,
          repoMeta: repoMeta as unknown as Prisma.InputJsonValue,
          summary: summary as unknown as Prisma.InputJsonValue,
          narrative: narrative as unknown as Prisma.InputJsonValue,
        },
      });
    }

    indexAnalysis(userId, canonicalOwner, canonicalRepo, summary).catch((err) =>
      console.error("[RAG] indexing failed:", err),
    );
  } catch (error) {
    console.error("[DB] saveAnalysis failed:", error);
  }
}

export async function listAllAnalyses(userId: string): Promise<Analysis[]> {
  try {
    return await prisma.analysis.findMany({
      where: { userId },
      orderBy: { analyzedAt: "desc" },
    });
  } catch (error) {
    console.error("[DB] listAllAnalyses failed:", error);
    return [];
  }
}

export async function deleteAnalysis(
  userId: string,
  owner: string,
  repo: string,
): Promise<void> {
  try {
    await prisma.analysis.deleteMany({
      where: {
        userId,
        owner: { equals: owner, mode: "insensitive" },
        repo: { equals: repo, mode: "insensitive" },
      },
    });
    await prisma.$executeRaw`
      DELETE FROM embeddings
      WHERE user_id = ${userId}
        AND LOWER(owner) = LOWER(${owner})
        AND LOWER(repo) = LOWER(${repo})
    `;
  } catch (error) {
    console.error("[DB] deleteAnalysis failed:", error);
    throw error;
  }
}

export async function getStoredCommitCount(
  userId: string,
  owner: string,
  repo: string,
): Promise<number | null> {
  try {
    const result = await prisma.analysis.findFirst({
      where: {
        userId,
        owner: { equals: owner, mode: "insensitive" },
        repo: { equals: repo, mode: "insensitive" },
      },
      select: { commitCount: true },
    });
    return result?.commitCount ?? null;
  } catch (error) {
    console.error("[DB] getStoredCommitCount failed:", error);
    return null;
  }
}
