import { SAMPLE_SMS_REPO_TEMPLATE } from '../data/seedData';
import type { RepositoryRecord } from '../types/parakh';

export function parseGitHubRepoUrl(url: string): { owner: string; repo: string } | null {
  const trimmed = url.trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const match = trimmed.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/i);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

export async function connectGitHubRepository(
  rawUrl: string,
  workspaceId: string
): Promise<{ repository: RepositoryRecord; note: string }> {
  const parsed = parseGitHubRepoUrl(rawUrl);
  if (!parsed) {
    throw new Error('Please enter a valid GitHub repository URL (e.g. https://github.com/pallets/flask).');
  }

  const normalizedFullName = `${parsed.owner}/${parsed.repo}`;
  if (normalizedFullName.toLowerCase() === 'parakh-demo/student-management-system') {
    return {
      repository: {
        ...SAMPLE_SMS_REPO_TEMPLATE,
        workspaceId,
        lastAnalyzedAt: null,
        status: 'Connected',
        analysisMode: 'simulated_sandbox',
      },
      note: 'Built-in Student Management System sample loaded. This is a clearly labelled simulated demo dataset.',
    };
  }

  const response = await fetch('/api/github/repository', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Unable to connect repository (HTTP ${response.status}).`);
  }

  const data = payload.repository;
  if (!data?.fullName || !Array.isArray(data.fileTree)) {
    throw new Error('GitHub returned an incomplete repository snapshot. Please retry.');
  }

  const language = data.language || 'Not detected';
  const repository: RepositoryRecord = {
    id: data.id,
    name: data.name,
    fullName: data.fullName,
    url: data.url,
    description: data.description,
    language,
    stars: data.stars,
    defaultBranch: data.defaultBranch,
    lastAnalyzedAt: null,
    status: 'Connected',
    analysisMode: 'live_github_repository',
    workspaceId,
    readmePreview: data.readmePreview,
    dependencies: data.dependencies || [],
    modules: data.modules || [],
    fileTree: data.fileTree,
    existingFeatures: [],
    featureOpportunities: [],
    techStack: {
      languages: data.languages || [],
      frameworks: [],
      databases: [],
    },
    testingEnvironment: {
      framework: data.testFileCount > 0 ? 'Test files detected; framework not yet classified' : 'No test files detected',
      runnerCommand: 'Not inferred yet',
      coverageTool: 'Not detected',
      existingTestCount: data.testFileCount || 0,
    },
    recommendedTasks: [],
  };

  const fileCount = data.fileCount ?? 0;
  return {
    repository,
    note: `Fetched live repository data from GitHub: ${fileCount} tracked files, ${data.testFileCount || 0} test-related files, ${repository.dependencies.length} declared dependencies. Feature-gap analysis is the next phase.`,
  };
}
