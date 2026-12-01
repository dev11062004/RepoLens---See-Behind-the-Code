import type {
  AnalysisFilters,
  AnalysisPreviewResponse,
  AnalysisResponse,
  AuthMeResponse,
  AuthSessionResponse,
  ContributorProfileResponse,
  ErrorResponse,
  GitingestResult,
  HealthResponse,
  HeatmapResponse,
  HistoryResponse,
  IngestFetchResponse,
  IngestOptions,
  IngestReadmeResponse,
  OnboardingGuideResponse,
  QARequest,
  QAResponse,
  StatusResponse,
} from "./types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Content-Type") && rest.body) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: mergedHeaders,
    });
  } catch {
    throw new ApiError(
      `Unable to reach backend server at ${API_BASE_URL}. Please ensure the backend is running.`,
      0,
      "NETWORK_ERROR",
    );
  }

  let data: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    if (!response.ok) {
      throw new ApiError(
        text || `Request failed with status ${response.status}`,
        response.status,
        "HTTP_ERROR",
      );
    }
    return text as unknown as T;
  }

  if (!response.ok) {
    const errBody = data as Partial<ErrorResponse> | null;
    throw new ApiError(
      errBody?.error || `Request failed with status ${response.status}`,
      response.status,
      errBody?.code || "HTTP_ERROR",
    );
  }

  return data as T;
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/health");
}

export function getStatus(): Promise<StatusResponse> {
  return request<StatusResponse>("/api/status");
}

export function signup(
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  return request<AuthSessionResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function login(
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  return request<AuthSessionResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logout(token?: string | null): Promise<{ success: true }> {
  return request<{ success: true }>("/api/auth/logout", {
    method: "POST",
    token,
  });
}

export function getMe(token: string): Promise<AuthMeResponse> {
  return request<AuthMeResponse>("/api/auth/me", {
    method: "GET",
    token,
  });
}

export function analyzeRepo(
  repoUrl: string,
  token: string,
): Promise<AnalysisResponse> {
  return request<AnalysisResponse>("/api/analyze", {
    method: "POST",
    token,
    body: JSON.stringify({ repoUrl }),
  });
}

export function refreshAnalysis(
  repoUrl: string,
  token: string,
): Promise<AnalysisResponse> {
  return request<AnalysisResponse>("/api/analyze/refresh", {
    method: "POST",
    token,
    body: JSON.stringify({ repoUrl }),
  });
}

export function previewAnalysis(
  repoUrl: string,
  token: string,
): Promise<AnalysisPreviewResponse> {
  return request<AnalysisPreviewResponse>("/api/analyze/preview", {
    method: "POST",
    token,
    body: JSON.stringify({ repoUrl }),
  });
}

export function getHistory(token: string): Promise<HistoryResponse> {
  return request<HistoryResponse>("/api/history", {
    method: "GET",
    token,
  });
}

export function getHeatmap(
  owner: string,
  repo: string,
  token: string,
): Promise<HeatmapResponse> {
  return request<HeatmapResponse>(
    `/api/heatmap/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    {
      method: "GET",
      token,
    },
  );
}

export function getContributorProfile(
  repoUrl: string,
  login: string,
  token: string,
  filters?: AnalysisFilters,
): Promise<ContributorProfileResponse> {
  return request<ContributorProfileResponse>("/api/contributors/profile", {
    method: "POST",
    token,
    body: JSON.stringify({ repoUrl, login, filters }),
  });
}

export function askRepoQA(
  payload: QARequest,
  token: string,
): Promise<QAResponse> {
  return request<QAResponse>("/api/qa", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchRepoDigest(
  repoUrl: string,
  token: string,
  options?: IngestOptions,
): Promise<IngestFetchResponse> {
  return request<IngestFetchResponse>("/api/ingest/fetch", {
    method: "POST",
    token,
    body: JSON.stringify({ repoUrl, options }),
  });
}

export function generateReadme(
  repoUrl: string,
  token: string,
  digest?: GitingestResult,
): Promise<IngestReadmeResponse> {
  return request<IngestReadmeResponse>("/api/ingest/readme", {
    method: "POST",
    token,
    body: JSON.stringify({ repoUrl, digest }),
  });
}

export function generateOnboardingGuide(
  repoUrl: string,
  token: string,
  roleHint?: string,
): Promise<OnboardingGuideResponse> {
  return request<OnboardingGuideResponse>("/api/onboard", {
    method: "POST",
    token,
    body: JSON.stringify({
      repoUrl,
      options: roleHint?.trim() ? { roleHint: roleHint.trim() } : undefined,
    }),
  });
}
