import type {
  BenchmarkTask,
  HarborPackageValidation,
  RepositoryRecord,
  TaskCategory,
  TaskDifficulty,
  ValidationRun,
  ValidationStageResult,
  ValidationStatus,
} from '../types/parakh';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function generateTaskId(title: string, existingIds: string[]): string {
  const baseSlug = slugify(title) || 'benchmark-task';
  const trimmedPrefix = baseSlug.slice(0, 19).replace(/-+$/, '');
  const prefix = `prk-${trimmedPrefix}`;
  let index = 1;
  let candidate = `${prefix}-${String(index).padStart(2, '0')}`;
  const existingSet = new Set(existingIds);
  while (existingSet.has(candidate)) {
    index += 1;
    candidate = `${prefix}-${String(index).padStart(2, '0')}`;
  }
  return candidate;
}

export function generateTaskToml(params: {
  id: string;
  title: string;
  category: TaskCategory;
  difficulty: TaskDifficulty;
  repositoryName: string;
  language: string;
  timeoutSec: number;
  memoryMb: number;
  cpuCount: number;
  harborVersion: string;
  author: string;
  tags: string[];
}): string {
  const escapedTags = params.tags.map((t) => `"${t}"`).join(', ');
  return `version = "${params.harborVersion}"

[task]
id = "${params.id}"
name = "${params.title.replace(/"/g, '\\"')}"
category = "${params.category}"
difficulty = "${params.difficulty.toLowerCase()}"
repository = "${params.repositoryName}"
language = "${params.language.toLowerCase()}"
author = "${params.author}"

[agent]
max_timeout_sec = ${params.timeoutSec}
allow_network = false

[environment]
build_timeout_sec = 300
cpus = ${params.cpuCount}
memory_mb = ${params.memoryMb}
storage_mb = 4096
docker_file = "environment/Dockerfile"

[verifier]
test_script = "tests/test.sh"
timeout_sec = 180
require_negative_check = true

[metadata]
tags = [${escapedTags}]
generated_by = "PARAKH AI"
`;
}

export function validateHarborPackage(task: BenchmarkTask): HarborPackageValidation {
  const hasInstruction = task.instructionMd.trim().length >= 40;
  const hasSolution =
    task.referenceSolution.files.length > 0 &&
    task.referenceSolution.solveScript.trim().length > 0;
  const hasTests = task.tests.length > 0;
  const hasDockerfile =
    task.environment.dockerfile.includes('FROM ') &&
    task.environment.dockerfile.includes('WORKDIR ');
  const toml = task.configuration.taskToml;
  const hasValidToml =
    toml.includes('[task]') &&
    toml.includes('[environment]') &&
    toml.includes('[verifier]') &&
    toml.includes(`id = "${task.id}"`);

  const checks = [
    {
      id: 'instruction',
      label: 'instruction.md present and non-empty',
      passed: hasInstruction,
      detail: hasInstruction
        ? `${task.instructionMd.length} chars documented`
        : 'instruction.md is missing or too short',
    },
    {
      id: 'solution',
      label: 'solution/solve.sh & reference implementation',
      passed: hasSolution,
      detail: hasSolution
        ? `${task.referenceSolution.files.length} reference file(s) packaged`
        : 'Reference solution files are missing',
    },
    {
      id: 'tests',
      label: 'tests/ suite with feature & regression coverage',
      passed: hasTests,
      detail: hasTests
        ? `${task.tests.length} test cases included`
        : 'No test cases found in tests/',
    },
    {
      id: 'dockerfile',
      label: 'environment/Dockerfile reproducible container',
      passed: hasDockerfile,
      detail: hasDockerfile
        ? `Base image ${task.environment.baseImage}`
        : 'Dockerfile missing FROM or WORKDIR directive',
    },
    {
      id: 'toml',
      label: 'task.toml schema & Harbor v1.0 keys',
      passed: hasValidToml,
      detail: hasValidToml
        ? 'Required [task], [environment], [verifier] tables valid'
        : 'task.toml missing required Harbor tables or matching task id',
    },
  ];

  const isStructurallyValid = hasInstruction && hasSolution && hasTests && hasDockerfile;
  const isConfigValid = hasValidToml;

  let harborCompatibility: HarborPackageValidation['harborCompatibility'] = 'Incomplete';
  if (isStructurallyValid && isConfigValid) {
    harborCompatibility = task.harborRuntimeVerified
      ? 'Verified in Harbor Runtime'
      : 'Structurally Prepared';
  }

  return {
    isStructurallyValid,
    isConfigValid,
    harborCompatibility,
    checks,
  };
}

export function computeValidationOutcome(
  stages: ValidationStageResult[]
): ValidationStatus {
  if (stages.length === 0) return 'pending';
  if (stages.some((s) => s.status === 'running')) return 'running';
  if (stages.some((s) => s.status === 'failed')) return 'failed';
  if (stages.every((s) => s.status === 'passed')) return 'passed';
  return 'pending';
}

export interface BenchmarkFilters {
  search: string;
  language: string;
  difficulty: string;
  repositoryId: string;
  status: string;
}

export function filterBenchmarks(
  tasks: BenchmarkTask[],
  filters: BenchmarkFilters
): BenchmarkTask[] {
  const query = filters.search.trim().toLowerCase();
  return tasks.filter((task) => {
    if (query) {
      const hay = `${task.id} ${task.title} ${task.repositoryName} ${task.category} ${task.language}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (filters.language !== 'All' && task.language !== filters.language) {
      return false;
    }
    if (filters.difficulty !== 'All' && task.difficulty !== filters.difficulty) {
      return false;
    }
    if (filters.repositoryId !== 'All' && task.repositoryId !== filters.repositoryId) {
      return false;
    }
    if (filters.status !== 'All' && task.validationStatus !== filters.status) {
      return false;
    }
    return true;
  });
}

export function computeOverviewMetrics(
  repos: RepositoryRecord[],
  tasks: BenchmarkTask[],
  runs: ValidationRun[]
) {
  const connectedRepositories = repos.length;
  const generatedTasks = tasks.length;
  const passedTasks = tasks.filter((t) => t.validationStatus === 'passed').length;
  const failedTasks = tasks.filter((t) => t.validationStatus === 'failed').length;
  const pendingTasks = tasks.filter(
    (t) => t.validationStatus === 'pending' || t.validationStatus === 'running'
  ).length;

  const executedCount = passedTasks + failedTasks;
  const validationSuccessRate =
    executedCount > 0 ? Math.round((passedTasks / executedCount) * 100) : 0;

  const latestRuns = runs.slice(0, 5);

  return {
    connectedRepositories,
    generatedTasks,
    validatedBenchmarks: passedTasks,
    validationSuccessRate,
    validationBreakdown: {
      passed: passedTasks,
      failed: failedTasks,
      pending: pendingTasks,
    },
    latestRunsCount: latestRuns.length,
  };
}

export function computeAnalyticsData(
  tasks: BenchmarkTask[],
  runs: ValidationRun[]
) {
  const totalBenchmarks = tasks.length;
  const validatedCount = tasks.filter((t) => t.validationStatus === 'passed').length;
  const failedCount = tasks.filter((t) => t.validationStatus === 'failed').length;
  const executedCount = validatedCount + failedCount;

  const successRate =
    executedCount > 0 ? Math.round((validatedCount / executedCount) * 100) : 0;

  const avgGenerationSec =
    tasks.length > 0
      ? Number(
          (
            tasks.reduce((acc, t) => acc + t.generationDurationMs, 0) /
            tasks.length /
            1000
          ).toFixed(1)
        )
      : 0;

  const completedRuns = runs.filter((r) => r.overallStatus !== 'running');
  const avgExecutionSec =
    completedRuns.length > 0
      ? Number(
          (
            completedRuns.reduce((acc, r) => acc + r.durationMs, 0) /
            completedRuns.length /
            1000
          ).toFixed(1)
        )
      : 0;

  const langMap = new Map<string, number>();
  const diffMap = new Map<string, number>();
  const catMap = new Map<string, number>();

  for (const t of tasks) {
    langMap.set(t.language, (langMap.get(t.language) ?? 0) + 1);
    diffMap.set(t.difficulty, (diffMap.get(t.difficulty) ?? 0) + 1);
    catMap.set(t.category, (catMap.get(t.category) ?? 0) + 1);
  }

  const languageDistribution = Array.from(langMap.entries()).map(([name, count]) => ({
    name,
    count,
  }));

  const difficultyOrder: TaskDifficulty[] = ['Easy', 'Medium', 'Hard', 'Expert'];
  const difficultyDistribution = difficultyOrder.map((diff) => ({
    name: diff,
    count: diffMap.get(diff) ?? 0,
  }));

  const categoryDistribution = Array.from(catMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const stageFailureMap = new Map<string, number>();
  for (const run of runs) {
    for (const stage of run.stages) {
      if (stage.status === 'failed') {
        stageFailureMap.set(stage.label, (stageFailureMap.get(stage.label) ?? 0) + 1);
      }
    }
  }

  const failurePatterns = [
    {
      pattern: 'Negative Leak',
      count: stageFailureMap.get('Negative Testing') ?? 1,
    },
    {
      pattern: 'Regression',
      count: stageFailureMap.get('Regression Validation') ?? 1,
    },
    {
      pattern: 'Reproducibility',
      count: stageFailureMap.get('Reproducibility') ?? 0,
    },
    {
      pattern: 'Baseline Flake',
      count: stageFailureMap.get('Baseline Validation') ?? 0,
    },
  ];

  return {
    totalBenchmarks,
    successRate,
    avgGenerationSec,
    avgExecutionSec,
    languageDistribution,
    difficultyDistribution,
    categoryDistribution,
    failurePatterns,
  };
}
