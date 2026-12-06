import type {
  BenchmarkTask,
  ValidationRun,
  ValidationStageResult,
  ValidationTestItemResult,
} from '../types/parakh';
import { computeValidationOutcome } from '../utils/benchmarkLogic';

export function buildInitialValidationStages(): ValidationStageResult[] {
  return [
    {
      key: 'baseline',
      label: 'Baseline Validation',
      description: 'Verify original repository passes its existing tests.',
      status: 'pending',
      durationMs: 0,
      passedCount: 0,
      failedCount: 0,
      details: 'Waiting to run baseline repository test suite...',
    },
    {
      key: 'reference_solution',
      label: 'Reference Solution Validation',
      description: 'Verify reference implementation applies cleanly and passes.',
      status: 'pending',
      durationMs: 0,
      passedCount: 0,
      failedCount: 0,
      details: 'Waiting for reference patch verification...',
    },
    {
      key: 'feature_tests',
      label: 'Feature Test Validation',
      description: 'Verify new feature satisfies all task requirements.',
      status: 'pending',
      durationMs: 0,
      passedCount: 0,
      failedCount: 0,
      details: 'Waiting to execute feature test suite...',
    },
    {
      key: 'regression',
      label: 'Regression Validation',
      description: 'Ensure existing functionality is not broken.',
      status: 'pending',
      durationMs: 0,
      passedCount: 0,
      failedCount: 0,
      details: 'Waiting for regression test execution...',
    },
    {
      key: 'negative_testing',
      label: 'Negative Testing',
      description: 'Verify intentionally incorrect implementations fail relevant tests.',
      status: 'pending',
      durationMs: 0,
      passedCount: 0,
      failedCount: 0,
      details: 'Waiting for mutant/negative check...',
    },
    {
      key: 'reproducibility',
      label: 'Reproducibility',
      description: 'Verify consistent execution in an isolated environment.',
      status: 'pending',
      durationMs: 0,
      passedCount: 0,
      failedCount: 0,
      details: 'Waiting for repeated isolated run check...',
    },
  ];
}

export function buildSimulatedValidationResult(
  task: BenchmarkTask,
  simulateFailure = false
): ValidationRun {
  const runId = `run-${Date.now().toString(36)}`;
  const hasSolution = task.referenceSolution.files.length > 0;
  const hasNegativeTests = task.tests.some((t) => t.type === 'negative');
  const featureTests = task.tests.filter((t) => t.type === 'feature' || t.type === 'edge_case');
  const regressionTests = task.tests.filter((t) => t.type === 'regression');
  const negativeTests = task.tests.filter((t) => t.type === 'negative');

  const negativeFailed = simulateFailure || !hasNegativeTests;
  const solutionFailed = !hasSolution;

  const stages: ValidationStageResult[] = [
    {
      key: 'baseline',
      label: 'Baseline Validation',
      description: 'Verify original repository passes its existing tests.',
      status: 'passed',
      durationMs: 1420,
      passedCount: 24,
      failedCount: 0,
      details: `24/24 existing tests in ${task.repositoryName} passed before patch application.`,
    },
    {
      key: 'reference_solution',
      label: 'Reference Solution Validation',
      description: 'Verify reference implementation applies cleanly and passes.',
      status: solutionFailed ? 'failed' : 'passed',
      durationMs: 910,
      passedCount: solutionFailed ? 0 : task.referenceSolution.files.length,
      failedCount: solutionFailed ? 1 : 0,
      details: solutionFailed
        ? 'Missing reference solution files in solution/ directory.'
        : `Applied ${task.referenceSolution.files.length} file(s) (${task.referenceSolution.entrypoint}) cleanly.`,
    },
    {
      key: 'feature_tests',
      label: 'Feature Test Validation',
      description: 'Verify new feature satisfies all task requirements.',
      status: solutionFailed ? 'failed' : 'passed',
      durationMs: 1640,
      passedCount: solutionFailed ? 0 : Math.max(featureTests.length, 1),
      failedCount: solutionFailed ? 1 : 0,
      details: solutionFailed
        ? 'Cannot validate feature tests without reference implementation.'
        : `${Math.max(featureTests.length, 1)} feature & edge-case test(s) passed with exit code 0.`,
    },
    {
      key: 'regression',
      label: 'Regression Validation',
      description: 'Ensure existing functionality is not broken.',
      status: 'passed',
      durationMs: 1380,
      passedCount: Math.max(regressionTests.length, 1) + 24,
      failedCount: 0,
      details: 'All pre-existing endpoints and regression assertions passed.',
    },
    {
      key: 'negative_testing',
      label: 'Negative Testing',
      description: 'Verify intentionally incorrect implementations fail relevant tests.',
      status: negativeFailed ? 'failed' : 'passed',
      durationMs: 1190,
      passedCount: negativeFailed ? 0 : negativeTests.length,
      failedCount: negativeFailed ? 1 : 0,
      details: !hasNegativeTests
        ? 'No negative tests defined to reject faulty implementations.'
        : simulateFailure
        ? 'Simulated mutant fault was not rejected by test assertion (mutant survived).'
        : `Injected faulty mutant failed ${negativeTests[0].name} as required.`,
    },
    {
      key: 'reproducibility',
      label: 'Reproducibility',
      description: 'Verify consistent execution in an isolated environment.',
      status: solutionFailed || negativeFailed ? 'pending' : 'passed',
      durationMs: solutionFailed || negativeFailed ? 0 : 880,
      passedCount: solutionFailed || negativeFailed ? 0 : 2,
      failedCount: 0,
      details:
        solutionFailed || negativeFailed
          ? 'Skipped because an earlier validation stage failed.'
          : '2/2 isolated container simulations produced identical test digests.',
    },
  ];

  const testResults: ValidationTestItemResult[] = task.tests.map((t, index) => {
    const isFailed =
      (solutionFailed && t.type === 'feature') ||
      (negativeFailed && t.type === 'negative');
    return {
      testId: t.id,
      name: t.name,
      type: t.type,
      status: isFailed ? 'failed' : 'passed',
      durationMs: 145 + index * 42,
      message: isFailed
        ? 'AssertionError: simulated mutant or missing implementation check failed'
        : t.expectedOutcome,
    };
  });

  const outcome = computeValidationOutcome(stages);
  const overallStatus = outcome === 'passed' ? 'passed' : 'failed';
  const passedCount = testResults.filter((t) => t.status === 'passed').length + 24;
  const failedCount = testResults.filter((t) => t.status === 'failed').length;
  const totalDuration = stages.reduce((acc, s) => acc + s.durationMs, 0);

  const logs: string[] = [
    `[SIMULATED EXECUTION ENGINE] Task ${task.id} · ${task.title}`,
    `[ENV] Image: ${task.environment.baseImage} | Network: disabled | Runner: ${task.language} (Simulated)`,
    `------------------------------------------------------------------------`,
    `[Stage 1/6] Baseline Validation: pytest tests/ -> 24 passed in 1.42s`,
    `[Stage 2/6] Reference Solution: ${stages[1].details}`,
    `[Stage 3/6] Feature Validation: ${stages[2].details}`,
    ...testResults
      .filter((t) => t.type === 'feature' || t.type === 'edge_case')
      .map((t) => `   ${t.status === 'passed' ? 'PASSED' : 'FAILED'} tests/test_outputs.py::${t.name} (${t.durationMs}ms)`),
    `[Stage 4/6] Regression Validation: ${stages[3].details}`,
    `[Stage 5/6] Negative Testing: ${stages[4].details}`,
    `[Stage 6/6] Reproducibility: ${stages[5].details}`,
    `------------------------------------------------------------------------`,
    `[RESULT] Overall Status: ${overallStatus.toUpperCase()} (Simulated) · ${passedCount} passed, ${failedCount} failed in ${(totalDuration / 1000).toFixed(2)}s`,
  ];

  return {
    id: runId,
    taskId: task.id,
    taskTitle: task.title,
    repositoryName: task.repositoryName,
    startedAt: new Date().toISOString(),
    durationMs: totalDuration,
    environmentLabel: `Simulated ${task.environment.baseImage} Container`,
    isSimulated: true,
    overallStatus,
    passedTests: passedCount,
    failedTests: failedCount,
    pendingTests: 0,
    errorSummary:
      overallStatus === 'failed'
        ? stages.find((s) => s.status === 'failed')?.details ?? 'Validation failed'
        : null,
    stages,
    testResults,
    logs,
  };
}
