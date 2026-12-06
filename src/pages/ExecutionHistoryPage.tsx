import { useEffect, useState } from 'react';
import { Terminal } from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { formatDuration, formatShortDate } from '../components/StatusText';

export function ExecutionHistoryPage() {
  const { validationRuns } = useParakh();
  const [selectedRunId, setSelectedRunId] = useState<string>(validationRuns[0]?.id ?? '');

  useEffect(() => {
    if (validationRuns.length === 0) {
      setSelectedRunId('');
    } else if (!validationRuns.some((r) => r.id === selectedRunId)) {
      setSelectedRunId(validationRuns[0].id);
    }
  }, [validationRuns, selectedRunId]);

  const selectedRun =
    validationRuns.find((r) => r.id === selectedRunId) ?? validationRuns[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
          Execution History
        </h1>
        <p className="text-xs text-[#737B87] mt-1">
          Audit validation execution records, container environments, durations, and diagnostic terminal logs.
        </p>
      </div>

      <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
        {validationRuns.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#737B87]">
            No validation execution runs recorded in this workspace yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#E7EAF0] text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                  <th className="py-3 px-4">Execution ID</th>
                  <th className="py-3 px-4">Benchmark Name</th>
                  <th className="py-3 px-4">Execution Environment</th>
                  <th className="py-3 px-4">Start Time</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4">Error Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAF0]">
                {validationRuns.map((run) => {
                  const active = run.id === selectedRun?.id;
                  return (
                    <tr
                      key={run.id}
                      onClick={() => setSelectedRunId(run.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#EEF2FD]/60' : 'hover:bg-[#F7F8FA]'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-[#3156D8] font-medium whitespace-nowrap">
                        {run.id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#17202A]">
                        {run.taskTitle}
                      </td>
                      <td className="py-3 px-4 text-[#4B5563] whitespace-nowrap">
                        {run.environmentLabel}
                      </td>
                      <td className="py-3 px-4 text-[#737B87] tabular-nums whitespace-nowrap">
                        {formatShortDate(run.startedAt)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {formatDuration(run.durationMs)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            run.overallStatus === 'passed' ? 'text-[#15956B]' : 'text-[#D9534F]'
                          }`}
                        >
                          {run.overallStatus === 'passed' ? 'Passed (Simulated)' : 'Failed (Simulated)'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#737B87] max-w-xs truncate">
                        {run.errorSummary ?? 'None'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRun && (
        <section className="bg-[#17202A] border border-[#2D3A4F] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-[#1E293B] border-b border-[#2D3A4F] flex items-center justify-between text-xs font-mono text-white">
            <span className="inline-flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-[#5877E8]" />
              Logs for {selectedRun.id} ({selectedRun.taskTitle})
            </span>
            <span className="text-[#94A3B8]">{selectedRun.environmentLabel}</span>
          </div>
          <pre className="p-4 text-xs font-mono text-[#E2E8F0] leading-relaxed overflow-auto max-h-80">
            {selectedRun.logs.join('\n')}
          </pre>
        </section>
      )}
    </div>
  );
}
