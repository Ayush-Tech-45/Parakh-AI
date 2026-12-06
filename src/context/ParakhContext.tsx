import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_EXPORTS,
  INITIAL_INTEGRATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REPOSITORIES,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
  INITIAL_VALIDATION_RUNS,
  INITIAL_WORKSPACES,
} from '../data/seedData';
import { exportHarborPackageZip } from '../services/exportService';
import { synthesizeBenchmarks } from '../services/generatorService';
import { connectGitHubRepository } from '../services/githubService';
import { buildSimulatedValidationResult } from '../services/validationService';
import type {
  ActivityEvent,
  AppSettings,
  BenchmarkTask,
  ExportRecord,
  IntegrationConfig,
  NotificationItem,
  RepositoryRecord,
  TaskStudioConfig,
  ValidationRun,
  WorkspaceOption,
} from '../types/parakh';
import { generateTaskId } from '../utils/benchmarkLogic';

const STORAGE_KEY = 'parakh_ai_workspace_v1';

interface PersistedState {
  repositories: RepositoryRecord[];
  tasks: BenchmarkTask[];
  validationRuns: ValidationRun[];
  exports: ExportRecord[];
  activities: ActivityEvent[];
  integrations: IntegrationConfig[];
  notifications: NotificationItem[];
  settings: AppSettings;
  activeWorkspaceId: string;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        repositories: parsed.repositories ?? INITIAL_REPOSITORIES,
        tasks: parsed.tasks ?? INITIAL_TASKS,
        validationRuns: parsed.validationRuns ?? INITIAL_VALIDATION_RUNS,
        exports: parsed.exports ?? INITIAL_EXPORTS,
        activities: parsed.activities ?? INITIAL_ACTIVITIES,
        integrations: parsed.integrations ?? INITIAL_INTEGRATIONS,
        notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
        settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
        activeWorkspaceId: parsed.activeWorkspaceId ?? 'ws-core',
      };
    }
  } catch {
    // Fallback to initial seed data
  }
  return {
    repositories: INITIAL_REPOSITORIES,
    tasks: INITIAL_TASKS,
    validationRuns: INITIAL_VALIDATION_RUNS,
    exports: INITIAL_EXPORTS,
    activities: INITIAL_ACTIVITIES,
    integrations: INITIAL_INTEGRATIONS,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
    activeWorkspaceId: 'ws-core',
  };
}

interface StudioPreselect {
  repositoryId?: string;
  opportunityId?: string;
  category?: TaskStudioConfig['category'];
  difficulty?: TaskStudioConfig['difficulty'];
  customInstructions?: string;
}

interface ParakhContextValue {
  repositories: RepositoryRecord[];
  tasks: BenchmarkTask[];
  validationRuns: ValidationRun[];
  exports: ExportRecord[];
  activities: ActivityEvent[];
  integrations: IntegrationConfig[];
  notifications: NotificationItem[];
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  settings: AppSettings;
  studioPreselect: StudioPreselect | null;
  setStudioPreselect: (val: StudioPreselect | null) => void;
  setActiveWorkspaceId: (id: string) => void;
  connectRepository: (url: string) => Promise<{ repository: RepositoryRecord; note: string }>;
  markRepositoryAnalyzed: (repoId: string) => void;
  generateBenchmarks: (config: TaskStudioConfig) => BenchmarkTask[];
  updateTask: (taskId: string, updater: (prev: BenchmarkTask) => BenchmarkTask) => void;
  duplicateTask: (taskId: string) => BenchmarkTask | null;
  deleteTask: (taskId: string) => void;
  runTaskValidation: (taskId: string, simulateFailure?: boolean) => ValidationRun | null;
  exportTaskHarborZip: (taskId: string) => Promise<ExportRecord | null>;
  updateIntegration: (id: IntegrationConfig['id'], patch: Partial<IntegrationConfig>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const ParakhContext = createContext<ParakhContextValue | null>(null);

export function ParakhProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [studioPreselect, setStudioPreselect] = useState<StudioPreselect | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const addActivity = (
    prev: PersistedState,
    event: Omit<ActivityEvent, 'id' | 'timestamp'>
  ): ActivityEvent[] => [
    {
      ...event,
      id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    },
    ...prev.activities.slice(0, 24),
  ];

  const setActiveWorkspaceId = (id: string) => {
    setState((prev) => ({ ...prev, activeWorkspaceId: id }));
  };

  const connectRepository = async (url: string) => {
    const result = await connectGitHubRepository(url, state.activeWorkspaceId);
    setState((prev) => {
      const exists = prev.repositories.some(
        (r) => r.fullName.toLowerCase() === result.repository.fullName.toLowerCase()
      );
      const nextRepos = exists
        ? prev.repositories.map((r) =>
            r.fullName.toLowerCase() === result.repository.fullName.toLowerCase()
              ? { ...result.repository, id: r.id }
              : r
          )
        : [result.repository, ...prev.repositories];

      return {
        ...prev,
        repositories: nextRepos,
        activities: addActivity(prev, {
          type: 'analysis',
          title: `Connected repository ${result.repository.fullName}`,
          subtitle: `${result.repository.language} · Ready for repository analysis`,
          status: 'info',
          targetRoute: '/repositories',
        }),
      };
    });
    return result;
  };

  const markRepositoryAnalyzed = (repoId: string) => {
    setState((prev) => {
      const target = prev.repositories.find((r) => r.id === repoId);
      const nextRepos = prev.repositories.map((r) =>
        r.id === repoId
          ? {
              ...r,
              status: 'Analyzed' as const,
              lastAnalyzedAt: new Date().toISOString(),
            }
          : r
      );
      return {
        ...prev,
        repositories: nextRepos,
        activities: target
          ? addActivity(prev, {
              type: 'analysis',
              title: `Analyzed ${target.fullName}`,
              subtitle: `Detected ${target.existingFeatures.length} existing features & ${target.featureOpportunities.length} opportunities`,
              status: 'success',
              targetRoute: '/repositories',
            })
          : prev.activities,
      };
    });
  };

  const generateBenchmarks = (config: TaskStudioConfig): BenchmarkTask[] => {
    const repo = state.repositories.find((r) => r.id === config.repositoryId);
    if (!repo) return [];
    const generated = synthesizeBenchmarks(repo, config, state.tasks);
    setState((prev) => ({
      ...prev,
      tasks: [...generated, ...prev.tasks],
      activities: addActivity(prev, {
        type: 'generation',
        title:
          generated.length === 1
            ? `Generated benchmark: ${generated[0].title}`
            : `Generated ${generated.length} benchmarks from ${repo.fullName}`,
        subtitle: `${config.difficulty} · Pending validation`,
        status: 'info',
        targetRoute: `/tasks/${generated[0]?.id ?? ''}`,
      }),
      notifications: [
        {
          id: `notif-${Date.now().toString(36)}`,
          title: `${generated.length} Benchmark Task(s) Generated`,
          description: `${generated[0]?.title ?? 'Task'} awaits validation in Validation Center.`,
          timestamp: 'Just now',
          read: false,
          route: `/tasks/${generated[0]?.id ?? ''}`,
        },
        ...prev.notifications,
      ],
    }));
    return generated;
  };

  const updateTask = (taskId: string, updater: (prev: BenchmarkTask) => BenchmarkTask) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? updater(t) : t)),
    }));
  };

  const duplicateTask = (taskId: string): BenchmarkTask | null => {
    const source = state.tasks.find((t) => t.id === taskId);
    if (!source) return null;
    const newId = generateTaskId(
      `${source.title} Copy`,
      state.tasks.map((t) => t.id)
    );
    const cloned: BenchmarkTask = {
      ...source,
      id: newId,
      title: `${source.title} (Copy)`,
      createdAt: new Date().toISOString(),
      validationStatus: 'pending',
      validationMode: 'not_executed',
      harborRuntimeVerified: false,
      lastValidationRunId: undefined,
      configuration: {
        ...source.configuration,
        taskToml: source.configuration.taskToml.replace(`id = "${source.id}"`, `id = "${newId}"`),
      },
    };
    setState((prev) => ({
      ...prev,
      tasks: [cloned, ...prev.tasks],
      activities: addActivity(prev, {
        type: 'generation',
        title: `Duplicated ${source.id} -> ${newId}`,
        subtitle: 'Reset to pending validation',
        status: 'info',
        targetRoute: `/tasks/${newId}`,
      }),
    }));
    return cloned;
  };

  const deleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const runTaskValidation = (
    taskId: string,
    simulateFailure = false
  ): ValidationRun | null => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const run = buildSimulatedValidationResult(task, simulateFailure);
    setState((prev) => ({
      ...prev,
      validationRuns: [run, ...prev.validationRuns],
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              validationStatus: run.overallStatus,
              validationMode: 'simulated',
              lastValidationRunId: run.id,
            }
          : t
      ),
      activities: addActivity(prev, {
        type: 'validation',
        title: `${run.overallStatus === 'passed' ? 'Validated' : 'Failed validation'}: ${task.title}`,
        subtitle: `${run.passedTests} passed, ${run.failedTests} failed (Simulated)`,
        status: run.overallStatus === 'passed' ? 'success' : 'danger',
        targetRoute: '/validation',
      }),
    }));
    return run;
  };

  const exportTaskHarborZip = async (taskId: string): Promise<ExportRecord | null> => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const { fileName, sizeLabel } = await exportHarborPackageZip(task);
    const record: ExportRecord = {
      id: `exp-${Date.now().toString(36)}`,
      taskId: task.id,
      taskTitle: task.title,
      fileName,
      exportedAt: new Date().toISOString(),
      sizeLabel,
      compatibilityStatus: task.harborRuntimeVerified
        ? 'Verified in Harbor Runtime'
        : 'Structurally Prepared',
    };
    setState((prev) => ({
      ...prev,
      exports: [record, ...prev.exports],
      activities: addActivity(prev, {
        type: 'export',
        title: `Exported Harbor ZIP ${fileName}`,
        subtitle: `${record.compatibilityStatus} · ${sizeLabel}`,
        status: 'info',
        targetRoute: `/export/${task.id}`,
      }),
    }));
    return record;
  };

  const updateIntegration = (
    id: IntegrationConfig['id'],
    patch: Partial<IntegrationConfig>
  ) => {
    setState((prev) => ({
      ...prev,
      integrations: prev.integrations.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      repositories: INITIAL_REPOSITORIES,
      tasks: INITIAL_TASKS,
      validationRuns: INITIAL_VALIDATION_RUNS,
      exports: INITIAL_EXPORTS,
      activities: INITIAL_ACTIVITIES,
      integrations: INITIAL_INTEGRATIONS,
      notifications: INITIAL_NOTIFICATIONS,
      settings: INITIAL_SETTINGS,
      activeWorkspaceId: 'ws-core',
    };
    setState(fresh);
  };

  const value = useMemo<ParakhContextValue>(
    () => ({
      repositories: state.repositories,
      tasks: state.tasks,
      validationRuns: state.validationRuns,
      exports: state.exports,
      activities: state.activities,
      integrations: state.integrations,
      notifications: state.notifications,
      workspaces: INITIAL_WORKSPACES,
      activeWorkspaceId: state.activeWorkspaceId,
      settings: state.settings,
      studioPreselect,
      setStudioPreselect,
      setActiveWorkspaceId,
      connectRepository,
      markRepositoryAnalyzed,
      generateBenchmarks,
      updateTask,
      duplicateTask,
      deleteTask,
      runTaskValidation,
      exportTaskHarborZip,
      updateIntegration,
      updateSettings,
      markAllNotificationsRead,
      resetDemoData,
    }),
    [state, studioPreselect]
  );

  return <ParakhContext.Provider value={value}>{children}</ParakhContext.Provider>;
}

export function useParakh() {
  const ctx = useContext(ParakhContext);
  if (!ctx) throw new Error('useParakh must be used within ParakhProvider');
  return ctx;
}
