import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  PackageCheck,
  RefreshCw,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { CodeBlock } from '../components/CodeBlock';
import { ValidationStatusIndicator, formatShortDate } from '../components/StatusText';
import { generateTaskToml, validateHarborPackage } from '../utils/benchmarkLogic';

type DetailTab =
  | 'overview'
  | 'instructions'
  | 'solution'
  | 'tests'
  | 'environment'
  | 'configuration';

export function GeneratedTasksPage() {
  const { taskId } = useParams<{ taskId?: string }>();
  const navigate = useNavigate();
  const { tasks, settings, updateTask } = useParakh();

  const [selectedId, setSelectedId] = useState<string>(taskId ?? tasks[0]?.id ?? '');
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [selectedSolutionFileIdx, setSelectedSolutionFileIdx] = useState(0);

  // Edit Task state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editInstruction, setEditInstruction] = useState('');
  const [editSolutionCode, setEditSolutionCode] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const regenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (regenTimerRef.current) {
        clearTimeout(regenTimerRef.current);
        regenTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (taskId && tasks.some((t) => t.id === taskId)) {
      setSelectedId(taskId);
    } else if (tasks.length === 0) {
      setSelectedId('');
    } else if (!tasks.some((t) => t.id === selectedId)) {
      setSelectedId(tasks[0].id);
    }
  }, [taskId, tasks, selectedId]);

  const activeTask = tasks.find((t) => t.id === selectedId) ?? tasks[0];

  useEffect(() => {
    setSelectedSolutionFileIdx(0);
    setEditing(false);
  }, [activeTask?.id]);

  if (!activeTask) {
    return (
      <div className="bg-white border border-[#E7EAF0] rounded-lg p-8 text-center">
        <h1 className="text-lg font-bold text-[#17202A]">No Generated Tasks Yet</h1>
        <p className="text-xs text-[#737B87] mt-1">
          Open Task Studio to synthesize coding benchmarks from your connected repositories.
        </p>
        <button
          type="button"
          onClick={() => navigate('/studio')}
          className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md"
        >
          Go to Task Studio
        </button>
      </div>
    );
  }

  const harborValidation = validateHarborPackage(activeTask);

  const startEdit = () => {
    setEditTitle(activeTask.title);
    setEditInstruction(activeTask.instructionMd);
    setEditSolutionCode(
      activeTask.referenceSolution.files[selectedSolutionFileIdx]?.content ?? ''
    );
    setEditing(true);
  };

  const saveEdit = () => {
    updateTask(activeTask.id, (prev) => {
      const nextFiles = prev.referenceSolution.files.map((f, idx) =>
        idx === selectedSolutionFileIdx ? { ...f, content: editSolutionCode } : f
      );
      return {
        ...prev,
        title: editTitle.trim() || prev.title,
        instructionMd: editInstruction,
        validationStatus: 'pending',
        validationMode: 'not_executed',
        referenceSolution: {
          ...prev.referenceSolution,
          files: nextFiles,
        },
        configuration: {
          ...prev.configuration,
          taskToml: generateTaskToml({
            id: prev.id,
            title: editTitle.trim() || prev.title,
            category: prev.category,
            difficulty: prev.difficulty,
            repositoryName: prev.repositoryName,
            language: prev.language,
            timeoutSec: prev.configuration.timeoutSec,
            memoryMb: prev.configuration.memoryMb,
            cpuCount: prev.configuration.cpuCount,
            harborVersion: prev.configuration.harborVersion,
            author: prev.configuration.author,
            tags: prev.configuration.tags,
            requireNegativeCheck: settings.requireNegativeTesting,
          }),
        },
      };
    });
    setEditing(false);
  };

  const handleRegenerate = () => {
    if (regenTimerRef.current) {
      clearTimeout(regenTimerRef.current);
    }
    setRegenerating(true);
    const targetId = activeTask.id;
    regenTimerRef.current = setTimeout(() => {
      regenTimerRef.current = null;
      updateTask(targetId, (prev) => ({
        ...prev,
        createdAt: new Date().toISOString(),
        validationStatus: 'pending',
        validationMode: 'not_executed',
        instructionMd: `${prev.instructionMd.trim()}\n\n<!-- Regenerated specification at ${new Date().toISOString()} -->`,
      }));
      setRegenerating(false);
    }, 450);
  };

  const testsByType = {
    feature: activeTask.tests.filter((t) => t.type === 'feature'),
    regression: activeTask.tests.filter((t) => t.type === 'regression'),
    edge_case: activeTask.tests.filter((t) => t.type === 'edge_case'),
    negative: activeTask.tests.filter((t) => t.type === 'negative'),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
            Generated Task Workspace
          </h1>
          <p className="text-xs text-[#737B87] mt-1">
            Inspect problem specifications, reference solutions, categorized test suites, Dockerfiles, and Harbor configuration.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Task List (4 cols) */}
        <aside className="xl:col-span-4 bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E7EAF0] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#17202A]">
              Generated Tasks ({tasks.length})
            </span>
            <button
              type="button"
              onClick={() => navigate('/studio')}
              className="text-xs font-medium text-[#3156D8] hover:underline"
            >
              + New
            </button>
          </div>
          <div className="divide-y divide-[#E7EAF0] max-h-[680px] overflow-y-auto">
            {tasks.map((task) => {
              const isSelected = task.id === activeTask.id;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(task.id);
                    navigate(`/tasks/${task.id}`);
                  }}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    isSelected ? 'bg-[#EEF2FD]/70' : 'hover:bg-[#F7F8FA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#737B87]">
                    <span className="truncate">{task.id}</span>
                    <span className="shrink-0 tabular-nums">{formatShortDate(task.createdAt)}</span>
                  </div>
                  <div className="text-xs font-bold text-[#17202A] mt-1 line-clamp-1">
                    {task.title}
                  </div>
                  <div className="text-[11px] text-[#737B87] mt-1">
                    {task.repositoryName} · {task.language} · {task.difficulty}
                  </div>
                  <div className="mt-1.5">
                    <ValidationStatusIndicator
                      status={task.validationStatus}
                      mode={task.validationMode}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Task Detail Workspace (8 cols) */}
        <section className="xl:col-span-8 bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
          {/* Task Header + Actions */}
          <div className="p-5 border-b border-[#E7EAF0] space-y-4">
            <div className="flex flex-col gap-3.5">
              <div>
                <div className="text-[11px] font-mono text-[#737B87] flex flex-wrap items-center gap-1.5">
                  <span>{activeTask.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTask.repositoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTask.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTask.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTask.category}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                  <h2 className="text-lg font-bold text-[#17202A]">{activeTask.title}</h2>
                  <ValidationStatusIndicator
                    status={activeTask.validationStatus}
                    mode={activeTask.validationMode}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!editing ? (
                  <button
                    type="button"
                    onClick={startEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#17202A] border border-[#E7EAF0] hover:bg-[#F7F8FA] rounded-md whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Task</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={saveEdit}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15956B] hover:bg-[#117A57] rounded-md whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#737B87] border border-[#E7EAF0] rounded-md whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#17202A] border border-[#E7EAF0] hover:bg-[#F7F8FA] rounded-md whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                  <span>{regenerating ? 'Regenerating...' : 'Regenerate'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/validation?taskId=${activeTask.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Run Validation</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/export/${activeTask.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3156D8] border border-[#3156D8]/30 hover:bg-[#EEF2FD] rounded-md whitespace-nowrap"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Export Package</span>
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 border-b border-[#E7EAF0] -mb-5 overflow-x-auto">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'instructions', label: 'Instructions' },
                  { id: 'solution', label: 'Reference Solution' },
                  { id: 'tests', label: `Test Cases (${activeTask.tests.length})` },
                  { id: 'environment', label: 'Environment' },
                  { id: 'configuration', label: 'Configuration' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-[#3156D8] text-[#3156D8]'
                      : 'border-transparent text-[#737B87] hover:text-[#17202A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-5">
            {editing && (
              <div className="mb-5 p-4 bg-[#EEF2FD]/50 border border-[#3156D8]/25 rounded-md space-y-3">
                <div className="text-xs font-semibold text-[#3156D8]">
                  Editing Task Specification (Saving resets validation status to Pending)
                </div>
                <div>
                  <label htmlFor="edit-task-title" className="block text-xs font-medium text-[#17202A] mb-1">
                    Task Title
                  </label>
                  <input
                    id="edit-task-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full h-8 px-3 text-xs bg-white border border-[#E7EAF0] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="edit-instruction-md" className="block text-xs font-medium text-[#17202A] mb-1">
                    instruction.md
                  </label>
                  <textarea
                    id="edit-instruction-md"
                    rows={5}
                    value={editInstruction}
                    onChange={(e) => setEditInstruction(e.target.value)}
                    className="w-full p-2.5 text-xs font-mono bg-white border border-[#E7EAF0] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="edit-solution-code" className="block text-xs font-medium text-[#17202A] mb-1">
                    Reference Implementation ({activeTask.referenceSolution.files[selectedSolutionFileIdx]?.path})
                  </label>
                  <textarea
                    id="edit-solution-code"
                    rows={7}
                    value={editSolutionCode}
                    onChange={(e) => setEditSolutionCode(e.target.value)}
                    className="w-full p-2.5 text-xs font-mono bg-white border border-[#E7EAF0] rounded-md"
                  />
                </div>
              </div>
            )}

            {activeTab === 'overview' && (
              <div className="space-y-5 text-xs">
                <div>
                  <h3 className="font-semibold text-[#17202A] mb-1">Task Description</h3>
                  <p className="text-[#4B5563] leading-relaxed">{activeTask.overview.description}</p>
                </div>

                <div>
                  <h3 className="font-semibold text-[#17202A] mb-1">Problem Statement</h3>
                  <p className="text-[#4B5563] leading-relaxed">{activeTask.overview.problemStatement}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#E7EAF0]">
                  <div>
                    <h3 className="font-semibold text-[#17202A] mb-2">Requirements</h3>
                    <ul className="space-y-1.5 text-[#4B5563] list-disc pl-4">
                      {activeTask.overview.requirements.map((req, idx) => (
                        <li key={idx}>{req}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#17202A] mb-2">Acceptance Criteria</h3>
                    <ul className="space-y-1.5 text-[#4B5563]">
                      {activeTask.overview.acceptanceCriteria.map((ac, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#15956B] mt-0.5 shrink-0" />
                          <span>{ac}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-[#E7EAF0]">
                  <div>
                    <h3 className="font-semibold text-[#17202A] mb-1">Target Scope</h3>
                    <p className="font-mono text-[#4B5563]">{activeTask.overview.scope}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#17202A] mb-1">Expected Behavior</h3>
                    <p className="text-[#4B5563]">{activeTask.overview.expectedBehavior}</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'instructions' && (
              <div className="space-y-3">
                <div className="text-xs text-[#737B87]">
                  Generated <span className="font-mono text-[#17202A]">instruction.md</span> prompt delivered to evaluated AI coding agents.
                </div>
                <CodeBlock
                  title={`${activeTask.id}/instruction.md`}
                  language="markdown"
                  code={activeTask.instructionMd}
                />
              </div>
            )}

            {activeTab === 'solution' && (
              <div className="space-y-4">
                {activeTask.referenceSolution.files.length > 0 ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      {activeTask.referenceSolution.files.map((file, idx) => (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedSolutionFileIdx(idx)}
                          className={`px-3 py-1.5 text-xs font-mono rounded-md border transition-colors ${
                            selectedSolutionFileIdx === idx
                              ? 'bg-[#EEF2FD] border-[#3156D8]/40 text-[#3156D8] font-medium'
                              : 'bg-[#F7F8FA] border-[#E7EAF0] text-[#4B5563]'
                          }`}
                        >
                          {file.path}
                        </button>
                      ))}
                    </div>
                    <CodeBlock
                      title={activeTask.referenceSolution.files[selectedSolutionFileIdx]?.path}
                      language={activeTask.referenceSolution.language}
                      code={activeTask.referenceSolution.files[selectedSolutionFileIdx]?.content ?? ''}
                    />
                    <CodeBlock
                      title={`${activeTask.id}/solution/solve.sh`}
                      language="bash"
                      code={activeTask.referenceSolution.solveScript}
                      maxHeightClass="max-h-40"
                    />
                  </>
                ) : (
                  <div className="text-xs text-[#737B87] py-6 text-center border border-[#E7EAF0] rounded-md">
                    Reference solution generation was disabled for this task.
                  </div>
                )}
              </div>
            )}

            {activeTab === 'tests' && (
              <div className="space-y-6">
                {(
                  [
                    { key: 'feature', title: 'Feature Tests', items: testsByType.feature },
                    { key: 'regression', title: 'Regression Tests', items: testsByType.regression },
                    { key: 'edge_case', title: 'Edge Case Tests', items: testsByType.edge_case },
                    { key: 'negative', title: 'Negative Tests', items: testsByType.negative },
                  ] as const
                ).map((group) => (
                  <div key={group.key} className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#E7EAF0] pb-1.5">
                      <h3 className="text-xs font-semibold text-[#17202A]">
                        {group.title} ({group.items.length})
                      </h3>
                    </div>
                    {group.items.length === 0 ? (
                      <div className="text-xs text-[#737B87]">No {group.title.toLowerCase()} included.</div>
                    ) : (
                      <div className="space-y-3">
                        {group.items.map((test) => (
                          <div key={test.id} className="space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                              <span className="font-mono font-semibold text-[#17202A]">{test.name}</span>
                              <span className="text-[#737B87]">Expected: {test.expectedOutcome}</span>
                            </div>
                            <p className="text-xs text-[#4B5563]">{test.description}</p>
                            <CodeBlock language={activeTask.language.toLowerCase()} code={test.code} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'environment' && (
              <div className="space-y-5">
                <CodeBlock
                  title={`${activeTask.id}/environment/Dockerfile`}
                  language="dockerfile"
                  code={activeTask.environment.dockerfile}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                  <div>
                    <h3 className="font-semibold text-[#17202A] mb-2">Dependencies</h3>
                    <ul className="space-y-1 font-mono text-[#4B5563] bg-[#F7F8FA] border border-[#E7EAF0] rounded-md p-3">
                      {activeTask.environment.dependencies.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#17202A] mb-2">Execution Instructions</h3>
                    <div className="font-mono text-[#17202A] bg-[#F7F8FA] border border-[#E7EAF0] rounded-md p-3">
                      {activeTask.environment.executionInstructions}
                    </div>
                    {activeTask.environment.envVars.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <div className="font-semibold text-[#17202A]">Environment Variables</div>
                        {activeTask.environment.envVars.map((ev) => (
                          <div key={ev.key} className="font-mono text-[11px] text-[#4B5563]">
                            {ev.key}={ev.value} <span className="text-[#737B87]">({ev.description})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'configuration' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-xs">
                  <div>
                    <div className="text-[#737B87]">Harbor Compatibility</div>
                    <div className="font-semibold text-[#17202A] mt-0.5">
                      {harborValidation.harborCompatibility}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#737B87]">Resource Allocation</div>
                    <div className="font-mono text-[#17202A] mt-0.5 tabular-nums">
                      {activeTask.configuration.cpuCount} vCPU · {activeTask.configuration.memoryMb} MB
                    </div>
                  </div>
                  <div>
                    <div className="text-[#737B87]">Execution Timeout</div>
                    <div className="font-mono text-[#17202A] mt-0.5 tabular-nums">
                      {activeTask.configuration.timeoutSec}s
                    </div>
                  </div>
                </div>

                <CodeBlock
                  title={`${activeTask.id}/task.toml`}
                  language="toml"
                  code={activeTask.configuration.taskToml}
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
