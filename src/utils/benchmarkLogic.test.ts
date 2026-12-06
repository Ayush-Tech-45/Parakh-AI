import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildHarborSolveScript,
  buildHarborTestScript,
  buildRepoDockerfile,
  computeAnalyticsData,
  computeOverviewMetrics,
  computeValidationOutcome,
  filterBenchmarks,
  filterByWorkspace,
  generateTaskId,
  generateTaskToml,
  parseToml,
  resolveBaseImage,
  validateHarborPackage,
} from './benchmarkLogic';
import { INITIAL_REPOSITORIES, INITIAL_SETTINGS, INITIAL_TASKS } from '../data/seedData';
import { createHarborZipArchive } from '../services/exportService';
import { synthesizeBenchmarks } from '../services/generatorService';
import { buildSimulatedValidationResult } from '../services/validationService';
import type {
  AppSettings,
  BenchmarkTask,
  RepositoryRecord,
  TaskStudioConfig,
  ValidationRun,
} from '../types/parakh';

function makeSampleTask(overrides: Partial<BenchmarkTask> = {}): BenchmarkTask {
  const id = overrides.id ?? 'prk-attendance-track-01';
  return {
    id,
    title: 'Attendance Tracking and Monthly Reports',
    slug: 'attendance-tracking-and-monthly-reports',
    repositoryId: 'repo-sms',
    repositoryName: 'parakh-demo/student-management-system',
    workspaceId: 'ws-core',
    language: 'Python',
    category: 'Feature Development',
    difficulty: 'Medium',
    strategy: 'Feature Gap Based',
    createdAt: '2026-12-06T08:00:00.000Z',
    generationDurationMs: 4200,
    validationStatus: 'pending',
    validationMode: 'not_executed',
    harborPrepared: true,
    harborRuntimeVerified: false,
    overview: {
      description: 'Add attendance tracking and monthly report generation.',
      problemStatement: 'Missing attendance API.',
      requirements: ['Mark daily attendance', 'Generate monthly summary'],
      acceptanceCriteria: ['GET /attendance/reports returns percentages'],
      scope: 'app/attendance/',
      expectedBehavior: 'Accurate monthly counts.',
    },
    instructionMd:
      '# Attendance Tracking\n\nImplement attendance endpoints and monthly CSV/JSON reporting for enrolled students.',
    referenceSolution: {
      entrypoint: 'app/routes/attendance.py',
      language: 'python',
      files: [{ path: 'app/routes/attendance.py', content: 'def record_attendance(): pass' }],
      solveScript: buildHarborSolveScript('Python', 'pytest -v tests/test_outputs.py'),
    },
    tests: [
      {
        id: 't-1',
        name: 'test_record_attendance_and_monthly_report',
        type: 'feature',
        description: 'Verifies monthly aggregation',
        code: 'def test_record_attendance_and_monthly_report(): assert True',
        expectedOutcome: '200 OK with aggregated attendance percentage',
      },
    ],
    environment: {
      dockerfile: buildRepoDockerfile({
        baseImage: 'python:3.11-slim',
        language: 'Python',
        repoUrl: 'https://github.com/parakh-demo/student-management-system',
        defaultBranch: 'main',
      }),
      baseImage: 'python:3.11-slim',
      pythonVersion: '3.11',
      envVars: [{ key: 'DATABASE_URL', value: 'sqlite:///./sms.db', description: 'DB path' }],
      dependencies: ['fastapi', 'pytest'],
      executionInstructions: 'pytest -v tests/',
    },
    configuration: {
      taskToml: generateTaskToml({
        id,
        title: 'Attendance Tracking and Monthly Reports',
        category: 'Feature Development',
        difficulty: 'Medium',
        repositoryName: 'parakh-demo/student-management-system',
        language: 'Python',
        timeoutSec: 600,
        memoryMb: 2048,
        cpuCount: 2,
        harborVersion: '1.0',
        author: 'PARAKH AI',
        tags: ['fastapi', 'attendance'],
      }),
      harborVersion: '1.0',
      author: 'PARAKH AI',
      timeoutSec: 600,
      memoryMb: 2048,
      cpuCount: 2,
      tags: ['fastapi', 'attendance'],
    },
    ...overrides,
  };
}

test('generateTaskId produces unique sequential IDs', () => {
  const first = generateTaskId('Attendance Tracking', []);
  assert.equal(first, 'prk-attendance-tracking-01');
  const second = generateTaskId('Attendance Tracking', [first]);
  assert.equal(second, 'prk-attendance-tracking-02');
});

test('filterByWorkspace isolates workspace items cleanly without cross-leakage', () => {
  const coreItems = filterByWorkspace(INITIAL_TASKS, 'ws-core');
  const secItems = filterByWorkspace(INITIAL_TASKS, 'ws-sec');
  const emptyItems = filterByWorkspace(INITIAL_TASKS, 'ws-eval');

  assert.ok(coreItems.length > 0);
  assert.ok(coreItems.every((t) => t.workspaceId === 'ws-core'));
  assert.equal(secItems.length, 1);
  assert.equal(secItems[0].id, 'prk-gateway-revoke-01');
  assert.equal(emptyItems.length, 0);
});

test('validateHarborPackage distinguishes structurally prepared vs runtime verified and validates strict TOML & scripts', () => {
  const task = makeSampleTask({ harborRuntimeVerified: false });
  const result = validateHarborPackage(task);
  assert.equal(result.isStructurallyValid, true);
  assert.equal(result.isConfigValid, true);
  assert.equal(result.harborCompatibility, 'Structurally Prepared');

  const brokenTask = makeSampleTask({
    instructionMd: 'too short',
  });
  const brokenResult = validateHarborPackage(brokenTask);
  assert.equal(brokenResult.isStructurallyValid, false);
  assert.equal(brokenResult.harborCompatibility, 'Incomplete');

  const invalidTomlTask = makeSampleTask({
    configuration: {
      ...makeSampleTask().configuration,
      taskToml: 'version = "1.0"\n[task]\nid = "unclosed\n',
    },
  });
  const tomlFail = validateHarborPackage(invalidTomlTask);
  assert.equal(tomlFail.isConfigValid, false);
  assert.equal(tomlFail.harborCompatibility, 'Incomplete');

  const missingApplySolveTask = makeSampleTask({
    referenceSolution: {
      ...makeSampleTask().referenceSolution,
      solveScript: '#!/usr/bin/env bash\npytest',
    },
  });
  const solveFail = validateHarborPackage(missingApplySolveTask);
  assert.equal(solveFail.isStructurallyValid, false);
  assert.equal(solveFail.checks.find((c) => c.id === 'solution')?.passed, false);
});

test('parseToml parses valid Harbor task.toml and rejects malformed TOML syntax', () => {
  const validToml = generateTaskToml({
    id: 'prk-quote-test-01',
    title: 'Handle "Quoted" Values \\ Safely',
    category: 'Security Enhancement',
    difficulty: 'Hard',
    repositoryName: 'acme/repo',
    language: 'TypeScript',
    timeoutSec: 900,
    memoryMb: 2048,
    cpuCount: 2,
    harborVersion: '1.1',
    author: 'Tester "One"',
    tags: ['ts', 'security'],
    requireNegativeCheck: false,
  });
  const parsed = parseToml(validToml);
  assert.equal(parsed.valid, true, `Unexpected TOML errors: ${parsed.errors.join('; ')}`);
  assert.equal(parsed.data['version'], '1.1');
  const taskSection = parsed.data['task'] as Record<string, unknown>;
  const verifierSection = parsed.data['verifier'] as Record<string, unknown>;
  assert.equal(taskSection.title ?? taskSection.name, 'Handle "Quoted" Values \\ Safely');
  assert.equal(taskSection.author, 'Tester "One"');
  assert.equal(verifierSection.require_negative_check, false);

  const malformed = parseToml('[task\nid = 123\nid = 456\nbad line without equals');
  assert.equal(malformed.valid, false);
  assert.ok(malformed.errors.length >= 2);
});

test('computeValidationOutcome never auto-passes and reflects stage execution results', () => {
  assert.equal(computeValidationOutcome([]), 'pending');
  assert.equal(
    computeValidationOutcome([
      {
        key: 'baseline',
        label: 'Baseline Validation',
        description: '',
        status: 'passed',
        durationMs: 100,
        passedCount: 4,
        failedCount: 0,
        details: 'ok',
      },
      {
        key: 'negative_testing',
        label: 'Negative Testing',
        description: '',
        status: 'failed',
        durationMs: 100,
        passedCount: 0,
        failedCount: 1,
        details: 'mutant passed unexpectedly',
      },
    ]),
    'failed'
  );
  assert.equal(
    computeValidationOutcome([
      {
        key: 'baseline',
        label: 'Baseline Validation',
        description: '',
        status: 'passed',
        durationMs: 100,
        passedCount: 4,
        failedCount: 0,
        details: 'ok',
      },
      {
        key: 'reproducibility',
        label: 'Reproducibility',
        description: '',
        status: 'passed',
        durationMs: 100,
        passedCount: 2,
        failedCount: 0,
        details: 'ok',
      },
    ]),
    'passed'
  );
});

test('filterBenchmarks filters by search, language, difficulty, and status', () => {
  const t1 = makeSampleTask({ id: 't1', language: 'Python', difficulty: 'Medium', validationStatus: 'passed' });
  const t2 = makeSampleTask({
    id: 't2',
    title: 'Rate Limiter Middleware',
    language: 'TypeScript',
    difficulty: 'Hard',
    validationStatus: 'failed',
  });
  const list = [t1, t2];

  assert.equal(filterBenchmarks(list, { search: 'rate', language: 'All', difficulty: 'All', repositoryId: 'All', status: 'All' }).length, 1);
  assert.equal(filterBenchmarks(list, { search: '', language: 'Python', difficulty: 'All', repositoryId: 'All', status: 'All' }).length, 1);
  assert.equal(filterBenchmarks(list, { search: '', language: 'All', difficulty: 'Hard', repositoryId: 'All', status: 'failed' })[0].id, 't2');
});

test('computeOverviewMetrics and computeAnalyticsData return 0 when no failures exist', () => {
  const repos = [{ id: 'r1' }, { id: 'r2' }] as RepositoryRecord[];
  const tasks = [
    makeSampleTask({ id: 't1', validationStatus: 'passed', generationDurationMs: 4000 }),
    makeSampleTask({ id: 't2', validationStatus: 'failed', generationDurationMs: 6000 }),
    makeSampleTask({ id: 't3', validationStatus: 'pending', generationDurationMs: 5000 }),
  ];
  const runs = [
    {
      id: 'run-1',
      overallStatus: 'passed',
      durationMs: 8000,
      stages: [
        {
          key: 'negative_testing',
          label: 'Negative Testing',
          description: '',
          status: 'passed',
          durationMs: 100,
          passedCount: 1,
          failedCount: 0,
          details: 'ok',
        },
        {
          key: 'regression',
          label: 'Regression Validation',
          description: '',
          status: 'passed',
          durationMs: 100,
          passedCount: 2,
          failedCount: 0,
          details: 'ok',
        },
      ],
    },
  ] as unknown as ValidationRun[];

  const overview = computeOverviewMetrics(repos, tasks, runs);
  assert.equal(overview.connectedRepositories, 2);
  assert.equal(overview.generatedTasks, 3);
  assert.equal(overview.validatedBenchmarks, 1);
  assert.equal(overview.validationSuccessRate, 50);
  assert.deepEqual(overview.validationBreakdown, { passed: 1, failed: 1, pending: 1 });

  const analytics = computeAnalyticsData(tasks, runs);
  assert.equal(analytics.avgGenerationSec, 5);
  assert.equal(analytics.avgExecutionSec, 8);

  const negativeLeak = analytics.failurePatterns.find((p) => p.pattern === 'Negative Leak');
  const regression = analytics.failurePatterns.find((p) => p.pattern === 'Regression');
  const repro = analytics.failurePatterns.find((p) => p.pattern === 'Reproducibility');
  const baseline = analytics.failurePatterns.find((p) => p.pattern === 'Baseline Flake');
  assert.equal(negativeLeak?.count, 0);
  assert.equal(regression?.count, 0);
  assert.equal(repro?.count, 0);
  assert.equal(baseline?.count, 0);

  const emptyAnalytics = computeAnalyticsData([], []);
  assert.deepEqual(
    emptyAnalytics.failurePatterns.map((p) => p.count),
    [0, 0, 0, 0]
  );
});

test('settings propagate to synthesized tasks, Dockerfiles, task.toml, and validation runs', () => {
  const customSettings: AppSettings = {
    ...INITIAL_SETTINGS,
    defaultLanguage: 'Python',
    defaultBaseImage: 'python:3.12-bookworm',
    defaultTimeoutSec: 1200,
    harborSpecVersion: '1.2',
    requireNegativeTesting: false,
    strictReproducibilityRuns: 4,
    profileName: 'Dr. Kavita Rao',
  };

  assert.equal(
    resolveBaseImage('Python', customSettings, true),
    'python:3.12-bookworm'
  );

  const pythonRepo = INITIAL_REPOSITORIES.find((r) => r.language === 'Python')!;
  const studioConfig: TaskStudioConfig = {
    repositoryId: pythonRepo.id,
    category: 'Feature Development',
    difficulty: 'Hard',
    count: 1,
    strategy: 'Repository-Aware',
    customInstructions: '',
    options: {
      duplicatePrevention: true,
      generateReferenceImplementation: true,
      generateFeatureTests: true,
      generateRegressionTests: true,
      includeEdgeCases: true,
      enableNegativeTesting: false,
      prepareDockerEnvironment: true,
      enableHarborPackaging: true,
    },
  };

  const created = synthesizeBenchmarks(pythonRepo, studioConfig, INITIAL_TASKS, customSettings);
  assert.equal(created.length, 1);
  const task = created[0];
  assert.equal(task.environment.baseImage, 'python:3.12-bookworm');
  assert.ok(task.environment.dockerfile.includes('FROM python:3.12-bookworm'));
  assert.equal(task.configuration.timeoutSec, 1200);
  assert.equal(task.configuration.author, 'Dr. Kavita Rao');
  assert.equal(task.configuration.harborVersion, '1.2');
  assert.ok(task.configuration.taskToml.includes('max_timeout_sec = 1200'));
  assert.ok(task.configuration.taskToml.includes('author = "Dr. Kavita Rao"'));
  assert.ok(task.configuration.taskToml.includes('require_negative_check = false'));

  // With requireNegativeTesting = false, missing negative tests should not fail validation
  const validationRun = buildSimulatedValidationResult(task, false, customSettings);
  assert.equal(validationRun.workspaceId, task.workspaceId);
  assert.equal(validationRun.overallStatus, 'passed');
  const reproStage = validationRun.stages.find((s) => s.key === 'reproducibility');
  assert.equal(reproStage?.passedCount, 4);
  assert.ok(reproStage?.details.includes('4/4 isolated container simulations'));

  // With requireNegativeTesting = true, missing negative tests must fail negative_testing stage
  const strictRun = buildSimulatedValidationResult(task, false, {
    requireNegativeTesting: true,
    strictReproducibilityRuns: 3,
  });
  assert.equal(strictRun.overallStatus, 'failed');
  assert.equal(strictRun.stages.find((s) => s.key === 'negative_testing')?.status, 'failed');
});

test('createHarborZipArchive builds valid language-specific Harbor ZIP packages', async () => {
  const pythonTask = INITIAL_TASKS.find((t) => t.id === 'prk-flask-etag-01')!;
  const tsTask = INITIAL_TASKS.find((t) => t.id === 'prk-gateway-revoke-01')!;

  const pyArchive = await createHarborZipArchive(pythonTask);
  const pyBuf = await pyArchive.zip.generateAsync({ type: 'nodebuffer' });
  const pyLoaded = await JSZip.loadAsync(pyBuf);

  assert.ok(pyLoaded.file(`${pythonTask.id}/instruction.md`));
  assert.ok(pyLoaded.file(`${pythonTask.id}/solution/solve.sh`));
  assert.ok(pyLoaded.file(`${pythonTask.id}/solution/${pythonTask.referenceSolution.files[0].path}`));
  assert.ok(pyLoaded.file(`${pythonTask.id}/tests/test_outputs.py`));
  assert.ok(pyLoaded.file(`${pythonTask.id}/tests/test.sh`));
  assert.ok(pyLoaded.file(`${pythonTask.id}/environment/Dockerfile`));
  assert.ok(pyLoaded.file(`${pythonTask.id}/task.toml`));

  const pyTestSh = await pyLoaded.file(`${pythonTask.id}/tests/test.sh`)!.async('string');
  assert.ok(pyTestSh.includes('pytest'));
  assert.ok(pyTestSh.includes('/logs/verifier/reward.txt'));

  const pySolveSh = await pyLoaded.file(`${pythonTask.id}/solution/solve.sh`)!.async('string');
  assert.ok(pySolveSh.includes('TARGET_DIR="${HARBOR_WORKDIR:-/app}"'));
  assert.ok(pySolveSh.includes('cp -f'));

  const pyDockerfile = await pyLoaded.file(`${pythonTask.id}/environment/Dockerfile`)!.async('string');
  assert.ok(pyDockerfile.includes('git clone'));
  assert.ok(pyDockerfile.includes('WORKDIR /app'));

  const pyToml = await pyLoaded.file(`${pythonTask.id}/task.toml`)!.async('string');
  assert.equal(parseToml(pyToml).valid, true);

  // TypeScript Harbor package verification
  const tsArchive = await createHarborZipArchive(tsTask);
  const tsBuf = await tsArchive.zip.generateAsync({ type: 'nodebuffer' });
  const tsLoaded = await JSZip.loadAsync(tsBuf);

  assert.ok(tsLoaded.file(`${tsTask.id}/tests/test_outputs.test.ts`));
  assert.equal(tsLoaded.file(`${tsTask.id}/tests/test_outputs.py`), null);
  const tsTestSh = await tsLoaded.file(`${tsTask.id}/tests/test.sh`)!.async('string');
  assert.ok(tsTestSh.includes('npx vitest run tests/test_outputs.test.ts'));
  assert.ok(tsTestSh.includes('/logs/verifier/reward.txt'));

  // Direct helper check for Go
  const goTestSh = buildHarborTestScript('Go');
  assert.ok(goTestSh.includes('go test -v ./tests/...'));
  assert.ok(goTestSh.includes('/logs/verifier/reward.txt'));
});
