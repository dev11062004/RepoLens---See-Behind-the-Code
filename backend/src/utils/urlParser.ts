export interface ParsedGitHubUrl {
  owner: string;
  repo: string;
}

export function parseGitHubUrl(url: string): ParsedGitHubUrl {
  const trimmed = url
    .trim()
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");

  const match = trimmed.match(
    /^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)(?:\/.*)?$/i,
  );
  if (!match) {
    throw new Error("INVALID_URL");
  }

  const owner = match[1];
  const repo = match[2];
  if (
    owner === "." ||
    owner === ".." ||
    repo === "." ||
    repo === ".." ||
    owner.includes("..") ||
    repo.includes("..")
  ) {
    throw new Error("INVALID_URL");
  }

  return { owner, repo };
}

export function buildCacheKey(owner: string, repo: string): string {
  return `${owner.toLowerCase()}/${repo.toLowerCase()}`;
}
