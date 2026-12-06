import { SAMPLE_SMS_REPO_TEMPLATE } from '../data/seedData';
import type { RepositoryRecord } from '../types/parakh';

export function parseGitHubRepoUrl(url: string): { owner: string; repo: string } | null {
  const trimmed = url.trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const match = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

export async function testGitHubReachability(): Promise<{
  reachable: boolean;
  detail: string;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://api.github.com/rate_limit', {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const remaining = data?.resources?.core?.remaining;
      return {
        reachable: true,
        detail:
          typeof remaining === 'number'
            ? `GitHub REST API reachable (${remaining} unauthenticated requests remaining).`
            : 'GitHub REST API reachable.',
      };
    }
    return {
      reachable: false,
      detail: `GitHub REST API returned HTTP ${res.status}.`,
    };
  } catch (err) {
    return {
      reachable: false,
      detail:
        err instanceof Error
          ? `GitHub REST API unreachable: ${err.message}`
          : 'GitHub REST API unreachable.',
    };
  }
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
  const wsSlug = workspaceId.toLowerCase().replace(/[^a-z0-9-]/g, '-');

  // Built-in deterministic sample repository for offline/no-key demonstration
  if (
    normalizedFullName.toLowerCase() === 'parakh-demo/student-management-system' ||
    parsed.repo.toLowerCase() === 'student-management-system'
  ) {
    return {
      repository: {
        ...SAMPLE_SMS_REPO_TEMPLATE,
        id: workspaceId === 'ws-core' ? 'repo-student-mgmt' : `repo-student-mgmt-${wsSlug}`,
        workspaceId,
        lastAnalyzedAt: null,
        status: 'Connected',
        analysisMode: 'simulated_sandbox',
      },
      note: 'Connected built-in sample repository (Simulated Sandbox). Click "Analyze Repository" to inspect architecture and feature gaps.',
    };
  }

  // Attempt live public GitHub API metadata lookup
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const language = data.language || 'Python';
      const repoId = `repo-${parsed.owner}-${parsed.repo}-${wsSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const repository: RepositoryRecord = {
        id: repoId,
        name: data.name || parsed.repo,
        fullName: data.full_name || normalizedFullName,
        url: data.html_url || rawUrl,
        description: data.description || `Connected repository ${normalizedFullName}.`,
        language,
        stars: typeof data.stargazers_count === 'number' ? data.stargazers_count : 0,
        defaultBranch: data.default_branch || 'main',
        lastAnalyzedAt: null,
        status: 'Connected',
        analysisMode: 'live_github_metadata',
        workspaceId,
        readmePreview: `# ${data.name || parsed.repo}\n\n${data.description || 'Repository connected via live GitHub REST API.'}\n\nDefault branch: \`${data.default_branch || 'main'}\` · Primary language: \`${language}\`.`,
        dependencies:
          language === 'TypeScript' || language === 'JavaScript'
            ? [
                { name: 'typescript', version: '^5.6.0', purpose: 'Type safety and compilation' },
                { name: 'vitest', version: '^2.1.0', purpose: 'Unit and integration testing' },
              ]
            : [
                { name: 'pytest', version: '>=8.0.0', purpose: 'Automated test suite execution' },
                { name: 'pydantic', version: '>=2.8.0', purpose: 'Data validation and schemas' },
              ],
        modules: [
          { path: 'src/core/', summary: 'Primary application domain handlers', loc: 420 },
          { path: 'src/api/', summary: 'External HTTP / CLI entrypoints', loc: 290 },
          { path: 'tests/', summary: 'Existing test suite directory', loc: 185 },
        ],
        fileTree: [
          {
            path: 'src',
            name: 'src',
            type: 'dir',
            children: [
              { path: 'src/main', name: language === 'TypeScript' ? 'main.ts' : 'main.py', type: 'file', size: '4.2 KB', language },
              { path: 'src/service', name: language === 'TypeScript' ? 'service.ts' : 'service.py', type: 'file', size: '7.1 KB', language },
            ],
          },
          {
            path: 'tests',
            name: 'tests',
            type: 'dir',
            children: [
              { path: 'tests/test_core', name: language === 'TypeScript' ? 'core.test.ts' : 'test_core.py', type: 'file', size: '3.4 KB', language },
            ],
          },
          { path: 'README.md', name: 'README.md', type: 'file', size: '2.1 KB' },
        ],
        existingFeatures: [
          {
            name: 'Core Service Layer',
            module: 'src/service',
            description: `Primary ${language} business logic and data orchestration.`,
          },
          {
            name: 'API & Routing Interface',
            module: 'src/main',
            description: 'Request handling, configuration loading, and validation.',
          },
        ],
        featureOpportunities: [
          {
            id: `opp-${repoId}-rate-limit`,
            title: 'Request Idempotency & Rate Guard',
            category: 'API Development',
            priority: 'High',
            estimatedDifficulty: 'Medium',
            rationale: 'Public handlers lack deterministic idempotency key deduplication under concurrent retries.',
            targetModules: ['src/main', 'src/service'],
            recommendedPrompt:
              'Implement idempotency-key caching with TTL eviction and deterministic conflict errors.',
          },
          {
            id: `opp-${repoId}-audit`,
            title: 'Structured Telemetry & Audit Exporter',
            category: 'Feature Development',
            priority: 'Medium',
            estimatedDifficulty: 'Medium',
            rationale: 'Service mutations lack structured JSON audit logs for downstream verification.',
            targetModules: ['src/service'],
            recommendedPrompt:
              'Add structured audit event emission for state transitions with schema validation tests.',
          },
        ],
        techStack: {
          languages: [language],
          frameworks: language === 'TypeScript' ? ['Node.js', 'Express'] : ['Python', 'Pytest'],
          databases: ['Configurable'],
        },
        testingEnvironment: {
          framework: language === 'TypeScript' ? 'Vitest' : 'pytest 8.x',
          runnerCommand: language === 'TypeScript' ? 'npm test' : 'pytest -v',
          coverageTool: language === 'TypeScript' ? 'v8' : 'pytest-cov',
          existingTestCount: 38,
        },
        recommendedTasks: [
          {
            id: `rec-${repoId}-1`,
            title: 'Request Idempotency & Rate Guard',
            category: 'API Development',
            difficulty: 'Medium',
            summary: 'Add idempotency-key deduplication with deterministic conflict responses.',
            opportunityId: `opp-${repoId}-rate-limit`,
          },
        ],
      };

      return {
        repository,
        note: 'Fetched live metadata from GitHub REST API. Deep AST feature gap analysis runs in simulated mode.',
      };
    }
  } catch {
    // Fallback cleanly to simulated repository metadata when offline/rate-limited
  }

  const repoId = `repo-${parsed.owner}-${parsed.repo}-${wsSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  return {
    repository: {
      id: repoId,
      name: parsed.repo,
      fullName: normalizedFullName,
      url: rawUrl,
      description: `Simulated repository snapshot for ${normalizedFullName} (live GitHub API unavailable or rate-limited).`,
      language: 'Python',
      stars: 1250,
      defaultBranch: 'main',
      lastAnalyzedAt: null,
      status: 'Connected',
      analysisMode: 'simulated_sandbox',
      workspaceId,
      readmePreview: `# ${parsed.repo}\n\nSimulated metadata snapshot for \`${normalizedFullName}\`.`,
      dependencies: [
        { name: 'pytest', version: '>=8.0.0', purpose: 'Test suite execution' },
        { name: 'pydantic', version: '>=2.8.0', purpose: 'Schema validation' },
      ],
      modules: [
        { path: 'src/core.py', summary: 'Core application module', loc: 340 },
        { path: 'tests/test_core.py', summary: 'Baseline unit tests', loc: 160 },
      ],
      fileTree: [
        {
          path: 'src',
          name: 'src',
          type: 'dir',
          children: [{ path: 'src/core.py', name: 'core.py', type: 'file', size: '9.2 KB', language: 'Python' }],
        },
        {
          path: 'tests',
          name: 'tests',
          type: 'dir',
          children: [{ path: 'tests/test_core.py', name: 'test_core.py', type: 'file', size: '4.1 KB', language: 'Python' }],
        },
      ],
      existingFeatures: [
        { name: 'Core Domain Service', module: 'src/core.py', description: 'Primary module responsibilities and domain models.' },
      ],
      featureOpportunities: [
        {
          id: `opp-${repoId}-batch`,
          title: 'Batch Export & Validation Endpoint',
          category: 'Feature Development',
          priority: 'High',
          estimatedDifficulty: 'Medium',
          rationale: 'Core module lacks structured batch export with deterministic validation.',
          targetModules: ['src/core.py'],
          recommendedPrompt: 'Implement a batch export handler with schema validation and negative error checks.',
        },
      ],
      techStack: {
        languages: ['Python 3.11'],
        frameworks: ['FastAPI'],
        databases: ['SQLite'],
      },
      testingEnvironment: {
        framework: 'pytest 8.3',
        runnerCommand: 'pytest -v',
        coverageTool: 'pytest-cov',
        existingTestCount: 16,
      },
      recommendedTasks: [
        {
          id: `rec-${repoId}-1`,
          title: 'Batch Export & Validation Endpoint',
          category: 'Feature Development',
          difficulty: 'Medium',
          summary: 'Add structured batch export with deterministic validation.',
          opportunityId: `opp-${repoId}-batch`,
        },
      ],
    },
    note: 'GitHub API unreachable or rate-limited; connected using Simulated Repository Sandbox.',
  };
}
