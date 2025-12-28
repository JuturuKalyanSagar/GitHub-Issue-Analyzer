import { GitHubIssue } from '../types';

const GITHUB_API_BASE = 'https://api.github.com';

export const fetchOpenIssues = async (repo: string): Promise<GitHubIssue[]> => {
  // Limit to 50 for this demo to avoid hitting localStorage limits or LLM context limits too quickly
  // without implementing complex pagination/chunking logic.
  const url = `${GITHUB_API_BASE}/repos/${repo}/issues?state=open&per_page=50&sort=created&direction=desc`;

  const response = await fetch(url, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
    },
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Repository "${repo}" not found.`);
    }
    if (response.status === 403) {
      throw new Error(`GitHub API rate limit exceeded. Try again later.`);
    }
    throw new Error(`GitHub API error: ${response.statusText}`);
  }

  const rawData = await response.json();

  // Map to the minimum required fields plus a few helpful ones
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const issues: GitHubIssue[] = rawData.map((issue: any) => ({
    id: issue.id,
    title: issue.title,
    body: issue.body || '',
    html_url: issue.html_url,
    created_at: issue.created_at,
    number: issue.number,
    user: {
      login: issue.user?.login || 'unknown',
    }
  }));

  // Filter out pull requests (GitHub API returns PRs as issues sometimes)
  // PRs have a 'pull_request' key
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return issues.filter((issue: any) => !issue.pull_request);
};