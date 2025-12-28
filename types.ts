export interface GitHubIssue {
  id: number;
  title: string;
  body: string | null;
  html_url: string;
  created_at: string;
  number: number;
  user: {
    login: string;
  };
}

export interface CachedRepoData {
  repo: string;
  fetchedAt: string;
  issues: GitHubIssue[];
}

export interface ScanResponse {
  repo: string;
  issues_fetched: number;
  cached_successfully: boolean;
  message?: string;
}

export interface AnalyzeResponse {
  repo: string;
  analysis: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'request' | 'response' | 'error' | 'info';
  method: string;
  endpoint: string;
  data: any;
}

export interface AnalyzeRequest {
  repo: string;
  prompt: string;
}

export interface ScanRequest {
  repo: string;
}