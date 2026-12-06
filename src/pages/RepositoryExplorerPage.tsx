import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileCode2,
  Folder,
  FolderGit2,
  GitBranch,
  Info,
  Loader2,
  Play,
  Sparkles,
  Star,
  Terminal,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { formatShortDate } from '../components/StatusText';
import type { RepoFileNode, RepositoryRecord } from '../types/parakh';

const ANALYSIS_STAGES = [
  'Fetching repository metadata.',
  'Scanning source code.',
  'Understanding project architecture.',
  'Identifying existing functionality.',
  'Detecting dependencies and testing frameworks.',
  'Discovering potential feature opportunities.',
];

function FileTreeItem({ node, depth = 0 }: { node: RepoFileNode; depth?: number }) {
  const [open, setOpen] = useState(depth < 1);
  if (node.type === 'dir') {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="w-full flex items-center gap-1.5 py-1 px-2 text-xs text-[#17202A] hover:bg-[#F7F8FA] rounded text-left"
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
        >
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#737B87] shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[#737B87] shrink-0" />
          )}
          <Folder className="w-3.5 h-3.5 text-[#3156D8] shrink-0" />
          <span className="font-mono">{node.name}/</span>
        </button>
        {open &&
          node.children?.map((child) => (
            <FileTreeItem key={child.path} node={child} depth={depth + 1} />
          ))}
      </div>
    );
  }
  return (
    <div
      className="flex items-center justify-between py-1 px-2 text-xs text-[#4B5563]"
      style={{ paddingLeft: `${depth * 14 + 26}px` }}
    >
      <span className="flex items-center gap-1.5 font-mono truncate">
        <FileCode2 className="w-3.5 h-3.5 text-[#737B87] shrink-0" />
        <span className="truncate">{node.name}</span>
      </span>
      {node.size && <span className="text-[11px] text-[#737B87] tabular-nums shrink-0">{node.size}</span>}
    </div>
  );
}

export function RepositoryExplorerPage() {
  const navigate = useNavigate();
  const {
    repositories,
    connectRepository,
    markRepositoryAnalyzed,
    setStudioPreselect,
  } = useParakh();

  const [repoUrl, setRepoUrl] = useState('https://github.com/parakh-demo/student-management-system');
  const [selectedRepoId, setSelectedRepoId] = useState<string>(repositories[0]?.id ?? '');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectNote, setConnectNote] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<number>(-1);
  const [activePreviewTab, setActivePreviewTab] = useState<'structure' | 'readme' | 'deps' | 'modules'>('structure');
  const analysisTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectedRepo: RepositoryRecord | undefined =
    repositories.find((r) => r.id === selectedRepoId) ?? repositories[0];

  useEffect(() => {
    return () => {
      if (analysisTimerRef.current) {
        clearInterval(analysisTimerRef.current);
        analysisTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (repositories.length === 0) {
      if (selectedRepoId !== '') setSelectedRepoId('');
      setAnalysisStep(-1);
      setAnalyzing(false);
    } else if (!repositories.some((r) => r.id === selectedRepoId)) {
      setSelectedRepoId(repositories[0].id);
      setAnalysisStep(-1);
      setAnalyzing(false);
    }
  }, [repositories, selectedRepoId]);

  const handleConnect = async (urlOverride?: string) => {
    const targetUrl = (urlOverride ?? repoUrl).trim();
    if (!targetUrl) {
      setConnectError('Enter a GitHub repository URL to connect.');
      return;
    }
    setConnectError(null);
    setConnectNote(null);
    setConnecting(true);
    try {
      const { repository, note } = await connectRepository(targetUrl);
      setSelectedRepoId(repository.id);
      setConnectNote(note);
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : 'Failed to connect repository.');
    } finally {
      setConnecting(false);
    }
  };

  const handleAnalyzeRepository = () => {
    if (!selectedRepo || analyzing) return;
    if (analysisTimerRef.current) {
      clearInterval(analysisTimerRef.current);
    }
    setAnalyzing(true);
    setAnalysisStep(0);

    const targetRepoId = selectedRepo.id;
    let step = 0;
    analysisTimerRef.current = setInterval(() => {
      step += 1;
      if (step < ANALYSIS_STAGES.length) {
        setAnalysisStep(step);
      } else {
        if (analysisTimerRef.current) {
          clearInterval(analysisTimerRef.current);
          analysisTimerRef.current = null;
        }
        markRepositoryAnalyzed(targetRepoId);
        setAnalyzing(false);
        setAnalysisStep(ANALYSIS_STAGES.length);
      }
    }, 360);
  };

  const handleCreateBenchmarkFromOpportunity = (
    opp: RepositoryRecord['featureOpportunities'][number]
  ) => {
    if (!selectedRepo) return;
    setStudioPreselect({
      repositoryId: selectedRepo.id,
      opportunityId: opp.id,
      category: opp.category,
      difficulty: opp.estimatedDifficulty,
      customInstructions: opp.recommendedPrompt,
    });
    navigate('/studio');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
            Repository Explorer
          </h1>
          <p className="text-xs text-[#737B87] mt-1">
            Connect a GitHub repository, inspect architecture and dependencies, and discover benchmarkable feature gaps.
          </p>
        </div>
      </div>

      {/* GitHub Connection Bar */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          <div className="flex-1">
            <label
              htmlFor="github-repo-url"
              className="block text-xs font-semibold text-[#17202A] mb-1.5"
            >
              GitHub Repository URL
            </label>
            <input
              id="github-repo-url"
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/pallets/flask"
              className="w-full h-9 px-3 text-xs font-mono bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] focus:outline-none focus:border-[#3156D8] focus:bg-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleConnect()}
              disabled={connecting}
              className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              {connecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderGit2 className="w-3.5 h-3.5" />}
              <span>{connecting ? 'Connecting...' : 'Connect Repository'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const sampleUrl = 'https://github.com/parakh-demo/student-management-system';
                setRepoUrl(sampleUrl);
                handleConnect(sampleUrl);
              }}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17202A] bg-[#F7F8FA] hover:bg-[#EEF2FD] border border-[#E7EAF0] rounded-md transition-colors whitespace-nowrap"
            >
              <span>Load Sample: Student Management System</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const flaskUrl = 'https://github.com/pallets/flask';
                setRepoUrl(flaskUrl);
                handleConnect(flaskUrl);
              }}
              className="h-9 px-3 text-xs font-medium text-[#737B87] hover:text-[#17202A] border border-[#E7EAF0] rounded-md transition-colors whitespace-nowrap"
            >
              pallets/flask
            </button>
          </div>
        </div>

        {connectError && (
          <div className="text-xs text-[#D9534F] bg-[#D9534F]/5 border border-[#D9534F]/20 rounded-md px-3 py-2">
            {connectError}
          </div>
        )}
        {connectNote && (
          <div className="text-xs text-[#3156D8] bg-[#EEF2FD] border border-[#3156D8]/20 rounded-md px-3 py-2 flex items-center gap-2">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{connectNote}</span>
          </div>
        )}

        {/* Connected Repository Switcher */}
        <div className="pt-2 border-t border-[#E7EAF0] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87] mr-1">
            Connected:
          </span>
          {repositories.length === 0 ? (
            <span className="text-xs text-[#737B87]">None in active workspace</span>
          ) : (
            repositories.map((repo) => (
              <button
                key={repo.id}
                type="button"
                onClick={() => {
                  setSelectedRepoId(repo.id);
                  setAnalysisStep(-1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  selectedRepo?.id === repo.id
                    ? 'bg-[#EEF2FD] border-[#3156D8]/40 text-[#3156D8]'
                    : 'bg-[#F7F8FA] border-[#E7EAF0] text-[#4B5563] hover:text-[#17202A]'
                }`}
              >
                {repo.fullName}
              </button>
            ))
          )}
        </div>
      </section>

      {!selectedRepo && (
        <section className="bg-white border border-[#E7EAF0] rounded-lg p-8 text-center">
          <FolderGit2 className="w-8 h-8 text-[#3156D8] mx-auto mb-2.5" />
          <h2 className="text-sm font-semibold text-[#17202A]">
            No Repositories Connected in This Workspace
          </h2>
          <p className="text-xs text-[#737B87] mt-1 max-w-md mx-auto">
            Enter a GitHub URL above or load the sample Student Management System to populate this workspace independently.
          </p>
        </section>
      )}

      {selectedRepo && (
        <>
          {/* Selected Repository Overview + Analyze CTA */}
          <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B87]">
                  <span>
                    {selectedRepo.analysisMode === 'live_github_metadata'
                      ? 'Live GitHub Metadata + Simulated AST'
                      : 'Simulated Repository Sandbox'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedRepo.language}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#D99A36]" />
                    {selectedRepo.stars.toLocaleString()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <GitBranch className="w-3.5 h-3.5" />
                    {selectedRepo.defaultBranch}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-[#17202A]">{selectedRepo.fullName}</h2>
                <p className="text-xs text-[#4B5563] max-w-3xl">{selectedRepo.description}</p>

                <div className="pt-1 text-xs text-[#737B87]">
                  Status: <span className="font-medium text-[#17202A]">{selectedRepo.status}</span>
                  <span aria-hidden="true"> · </span>
                  Last analyzed: <span className="tabular-nums">{formatShortDate(selectedRepo.lastAnalyzedAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleAnalyzeRepository}
                  disabled={analyzing}
                  className="px-4 py-2.5 inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                >
                  {analyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  <span>{analyzing ? 'Analyzing Repository...' : 'Analyze Repository'}</span>
                </button>
              </div>
            </div>

            {/* Animated 6-Stage Analysis Workflow */}
            {(analyzing || analysisStep >= 0) && (
              <div className="mt-5 pt-5 border-t border-[#E7EAF0]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-[#17202A]">
                    Repository Analysis Pipeline {selectedRepo.analysisMode === 'simulated_sandbox' ? '(Simulated)' : '(Metadata + Simulated AST)'}
                  </span>
                  <span className="text-xs font-mono text-[#737B87] tabular-nums">
                    {Math.min(analysisStep + (analyzing ? 0 : 1), ANALYSIS_STAGES.length)}/{ANALYSIS_STAGES.length} stages
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ANALYSIS_STAGES.map((stageLabel, idx) => {
                    const done = analysisStep > idx || (!analyzing && selectedRepo.status === 'Analyzed');
                    const current = analyzing && analysisStep === idx;
                    return (
                      <div
                        key={stageLabel}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-md border text-xs ${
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
                        <span className="truncate">{idx + 1}. {stageLabel}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Repository Browser Tabs */}
            <div className="mt-5 pt-4 border-t border-[#E7EAF0]">
              <div className="flex items-center gap-1 border-b border-[#E7EAF0] mb-4 overflow-x-auto">
                {(
                  [
                    { id: 'structure', label: 'Repository Structure' },
                    { id: 'readme', label: 'README Preview' },
                    { id: 'deps', label: `Dependencies (${selectedRepo.dependencies.length})` },
                    { id: 'modules', label: `Existing Modules (${selectedRepo.modules.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivePreviewTab(tab.id)}
                    className={`px-3.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                      activePreviewTab === tab.id
                        ? 'border-[#3156D8] text-[#3156D8]'
                        : 'border-transparent text-[#737B87] hover:text-[#17202A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activePreviewTab === 'structure' && (
                <div className="border border-[#E7EAF0] rounded-md bg-[#F7F8FA]/40 p-2 max-h-64 overflow-y-auto">
                  {selectedRepo.fileTree.map((node) => (
                    <FileTreeItem key={node.path} node={node} />
                  ))}
                </div>
              )}

              {activePreviewTab === 'readme' && (
                <pre className="p-4 text-xs font-mono text-[#17202A] bg-[#F7F8FA] border border-[#E7EAF0] rounded-md whitespace-pre-wrap max-h-64 overflow-y-auto">
                  {selectedRepo.readmePreview}
                </pre>
              )}

              {activePreviewTab === 'deps' && (
                <div className="overflow-x-auto border border-[#E7EAF0] rounded-md">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FA] text-[#737B87] border-b border-[#E7EAF0]">
                      <tr>
                        <th className="py-2 px-3.5 font-semibold">Package</th>
                        <th className="py-2 px-3.5 font-semibold">Version</th>
                        <th className="py-2 px-3.5 font-semibold">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {selectedRepo.dependencies.map((dep) => (
                        <tr key={dep.name}>
                          <td className="py-2 px-3.5 font-mono font-medium text-[#17202A]">{dep.name}</td>
                          <td className="py-2 px-3.5 font-mono text-[#737B87]">{dep.version}</td>
                          <td className="py-2 px-3.5 text-[#4B5563]">{dep.purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activePreviewTab === 'modules' && (
                <div className="overflow-x-auto border border-[#E7EAF0] rounded-md">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F8FA] text-[#737B87] border-b border-[#E7EAF0]">
                      <tr>
                        <th className="py-2 px-3.5 font-semibold">Module Path</th>
                        <th className="py-2 px-3.5 font-semibold">Responsibility</th>
                        <th className="py-2 px-3.5 font-semibold text-right">LOC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF0]">
                      {selectedRepo.modules.map((mod) => (
                        <tr key={mod.path}>
                          <td className="py-2 px-3.5 font-mono font-medium text-[#17202A]">{mod.path}</td>
                          <td className="py-2 px-3.5 text-[#4B5563]">{mod.summary}</td>
                          <td className="py-2 px-3.5 text-right font-mono text-[#737B87] tabular-nums">{mod.loc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Analysis Findings (Shown once Analyzed) */}
          {selectedRepo.status === 'Analyzed' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* EXISTING FEATURES */}
                <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-[#17202A]">Existing Features</h3>
                  <p className="text-xs text-[#737B87] mt-0.5 mb-4">
                    Verified capabilities detected in {selectedRepo.fullName}
                  </p>
                  <div className="divide-y divide-[#E7EAF0]">
                    {selectedRepo.existingFeatures.map((feat) => (
                      <div key={feat.name} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#17202A] flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15956B]" />
                            {feat.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#737B87]">{feat.module}</span>
                        </div>
                        <p className="text-xs text-[#4B5563] mt-1">{feat.description}</p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* TECHNOLOGY STACK & TESTING ENVIRONMENT */}
                <div className="space-y-6">
                  <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Cpu className="w-4 h-4 text-[#3156D8]" />
                      <h3 className="text-sm font-semibold text-[#17202A]">Technology Stack</h3>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                          Languages
                        </dt>
                        <dd className="mt-1 text-[#17202A] font-medium">
                          {selectedRepo.techStack.languages.join(', ')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                          Frameworks
                        </dt>
                        <dd className="mt-1 text-[#17202A] font-medium">
                          {selectedRepo.techStack.frameworks.join(', ')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                          Storage
                        </dt>
                        <dd className="mt-1 text-[#17202A] font-medium">
                          {selectedRepo.techStack.databases.join(', ')}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Terminal className="w-4 h-4 text-[#15956B]" />
                      <h3 className="text-sm font-semibold text-[#17202A]">Testing Environment</h3>
                    </div>
                    <dl className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                          Framework
                        </dt>
                        <dd className="mt-1 font-medium text-[#17202A]">
                          {selectedRepo.testingEnvironment.framework}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                          Existing Tests
                        </dt>
                        <dd className="mt-1 font-mono font-medium text-[#17202A] tabular-nums">
                          {selectedRepo.testingEnvironment.existingTestCount} suites
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                          Runner Command
                        </dt>
                        <dd className="mt-1 font-mono text-[#17202A] bg-[#F7F8FA] border border-[#E7EAF0] px-2.5 py-1.5 rounded">
                          {selectedRepo.testingEnvironment.runnerCommand}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>
              </div>

              {/* FEATURE OPPORTUNITIES */}
              <section className="bg-white border border-[#E7EAF0] rounded-lg p-5">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-[#17202A]">
                    Feature Opportunities
                  </h3>
                  <p className="text-xs text-[#737B87] mt-0.5">
                    Realistic missing capabilities identified from codebase gaps. Select any opportunity to synthesize a benchmark in Task Studio.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {selectedRepo.featureOpportunities.map((opp) => (
                    <div
                      key={opp.id}
                      className="border border-[#E7EAF0] rounded-lg p-4 flex flex-col justify-between bg-[#F7F8FA]/40"
                    >
                      <div>
                        <div className="text-[11px] text-[#737B87] flex items-center gap-1.5">
                          <span className="font-semibold text-[#3156D8]">{opp.priority} Priority</span>
                          <span aria-hidden="true">·</span>
                          <span>{opp.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{opp.estimatedDifficulty}</span>
                        </div>
                        <h4 className="text-sm font-bold text-[#17202A] mt-1.5">{opp.title}</h4>
                        <p className="text-xs text-[#4B5563] mt-1.5 leading-relaxed">
                          {opp.rationale}
                        </p>
                        <div className="mt-2.5 text-[11px] font-mono text-[#737B87]">
                          Scope: {opp.targetModules.join(', ')}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCreateBenchmarkFromOpportunity(opp)}
                        className="mt-4 w-full py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Select & Create Benchmark</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* RECOMMENDED TASKS */}
              <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E7EAF0]">
                  <h3 className="text-sm font-semibold text-[#17202A]">Recommended Tasks</h3>
                  <p className="text-xs text-[#737B87] mt-0.5">
                    Structured coding challenges ready for Task Studio synthesis
                  </p>
                </div>
                <div className="divide-y divide-[#E7EAF0]">
                  {selectedRepo.recommendedTasks.map((rec) => {
                    const matchedOpp = selectedRepo.featureOpportunities.find(
                      (o) => o.id === rec.opportunityId
                    );
                    return (
                      <div
                        key={rec.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#17202A]">{rec.title}</div>
                          <div className="text-xs text-[#737B87] mt-0.5">
                            {rec.category} · {rec.difficulty} — {rec.summary}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (matchedOpp) handleCreateBenchmarkFromOpportunity(matchedOpp);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-[#3156D8] border border-[#3156D8]/30 hover:bg-[#EEF2FD] rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Open in Task Studio
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : (
            <section className="bg-white border border-[#E7EAF0] rounded-lg p-8 text-center">
              <FolderGit2 className="w-8 h-8 text-[#3156D8] mx-auto mb-2.5" />
              <h3 className="text-sm font-semibold text-[#17202A]">
                Repository Connected — Analysis Pending
              </h3>
              <p className="text-xs text-[#737B87] mt-1 max-w-md mx-auto">
                Click &ldquo;Analyze Repository&rdquo; above to scan source files, detect dependencies, identify existing features, and uncover feature gap opportunities.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
