import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalyticsData,
  computeOverviewMetrics,
  computeValidationOutcome,
  filterBenchmarks,
  generateTaskId,
  generateTaskToml,
  validateHarborPackage,
} from './benchmarkLogic';
import type { BenchmarkTask, RepositoryRecord, ValidationRun } from '../types/parakh';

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
      solveScript: '#!/usr/bin/env bash\npytest',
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
      dockerfile: 'FROM python:3.11-slim\nWORKDIR /app\nCOPY . .\nRUN pip install -r requirements.txt',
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

test('validateHarborPackage distinguishes structurally prepared vs runtime verified', () => {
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

test('computeOverviewMetrics and computeAnalyticsData compute accurate validation rates', () => {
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
      stages: [],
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
});
