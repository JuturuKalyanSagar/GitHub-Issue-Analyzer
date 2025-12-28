import { GitHubIssue, CachedRepoData } from '../types';

const STORAGE_PREFIX = 'gh_analyzer_cache_';

export const saveIssues = (repo: string, issues: GitHubIssue[]): boolean => {
  try {
    const data: CachedRepoData = {
      repo,
      fetchedAt: new Date().toISOString(),
      issues,
    };
    localStorage.setItem(`${STORAGE_PREFIX}${repo}`, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Storage failed (likely quota exceeded):', error);
    return false;
  }
};

export const getCachedIssues = (repo: string): GitHubIssue[] | null => {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${repo}`);
    if (!raw) return null;
    
    const data: CachedRepoData = JSON.parse(raw);
    return data.issues;
  } catch (error) {
    console.error('Failed to retrieve cache:', error);
    return null;
  }
};

export const listCachedRepos = (): string[] => {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      keys.push(key.replace(STORAGE_PREFIX, ''));
    }
  }
  return keys;
};

export const clearCache = (repo: string): void => {
  localStorage.removeItem(`${STORAGE_PREFIX}${repo}`);
};