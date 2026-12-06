import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Copy,
  Eye,
  PackageCheck,
  Search,
  Trash2,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { ValidationStatusIndicator, formatShortDate } from '../components/StatusText';
import { filterBenchmarks } from '../utils/benchmarkLogic';

export function BenchmarkLibraryPage() {
  const navigate = useNavigate();
  const { tasks, repositories, activeWorkspaceId, duplicateTask, deleteTask } = useParakh();

  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [repositoryId, setRepositoryId] = useState('All');
  const [status, setStatus] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setRepositoryId('All');
    setLanguage('All');
    setConfirmDeleteId(null);
  }, [activeWorkspaceId]);

  const languages = useMemo(
    () => ['All', ...Array.from(new Set(tasks.map((t) => t.language)))],
    [tasks]
  );

  const filtered = useMemo(
    () =>
      filterBenchmarks(tasks, {
        search,
        language,
        difficulty,
        repositoryId,
        status,
      }),
    [tasks, search, language, difficulty, repositoryId, status]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
            Benchmark Library
          </h1>
          <p className="text-xs text-[#737B87] mt-1">
            Search, filter, duplicate, and export generated coding benchmarks across all connected repositories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/studio')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          + Create Benchmark
        </button>
      </div>

      {/* Filters Bar */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-1">
          <label htmlFor="library-search" className="sr-only">
            Search benchmarks
          </label>
          <Search className="w-3.5 h-3.5 text-[#737B87] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="library-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID or title..."
            className="w-full h-9 pl-8 pr-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md focus:outline-none focus:border-[#3156D8]"
          />
        </div>

        <div>
          <label htmlFor="filter-language" className="sr-only">
            Filter by language
          </label>
          <select
            id="filter-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                Language: {lang}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-difficulty" className="sr-only">
            Filter by difficulty
          </label>
          <select
            id="filter-difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
          >
            <option value="All">Difficulty: All</option>
            <option value="Easy">Difficulty: Easy</option>
            <option value="Medium">Difficulty: Medium</option>
            <option value="Hard">Difficulty: Hard</option>
            <option value="Expert">Difficulty: Expert</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-repo" className="sr-only">
            Filter by repository
          </label>
          <select
            id="filter-repo"
            value={repositoryId}
            onChange={(e) => setRepositoryId(e.target.value)}
            className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
          >
            <option value="All">Repository: All</option>
            {repositories.map((repo) => (
              <option key={repo.id} value={repo.id}>
                {repo.fullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-status" className="sr-only">
            Filter by validation status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
          >
            <option value="All">Status: All</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending Validation</option>
          </select>
        </div>
      </section>

      {/* Table */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#17202A]">No matching benchmarks</p>
            <p className="text-xs text-[#737B87] mt-1">
              Adjust your filters or generate new tasks in Task Studio.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#E7EAF0] text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                  <th className="py-3 px-4">Task ID</th>
                  <th className="py-3 px-4">Task Name</th>
                  <th className="py-3 px-4">Repository</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Difficulty</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAF0]">
                {filtered.map((task) => (
                  <tr key={task.id} className="hover:bg-[#F7F8FA]/80">
                    <td className="py-3 px-4 font-mono text-[#4B5563] whitespace-nowrap">
                      {task.id}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#17202A] min-w-[200px]">
                      {task.title}
                    </td>
                    <td className="py-3 px-4 text-[#4B5563] whitespace-nowrap">
                      {task.repositoryName}
                    </td>
                    <td className="py-3 px-4 text-[#4B5563]">{task.language}</td>
                    <td className="py-3 px-4 text-[#4B5563]">{task.difficulty}</td>
                    <td className="py-3 px-4">
                      <ValidationStatusIndicator
                        status={task.validationStatus}
                        mode={task.validationMode}
                      />
                    </td>
                    <td className="py-3 px-4 text-[#737B87] tabular-nums whitespace-nowrap">
                      {formatShortDate(task.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/tasks/${task.id}`)}
                          className="p-1.5 rounded text-[#4B5563] hover:text-[#3156D8] hover:bg-[#EEF2FD]"
                          aria-label={`View ${task.title}`}
                          title="View task"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateTask(task.id)}
                          className="p-1.5 rounded text-[#4B5563] hover:text-[#3156D8] hover:bg-[#EEF2FD]"
                          aria-label={`Duplicate ${task.title}`}
                          title="Duplicate task"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/export/${task.id}`)}
                          className="p-1.5 rounded text-[#4B5563] hover:text-[#3156D8] hover:bg-[#EEF2FD]"
                          aria-label={`Export ${task.title}`}
                          title="Export Harbor package"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === task.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              deleteTask(task.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-[11px] font-semibold text-white bg-[#D9534F] rounded"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(task.id)}
                            className="p-1.5 rounded text-[#4B5563] hover:text-[#D9534F] hover:bg-[#D9534F]/10"
                            aria-label={`Delete ${task.title}`}
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
