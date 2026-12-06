import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  PackageCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { ValidationStatusIndicator } from '../components/StatusText';
import type {
  BenchmarkTask,
  GenerationStrategy,
  TaskCategory,
  TaskDifficulty,
  TaskStudioConfig,
} from '../types/parakh';

const TASK_CATEGORIES: TaskCategory[] = [
  'API Development',
  'Authentication',
  'Database Management',
  'Performance Optimization',
  'Security Enhancement',
  'Feature Development',
  'Bug Fixing',
  'Refactoring',
];

const DIFFICULTIES: TaskDifficulty[] = ['Easy', 'Medium', 'Hard', 'Expert'];
const TASK_COUNTS: (1 | 3 | 5 | 10)[] = [1, 3, 5, 10];
const STRATEGIES: GenerationStrategy[] = [
  'Repository-Aware',
  'Feature Gap Based',
  'Custom Requirements',
];

const GENERATION_STAGES = [
  'Repository Context Understanding.',
  'Feature Opportunity Detection.',
  'Task Instruction Generation.',
  'Reference Solution Generation.',
  'Test Suite Generation.',
  'Environment Preparation.',
  'Benchmark Packaging.',
];

export function TaskStudioPage() {
  const navigate = useNavigate();
  const {
    repositories,
    activeWorkspaceId,
    settings,
    studioPreselect,
    setStudioPreselect,
    generateBenchmarks,
  } = useParakh();

  const pickPreferredRepo = (
    repos: typeof repositories,
    preselectId?: string
  ) => {
    if (preselectId) {
      const exact = repos.find((r) => r.id === preselectId);
      if (exact) return exact;
    }
    const langMatch = repos.find(
      (r) =>
        r.status === 'Analyzed' &&
        r.language.toLowerCase() === settings.defaultLanguage.toLowerCase()
    );
    return (
      langMatch ??
      repos.find((r) => r.status === 'Analyzed') ??
      repos.find(
        (r) => r.language.toLowerCase() === settings.defaultLanguage.toLowerCase()
      ) ??
      repos[0]
    );
  };

  const defaultRepo = pickPreferredRepo(repositories, studioPreselect?.repositoryId);

  const [config, setConfig] = useState<TaskStudioConfig>({
    repositoryId: defaultRepo?.id ?? '',
    category: studioPreselect?.category ?? 'Feature Development',
    difficulty: studioPreselect?.difficulty ?? 'Medium',
    count: 1,
    strategy: studioPreselect?.opportunityId ? 'Feature Gap Based' : 'Repository-Aware',
    customInstructions: studioPreselect?.customInstructions ?? '',
    selectedOpportunityId: studioPreselect?.opportunityId,
    options: {
      duplicatePrevention: true,
      generateReferenceImplementation: true,
      generateFeatureTests: true,
      generateRegressionTests: true,
      includeEdgeCases: true,
      enableNegativeTesting: settings.requireNegativeTesting,
      prepareDockerEnvironment: true,
      enableHarborPackaging: true,
    },
  });

  const [generating, setGenerating] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);
  const [generatedResults, setGeneratedResults] = useState<BenchmarkTask[]>([]);
  const genTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (genTimerRef.current !== null) {
        window.clearInterval(genTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setConfig((prev) => ({
      ...prev,
      options: {
        ...prev.options,
        enableNegativeTesting: settings.requireNegativeTesting,
      },
    }));
  }, [settings.requireNegativeTesting]);

  useEffect(() => {
    if (genTimerRef.current !== null) {
      window.clearInterval(genTimerRef.current);
      genTimerRef.current = null;
    }
    setGenerating(false);
    setStageIndex(-1);
    setGeneratedResults([]);
    const preferred = pickPreferredRepo(repositories);
    setConfig((prev) => ({
      ...prev,
      repositoryId: preferred?.id ?? '',
      selectedOpportunityId: undefined,
    }));
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (studioPreselect) {
      setConfig((prev) => ({
        ...prev,
        repositoryId: studioPreselect.repositoryId ?? prev.repositoryId,
        category: studioPreselect.category ?? prev.category,
        difficulty: studioPreselect.difficulty ?? prev.difficulty,
        selectedOpportunityId: studioPreselect.opportunityId,
        strategy: studioPreselect.opportunityId ? 'Feature Gap Based' : prev.strategy,
        customInstructions: studioPreselect.customInstructions ?? prev.customInstructions,
      }));
      setStudioPreselect(null);
    }
  }, [studioPreselect, setStudioPreselect]);

  useEffect(() => {
    if (repositories.length === 0) {
      if (config.repositoryId !== '') {
        setConfig((prev) => ({ ...prev, repositoryId: '', selectedOpportunityId: undefined }));
      }
      return;
    }
    const stillExists = repositories.some((r) => r.id === config.repositoryId);
    if (!stillExists) {
      const preferred = pickPreferredRepo(repositories);
      setConfig((prev) => ({
        ...prev,
        repositoryId: preferred?.id ?? '',
        selectedOpportunityId: undefined,
      }));
    }
  }, [repositories, config.repositoryId]);

  const selectedRepo = repositories.find((r) => r.id === config.repositoryId) ?? repositories[0];

  const toggleOption = (key: keyof TaskStudioConfig['options']) => {
    setConfig((prev) => ({
      ...prev,
      options: { ...prev.options, [key]: !prev.options[key] },
    }));
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepo || generating) return;

    if (genTimerRef.current !== null) {
      window.clearInterval(genTimerRef.current);
    }

    setGenerating(true);
    setStageIndex(0);
    setGeneratedResults([]);

    let step = 0;
    genTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step < GENERATION_STAGES.length) {
        setStageIndex(step);
      } else {
        if (genTimerRef.current !== null) {
          window.clearInterval(genTimerRef.current);
          genTimerRef.current = null;
        }
        const created = generateBenchmarks({
          ...config,
          repositoryId: selectedRepo.id,
        });
        setGeneratedResults(created);
        setGenerating(false);
        setStageIndex(GENERATION_STAGES.length);
      }
    }, 320);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
          Create Intelligent Coding Benchmarks
        </h1>
        <p className="text-xs text-[#737B87] mt-1">
          Configure task parameters, verification requirements, and Harbor packaging options for an analyzed repository.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Configuration Form (2 cols) */}
        <div className="lg:col-span-2 bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Repository */}
            <div>
              <label
                htmlFor="studio-repo"
                className="block text-xs font-semibold text-[#17202A] mb-1.5"
              >
                Repository
              </label>
              <select
                id="studio-repo"
                value={config.repositoryId}
                disabled={repositories.length === 0}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    repositoryId: e.target.value,
                    selectedOpportunityId: undefined,
                  }))
                }
                className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] focus:outline-none focus:border-[#3156D8]"
              >
                {repositories.length === 0 ? (
                  <option value="">No repositories in active workspace</option>
                ) : (
                  repositories.map((repo) => (
                    <option key={repo.id} value={repo.id}>
                      {repo.fullName} ({repo.language}) — {repo.status}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Opportunity / Feature Gap */}
            <div>
              <label
                htmlFor="studio-opportunity"
                className="block text-xs font-semibold text-[#17202A] mb-1.5"
              >
                Detected Feature Opportunity (Optional)
              </label>
              <select
                id="studio-opportunity"
                value={config.selectedOpportunityId ?? ''}
                onChange={(e) => {
                  const oppId = e.target.value || undefined;
                  const opp = selectedRepo?.featureOpportunities.find((o) => o.id === oppId);
                  setConfig((prev) => ({
                    ...prev,
                    selectedOpportunityId: oppId,
                    category: opp ? opp.category : prev.category,
                    difficulty: opp ? opp.estimatedDifficulty : prev.difficulty,
                    customInstructions: opp ? opp.recommendedPrompt : prev.customInstructions,
                  }));
                }}
                className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] focus:outline-none focus:border-[#3156D8]"
              >
                <option value="">General repository-aware synthesis</option>
                {selectedRepo?.featureOpportunities.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.title} ({opp.priority} Priority)
                  </option>
                ))}
              </select>
            </div>

            {/* Task Category */}
            <div>
              <label
                htmlFor="studio-category"
                className="block text-xs font-semibold text-[#17202A] mb-1.5"
              >
                Task Category
              </label>
              <select
                id="studio-category"
                value={config.category}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    category: e.target.value as TaskCategory,
                  }))
                }
                className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] focus:outline-none focus:border-[#3156D8]"
              >
                {TASK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Generation Strategy */}
            <div>
              <label
                htmlFor="studio-strategy"
                className="block text-xs font-semibold text-[#17202A] mb-1.5"
              >
                Generation Strategy
              </label>
              <select
                id="studio-strategy"
                value={config.strategy}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    strategy: e.target.value as GenerationStrategy,
                  }))
                }
                className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] focus:outline-none focus:border-[#3156D8]"
              >
                {STRATEGIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Difficulty & Number of Tasks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-[#17202A] mb-1.5">
                Difficulty
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#F7F8FA] border border-[#E7EAF0] rounded-md">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, difficulty: diff }))}
                    className={`py-1.5 text-xs font-medium rounded transition-colors ${
                      config.difficulty === diff
                        ? 'bg-white text-[#3156D8] shadow-xs border border-[#E7EAF0]'
                        : 'text-[#737B87] hover:text-[#17202A]'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#17202A] mb-1.5">
                Number of Tasks
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#F7F8FA] border border-[#E7EAF0] rounded-md">
                {TASK_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, count: cnt }))}
                    className={`py-1.5 text-xs font-mono font-medium rounded transition-colors tabular-nums ${
                      config.count === cnt
                        ? 'bg-white text-[#3156D8] shadow-xs border border-[#E7EAF0]'
                        : 'text-[#737B87] hover:text-[#17202A]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Instructions */}
          <div>
            <label
              htmlFor="studio-instructions"
              className="block text-xs font-semibold text-[#17202A] mb-1.5"
            >
              Custom Instructions
            </label>
            <textarea
              id="studio-instructions"
              rows={5}
              value={config.customInstructions}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, customInstructions: e.target.value }))
              }
              placeholder="Describe specific acceptance criteria, endpoint contracts, architectural constraints, or negative test edge cases..."
              className="w-full p-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] placeholder:text-[#737B87] focus:outline-none focus:border-[#3156D8] focus:bg-white leading-relaxed"
            />
          </div>
        </div>

        {/* Advanced Options & Primary CTA (1 col) */}
        <div className="bg-white border border-[#E7EAF0] rounded-lg p-5 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#17202A]">Advanced Options</h2>
            <p className="text-xs text-[#737B87] mt-0.5 mb-4">
              Control generated artifacts, test coverage tiers, and Harbor containerization.
            </p>

            <div className="space-y-2.5">
              {(
                [
                  { key: 'duplicatePrevention', label: 'Enable duplicate prevention' },
                  { key: 'generateReferenceImplementation', label: 'Generate reference implementation' },
                  { key: 'generateFeatureTests', label: 'Generate feature tests' },
                  { key: 'generateRegressionTests', label: 'Generate regression tests' },
                  { key: 'includeEdgeCases', label: 'Include edge cases' },
                  { key: 'enableNegativeTesting', label: 'Enable negative testing' },
                  { key: 'prepareDockerEnvironment', label: 'Prepare Docker environment' },
                  { key: 'enableHarborPackaging', label: 'Enable Harbor packaging' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center gap-2.5 text-xs text-[#17202A] cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={config.options[opt.key]}
                    onChange={() => toggleOption(opt.key)}
                    className="w-4 h-4 rounded border-[#CBD5E1] text-[#3156D8] focus:ring-[#3156D8]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E7EAF0] space-y-2.5">
            <button
              type="submit"
              disabled={generating || !selectedRepo}
              className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] disabled:opacity-60 rounded-md transition-colors"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{generating ? 'Synthesizing Benchmarks...' : 'Generate Benchmarks'}</span>
            </button>
            <p className="text-[11px] text-[#737B87] leading-relaxed">
              Defaults from Settings: <span className="font-mono text-[#17202A]">{settings.defaultBaseImage}</span> ·{' '}
              <span className="font-mono text-[#17202A]">{settings.defaultTimeoutSec}s</span> · Author{' '}
              <span className="font-medium text-[#17202A]">{settings.profileName || 'PARAKH AI'}</span>.
            </p>
            {repositories.length === 0 && (
              <p className="text-[11px] text-[#D9534F]">
                No connected repositories in this workspace.{' '}
                <Link to="/repositories" className="text-[#3156D8] underline">
                  Connect one first
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      </form>

      {/* Multi-Stage Generation Progress */}
      {(generating || stageIndex >= 0) && (
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#17202A]">
              Benchmark Synthesis Progress
            </h2>
            <span className="text-xs font-mono text-[#737B87] tabular-nums">
              {Math.min(stageIndex + (generating ? 0 : 1), GENERATION_STAGES.length)}/{GENERATION_STAGES.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {GENERATION_STAGES.map((stage, idx) => {
              const done = stageIndex > idx || (!generating && stageIndex >= GENERATION_STAGES.length);
              const current = generating && stageIndex === idx;
              return (
                <div
                  key={stage}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs ${
                    done
                      ? 'bg-[#15956B]/5 border-[#15956B]/25 text-[#17202A]'
                      : current
                      ? 'bg-[#EEF2FD] border-[#3156D8]/40 text-[#3156D8] font-medium'
                      : 'bg-[#F7F8FA] border-[#E7EAF0] text-[#737B87]'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15956B] shrink-0" />
                  ) : current ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#3156D8] animate-spin shrink-0" />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1] shrink-0" />
                  )}
                  <span className="truncate">{idx + 1}. {stage}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Generated Output Cards */}
      {generatedResults.length > 0 && (
        <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7EAF0] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#17202A]">
                Generated Benchmarks ({generatedResults.length})
              </h2>
              <p className="text-xs text-[#737B87] mt-0.5">
                Artifacts synthesized with instruction.md, reference solution, test suites, Dockerfile, and task.toml.
              </p>
            </div>
            <Link
              to="/tasks"
              className="text-xs font-medium text-[#3156D8] hover:underline"
            >
              Open Generated Tasks Workspace
            </Link>
          </div>

          <div className="divide-y divide-[#E7EAF0]">
            {generatedResults.map((task) => (
              <div
                key={task.id}
                className="px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-[#737B87] flex flex-wrap items-center gap-1.5">
                    <span>{task.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{task.repositoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{task.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{task.tests.length} tests</span>
                  </div>
                  <div className="text-sm font-bold text-[#17202A]">{task.title}</div>
                  <ValidationStatusIndicator status={task.validationStatus} mode={task.validationMode} />
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md transition-colors whitespace-nowrap"
                  >
                    Inspect Task
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/validation?taskId=${task.id}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#17202A] border border-[#E7EAF0] hover:bg-[#F7F8FA] rounded-md transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#15956B]" />
                    <span>Run Validation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/export/${task.id}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#17202A] border border-[#E7EAF0] hover:bg-[#F7F8FA] rounded-md transition-colors whitespace-nowrap"
                  >
                    <PackageCheck className="w-3.5 h-3.5 text-[#3156D8]" />
                    <span>Export Harbor</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
