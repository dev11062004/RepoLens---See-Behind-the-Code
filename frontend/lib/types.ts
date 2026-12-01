export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSession {
  accessToken: string;
  user: AuthUser;
}

export interface AuthSessionResponse {
  success: true;
  session: AuthSession;
}

export interface AuthMeResponse {
  success: true;
  user: AuthUser;
}

export interface ErrorResponse {
  success: false;
  error: string;
  code: string;
}

export interface HealthResponse {
  success: true;
  status: string;
  service?: string;
  timestamp: string;
}

export interface RateLimitStatus {
  limit: number;
  remaining: number;
  resetAt: string;
  isLow: boolean;
}

export interface StatusResponse {
  success: true;
  rateLimit: RateLimitStatus;
}

export interface AnalysisFilters {
  dateRange: {
    type: "last_n_months" | "last_n_commits" | "all" | "custom";
    months?: number;
    commitCount?: number;
    from?: string;
    to?: string;
  };
  excludeMergeCommits: boolean;
  branchFilter?: string;
  pathFilter?: string;
  minLinesChanged?: number;
}

export interface CommitDetail {
  sha: string;
  message: string;
  date: string;
  filesChanged: number;
  linesAdded: number;
  linesDeleted: number;
  impactScore: number;
  impactLabel: "Critical" | "High" | "Medium" | "Low";
  aiImpactSummary: string;
  filesAffected: string[];
}

export interface ContributorProfile {
  login: string;
  avatarUrl: string;
  totalCommits: number;
  totalLinesAdded: number;
  totalLinesDeleted: number;
  totalFilesChanged: number;
  overallImpactScore: number;
  primaryWorkAreas: string[];
  specializations: string[];
  peakActivityPeriod: string;
  firstCommitDate: string;
  lastCommitDate: string;
  commitFrequency: string;
  aiContributorSummary: string;
  commits: CommitDetail[];
}

export interface ContributorProfileResponse {
  success: true;
  profile: ContributorProfile;
}

export interface RepoMeta {
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  createdAt: string;
  updatedAt: string;
  defaultBranch: string;
  htmlUrl: string;
  topics: string[];
}

export type CommitType =
  | "feat"
  | "fix"
  | "refactor"
  | "infra"
  | "test"
  | "docs"
  | "deps"
  | "unknown";

export interface NormalizedContributor {
  name: string;
  login: string;
  emails: string[];
  commitCount: number;
  firstCommitDate: string;
  lastCommitDate: string;
  primaryAreas: string[];
}

export interface DevelopmentPhase {
  name: string;
  label:
    | "Initial Setup"
    | "Feature Development"
    | "Bug Fix & Stabilization"
    | "Refactoring"
    | "Infrastructure & DevOps"
    | "Maintenance"
    | "Major Release Prep";
  startDate: string;
  endDate: string;
  commitCount: number;
  dominantType: CommitType;
  commitTypeBreakdown: Record<CommitType, number>;
  keyFiles: string[];
  contributors: string[];
  velocity: "high" | "medium" | "low";
}

export interface Milestone {
  date: string;
  sha: string;
  title: string;
  type:
    | "initial_commit"
    | "version_release"
    | "test_introduction"
    | "ci_introduction"
    | "contributor_spike"
    | "large_refactor"
    | "new_module"
    | "commit_count_threshold";
  significance: string;
}

export interface AnalysisSummary {
  repoMeta: RepoMeta;
  totalCommitsInRepo: number;
  analyzedCommitCount: number;
  detailedCommitCount: number;
  dateRange: {
    first: string;
    last: string;
  };
  topContributors: NormalizedContributor[];
  phases: DevelopmentPhase[];
  milestones: Milestone[];
  commitQualityScore: number;
  commitTypeBreakdown: Record<CommitType, number>;
  tags: Array<{ name: string; sha: string }>;
  isCapped: boolean;
  dataConfidenceLevel: "high" | "medium" | "low";
}

export interface NarrativeChapter {
  title: string;
  period: string;
  story: string;
  keyEvents: string[];
}

export interface GeneratedNarrative {
  projectOverview: string;
  narrativeChapters: NarrativeChapter[];
  milestoneHighlights: Array<{
    date: string;
    title: string;
    significance: string;
  }>;
  contributorInsights: string;
  architecturalObservations: string;
  currentState: string;
  dataConfidenceNote: string;
}

export interface StalenessInfo {
  isStale: boolean;
  newCommitsSince: number;
  lastAnalyzedAt: string;
  storedCommitCount: number;
  currentCommitCount: number;
}

export interface AnalysisResponse {
  success: true;
  repoMeta: RepoMeta;
  summary: AnalysisSummary;
  narrative: GeneratedNarrative;
  analyzedAt: string;
  fromCache: boolean;
  staleness: StalenessInfo;
  analysisVersion: string;
}

export interface AnalysisPreviewResponse {
  success: true;
  _description: string;
  pipeline: {
    step1_repoMeta: RepoMeta;
    step2_commitStats: {
      totalFetched: number;
      isCapped: boolean;
      capLimit: number;
      significantCommitsSelected: number;
      detailedCommitsFetched: number;
    };
    step3_sampleCommits: Array<{
      sha: string;
      message: string;
      author: string;
      date: string;
    }>;
    step4_contributors: NormalizedContributor[];
    step5_phases: DevelopmentPhase[];
    step6_milestones: Milestone[];
    step7_tags: Array<{ name: string; sha: string }>;
    step8_commitTypeBreakdown: Record<CommitType, number>;
    step9_qualityScore: number;
  };
  summary: AnalysisSummary;
  llmPrompt: string;
}

export interface HistoryItem {
  owner: string;
  repo: string;
  fullName: string;
  analyzedAt: string;
  commitCount: number;
  language: string | null;
  description: string | null;
  stars: number;
}

export interface HistoryResponse {
  success: true;
  history: HistoryItem[];
}

export interface QAMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface QARequest {
  owner: string;
  repo: string;
  question: string;
  history: QAMessage[];
}

export interface QAResponse {
  success: true;
  answer: string;
  timestamp: string;
}

export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface HeatmapWeek {
  days: HeatmapDay[];
}

export interface HeatmapStats {
  totalCommits: number;
  activeDays: number;
  longestStreak: number;
  currentStreak: number;
  mostActiveDay: string;
  mostActiveDayCount: number;
  mostActiveDayOfWeek: string;
  averageCommitsPerActiveDay: number;
}

export interface HeatmapResponse {
  success: true;
  weeks: HeatmapWeek[];
  stats: HeatmapStats;
  year: number;
  owner: string;
  repo: string;
}

export interface IngestOptions {
  includePatterns?: string[];
  excludePatterns?: string[];
  maxFileSize?: number;
}

export interface GitingestResult {
  summary: string;
  tree: string;
  content: string;
}

export interface IngestFetchResponse {
  success: true;
  digest: GitingestResult;
}

export interface IngestReadmeResponse {
  success: true;
  readme: string;
  digest: GitingestResult;
}

export interface OnboardingGuideResponse {
  success: true;
  guide: string;
  repoFullName: string;
  generatedAt: string;
  fromStoredAnalysis: true;
}
