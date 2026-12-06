import type {
  AppSettings,
  BenchmarkTask,
  HarborPackageValidation,
  RepositoryRecord,
  TaskCategory,
  TaskDifficulty,
  ValidationRun,
  ValidationStageResult,
  ValidationStatus,
} from '../types/parakh';

export function filterByWorkspace<T extends { workspaceId: string }>(
  items: T[],
  activeWorkspaceId: string
): T[] {
  return items.filter((item) => item.workspaceId === activeWorkspaceId);
}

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

export function resolveBaseImage(
  repoLanguage: string,
  settings?: Pick<AppSettings, 'defaultLanguage' | 'defaultBaseImage'>,
  prepareDockerEnvironment = true
): string {
  const lang = repoLanguage.trim().toLowerCase();
  const configured = settings?.defaultBaseImage?.trim();

  if (!prepareDockerEnvironment) {
    if (lang === 'typescript' || lang === 'javascript') return 'node:20';
    if (lang === 'go') return 'golang:1.22';
    return 'python:3.11';
  }

  if (configured) {
    const isNodeImg = configured.startsWith('node:');
    const isGoImg = configured.startsWith('golang:');
    const isPyImg = configured.startsWith('python:');

    if (lang === 'python' && !isNodeImg && !isGoImg) return configured;
    if ((lang === 'typescript' || lang === 'javascript') && isNodeImg) return configured;
    if (lang === 'go' && isGoImg) return configured;
    if (
      settings?.defaultLanguage &&
      settings.defaultLanguage.toLowerCase() === lang &&
      (isPyImg || isNodeImg || isGoImg || configured.includes(':'))
    ) {
      return configured;
    }
  }

  if (lang === 'typescript' || lang === 'javascript') return 'node:20-alpine';
  if (lang === 'go') return 'golang:1.22-alpine';
  return 'python:3.11-slim';
}

export function buildRepoDockerfile(params: {
  baseImage: string;
  language: string;
  repoUrl: string;
  defaultBranch?: string;
  installExtraPackages?: string[];
}): string {
  const branch = params.defaultBranch?.trim() || 'main';
  const lang = params.language.trim().toLowerCase();
  const extraDeps = (params.installExtraPackages ?? []).join(' ').trim();

  if (lang === 'typescript' || lang === 'javascript') {
    return `FROM ${params.baseImage}
WORKDIR /app

RUN apk add --no-cache git bash || (apt-get update && apt-get install -y --no-install-recommends git bash && rm -rf /var/lib/apt/lists/*)

ARG REPO_URL=${params.repoUrl}
ARG REPO_BRANCH=${branch}
RUN git clone --depth 1 --branch "$REPO_BRANCH" "$REPO_URL" /app

RUN if [ -f package-lock.json ]; then npm ci; elif [ -f package.json ]; then npm install; fi
RUN npm install -D vitest

CMD ["npx", "vitest", "run"]`;
  }

  if (lang === 'go') {
    return `FROM ${params.baseImage}
WORKDIR /app

RUN apk add --no-cache git bash

ARG REPO_URL=${params.repoUrl}
ARG REPO_BRANCH=${branch}
RUN git clone --depth 1 --branch "$REPO_BRANCH" "$REPO_URL" /app

RUN if [ -f go.mod ]; then go mod download; fi

CMD ["go", "test", "-v", "./..."]`;
  }

  const extraInstall = extraDeps ? ` ${extraDeps}` : '';
  return `FROM ${params.baseImage}
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*

ARG REPO_URL=${params.repoUrl}
ARG REPO_BRANCH=${branch}
RUN git clone --depth 1 --branch "$REPO_BRANCH" "$REPO_URL" /app

RUN if [ -f requirements.txt ]; then pip install --no-cache-dir -r requirements.txt; fi && \\
    if [ -f pyproject.toml ]; then pip install --no-cache-dir -e . || true; fi && \\
    pip install --no-cache-dir pytest pytest-cov${extraInstall}

CMD ["pytest", "-v", "--tb=short"]`;
}

export function getLanguageTestConfig(language: string): {
  testFileName: string;
  testFileLanguage: string;
  runnerCommand: string;
  commentPrefix: string;
} {
  const lang = language.trim().toLowerCase();
  if (lang === 'typescript') {
    return {
      testFileName: 'test_outputs.test.ts',
      testFileLanguage: 'typescript',
      runnerCommand: 'npx vitest run tests/test_outputs.test.ts',
      commentPrefix: '//',
    };
  }
  if (lang === 'javascript') {
    return {
      testFileName: 'test_outputs.test.js',
      testFileLanguage: 'javascript',
      runnerCommand: 'npx vitest run tests/test_outputs.test.js',
      commentPrefix: '//',
    };
  }
  if (lang === 'go') {
    return {
      testFileName: 'outputs_test.go',
      testFileLanguage: 'go',
      runnerCommand: 'go test -v ./tests/...',
      commentPrefix: '//',
    };
  }
  return {
    testFileName: 'test_outputs.py',
    testFileLanguage: 'python',
    runnerCommand: 'pytest -v --tb=short tests/test_outputs.py',
    commentPrefix: '#',
  };
}

export function buildHarborSolveScript(
  language: string,
  verifyCommand?: string
): string {
  const { runnerCommand } = getLanguageTestConfig(language);
  const cmd = verifyCommand?.trim() || runnerCommand;
  return `#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="\${HARBOR_WORKDIR:-/app}"

mkdir -p "$TARGET_DIR"
while IFS= read -r -d '' src_file; do
  rel_path="\${src_file#"$SCRIPT_DIR"/}"
  [ "$rel_path" = "solve.sh" ] && continue
  mkdir -p "$TARGET_DIR/$(dirname "$rel_path")"
  cp -f "$src_file" "$TARGET_DIR/$rel_path"
done < <(find "$SCRIPT_DIR" -type f -print0)

cd "$TARGET_DIR"
${cmd}`;
}

export function buildHarborTestScript(language: string): string {
  const { runnerCommand } = getLanguageTestConfig(language);
  return `#!/usr/bin/env bash
set -uo pipefail

TARGET_DIR="\${HARBOR_WORKDIR:-/app}"
mkdir -p /logs/verifier
cd "$TARGET_DIR"

set +e
${runnerCommand}
TEST_EXIT_CODE=$?
set -e

if [ "$TEST_EXIT_CODE" -eq 0 ]; then
  echo "1" > /logs/verifier/reward.txt
else
  echo "0" > /logs/verifier/reward.txt
fi

exit "$TEST_EXIT_CODE"
`;
}

function escapeTomlString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, '\\n');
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
  requireNegativeCheck?: boolean;
}): string {
  const escapedTags = params.tags.map((t) => `"${escapeTomlString(t)}"`).join(', ');
  const requireNegative = params.requireNegativeCheck ?? true;
  return `version = "${escapeTomlString(params.harborVersion)}"

[task]
id = "${escapeTomlString(params.id)}"
name = "${escapeTomlString(params.title)}"
category = "${escapeTomlString(params.category)}"
difficulty = "${escapeTomlString(params.difficulty.toLowerCase())}"
repository = "${escapeTomlString(params.repositoryName)}"
language = "${escapeTomlString(params.language.toLowerCase())}"
author = "${escapeTomlString(params.author || 'PARAKH AI')}"

[agent]
max_timeout_sec = ${Math.max(1, Math.round(params.timeoutSec))}
allow_network = false

[environment]
build_timeout_sec = 300
cpus = ${Math.max(1, Math.round(params.cpuCount))}
memory_mb = ${Math.max(256, Math.round(params.memoryMb))}
storage_mb = 4096
docker_file = "environment/Dockerfile"

[verifier]
test_script = "tests/test.sh"
timeout_sec = 180
require_negative_check = ${requireNegative ? 'true' : 'false'}

[metadata]
tags = [${escapedTags}]
generated_by = "PARAKH AI"
`;
}

export type TomlPrimitive = string | number | boolean | TomlPrimitive[];
export type TomlDocument = Record<string, TomlPrimitive | Record<string, TomlPrimitive>>;

function stripTomlComment(line: string): string {
  let inDouble = false;
  let inSingle = false;
  let escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inDouble) {
      escaped = true;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '#' && !inDouble && !inSingle) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseTomlValue(raw: string): TomlPrimitive {
  const val = raw.trim();
  if (!val) throw new Error('Empty TOML value');

  if (val === 'true') return true;
  if (val === 'false') return false;

  if (val.startsWith('"')) {
    if (!val.endsWith('"') || val.length < 2) {
      throw new Error(`Unterminated string literal: ${val}`);
    }
    let out = '';
    let escaped = false;
    for (let i = 1; i < val.length - 1; i += 1) {
      const ch = val[i];
      if (escaped) {
        if (ch === 'n') out += '\n';
        else if (ch === 't') out += '\t';
        else if (ch === 'r') out += '\r';
        else if (ch === '"' || ch === '\\') out += ch;
        else throw new Error(`Invalid escape \\${ch} in TOML string`);
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        throw new Error(`Unescaped quote inside TOML string: ${val}`);
      } else {
        out += ch;
      }
    }
    if (escaped) throw new Error(`Trailing escape in TOML string: ${val}`);
    return out;
  }

  if (val.startsWith("'")) {
    if (!val.endsWith("'") || val.length < 2) {
      throw new Error(`Unterminated literal string: ${val}`);
    }
    const inner = val.slice(1, -1);
    if (inner.includes("'")) throw new Error(`Invalid quote inside literal string: ${val}`);
    return inner;
  }

  if (val.startsWith('[')) {
    if (!val.endsWith(']')) throw new Error(`Unterminated array: ${val}`);
    const inner = val.slice(1, -1).trim();
    if (!inner) return [];
    const items: string[] = [];
    let current = '';
    let inDouble = false;
    let inSingle = false;
    let escaped = false;
    let depth = 0;

    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if (escaped) {
        current += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\' && inDouble) {
        current += ch;
        escaped = true;
        continue;
      }
      if (ch === '"' && !inSingle) inDouble = !inDouble;
      else if (ch === "'" && !inDouble) inSingle = !inSingle;
      else if (!inDouble && !inSingle) {
        if (ch === '[') depth += 1;
        else if (ch === ']') depth -= 1;
        else if (ch === ',' && depth === 0) {
          if (current.trim()) items.push(current.trim());
          current = '';
          continue;
        }
      }
      current += ch;
    }
    if (inDouble || inSingle || depth !== 0) {
      throw new Error(`Malformed TOML array: ${val}`);
    }
    if (current.trim()) items.push(current.trim());
    return items.map((item) => parseTomlValue(item));
  }

  if (/^[+-]?\d+(\.\d+)?$/.test(val)) {
    const num = Number(val);
    if (!Number.isFinite(num)) throw new Error(`Invalid number: ${val}`);
    return num;
  }

  throw new Error(`Invalid TOML value: ${val}`);
}

export function parseToml(input: string): {
  valid: boolean;
  data: TomlDocument;
  errors: string[];
} {
  const data: TomlDocument = {};
  const errors: string[] = [];
  const lines = input.split(/\r?\n/);
  let currentSection: string | null = null;
  const seenSections = new Set<string>();

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const cleaned = stripTomlComment(lines[lineIdx]).trim();
    if (!cleaned) continue;

    if (cleaned.startsWith('[')) {
      if (!cleaned.endsWith(']')) {
        errors.push(`Line ${lineIdx + 1}: Unclosed section header`);
        continue;
      }
      const sectionName = cleaned.slice(1, -1).trim();
      if (!/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/.test(sectionName)) {
        errors.push(`Line ${lineIdx + 1}: Invalid section name "${sectionName}"`);
        continue;
      }
      if (seenSections.has(sectionName)) {
        errors.push(`Line ${lineIdx + 1}: Duplicate section [${sectionName}]`);
        continue;
      }
      seenSections.add(sectionName);
      currentSection = sectionName;
      data[currentSection] = {};
      continue;
    }

    const eqIndex = cleaned.indexOf('=');
    if (eqIndex <= 0) {
      errors.push(`Line ${lineIdx + 1}: Expected key = value pair`);
      continue;
    }

    const key = cleaned.slice(0, eqIndex).trim();
    const rawValue = cleaned.slice(eqIndex + 1).trim();
    if (!/^[A-Za-z0-9_-]+$/.test(key)) {
      errors.push(`Line ${lineIdx + 1}: Invalid key "${key}"`);
      continue;
    }

    try {
      const parsedValue = parseTomlValue(rawValue);
      if (currentSection) {
        const target = data[currentSection] as Record<string, TomlPrimitive>;
        if (Object.prototype.hasOwnProperty.call(target, key)) {
          errors.push(`Line ${lineIdx + 1}: Duplicate key "${key}" in [${currentSection}]`);
        } else {
          target[key] = parsedValue;
        }
      } else if (Object.prototype.hasOwnProperty.call(data, key)) {
        errors.push(`Line ${lineIdx + 1}: Duplicate top-level key "${key}"`);
      } else {
        data[key] = parsedValue;
      }
    } catch (err) {
      errors.push(
        `Line ${lineIdx + 1}: ${err instanceof Error ? err.message : 'Invalid value'}`
      );
    }
  }

  return { valid: errors.length === 0, data, errors };
}

export function validateHarborPackage(task: BenchmarkTask): HarborPackageValidation {
  const hasInstruction = task.instructionMd.trim().length >= 40;

  const solveScript = task.referenceSolution.solveScript.trim();
  const hasFiles = task.referenceSolution.files.length > 0;
  const solveAppliesFiles =
    solveScript.startsWith('#!') &&
    (solveScript.includes('TARGET_DIR') ||
      solveScript.includes('/app') ||
      solveScript.includes('cp ') ||
      solveScript.includes('patch ') ||
      solveScript.includes('git apply'));
  const hasSolution = hasFiles && solveAppliesFiles;

  const testCfg = getLanguageTestConfig(task.language);
  const testSh = buildHarborTestScript(task.language);
  const hasTests =
    task.tests.length > 0 &&
    testSh.includes('/logs/verifier/reward.txt') &&
    testSh.includes(testCfg.runnerCommand.split(' ')[0]);

  const dockerfile = task.environment.dockerfile;
  const hasDockerfileFromWorkdir =
    dockerfile.includes('FROM ') && dockerfile.includes('WORKDIR ');
  const hasRepoProvisioning =
    dockerfile.includes('git clone') || dockerfile.includes('COPY ');
  const hasDockerfile = hasDockerfileFromWorkdir && hasRepoProvisioning;

  const parsedToml = parseToml(task.configuration.taskToml);
  const taskTable = parsedToml.data['task'] as Record<string, TomlPrimitive> | undefined;
  const envTable = parsedToml.data['environment'] as Record<string, TomlPrimitive> | undefined;
  const verifierTable = parsedToml.data['verifier'] as Record<string, TomlPrimitive> | undefined;
  const agentTable = parsedToml.data['agent'] as Record<string, TomlPrimitive> | undefined;

  const hasRequiredSchema =
    parsedToml.valid &&
    typeof parsedToml.data['version'] === 'string' &&
    Boolean(taskTable) &&
    taskTable?.id === task.id &&
    typeof taskTable?.name === 'string' &&
    Boolean(String(taskTable.name).trim()) &&
    typeof taskTable?.language === 'string' &&
    Boolean(agentTable) &&
    typeof agentTable?.max_timeout_sec === 'number' &&
    agentTable.max_timeout_sec > 0 &&
    Boolean(envTable) &&
    envTable?.docker_file === 'environment/Dockerfile' &&
    typeof envTable?.cpus === 'number' &&
    envTable.cpus > 0 &&
    typeof envTable?.memory_mb === 'number' &&
    envTable.memory_mb > 0 &&
    Boolean(verifierTable) &&
    verifierTable?.test_script === 'tests/test.sh' &&
    typeof verifierTable?.timeout_sec === 'number' &&
    verifierTable.timeout_sec > 0;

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
      label: 'solution/solve.sh applies reference files to /app',
      passed: hasSolution,
      detail: hasSolution
        ? `${task.referenceSolution.files.length} reference file(s) staged & copied to target workdir`
        : !hasFiles
        ? 'Reference solution files are missing'
        : 'solve.sh must copy or patch reference files into the target working directory',
    },
    {
      id: 'tests',
      label: `tests/${testCfg.testFileName} & tests/test.sh with reward output`,
      passed: hasTests,
      detail: hasTests
        ? `${task.tests.length} test(s) via ${testCfg.runnerCommand} + /logs/verifier/reward.txt`
        : 'Missing test cases or language-matched test runner / verifier reward output',
    },
    {
      id: 'dockerfile',
      label: 'environment/Dockerfile repository provisioning',
      passed: hasDockerfile,
      detail: hasDockerfile
        ? `Base image ${task.environment.baseImage} with repository checkout & WORKDIR`
        : 'Dockerfile missing FROM, WORKDIR, or repository provisioning directive',
    },
    {
      id: 'toml',
      label: 'task.toml syntax & Harbor schema validation',
      passed: hasRequiredSchema,
      detail: hasRequiredSchema
        ? `Valid TOML v${String(parsedToml.data['version'])} ([task], [agent], [environment], [verifier])`
        : parsedToml.errors[0] ?? 'task.toml missing required Harbor tables, types, or matching task.id',
    },
  ];

  const isStructurallyValid = hasInstruction && hasSolution && hasTests && hasDockerfile;
  const isConfigValid = hasRequiredSchema;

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
      count: stageFailureMap.get('Negative Testing') ?? 0,
    },
    {
      pattern: 'Regression',
      count: stageFailureMap.get('Regression Validation') ?? 0,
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
