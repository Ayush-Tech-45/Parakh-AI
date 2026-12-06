export type TaskCategory =
  | 'API Development'
  | 'Authentication'
  | 'Database Management'
  | 'Performance Optimization'
  | 'Security Enhancement'
  | 'Feature Development'
  | 'Bug Fixing'
  | 'Refactoring';

export type TaskDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Expert';

export type GenerationStrategy =
  | 'Repository-Aware'
  | 'Feature Gap Based'
  | 'Custom Requirements';

export type ValidationStatus = 'pending' | 'running' | 'passed' | 'failed';

export type RepoAnalysisMode = 'simulated_sandbox' | 'live_github_metadata';

export interface RepoFileNode {
  path: string;
  name: string;
  type: 'file' | 'dir';
  size?: string;
  language?: string;
  children?: RepoFileNode[];
}

export interface FeatureOpportunity {
  id: string;
  title: string;
  category: TaskCategory;
  priority: 'High' | 'Medium' | 'Low';
  estimatedDifficulty: TaskDifficulty;
  rationale: string;
  targetModules: string[];
  recommendedPrompt: string;
}

export interface RecommendedTaskSeed {
  id: string;
  title: string;
  category: TaskCategory;
  difficulty: TaskDifficulty;
  summary: string;
  opportunityId: string;
}

export interface RepositoryRecord {
  id: string;
  name: string;
  fullName: string;
  url: string;
  description: string;
  language: string;
  stars: number;
  defaultBranch: string;
  lastAnalyzedAt: string | null;
  status: 'Connected' | 'Analyzed' | 'Analyzing';
  analysisMode: RepoAnalysisMode;
  workspaceId: string;
  readmePreview: string;
  dependencies: { name: string; version: string; purpose: string }[];
  modules: { path: string; summary: string; loc: number }[];
  fileTree: RepoFileNode[];
  existingFeatures: { name: string; module: string; description: string }[];
  featureOpportunities: FeatureOpportunity[];
  techStack: {
    languages: string[];
    frameworks: string[];
    databases: string[];
  };
  testingEnvironment: {
    framework: string;
    runnerCommand: string;
    coverageTool: string;
    existingTestCount: number;
  };
  recommendedTasks: RecommendedTaskSeed[];
}

export interface TaskTestCase {
  id: string;
  name: string;
  type: 'feature' | 'regression' | 'edge_case' | 'negative';
  description: string;
  code: string;
  expectedOutcome: string;
}

export interface TaskStudioConfig {
  repositoryId: string;
  category: TaskCategory;
  difficulty: TaskDifficulty;
  count: 1 | 3 | 5 | 10;
  strategy: GenerationStrategy;
  customInstructions: string;
  selectedOpportunityId?: string;
  options: {
    duplicatePrevention: boolean;
    generateReferenceImplementation: boolean;
    generateFeatureTests: boolean;
    generateRegressionTests: boolean;
    includeEdgeCases: boolean;
    enableNegativeTesting: boolean;
    prepareDockerEnvironment: boolean;
    enableHarborPackaging: boolean;
  };
}

export interface BenchmarkTask {
  id: string;
  title: string;
  slug: string;
  repositoryId: string;
  repositoryName: string;
  workspaceId: string;
  language: string;
  category: TaskCategory;
  difficulty: TaskDifficulty;
  strategy: GenerationStrategy;
  createdAt: string;
  generationDurationMs: number;
  validationStatus: ValidationStatus;
  validationMode: 'not_executed' | 'simulated' | 'harbor_verified';
  harborPrepared: boolean;
  harborRuntimeVerified: boolean;
  overview: {
    description: string;
    problemStatement: string;
    requirements: string[];
    acceptanceCriteria: string[];
    scope: string;
    expectedBehavior: string;
  };
  instructionMd: string;
  referenceSolution: {
    entrypoint: string;
    language: string;
    files: { path: string; content: string }[];
    solveScript: string;
  };
  tests: TaskTestCase[];
  environment: {
    dockerfile: string;
    baseImage: string;
    pythonVersion: string;
    envVars: { key: string; value: string; description: string }[];
    dependencies: string[];
    executionInstructions: string;
  };
  configuration: {
    taskToml: string;
    harborVersion: string;
    author: string;
    timeoutSec: number;
    memoryMb: number;
    cpuCount: number;
    tags: string[];
  };
  lastValidationRunId?: string;
}

export type ValidationStageKey =
  | 'baseline'
  | 'reference_solution'
  | 'feature_tests'
  | 'regression'
  | 'negative_testing'
  | 'reproducibility';

export interface ValidationStageResult {
  key: ValidationStageKey;
  label: string;
  description: string;
  status: 'pending' | 'running' | 'passed' | 'failed';
  durationMs: number;
  passedCount: number;
  failedCount: number;
  details: string;
}

export interface ValidationTestItemResult {
  testId: string;
  name: string;
  type: TaskTestCase['type'];
  status: 'passed' | 'failed' | 'pending';
  durationMs: number;
  message: string;
}

export interface ValidationRun {
  id: string;
  taskId: string;
  taskTitle: string;
  repositoryName: string;
  workspaceId: string;
  startedAt: string;
  durationMs: number;
  environmentLabel: string;
  isSimulated: boolean;
  overallStatus: 'passed' | 'failed' | 'running';
  passedTests: number;
  failedTests: number;
  pendingTests: number;
  errorSummary: string | null;
  stages: ValidationStageResult[];
  testResults: ValidationTestItemResult[];
  logs: string[];
}

export interface HarborPackageValidation {
  isStructurallyValid: boolean;
  isConfigValid: boolean;
  harborCompatibility: 'Structurally Prepared' | 'Verified in Harbor Runtime' | 'Incomplete';
  checks: {
    id: string;
    label: string;
    passed: boolean;
    detail: string;
  }[];
}

export interface ExportRecord {
  id: string;
  taskId: string;
  taskTitle: string;
  workspaceId: string;
  fileName: string;
  exportedAt: string;
  sizeLabel: string;
  compatibilityStatus: 'Structurally Prepared' | 'Verified in Harbor Runtime';
}

export interface ActivityEvent {
  id: string;
  workspaceId: string;
  type: 'analysis' | 'generation' | 'validation' | 'export';
  title: string;
  subtitle: string;
  timestamp: string;
  status: 'success' | 'warning' | 'danger' | 'info';
  targetRoute: string;
}

export interface IntegrationConfig {
  id: 'github' | 'gemini' | 'docker' | 'harbor' | 'pytest';
  name: string;
  category: string;
  description: string;
  status: 'Disconnected' | 'Simulated Mode' | 'Configured (Local)';
  endpointOrTarget: string;
  docSection: string;
  settings: Record<string, string | boolean>;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  route: string;
}

export interface SupportTicket {
  id: string;
  workspaceId: string;
  subject: string;
  message: string;
  createdAt: string;
  status: 'Queued (Local)';
}

export interface WorkspaceOption {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface AppSettings {
  defaultLanguage: string;
  defaultBaseImage: string;
  defaultTimeoutSec: number;
  harborSpecVersion: string;
  requireNegativeTesting: boolean;
  strictReproducibilityRuns: number;
  simulationBannerVisible: boolean;
  profileName: string;
  profileRole: string;
  profileEmail: string;
  profileOrganization: string;
}
