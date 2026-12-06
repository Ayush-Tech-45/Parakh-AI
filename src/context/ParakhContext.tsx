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
  SupportTicket,
  TaskStudioConfig,
  ValidationRun,
  WorkspaceOption,
} from '../types/parakh';
import { filterByWorkspace, generateTaskId } from '../utils/benchmarkLogic';

const STORAGE_KEY = 'parakh_ai_workspace_v1';

interface PersistedState {
  repositories: RepositoryRecord[];
  tasks: BenchmarkTask[];
  validationRuns: ValidationRun[];
  exports: ExportRecord[];
  activities: ActivityEvent[];
  integrations: IntegrationConfig[];
  notifications: NotificationItem[];
  supportTickets: SupportTicket[];
  settings: AppSettings;
  activeWorkspaceId: string;
}

function hydratePersistedState(parsed: Partial<PersistedState>): PersistedState {
  const repositories = (parsed.repositories ?? INITIAL_REPOSITORIES).map((r) => ({
    ...r,
    workspaceId: r.workspaceId || 'ws-core',
  }));
  const repoWsMap = new Map(repositories.map((r) => [r.id, r.workspaceId]));

  const tasks = (parsed.tasks ?? INITIAL_TASKS).map((t) => ({
    ...t,
    workspaceId: t.workspaceId || repoWsMap.get(t.repositoryId) || 'ws-core',
  }));
  const taskWsMap = new Map(tasks.map((t) => [t.id, t.workspaceId]));

  const validationRuns = (parsed.validationRuns ?? INITIAL_VALIDATION_RUNS).map((run) => ({
    ...run,
    workspaceId: run.workspaceId || taskWsMap.get(run.taskId) || 'ws-core',
  }));

  const exports = (parsed.exports ?? INITIAL_EXPORTS).map((exp) => ({
    ...exp,
    workspaceId: exp.workspaceId || taskWsMap.get(exp.taskId) || 'ws-core',
  }));

  const activities = (parsed.activities ?? INITIAL_ACTIVITIES).map((act) => ({
    ...act,
    workspaceId:
      act.workspaceId ||
      (act.title.includes('JWT Revocation') || act.subtitle.includes('edge-auth-gateway')
        ? 'ws-sec'
        : 'ws-core'),
  }));

  const notifications = (parsed.notifications ?? INITIAL_NOTIFICATIONS).map((n) => ({
    ...n,
    workspaceId:
      n.workspaceId ||
      (n.description.includes('prk-gateway-revoke-01') || n.title.includes('JWT')
        ? 'ws-sec'
        : 'ws-core'),
  }));

  const supportTickets = (parsed.supportTickets ?? []).map((ticket) => ({
    ...ticket,
    workspaceId: ticket.workspaceId || 'ws-core',
  }));

  const storedIntegrations = new Map(
    (parsed.integrations ?? []).map((item) => [item.id, item])
  );
  const integrations = INITIAL_INTEGRATIONS.map((base) => {
    const saved = storedIntegrations.get(base.id);
    if (!saved) return base;
    return {
      ...base,
      ...saved,
      settings: { ...base.settings, ...(saved.settings ?? {}) },
    };
  });

  const validWorkspaceIds = new Set(INITIAL_WORKSPACES.map((w) => w.id));
  const activeWorkspaceId =
    parsed.activeWorkspaceId && validWorkspaceIds.has(parsed.activeWorkspaceId)
      ? parsed.activeWorkspaceId
      : 'ws-core';

  return {
    repositories,
    tasks,
    validationRuns,
    exports,
    activities,
    integrations,
    notifications,
    supportTickets,
    settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
    activeWorkspaceId,
  };
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return hydratePersistedState(parsed);
    }
  } catch {
    // Fallback to initial seed data
  }
  return hydratePersistedState({});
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
  supportTickets: SupportTicket[];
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
  submitSupportRequest: (
    subject: string,
    message: string
  ) => { ok: boolean; ticket?: SupportTicket; error?: string };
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
    ...prev.activities.slice(0, 49),
  ];

  const setActiveWorkspaceId = (id: string) => {
    setStudioPreselect(null);
    setState((prev) => ({ ...prev, activeWorkspaceId: id }));
  };

  const connectRepository = async (url: string) => {
    const targetWorkspaceId = state.activeWorkspaceId;
    const result = await connectGitHubRepository(url, targetWorkspaceId);
    setState((prev) => {
      const existsInWorkspace = prev.repositories.some(
        (r) =>
          r.workspaceId === targetWorkspaceId &&
          r.fullName.toLowerCase() === result.repository.fullName.toLowerCase()
      );
      const nextRepos = existsInWorkspace
        ? prev.repositories.map((r) =>
            r.workspaceId === targetWorkspaceId &&
            r.fullName.toLowerCase() === result.repository.fullName.toLowerCase()
              ? { ...result.repository, id: r.id, workspaceId: targetWorkspaceId }
              : r
          )
        : [result.repository, ...prev.repositories];

      return {
        ...prev,
        repositories: nextRepos,
        activities: addActivity(prev, {
          workspaceId: targetWorkspaceId,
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
              workspaceId: target.workspaceId,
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
    const repo = state.repositories.find(
      (r) => r.id === config.repositoryId && r.workspaceId === state.activeWorkspaceId
    );
    if (!repo) return [];
    const generated = synthesizeBenchmarks(repo, config, state.tasks, state.settings);
    setState((prev) => ({
      ...prev,
      tasks: [...generated, ...prev.tasks],
      activities: addActivity(prev, {
        workspaceId: repo.workspaceId,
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
          workspaceId: repo.workspaceId,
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
    const source = state.tasks.find(
      (t) => t.id === taskId && t.workspaceId === state.activeWorkspaceId
    );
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
        workspaceId: source.workspaceId,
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
      tasks: prev.tasks.filter(
        (t) => !(t.id === taskId && t.workspaceId === prev.activeWorkspaceId)
      ),
    }));
  };

  const runTaskValidation = (
    taskId: string,
    simulateFailure = false
  ): ValidationRun | null => {
    const task = state.tasks.find(
      (t) => t.id === taskId && t.workspaceId === state.activeWorkspaceId
    );
    if (!task) return null;
    const run = buildSimulatedValidationResult(task, simulateFailure, state.settings);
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
        workspaceId: task.workspaceId,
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
    const task = state.tasks.find(
      (t) => t.id === taskId && t.workspaceId === state.activeWorkspaceId
    );
    if (!task) return null;
    const { fileName, sizeLabel } = await exportHarborPackageZip(task);
    const record: ExportRecord = {
      id: `exp-${Date.now().toString(36)}`,
      taskId: task.id,
      taskTitle: task.title,
      workspaceId: task.workspaceId,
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
        workspaceId: task.workspaceId,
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
      notifications: prev.notifications.map((n) =>
        n.workspaceId === prev.activeWorkspaceId ? { ...n, read: true } : n
      ),
    }));
  };

  const submitSupportRequest = (
    subject: string,
    message: string
  ): { ok: boolean; ticket?: SupportTicket; error?: string } => {
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (!cleanSubject || !cleanMessage) {
      return { ok: false, error: 'Subject and details are required.' };
    }

    const ticket: SupportTicket = {
      id: `sup-${Date.now().toString(36)}`,
      workspaceId: state.activeWorkspaceId,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
      status: 'Queued (Local)',
    };

    const nextState: PersistedState = {
      ...state,
      supportTickets: [ticket, ...state.supportTickets],
      activities: addActivity(state, {
        workspaceId: state.activeWorkspaceId,
        type: 'analysis',
        title: `Support request logged: ${cleanSubject}`,
        subtitle: 'Stored in workspace support queue',
        status: 'info',
        targetRoute: '/support',
      }),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      const verifiedRaw = localStorage.getItem(STORAGE_KEY);
      if (!verifiedRaw) {
        return { ok: false, error: 'Unable to verify local storage persistence.' };
      }
      setState(nextState);
      return { ok: true, ticket };
    } catch {
      return { ok: false, error: 'Failed to persist support request to local storage.' };
    }
  };

  const resetDemoData = () => {
    setStudioPreselect(null);
    setState(hydratePersistedState({}));
  };

  const workspaceRepositories = useMemo(
    () => filterByWorkspace(state.repositories, state.activeWorkspaceId),
    [state.repositories, state.activeWorkspaceId]
  );
  const workspaceTasks = useMemo(
    () => filterByWorkspace(state.tasks, state.activeWorkspaceId),
    [state.tasks, state.activeWorkspaceId]
  );
  const workspaceRuns = useMemo(
    () => filterByWorkspace(state.validationRuns, state.activeWorkspaceId),
    [state.validationRuns, state.activeWorkspaceId]
  );
  const workspaceExports = useMemo(
    () => filterByWorkspace(state.exports, state.activeWorkspaceId),
    [state.exports, state.activeWorkspaceId]
  );
  const workspaceActivities = useMemo(
    () => filterByWorkspace(state.activities, state.activeWorkspaceId),
    [state.activities, state.activeWorkspaceId]
  );
  const workspaceNotifications = useMemo(
    () => filterByWorkspace(state.notifications, state.activeWorkspaceId),
    [state.notifications, state.activeWorkspaceId]
  );
  const workspaceSupportTickets = useMemo(
    () => filterByWorkspace(state.supportTickets, state.activeWorkspaceId),
    [state.supportTickets, state.activeWorkspaceId]
  );

  const value = useMemo<ParakhContextValue>(
    () => ({
      repositories: workspaceRepositories,
      tasks: workspaceTasks,
      validationRuns: workspaceRuns,
      exports: workspaceExports,
      activities: workspaceActivities,
      integrations: state.integrations,
      notifications: workspaceNotifications,
      supportTickets: workspaceSupportTickets,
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
      submitSupportRequest,
      resetDemoData,
    }),
    [
      workspaceRepositories,
      workspaceTasks,
      workspaceRuns,
      workspaceExports,
      workspaceActivities,
      state.integrations,
      workspaceNotifications,
      workspaceSupportTickets,
      state.activeWorkspaceId,
      state.settings,
      studioPreselect,
    ]
  );

  return <ParakhContext.Provider value={value}>{children}</ParakhContext.Provider>;
}

export function useParakh() {
  const ctx = useContext(ParakhContext);
  if (!ctx) throw new Error('useParakh must be used within ParakhProvider');
  return ctx;
}
