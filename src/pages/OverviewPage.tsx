import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderGit2,
  GitBranch,
  Layers,
  PackageCheck,
  Plus,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useParakh } from '../context/ParakhContext';
import { formatShortDate } from '../components/StatusText';
import { computeOverviewMetrics } from '../utils/benchmarkLogic';

export function OverviewPage() {
  const navigate = useNavigate();
  const { repositories, tasks, validationRuns, activities, exports } = useParakh();

  const metrics = computeOverviewMetrics(repositories, tasks, validationRuns);

  const pipelineStages = [
    {
      label: 'Repository Analysis',
      count: `${repositories.filter((r) => r.status === 'Analyzed').length} analyzed`,
      active: repositories.some((r) => r.status === 'Analyzed'),
      to: '/repositories',
    },
    {
      label: 'Feature Discovery',
      count: `${repositories.reduce((acc, r) => acc + r.featureOpportunities.length, 0)} gaps`,
      active: repositories.some((r) => r.featureOpportunities.length > 0),
      to: '/repositories',
    },
    {
      label: 'Task Generation',
      count: `${tasks.length} tasks`,
      active: tasks.length > 0,
      to: '/studio',
    },
    {
      label: 'Test Generation',
      count: `${tasks.reduce((acc, t) => acc + t.tests.length, 0)} tests`,
      active: tasks.some((t) => t.tests.length > 0),
      to: '/tasks',
    },
    {
      label: 'Validation',
      count: `${validationRuns.length} runs`,
      active: validationRuns.length > 0,
      to: '/validation',
    },
    {
      label: 'Harbor Packaging',
      count: `${exports.length} exported`,
      active: tasks.some((t) => t.harborPrepared),
      to: '/export',
    },
  ];

  const validationChartData = [
    { name: 'Passed', count: metrics.validationBreakdown.passed, fill: '#15956B' },
    { name: 'Failed', count: metrics.validationBreakdown.failed, fill: '#D9534F' },
    { name: 'Pending', count: metrics.validationBreakdown.pending, fill: '#D99A36' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17202A] text-balance">
            Welcome to PARAKH AI
          </h1>
          <p className="text-sm text-[#737B87] mt-1">
            Your intelligent workspace for creating and validating AI coding benchmarks.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/repositories"
            className="px-3.5 py-2 text-xs font-medium text-[#17202A] bg-white border border-[#E7EAF0] rounded-md hover:bg-[#F7F8FA] transition-colors whitespace-nowrap"
          >
            Explore Repositories
          </Link>
          <button
            type="button"
            onClick={() => navigate('/studio')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Benchmark</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Workspace Key Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#737B87]">
            <span>Connected Repositories</span>
            <FolderGit2 className="w-4 h-4 text-[#3156D8]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#17202A] tabular-nums">
            {metrics.connectedRepositories}
          </div>
          <div className="mt-1 text-xs text-[#737B87]">
            {repositories.filter((r) => r.status === 'Analyzed').length} analyzed codebases
          </div>
        </div>

        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#737B87]">
            <span>Generated Tasks</span>
            <Sparkles className="w-4 h-4 text-[#3156D8]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#17202A] tabular-nums">
            {metrics.generatedTasks}
          </div>
          <div className="mt-1 text-xs text-[#737B87]">
            {metrics.validationBreakdown.pending} awaiting validation
          </div>
        </div>

        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#737B87]">
            <span>Validated Benchmarks</span>
            <ShieldCheck className="w-4 h-4 text-[#15956B]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#17202A] tabular-nums">
            {metrics.validatedBenchmarks}
          </div>
          <div className="mt-1 text-xs text-[#737B87]">
            Executed against reference + negative suites
          </div>
        </div>

        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#737B87]">
            <span>Validation Success Rate</span>
            <PackageCheck className="w-4 h-4 text-[#3156D8]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#17202A] tabular-nums">
            {metrics.validationSuccessRate}%
          </div>
          <div className="mt-1 text-xs text-[#737B87]">
            Across {metrics.validationBreakdown.passed + metrics.validationBreakdown.failed} executed tasks
          </div>
        </div>
      </section>

      {/* A. Generation Pipeline */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-[#17202A]">Generation Pipeline</h2>
            <p className="text-xs text-[#737B87]">
              End-to-end automated flow from source repository inspection to Harbor-compatible benchmark packaging.
            </p>
          </div>
          <span className="text-xs text-[#737B87]">
            Simulated sandbox + optional public GitHub metadata
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {pipelineStages.map((stage, idx) => (
            <Link
              key={stage.label}
              to={stage.to}
              className="group relative flex flex-col justify-between p-3.5 rounded-md border border-[#E7EAF0] bg-[#F7F8FA]/60 hover:bg-white hover:border-[#3156D8]/50 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#737B87] tabular-nums">
                  0{idx + 1}
                </span>
                {stage.active ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15956B] shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-[#D99A36] shrink-0" />
                )}
              </div>
              <div className="mt-2">
                <div className="text-xs font-semibold text-[#17202A] group-hover:text-[#3156D8] transition-colors">
                  {stage.label}
                </div>
                <div className="text-[11px] text-[#737B87] mt-0.5 tabular-nums">
                  {stage.count}
                </div>
              </div>
              {idx < pipelineStages.length - 1 && (
                <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-[#CBD5E1] absolute -right-2.5 top-1/2 -translate-y-1/2 bg-white rounded-full" />
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* Main 2-column grid: Recent Repositories + Validation Summary / Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* C. Recent Repositories (2 cols) */}
        <section className="lg:col-span-2 bg-white border border-[#E7EAF0] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E7EAF0] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#17202A]">Recent Repositories</h2>
              <p className="text-xs text-[#737B87]">
                Connected source codebases and generated benchmark counts
              </p>
            </div>
            <Link
              to="/repositories"
              className="text-xs font-medium text-[#3156D8] hover:underline whitespace-nowrap"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7EAF0] text-[11px] font-semibold uppercase tracking-wider text-[#737B87] bg-[#F7F8FA]">
                  <th className="py-2.5 px-5">Repository</th>
                  <th className="py-2.5 px-4">Language</th>
                  <th className="py-2.5 px-4">Last Analyzed</th>
                  <th className="py-2.5 px-4 text-right">Generated Tasks</th>
                  <th className="py-2.5 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAF0] text-xs">
                {repositories.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 px-5 text-center text-xs text-[#737B87]">
                      No repositories connected in this workspace yet.{' '}
                      <Link to="/repositories" className="text-[#3156D8] font-medium hover:underline">
                        Connect a repository
                      </Link>
                    </td>
                  </tr>
                ) : (
                  repositories.map((repo) => {
                    const taskCount = tasks.filter((t) => t.repositoryId === repo.id).length;
                    return (
                      <tr key={repo.id} className="hover:bg-[#F7F8FA]/80 transition-colors">
                        <td className="py-3 px-5">
                          <Link
                            to="/repositories"
                            className="font-semibold text-[#17202A] hover:text-[#3156D8] flex items-center gap-2"
                          >
                            <GitBranch className="w-3.5 h-3.5 text-[#737B87] shrink-0" />
                            <span>{repo.fullName}</span>
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-[#4B5563]">{repo.language}</td>
                        <td className="py-3 px-4 text-[#737B87] tabular-nums">
                          {formatShortDate(repo.lastAnalyzedAt)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-medium text-[#17202A] tabular-nums">
                          {taskCount}
                        </td>
                        <td className="py-3 px-5">
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              repo.status === 'Analyzed'
                                ? 'text-[#15956B]'
                                : 'text-[#3156D8]'
                            }`}
                          >
                            {repo.status === 'Analyzed' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            <span>{repo.status}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* D. Validation Summary (1 col) */}
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-semibold text-[#17202A]">Validation Summary</h2>
              <Link
                to="/validation"
                className="text-xs font-medium text-[#3156D8] hover:underline"
              >
                Open Center
              </Link>
            </div>
            <p className="text-xs text-[#737B87]">
              Task readiness based strictly on execution results
            </p>

            <div className="h-44 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={validationChartData}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#737B87' }}
                    axisLine={{ stroke: '#E7EAF0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#737B87' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F7F8FA' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E7EAF0',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {validationChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E7EAF0] mt-2">
            <div>
              <div className="text-[11px] text-[#737B87] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[#15956B]" />
                <span>Passed</span>
              </div>
              <div className="text-lg font-bold text-[#17202A] tabular-nums mt-0.5">
                {metrics.validationBreakdown.passed}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#737B87] flex items-center gap-1">
                <XCircle className="w-3 h-3 text-[#D9534F]" />
                <span>Failed</span>
              </div>
              <div className="text-lg font-bold text-[#17202A] tabular-nums mt-0.5">
                {metrics.validationBreakdown.failed}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#737B87] flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#D99A36]" />
                <span>Pending</span>
              </div>
              <div className="text-lg font-bold text-[#17202A] tabular-nums mt-0.5">
                {metrics.validationBreakdown.pending}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* B. Recent Activity */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7EAF0] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#17202A]">Recent Activity</h2>
            <p className="text-xs text-[#737B87]">
              Repository analyses, benchmark synthesis, validation runs, and Harbor exports
            </p>
          </div>
          <Link
            to="/history"
            className="text-xs font-medium text-[#3156D8] hover:underline whitespace-nowrap"
          >
            Execution History
          </Link>
        </div>

        <div className="divide-y divide-[#E7EAF0]">
          {activities.length === 0 ? (
            <div className="px-5 py-6 text-center text-xs text-[#737B87]">
              No activity recorded in this workspace yet.
            </div>
          ) : (
            activities.slice(0, 6).map((act) => (
              <Link
                key={act.id}
                to={act.targetRoute}
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F7F8FA] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 text-[#737B87]">
                    {act.status === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#15956B]" />
                    ) : act.status === 'danger' ? (
                      <XCircle className="w-4 h-4 text-[#D9534F]" />
                    ) : (
                      <Layers className="w-4 h-4 text-[#3156D8]" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#17202A] truncate">
                      {act.title}
                    </div>
                    <div className="text-xs text-[#737B87] truncate mt-0.5">{act.subtitle}</div>
                  </div>
                </div>
                <span className="text-[11px] text-[#737B87] tabular-nums shrink-0">
                  {formatShortDate(act.timestamp)}
                </span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
