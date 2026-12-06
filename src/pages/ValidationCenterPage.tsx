import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  PackageCheck,
  Play,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { formatDuration, formatShortDate } from '../components/StatusText';
import { buildInitialValidationStages } from '../services/validationService';
import type { ValidationStageResult } from '../types/parakh';

export function ValidationCenterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tasks, validationRuns, settings, runTaskValidation } = useParakh();

  const initialTaskId = searchParams.get('taskId') ?? tasks[0]?.id ?? '';
  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId);
  const [simulateMutantFailure, setSimulateMutantFailure] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [liveStages, setLiveStages] = useState<ValidationStageResult[] | null>(null);
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const validationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (validationTimerRef.current) {
        clearInterval(validationTimerRef.current);
        validationTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const paramId = searchParams.get('taskId');
    if (paramId && tasks.some((t) => t.id === paramId)) {
      setSelectedTaskId(paramId);
    } else if (tasks.length === 0) {
      setSelectedTaskId('');
      setLiveStages(null);
      setLiveLogs([]);
    } else if (!tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0].id);
      setLiveStages(null);
      setLiveLogs([]);
    }
  }, [searchParams, tasks, selectedTaskId]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? tasks[0];
  const latestRunForTask = validationRuns.find((r) => r.taskId === selectedTask?.id);

  const displayedStages = liveStages ?? latestRunForTask?.stages ?? buildInitialValidationStages();
  const displayedLogs =
    liveLogs.length > 0
      ? liveLogs
      : latestRunForTask?.logs ?? [
          `[READY] Select a benchmark task and click "Run Validation (Simulated)" to execute all 6 validation gates.`,
        ];

  const handleRunValidation = () => {
    if (!selectedTask || isRunning) return;
    if (validationTimerRef.current) {
      clearInterval(validationTimerRef.current);
    }
    setIsRunning(true);
    const stages = buildInitialValidationStages();
    setLiveStages(stages.map((s, idx) => (idx === 0 ? { ...s, status: 'running' } : s)));
    setLiveLogs([
      `[SIMULATED EXECUTION ENGINE] Initializing isolated validation for ${selectedTask.id}...`,
      `[1/6] Running Baseline Validation on ${selectedTask.repositoryName}...`,
    ]);

    const targetTaskId = selectedTask.id;
    let idx = 0;
    validationTimerRef.current = setInterval(() => {
      idx += 1;
      if (idx < stages.length) {
        setLiveStages((prev) =>
          (prev ?? stages).map((s, sIdx) => {
            if (sIdx < idx) return { ...s, status: 'passed', durationMs: 900 + sIdx * 180 };
            if (sIdx === idx) return { ...s, status: 'running' };
            return s;
          })
        );
        setLiveLogs((prev) => [
          ...prev,
          `[${idx + 1}/6] Executing ${stages[idx].label}...`,
        ]);
      } else {
        if (validationTimerRef.current) {
          clearInterval(validationTimerRef.current);
          validationTimerRef.current = null;
        }
        const finalRun = runTaskValidation(targetTaskId, simulateMutantFailure);
        setLiveStages(null);
        if (finalRun) {
          setLiveLogs(finalRun.logs);
        }
        setIsRunning(false);
      }
    }, 380);
  };

  const overallStatus = isRunning
    ? 'running'
    : latestRunForTask?.overallStatus ?? 'pending';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
            Validation Center
          </h1>
          <p className="text-xs text-[#737B87] mt-1">
            Six-gate verification pipeline confirming baseline integrity, reference solution correctness, regression safety, negative mutant rejection, and reproducibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {selectedTask && (
            <button
              type="button"
              onClick={() => navigate(`/export/${selectedTask.id}`)}
              className="px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#17202A] bg-white border border-[#E7EAF0] hover:bg-[#F7F8FA] rounded-md whitespace-nowrap"
            >
              <PackageCheck className="w-3.5 h-3.5 text-[#3156D8]" />
              <span>Harbor Export</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRunValidation}
            disabled={isRunning || !selectedTask}
            className="px-4 py-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
          >
            {isRunning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{isRunning ? 'Executing Validation...' : 'Run Validation (Simulated)'}</span>
          </button>
        </div>
      </div>

      {/* Honest Simulation Notice */}
      <div className="bg-[#EEF2FD]/70 border border-[#3156D8]/20 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#17202A]">
          <AlertTriangle className="w-4 h-4 text-[#D99A36] shrink-0" />
          <span>
            <strong className="font-semibold">Simulated Execution Engine:</strong> Validation executes deterministic browser-side suite simulation because no local Docker/Harbor daemon is attached. Policy: {settings.strictReproducibilityRuns} repro run(s) · Negative gate {settings.requireNegativeTesting ? 'Required' : 'Optional'}.
          </span>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-[#4B5563] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={simulateMutantFailure}
            onChange={(e) => setSimulateMutantFailure(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-[#CBD5E1]"
          />
          <span>Simulate negative-test failure</span>
        </label>
      </div>

      {/* Task Selector + Summary Metrics */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5">
            <label
              htmlFor="validation-task-select"
              className="block text-xs font-semibold text-[#17202A] mb-1.5"
            >
              Target Benchmark Task
            </label>
            <select
              id="validation-task-select"
              value={selectedTask?.id ?? ''}
              disabled={tasks.length === 0}
              onChange={(e) => {
                setSelectedTaskId(e.target.value);
                setLiveStages(null);
                setLiveLogs([]);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] focus:outline-none focus:border-[#3156D8]"
            >
              {tasks.length === 0 ? (
                <option value="">No tasks in active workspace</option>
              ) : (
                tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.title} ({t.validationStatus})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-2.5 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[11px] text-[#737B87]">Status</div>
              <div className="text-xs font-bold mt-0.5 capitalize text-[#17202A]">
                {overallStatus === 'passed' ? (
                  <span className="text-[#15956B]">Passed (Sim)</span>
                ) : overallStatus === 'failed' ? (
                  <span className="text-[#D9534F]">Failed (Sim)</span>
                ) : overallStatus === 'running' ? (
                  <span className="text-[#3156D8]">Running</span>
                ) : (
                  <span className="text-[#D99A36]">Not Executed</span>
                )}
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[11px] text-[#737B87]">Passed Tests</div>
              <div className="text-sm font-bold font-mono text-[#15956B] tabular-nums mt-0.5">
                {latestRunForTask?.passedTests ?? 0}
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[11px] text-[#737B87]">Failed Tests</div>
              <div className="text-sm font-bold font-mono text-[#D9534F] tabular-nums mt-0.5">
                {latestRunForTask?.failedTests ?? 0}
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[11px] text-[#737B87]">Pending</div>
              <div className="text-sm font-bold font-mono text-[#D99A36] tabular-nums mt-0.5">
                {latestRunForTask ? latestRunForTask.pendingTests : selectedTask?.tests.length ?? 0}
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[11px] text-[#737B87]">Duration</div>
              <div className="text-sm font-bold font-mono text-[#17202A] tabular-nums mt-0.5">
                {formatDuration(latestRunForTask?.durationMs ?? 0)}
              </div>
            </div>
          </div>
        </div>

        {/* 6-Stage Validation Pipeline */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737B87] mb-3">
            6-Stage Validation Pipeline
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {displayedStages.map((stage, idx) => (
              <div
                key={stage.key}
                className="p-3.5 rounded-md border border-[#E7EAF0] bg-[#F7F8FA]/50 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#737B87] tabular-nums">
                      Gate 0{idx + 1}
                    </span>
                    {stage.status === 'passed' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15956B]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Passed
                      </span>
                    ) : stage.status === 'failed' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D9534F]">
                        <XCircle className="w-3.5 h-3.5" />
                        Failed
                      </span>
                    ) : stage.status === 'running' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3156D8]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Running
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#737B87]">
                        <Clock className="w-3.5 h-3.5" />
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#17202A] mt-1">{stage.label}</div>
                  <div className="text-xs text-[#4B5563] mt-1">{stage.details}</div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#E7EAF0] flex items-center justify-between text-[11px] font-mono text-[#737B87] tabular-nums">
                  <span>{stage.passedCount} passed · {stage.failedCount} failed</span>
                  <span>{formatDuration(stage.durationMs)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Terminal Logs + Individual Test Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Terminal Execution Panel */}
        <section className="bg-[#17202A] border border-[#2D3A4F] rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-[#1E293B] border-b border-[#2D3A4F] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-white">
              <Terminal className="w-3.5 h-3.5 text-[#5877E8]" />
              <span>Execution Logs (Simulated)</span>
            </div>
            <span className="text-[11px] font-mono text-[#94A3B8]">
              {latestRunForTask?.environmentLabel ?? 'Isolated Sandbox'}
            </span>
          </div>
          <pre className="p-4 text-xs font-mono text-[#E2E8F0] leading-relaxed overflow-auto max-h-80 flex-1">
            {displayedLogs.join('\n')}
          </pre>
        </section>

        {/* Individual Test Case Results */}
        <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E7EAF0]">
            <h2 className="text-sm font-semibold text-[#17202A]">Test Case Results</h2>
            <p className="text-xs text-[#737B87]">
              Feature, regression, edge-case, and negative assertion breakdown
            </p>
          </div>
          <div className="divide-y divide-[#E7EAF0] max-h-80 overflow-y-auto">
            {latestRunForTask ? (
              latestRunForTask.testResults.map((res) => (
                <div key={res.testId} className="px-5 py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-semibold text-[#17202A] truncate">
                      {res.name}
                    </div>
                    <div className="text-[11px] text-[#737B87] mt-0.5">
                      {res.type.replace('_', ' ')} · {res.message}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-semibold ${
                        res.status === 'passed' ? 'text-[#15956B]' : 'text-[#D9534F]'
                      }`}
                    >
                      {res.status === 'passed' ? 'Passed' : 'Failed'}
                    </div>
                    <div className="text-[11px] font-mono text-[#737B87] tabular-nums">
                      {res.durationMs}ms
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-xs text-[#737B87]">
                No validation run recorded for this task yet. Click &ldquo;Run Validation (Simulated)&rdquo; to evaluate its tests.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Validation History */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E7EAF0]">
          <h2 className="text-sm font-semibold text-[#17202A]">Validation History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8FA] text-[#737B87] border-b border-[#E7EAF0]">
              <tr>
                <th className="py-2.5 px-5 font-semibold">Run ID</th>
                <th className="py-2.5 px-4 font-semibold">Benchmark</th>
                <th className="py-2.5 px-4 font-semibold">Date</th>
                <th className="py-2.5 px-4 font-semibold">Checks</th>
                <th className="py-2.5 px-4 font-semibold">Duration</th>
                <th className="py-2.5 px-5 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAF0]">
              {validationRuns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-5 text-center text-xs text-[#737B87]">
                    No validation runs recorded in this workspace yet.
                  </td>
                </tr>
              ) : (
                validationRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-[#F7F8FA]">
                    <td className="py-2.5 px-5 font-mono text-[#4B5563]">{run.id}</td>
                    <td className="py-2.5 px-4 font-semibold text-[#17202A]">{run.taskTitle}</td>
                    <td className="py-2.5 px-4 text-[#737B87] tabular-nums">
                      {formatShortDate(run.startedAt)}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">
                      {run.passedTests} passed / {run.failedTests} failed
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">
                      {formatDuration(run.durationMs)}
                    </td>
                    <td className="py-2.5 px-5">
                      <span
                        className={`font-semibold ${
                          run.overallStatus === 'passed' ? 'text-[#15956B]' : 'text-[#D9534F]'
                        }`}
                      >
                        {run.overallStatus === 'passed' ? 'Passed (Simulated)' : 'Failed (Simulated)'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
