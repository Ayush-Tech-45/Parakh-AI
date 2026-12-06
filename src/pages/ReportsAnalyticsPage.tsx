import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useParakh } from '../context/ParakhContext';
import { computeAnalyticsData } from '../utils/benchmarkLogic';

const CHART_COLORS = ['#3156D8', '#5877E8', '#15956B', '#D99A36', '#D9534F'];

export function ReportsAnalyticsPage() {
  const { tasks, validationRuns } = useParakh();
  const data = computeAnalyticsData(tasks, validationRuns);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
          Reports & Analytics
        </h1>
        <p className="text-xs text-[#737B87] mt-1">
          Quantitative insights across generated coding benchmarks, validation throughput, and failure patterns.
        </p>
      </div>

      {/* 4 Summary Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="text-xs font-medium text-[#737B87]">Total Generated Benchmarks</div>
          <div className="mt-2 text-2xl font-bold text-[#17202A] tabular-nums">
            {data.totalBenchmarks}
          </div>
        </div>
        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="text-xs font-medium text-[#737B87]">Validation Success Rate</div>
          <div className="mt-2 text-2xl font-bold text-[#15956B] tabular-nums">
            {data.successRate}%
          </div>
        </div>
        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="text-xs font-medium text-[#737B87]">Average Generation Time</div>
          <div className="mt-2 text-2xl font-bold text-[#17202A] font-mono tabular-nums">
            {data.avgGenerationSec}s
          </div>
        </div>
        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="text-xs font-medium text-[#737B87]">Average Execution Time</div>
          <div className="mt-2 text-2xl font-bold text-[#17202A] font-mono tabular-nums">
            {data.avgExecutionSec}s
          </div>
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Programming Language Distribution */}
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17202A]">
            Programming Language Distribution
          </h2>
          <p className="text-xs text-[#737B87] mt-0.5 mb-4">
            Benchmarks grouped by primary repository language
          </p>
          <div className="h-64">
            {data.languageDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#737B87]">
                No benchmarks in this workspace yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.languageDistribution}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={3}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {data.languageDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Difficulty Distribution */}
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17202A]">Difficulty Distribution</h2>
          <p className="text-xs text-[#737B87] mt-0.5 mb-4">
            Complexity spread across Easy, Medium, Hard, and Expert tasks
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.difficultyDistribution}
                margin={{ top: 10, right: 16, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#737B87' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737B87' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3156D8" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Most Common Task Categories */}
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17202A]">Most Common Task Categories</h2>
          <p className="text-xs text-[#737B87] mt-0.5 mb-4">
            Generated benchmark volume by engineering domain
          </p>
          <div className="h-64">
            {data.categoryDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#737B87]">
                No task category data in this workspace yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.categoryDistribution}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#737B87' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={152}
                    tick={{ fontSize: 11, fill: '#17202A' }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="#5877E8" radius={[0, 4, 4, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Validation Failure Patterns */}
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#17202A]">Validation Failure Patterns</h2>
          <p className="text-xs text-[#737B87] mt-0.5 mb-4">
            Root causes observed across six-gate validation runs
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.failurePatterns}
                margin={{ top: 10, right: 16, left: -20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" vertical={false} />
                <XAxis dataKey="pattern" interval={0} tick={{ fontSize: 11, fill: '#737B87' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#737B87' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#D9534F" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
