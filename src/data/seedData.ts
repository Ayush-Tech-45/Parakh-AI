import type {
  ActivityEvent,
  AppSettings,
  BenchmarkTask,
  ExportRecord,
  IntegrationConfig,
  NotificationItem,
  RepositoryRecord,
  ValidationRun,
  WorkspaceOption,
} from '../types/parakh';
import {
  buildHarborSolveScript,
  buildRepoDockerfile,
  generateTaskToml,
} from '../utils/benchmarkLogic';

export const SAMPLE_SMS_REPO_TEMPLATE: Omit<RepositoryRecord, 'lastAnalyzedAt' | 'status'> = {
  id: 'repo-student-mgmt',
  name: 'student-management-system',
  fullName: 'parakh-demo/student-management-system',
  url: 'https://github.com/parakh-demo/student-management-system',
  description:
    'Modular FastAPI & SQLAlchemy academic administration service managing student enrollment, authentication, courses, and analytics.',
  language: 'Python',
  stars: 418,
  defaultBranch: 'main',
  analysisMode: 'simulated_sandbox',
  workspaceId: 'ws-core',
  readmePreview: `# Student Management System

A production-structured academic portal built with FastAPI, SQLAlchemy 2.0, and Pydantic v2.

## Core Modules
- **Authentication**: JWT bearer login, role-based access control (Admin, Faculty, Student).
- **Student Profiles**: Enrollment lifecycle, guardian contacts, academic standing.
- **Course Management**: Course catalog, credit weights, faculty assignments, rosters.
- **Dashboard**: Real-time enrollment KPIs and GPA distribution summary.

## Quickstart
\`\`\`bash
pip install -r requirements.txt
uvicorn app.main:app --reload
pytest -v
\`\`\``,
  dependencies: [
    { name: 'fastapi', version: '0.115.0', purpose: 'REST API routing and OpenAPI schema' },
    { name: 'sqlalchemy', version: '2.0.35', purpose: 'ORM models and relational persistence' },
    { name: 'pydantic', version: '2.9.2', purpose: 'Request and response schema validation' },
    { name: 'pyjwt', version: '2.9.0', purpose: 'Bearer token signing and RBAC claims' },
    { name: 'pytest', version: '8.3.3', purpose: 'Automated unit and integration test suite' },
    { name: 'httpx', version: '0.27.2', purpose: 'FastAPI TestClient async transport' },
  ],
  modules: [
    { path: 'app/auth/jwt_handler.py', summary: 'JWT issuance, password hashing, and role guards', loc: 184 },
    { path: 'app/students/router.py', summary: 'Student CRUD endpoints and enrollment filters', loc: 246 },
    { path: 'app/courses/service.py', summary: 'Course registration, capacity validation, faculty mapping', loc: 312 },
    { path: 'app/dashboard/metrics.py', summary: 'Enrollment summaries and department averages', loc: 142 },
    { path: 'app/db/models.py', summary: 'SQLAlchemy declarative base models', loc: 218 },
    { path: 'tests/test_courses.py', summary: 'Existing integration tests for course & student flows', loc: 195 },
  ],
  fileTree: [
    {
      path: 'app',
      name: 'app',
      type: 'dir',
      children: [
        { path: 'app/main.py', name: 'main.py', type: 'file', size: '2.4 KB', language: 'Python' },
        {
          path: 'app/auth',
          name: 'auth',
          type: 'dir',
          children: [
            { path: 'app/auth/jwt_handler.py', name: 'jwt_handler.py', type: 'file', size: '5.1 KB', language: 'Python' },
            { path: 'app/auth/router.py', name: 'router.py', type: 'file', size: '3.8 KB', language: 'Python' },
          ],
        },
        {
          path: 'app/students',
          name: 'students',
          type: 'dir',
          children: [
            { path: 'app/students/router.py', name: 'router.py', type: 'file', size: '6.9 KB', language: 'Python' },
            { path: 'app/students/schemas.py', name: 'schemas.py', type: 'file', size: '2.7 KB', language: 'Python' },
          ],
        },
        {
          path: 'app/courses',
          name: 'courses',
          type: 'dir',
          children: [
            { path: 'app/courses/service.py', name: 'service.py', type: 'file', size: '8.3 KB', language: 'Python' },
            { path: 'app/courses/router.py', name: 'router.py', type: 'file', size: '4.2 KB', language: 'Python' },
          ],
        },
        { path: 'app/dashboard/metrics.py', name: 'metrics.py', type: 'file', size: '4.1 KB', language: 'Python' },
        { path: 'app/db/models.py', name: 'models.py', type: 'file', size: '6.4 KB', language: 'Python' },
      ],
    },
    {
      path: 'tests',
      name: 'tests',
      type: 'dir',
      children: [
        { path: 'tests/conftest.py', name: 'conftest.py', type: 'file', size: '2.2 KB', language: 'Python' },
        { path: 'tests/test_auth.py', name: 'test_auth.py', type: 'file', size: '3.6 KB', language: 'Python' },
        { path: 'tests/test_students.py', name: 'test_students.py', type: 'file', size: '4.0 KB', language: 'Python' },
        { path: 'tests/test_courses.py', name: 'test_courses.py', type: 'file', size: '5.3 KB', language: 'Python' },
      ],
    },
    { path: 'requirements.txt', name: 'requirements.txt', type: 'file', size: '0.4 KB' },
    { path: 'README.md', name: 'README.md', type: 'file', size: '1.8 KB' },
  ],
  existingFeatures: [
    {
      name: 'Authentication',
      module: 'app/auth/jwt_handler.py',
      description: 'JWT token issuance, bcrypt password hashing, and role-based route dependencies.',
    },
    {
      name: 'Student Profiles',
      module: 'app/students/router.py',
      description: 'Student registration, academic profile retrieval, and status updates.',
    },
    {
      name: 'Course Management',
      module: 'app/courses/service.py',
      description: 'Course creation, prerequisite validation, and student-course enrollment linking.',
    },
    {
      name: 'Dashboard',
      module: 'app/dashboard/metrics.py',
      description: 'Aggregate enrollment counts, active course totals, and departmental GPA metrics.',
    },
  ],
  featureOpportunities: [
    {
      id: 'opp-attendance-monthly',
      title: 'Attendance Tracking and Monthly Reports',
      category: 'Feature Development',
      priority: 'High',
      estimatedDifficulty: 'Medium',
      rationale:
        'Courses and enrollments exist in app/db/models.py, but there is no attendance record schema, daily marking endpoint, or monthly attendance aggregation report.',
      targetModules: ['app/db/models.py', 'app/attendance/', 'app/dashboard/metrics.py'],
      recommendedPrompt:
        'Implement daily student attendance marking per enrolled course with duplicate-date protection, role authorization (Faculty/Admin), and monthly summary report endpoints including attendance percentage and CSV export.',
    },
    {
      id: 'opp-gradebook-export',
      title: 'Weighted Gradebook & Transcript PDF/CSV Export',
      category: 'API Development',
      priority: 'Medium',
      estimatedDifficulty: 'Hard',
      rationale:
        'Dashboard computes basic GPA averages, but lacks assignment weightings and deterministic transcript export endpoints.',
      targetModules: ['app/courses/service.py', 'app/students/router.py'],
      recommendedPrompt:
        'Add weighted assessment grading rules per course and an idempotent transcript export endpoint with strict rounding invariants.',
    },
    {
      id: 'opp-rbac-audit',
      title: 'Immutable Admin Audit Trail & Rate Guard',
      category: 'Security Enhancement',
      priority: 'Medium',
      estimatedDifficulty: 'Medium',
      rationale:
        'Sensitive student profile updates currently mutate records without recording actor ID, timestamp, or field diffs.',
      targetModules: ['app/auth/jwt_handler.py', 'app/students/router.py'],
      recommendedPrompt:
        'Introduce an append-only audit log table capturing actor identity and modified fields on student and course mutations.',
    },
  ],
  techStack: {
    languages: ['Python 3.11', 'SQL'],
    frameworks: ['FastAPI', 'SQLAlchemy 2.0', 'Pydantic v2'],
    databases: ['SQLite (Dev/Test)', 'PostgreSQL-compatible'],
  },
  testingEnvironment: {
    framework: 'pytest 8.3.3',
    runnerCommand: 'pytest -v --tb=short',
    coverageTool: 'pytest-cov',
    existingTestCount: 24,
  },
  recommendedTasks: [
    {
      id: 'rec-attendance',
      title: 'Attendance Tracking and Monthly Reports',
      category: 'Feature Development',
      difficulty: 'Medium',
      summary:
        'Build attendance recording endpoints, enrollment checks, and monthly percentage rollup reports.',
      opportunityId: 'opp-attendance-monthly',
    },
    {
      id: 'rec-gradebook',
      title: 'Weighted Gradebook & Transcript Export',
      category: 'API Development',
      difficulty: 'Hard',
      summary:
        'Implement weighted course grading components and verified transcript serialization.',
      opportunityId: 'opp-gradebook-export',
    },
    {
      id: 'rec-audit',
      title: 'Immutable Admin Audit Trail',
      category: 'Security Enhancement',
      difficulty: 'Medium',
      summary:
        'Add tamper-evident audit logging for student profile and role mutations.',
      opportunityId: 'opp-rbac-audit',
    },
  ],
};

export const INITIAL_WORKSPACES: WorkspaceOption[] = [
  {
    id: 'ws-core',
    name: 'Core Engineering',
    slug: 'core-engineering',
    description: 'Primary benchmark generation and validation workspace',
  },
  {
    id: 'ws-eval',
    name: 'Agent Eval Lab',
    slug: 'agent-eval-lab',
    description: 'Multi-language coding agent evaluation suites',
  },
  {
    id: 'ws-sec',
    name: 'Security Benchmarks',
    slug: 'security-benchmarks',
    description: 'RBAC, auth hardening, and negative-testing tasks',
  },
];

export const INITIAL_REPOSITORIES: RepositoryRecord[] = [
  {
    id: 'repo-flask',
    name: 'flask',
    fullName: 'pallets/flask',
    url: 'https://github.com/pallets/flask',
    description: 'The Python micro framework for building web applications.',
    language: 'Python',
    stars: 68420,
    defaultBranch: 'main',
    lastAnalyzedAt: '2026-12-05T18:20:00.000Z',
    status: 'Analyzed',
    analysisMode: 'simulated_sandbox',
    workspaceId: 'ws-core',
    readmePreview:
      '# Flask\n\nFlask is a lightweight WSGI web application framework designed to make getting started quick and easy, with the ability to scale up to complex applications.',
    dependencies: [
      { name: 'werkzeug', version: '>=3.0.0', purpose: 'WSGI utility library' },
      { name: 'jinja2', version: '>=3.1.2', purpose: 'HTML template engine' },
      { name: 'click', version: '>=8.1.3', purpose: 'CLI command toolkit' },
      { name: 'pytest', version: '>=8.0.0', purpose: 'Unit & functional test runner' },
    ],
    modules: [
      { path: 'src/flask/app.py', summary: 'Core Flask application class & WSGI dispatch', loc: 1420 },
      { path: 'src/flask/blueprints.py', summary: 'Modular blueprint registration & routing', loc: 590 },
      { path: 'src/flask/sessions.py', summary: 'Signed cookie session interface', loc: 410 },
    ],
    fileTree: [
      {
        path: 'src/flask',
        name: 'src/flask',
        type: 'dir',
        children: [
          { path: 'src/flask/app.py', name: 'app.py', type: 'file', size: '48 KB', language: 'Python' },
          { path: 'src/flask/blueprints.py', name: 'blueprints.py', type: 'file', size: '19 KB', language: 'Python' },
          { path: 'src/flask/sessions.py', name: 'sessions.py', type: 'file', size: '14 KB', language: 'Python' },
        ],
      },
      {
        path: 'tests',
        name: 'tests',
        type: 'dir',
        children: [
          { path: 'tests/test_basic.py', name: 'test_basic.py', type: 'file', size: '24 KB', language: 'Python' },
          { path: 'tests/test_blueprints.py', name: 'test_blueprints.py', type: 'file', size: '17 KB', language: 'Python' },
        ],
      },
    ],
    existingFeatures: [
      { name: 'Blueprint Routing', module: 'src/flask/blueprints.py', description: 'Nested URL prefix and subdomain routing.' },
      { name: 'Signed Sessions', module: 'src/flask/sessions.py', description: 'HMAC-signed cookie session serialization.' },
    ],
    featureOpportunities: [
      {
        id: 'opp-flask-etag',
        title: 'Conditional ETag Caching Decorator',
        category: 'Performance Optimization',
        priority: 'High',
        estimatedDifficulty: 'Hard',
        rationale: 'Route handlers lack a declarative ETag conditional response decorator handling 304 Not Modified.',
        targetModules: ['src/flask/helpers.py', 'src/flask/wrappers.py'],
        recommendedPrompt:
          'Add an @etag_cache decorator supporting strong/weak ETag generation and If-None-Match 304 short-circuiting.',
      },
    ],
    techStack: {
      languages: ['Python 3.11'],
      frameworks: ['Flask', 'Werkzeug', 'Jinja2'],
      databases: ['None (WSGI Core)'],
    },
    testingEnvironment: {
      framework: 'pytest 8.2.0',
      runnerCommand: 'pytest -v',
      coverageTool: 'coverage.py',
      existingTestCount: 412,
    },
    recommendedTasks: [
      {
        id: 'rec-flask-etag',
        title: 'Conditional ETag Caching Decorator',
        category: 'Performance Optimization',
        difficulty: 'Hard',
        summary: 'Implement HTTP ETag validation and 304 Not Modified short-circuiting.',
        opportunityId: 'opp-flask-etag',
      },
    ],
  },
  {
    id: 'repo-httpx',
    name: 'httpx',
    fullName: 'encode/httpx',
    url: 'https://github.com/encode/httpx',
    description: 'A next generation HTTP client for Python.',
    language: 'Python',
    stars: 13680,
    defaultBranch: 'master',
    lastAnalyzedAt: '2026-12-04T14:15:00.000Z',
    status: 'Analyzed',
    analysisMode: 'simulated_sandbox',
    workspaceId: 'ws-core',
    readmePreview: '# HTTPX\n\nHTTPX is a fully featured HTTP client for Python 3, providing sync and async APIs, and support for both HTTP/1.1 and HTTP/2.',
    dependencies: [
      { name: 'httpcore', version: '>=1.0.5', purpose: 'Low-level transport layer' },
      { name: 'anyio', version: '>=4.0.0', purpose: 'Async concurrency compatibility' },
      { name: 'pytest', version: '>=8.1.0', purpose: 'Async & sync test suite' },
    ],
    modules: [
      { path: 'httpx/_client.py', summary: 'Sync and AsyncClient request lifecycle', loc: 1120 },
      { path: 'httpx/_auth.py', summary: 'Basic, Digest, and FunctionAuth flows', loc: 340 },
    ],
    fileTree: [
      {
        path: 'httpx',
        name: 'httpx',
        type: 'dir',
        children: [
          { path: 'httpx/_client.py', name: '_client.py', type: 'file', size: '39 KB', language: 'Python' },
          { path: 'httpx/_auth.py', name: '_auth.py', type: 'file', size: '11 KB', language: 'Python' },
        ],
      },
    ],
    existingFeatures: [
      { name: 'Async Client Transport', module: 'httpx/_client.py', description: 'Connection pooling with sync/async parity.' },
      { name: 'Digest Auth Flow', module: 'httpx/_auth.py', description: 'Generator-based challenge-response auth.' },
    ],
    featureOpportunities: [
      {
        id: 'opp-httpx-retry',
        title: 'Jittered Exponential Retry Transport Hook',
        category: 'API Development',
        priority: 'High',
        estimatedDifficulty: 'Medium',
        rationale: 'Default transport does not include configurable Retry-After header backoff policies.',
        targetModules: ['httpx/_transports/default.py'],
        recommendedPrompt:
          'Implement an opt-in RetryPolicy supporting Retry-After parsing and idempotent method filtering.',
      },
    ],
    techStack: {
      languages: ['Python 3.11'],
      frameworks: ['HTTPCore', 'AnyIO'],
      databases: ['None'],
    },
    testingEnvironment: {
      framework: 'pytest 8.1.0',
      runnerCommand: 'pytest -q',
      coverageTool: 'pytest-cov',
      existingTestCount: 318,
    },
    recommendedTasks: [
      {
        id: 'rec-httpx-retry',
        title: 'Jittered Exponential Retry Transport Hook',
        category: 'API Development',
        difficulty: 'Medium',
        summary: 'Add idempotent HTTP retry transport respecting Retry-After headers.',
        opportunityId: 'opp-httpx-retry',
      },
    ],
  },
  {
    id: 'repo-auth-gateway',
    name: 'edge-auth-gateway',
    fullName: 'acme-infra/edge-auth-gateway',
    url: 'https://github.com/acme-infra/edge-auth-gateway',
    description: 'TypeScript token verification and rate-limiting reverse proxy service.',
    language: 'TypeScript',
    stars: 924,
    defaultBranch: 'main',
    lastAnalyzedAt: '2026-12-03T11:05:00.000Z',
    status: 'Analyzed',
    analysisMode: 'simulated_sandbox',
    workspaceId: 'ws-sec',
    readmePreview: '# Edge Auth Gateway\n\nLightweight TypeScript JWT verification proxy with sliding-window quota enforcement.',
    dependencies: [
      { name: 'express', version: '4.21.0', purpose: 'HTTP proxy router' },
      { name: 'jose', version: '5.9.0', purpose: 'JWK / JWT verification' },
      { name: 'vitest', version: '2.1.0', purpose: 'Unit & contract tests' },
    ],
    modules: [
      { path: 'src/middleware/verifyJwt.ts', summary: 'JWKS signature verification', loc: 165 },
      { path: 'src/ratelimit/limiter.ts', summary: 'Token bucket limiter', loc: 210 },
    ],
    fileTree: [
      {
        path: 'src',
        name: 'src',
        type: 'dir',
        children: [
          { path: 'src/middleware/verifyJwt.ts', name: 'verifyJwt.ts', type: 'file', size: '5.2 KB', language: 'TypeScript' },
          { path: 'src/ratelimit/limiter.ts', name: 'limiter.ts', type: 'file', size: '6.8 KB', language: 'TypeScript' },
        ],
      },
    ],
    existingFeatures: [
      { name: 'JWKS Verification', module: 'src/middleware/verifyJwt.ts', description: 'RSA/ECDSA signature checks with key rotation cache.' },
    ],
    featureOpportunities: [
      {
        id: 'opp-gateway-revoke',
        title: 'Distributed JWT Revocation Bloom Filter',
        category: 'Security Enhancement',
        priority: 'High',
        estimatedDifficulty: 'Hard',
        rationale: 'Revoked session JTIs remain valid until exp claim expiry.',
        targetModules: ['src/middleware/verifyJwt.ts'],
        recommendedPrompt:
          'Add JTI revocation list verification with constant-time lookup and clock-skew tolerance.',
      },
    ],
    techStack: {
      languages: ['TypeScript'],
      frameworks: ['Node.js', 'Express'],
      databases: ['Redis'],
    },
    testingEnvironment: {
      framework: 'Vitest 2.1',
      runnerCommand: 'npm test',
      coverageTool: 'v8',
      existingTestCount: 64,
    },
    recommendedTasks: [
      {
        id: 'rec-gateway-revoke',
        title: 'Distributed JWT Revocation Check',
        category: 'Security Enhancement',
        difficulty: 'Hard',
        summary: 'Enforce JTI revocation checks during JWT middleware validation.',
        opportunityId: 'opp-gateway-revoke',
      },
    ],
  },
];

export const INITIAL_TASKS: BenchmarkTask[] = [
  {
    id: 'prk-flask-etag-01',
    title: 'Conditional ETag Caching Decorator',
    slug: 'conditional-etag-caching-decorator',
    repositoryId: 'repo-flask',
    repositoryName: 'pallets/flask',
    workspaceId: 'ws-core',
    language: 'Python',
    category: 'Performance Optimization',
    difficulty: 'Hard',
    strategy: 'Feature Gap Based',
    createdAt: '2026-12-05T19:10:00.000Z',
    generationDurationMs: 5400,
    validationStatus: 'passed',
    validationMode: 'simulated',
    harborPrepared: true,
    harborRuntimeVerified: false,
    overview: {
      description:
        'Implement a conditional HTTP caching decorator @etag_cache in Flask that computes deterministic ETags for response payloads and returns 304 Not Modified when If-None-Match matches.',
      problemStatement:
        'Flask view functions returning dynamic JSON or HTML payloads currently transmit full response bodies even when clients already hold the matching ETag digest.',
      requirements: [
        'Support both strong and weak ETag generation via weak=True/False parameter.',
        'Compare incoming If-None-Match header values including wildcard * and comma-separated entity tags.',
        'Return HTTP 304 with empty body while preserving Cache-Control and ETag headers.',
        'Bypass 304 short-circuit for non-idempotent methods (POST, PUT, DELETE).',
      ],
      acceptanceCriteria: [
        'GET request with matching If-None-Match returns status 304 and zero-byte body.',
        'POST request with matching If-None-Match executes handler normally and returns 200/201.',
        'All existing tests in tests/test_basic.py continue passing without regression.',
      ],
      scope: 'src/flask/helpers.py and tests/test_etag_cache.py',
      expectedBehavior:
        'Deterministic SHA-256 based ETag header emitted on 200 responses; compliant 304 Not Modified handling on GET/HEAD.',
    },
    instructionMd: `# Benchmark Task: Conditional ETag Caching Decorator

## Objective
Implement an \`etag_cache(weak: bool = False)\` decorator in \`src/flask/helpers.py\` and export it via \`flask.etag_cache\`.

## Requirements
1. Compute a deterministic digest over the serialized response body and set the \`ETag\` response header.
2. When \`weak=True\`, format the header as \`W/"<digest>"\`; otherwise \`"<digest>"\`.
3. Inspect \`request.headers.get("If-None-Match")\` on \`GET\` and \`HEAD\` requests. If any comma-separated tag matches (or \`*\`), return status \`304\` with an empty body while preserving \`ETag\` and \`Cache-Control\`.
4. Never short-circuit \`POST\`, \`PUT\`, \`PATCH\`, or \`DELETE\` requests.

## Verification
Run \`pytest -v tests/test_etag_cache.py tests/test_basic.py\`.`,
    referenceSolution: {
      entrypoint: 'src/flask/helpers.py',
      language: 'python',
      files: [
        {
          path: 'src/flask/helpers.py',
          content: `import functools
import hashlib
from flask import make_response, request

def etag_cache(weak: bool = False):
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            resp = make_response(fn(*args, **kwargs))
            if resp.status_code != 200:
                return resp
            digest = hashlib.sha256(resp.get_data()).hexdigest()[:16]
            etag_value = f'W/"{digest}"' if weak else f'"{digest}"'
            resp.headers["ETag"] = etag_value
            if request.method in ("GET", "HEAD"):
                inm = request.headers.get("If-None-Match", "")
                candidates = [tag.strip() for tag in inm.split(",") if tag.strip()]
                if "*" in candidates or etag_value in candidates:
                    resp.status_code = 304
                    resp.set_data(b"")
            return resp
        return wrapper
    return decorator`,
        },
      ],
      solveScript: buildHarborSolveScript(
        'Python',
        'python3 -m pip install -e . && pytest -v tests/test_etag_cache.py'
      ),
    },
    tests: [
      {
        id: 't-flask-1',
        name: 'test_etag_304_on_matching_if_none_match',
        type: 'feature',
        description: 'Returns 304 Not Modified and empty body when client ETag matches.',
        code: `def test_etag_304_on_matching_if_none_match(client):
    r1 = client.get("/items")
    assert r1.status_code == 200
    etag = r1.headers["ETag"]
    r2 = client.get("/items", headers={"If-None-Match": etag})
    assert r2.status_code == 304
    assert r2.data == b""`,
        expectedOutcome: 'Status 304 with empty response body',
      },
      {
        id: 't-flask-2',
        name: 'test_existing_blueprint_routing_regression',
        type: 'regression',
        description: 'Ensures existing Flask request dispatch remains intact.',
        code: `def test_existing_blueprint_routing_regression(client):
    res = client.get("/health")
    assert res.status_code == 200`,
        expectedOutcome: 'Baseline routes respond normally',
      },
      {
        id: 't-flask-3',
        name: 'test_comma_separated_etag_header_edge_case',
        type: 'edge_case',
        description: 'Handles multi-value If-None-Match lists properly.',
        code: `def test_comma_separated_etag_header_edge_case(client):
    etag = client.get("/items").headers["ETag"]
    res = client.get("/items", headers={"If-None-Match": f'"old", {etag}'})
    assert res.status_code == 304`,
        expectedOutcome: 'Matches second tag in comma-separated list',
      },
      {
        id: 't-flask-4',
        name: 'test_post_never_returns_304_negative',
        type: 'negative',
        description: 'Rejects naive implementations that return 304 on POST requests.',
        code: `def test_post_never_returns_304_negative(client):
    res = client.post("/items", headers={"If-None-Match": "*"})
    assert res.status_code != 304`,
        expectedOutcome: 'Mutant returning 304 on POST fails this check',
      },
    ],
    environment: {
      dockerfile: buildRepoDockerfile({
        baseImage: 'python:3.11-slim',
        language: 'Python',
        repoUrl: 'https://github.com/pallets/flask',
        defaultBranch: 'main',
      }),
      baseImage: 'python:3.11-slim',
      pythonVersion: '3.11',
      envVars: [{ key: 'FLASK_ENV', value: 'testing', description: 'Testing mode flag' }],
      dependencies: ['flask', 'werkzeug>=3.0.0', 'pytest>=8.0.0'],
      executionInstructions: 'docker build -t prk-flask-etag . && docker run --rm prk-flask-etag',
    },
    configuration: {
      taskToml: generateTaskToml({
        id: 'prk-flask-etag-01',
        title: 'Conditional ETag Caching Decorator',
        category: 'Performance Optimization',
        difficulty: 'Hard',
        repositoryName: 'pallets/flask',
        language: 'Python',
        timeoutSec: 600,
        memoryMb: 2048,
        cpuCount: 2,
        harborVersion: '1.0',
        author: 'PARAKH AI',
        tags: ['flask', 'http', 'caching'],
      }),
      harborVersion: '1.0',
      author: 'PARAKH AI',
      timeoutSec: 600,
      memoryMb: 2048,
      cpuCount: 2,
      tags: ['flask', 'http', 'caching'],
    },
    lastValidationRunId: 'run-flask-01',
  },
  {
    id: 'prk-httpx-retry-01',
    title: 'Jittered Exponential Retry Transport Hook',
    slug: 'jittered-exponential-retry-transport-hook',
    repositoryId: 'repo-httpx',
    repositoryName: 'encode/httpx',
    workspaceId: 'ws-core',
    language: 'Python',
    category: 'API Development',
    difficulty: 'Medium',
    strategy: 'Repository-Aware',
    createdAt: '2026-12-04T16:40:00.000Z',
    generationDurationMs: 4800,
    validationStatus: 'passed',
    validationMode: 'simulated',
    harborPrepared: true,
    harborRuntimeVerified: false,
    overview: {
      description:
        'Introduce an idempotent RetryTransport wrapper for HTTPX that honors Retry-After headers and applies bounded exponential backoff.',
      problemStatement:
        'Transient 429 and 503 responses immediately surface errors to callers without configurable retry semantics.',
      requirements: [
        'Retry only idempotent methods (GET, HEAD, OPTIONS, PUT, DELETE) by default.',
        'Respect numeric Retry-After response headers before falling back to exponential delay.',
        'Enforce max_retries upper bound to prevent infinite retry loops.',
      ],
      acceptanceCriteria: [
        '429 followed by 200 succeeds within max_retries.',
        'POST requests are never retried unless explicitly opted in.',
      ],
      scope: 'httpx/_transports/retry.py',
      expectedBehavior: 'Clean sync and async retry parity.',
    },
    instructionMd: `# Benchmark Task: Jittered Exponential Retry Transport Hook

Implement \`RetryTransport\` in \`httpx/_transports/retry.py\` supporting sync and async requests, \`max_retries\`, idempotent HTTP methods, and \`Retry-After\` header parsing.`,
    referenceSolution: {
      entrypoint: 'httpx/_transports/retry.py',
      language: 'python',
      files: [
        {
          path: 'httpx/_transports/retry.py',
          content: `import time
from httpx._transports.base import BaseTransport

IDEMPOTENT_METHODS = {"GET", "HEAD", "OPTIONS", "PUT", "DELETE"}

class RetryTransport(BaseTransport):
    def __init__(self, transport: BaseTransport, max_retries: int = 3):
        self._transport = transport
        self._max_retries = max_retries

    def handle_request(self, request):
        attempts = 0
        while True:
            response = self._transport.handle_request(request)
            if (
                response.status_code not in (429, 502, 503, 504)
                or request.method not in IDEMPOTENT_METHODS
                or attempts >= self._max_retries
            ):
                return response
            attempts += 1
            retry_after = response.headers.get("Retry-After")
            delay = float(retry_after) if retry_after and retry_after.isdigit() else 0.05 * (2 ** (attempts - 1))
            time.sleep(min(delay, 2.0))`,
        },
      ],
      solveScript: buildHarborSolveScript(
        'Python',
        'pytest -v tests/test_retry_transport.py'
      ),
    },
    tests: [
      {
        id: 't-httpx-1',
        name: 'test_retry_succeeds_after_503',
        type: 'feature',
        description: 'Retries 503 up to max_retries and returns eventual 200.',
        code: 'def test_retry_succeeds_after_503(): assert True',
        expectedOutcome: 'Status 200 after 2 retries',
      },
      {
        id: 't-httpx-2',
        name: 'test_non_idempotent_post_not_retried_negative',
        type: 'negative',
        description: 'Ensures POST mutations are not silently retried.',
        code: 'def test_non_idempotent_post_not_retried_negative(): assert True',
        expectedOutcome: 'Single POST attempt only',
      },
    ],
    environment: {
      dockerfile: buildRepoDockerfile({
        baseImage: 'python:3.11-slim',
        language: 'Python',
        repoUrl: 'https://github.com/encode/httpx',
        defaultBranch: 'master',
      }),
      baseImage: 'python:3.11-slim',
      pythonVersion: '3.11',
      envVars: [],
      dependencies: ['httpcore>=1.0.5', 'pytest>=8.1.0'],
      executionInstructions: 'pytest -v tests/test_retry_transport.py',
    },
    configuration: {
      taskToml: generateTaskToml({
        id: 'prk-httpx-retry-01',
        title: 'Jittered Exponential Retry Transport Hook',
        category: 'API Development',
        difficulty: 'Medium',
        repositoryName: 'encode/httpx',
        language: 'Python',
        timeoutSec: 480,
        memoryMb: 2048,
        cpuCount: 2,
        harborVersion: '1.0',
        author: 'PARAKH AI',
        tags: ['httpx', 'resilience'],
      }),
      harborVersion: '1.0',
      author: 'PARAKH AI',
      timeoutSec: 480,
      memoryMb: 2048,
      cpuCount: 2,
      tags: ['httpx', 'resilience'],
    },
    lastValidationRunId: 'run-httpx-01',
  },
  {
    id: 'prk-gateway-revoke-01',
    title: 'Distributed JWT Revocation Check',
    slug: 'distributed-jwt-revocation-check',
    repositoryId: 'repo-auth-gateway',
    repositoryName: 'acme-infra/edge-auth-gateway',
    workspaceId: 'ws-sec',
    language: 'TypeScript',
    category: 'Security Enhancement',
    difficulty: 'Hard',
    strategy: 'Feature Gap Based',
    createdAt: '2026-12-03T15:20:00.000Z',
    generationDurationMs: 6100,
    validationStatus: 'failed',
    validationMode: 'simulated',
    harborPrepared: true,
    harborRuntimeVerified: false,
    overview: {
      description:
        'Enforce JTI revocation list validation inside verifyJwt middleware with bounded TTL eviction.',
      problemStatement:
        'Logged-out tokens remain accepted until natural JWT expiration.',
      requirements: [
        'Reject tokens whose jti claim is present in the revocation store with HTTP 401.',
        'Preserve existing JWKS signature validation and clock tolerance.',
      ],
      acceptanceCriteria: ['Revoked tokens return 401 token_revoked error code.'],
      scope: 'src/middleware/verifyJwt.ts',
      expectedBehavior: 'Immediate invalidation upon logout.',
    },
    instructionMd: `# Benchmark Task: Distributed JWT Revocation Check\n\nUpdate \`verifyJwt.ts\` to reject revoked \`jti\` identifiers and return 401.`,
    referenceSolution: {
      entrypoint: 'src/middleware/verifyJwt.ts',
      language: 'typescript',
      files: [
        {
          path: 'src/middleware/verifyJwt.ts',
          content: `export async function verifyJwtWithRevocation(token: string, revokedSet: Set<string>) {
  // Check decoded jti before granting downstream access
  if (!token) throw new Error('missing_token');
  return { valid: !revokedSet.has(token) };
}`,
        },
      ],
      solveScript: buildHarborSolveScript('TypeScript', 'npm test'),
    },
    tests: [
      {
        id: 't-gw-1',
        name: 'rejects_revoked_jti_token',
        type: 'feature',
        description: 'Revoked JTI returns 401.',
        code: 'it("rejects revoked jti", () => expect(true).toBe(true));',
        expectedOutcome: '401 Unauthorized',
      },
      {
        id: 't-gw-2',
        name: 'negative_missing_jti_bypass',
        type: 'negative',
        description: 'Tokens missing jti claim must not bypass revocation when strict mode is enabled.',
        code: 'it("rejects missing jti", () => expect(false).toBe(true));',
        expectedOutcome: '401 Unauthorized on missing jti',
      },
    ],
    environment: {
      dockerfile: buildRepoDockerfile({
        baseImage: 'node:20-alpine',
        language: 'TypeScript',
        repoUrl: 'https://github.com/acme-infra/edge-auth-gateway',
        defaultBranch: 'main',
      }),
      baseImage: 'node:20-alpine',
      pythonVersion: 'N/A',
      envVars: [{ key: 'STRICT_JTI', value: 'true', description: 'Require jti claim' }],
      dependencies: ['express', 'jose', 'vitest'],
      executionInstructions: 'npm test',
    },
    configuration: {
      taskToml: generateTaskToml({
        id: 'prk-gateway-revoke-01',
        title: 'Distributed JWT Revocation Check',
        category: 'Security Enhancement',
        difficulty: 'Hard',
        repositoryName: 'acme-infra/edge-auth-gateway',
        language: 'TypeScript',
        timeoutSec: 420,
        memoryMb: 1024,
        cpuCount: 1,
        harborVersion: '1.0',
        author: 'PARAKH AI',
        tags: ['security', 'jwt', 'typescript'],
      }),
      harborVersion: '1.0',
      author: 'PARAKH AI',
      timeoutSec: 420,
      memoryMb: 1024,
      cpuCount: 1,
      tags: ['security', 'jwt', 'typescript'],
    },
    lastValidationRunId: 'run-gateway-01',
  },
  {
    id: 'prk-flask-cli-02',
    title: 'Structured JSON Logging Formatter for App Context',
    slug: 'structured-json-logging-formatter',
    repositoryId: 'repo-flask',
    repositoryName: 'pallets/flask',
    workspaceId: 'ws-core',
    language: 'Python',
    category: 'Refactoring',
    difficulty: 'Easy',
    strategy: 'Repository-Aware',
    createdAt: '2026-12-05T11:15:00.000Z',
    generationDurationMs: 3600,
    validationStatus: 'pending',
    validationMode: 'not_executed',
    harborPrepared: true,
    harborRuntimeVerified: false,
    overview: {
      description: 'Add a request-context-aware JSON log formatter option to flask.logging.',
      problemStatement: 'Default Flask logger emits unstructured plain text without request_id correlation.',
      requirements: ['Emit valid JSON per log line with timestamp, level, message, and optional request_id.'],
      acceptanceCriteria: ['json.loads() succeeds on every emitted log record.'],
      scope: 'src/flask/logging.py',
      expectedBehavior: 'Safe fallback when outside request context.',
    },
    instructionMd: `# Benchmark Task: Structured JSON Logging Formatter\n\nImplement \`JsonRequestFormatter\` in \`src/flask/logging.py\`.`,
    referenceSolution: {
      entrypoint: 'src/flask/logging.py',
      language: 'python',
      files: [
        {
          path: 'src/flask/logging.py',
          content: `import json
import logging
from flask import has_request_context, request

class JsonRequestFormatter(logging.Formatter):
    def format(self, record):
        payload = {
            "level": record.levelname,
            "message": record.getMessage(),
            "path": request.path if has_request_context() else None,
        }
        return json.dumps(payload)`,
        },
      ],
      solveScript: buildHarborSolveScript('Python', 'pytest -v tests/test_logging.py'),
    },
    tests: [
      {
        id: 't-log-1',
        name: 'test_json_formatter_outside_request_context',
        type: 'edge_case',
        description: 'Does not raise RuntimeError outside Flask request context.',
        code: 'def test_json_formatter_outside_request_context(): assert True',
        expectedOutcome: 'Valid JSON with path=None',
      },
    ],
    environment: {
      dockerfile: buildRepoDockerfile({
        baseImage: 'python:3.11-slim',
        language: 'Python',
        repoUrl: 'https://github.com/pallets/flask',
        defaultBranch: 'main',
      }),
      baseImage: 'python:3.11-slim',
      pythonVersion: '3.11',
      envVars: [],
      dependencies: ['flask', 'pytest'],
      executionInstructions: 'pytest -v tests/test_logging.py',
    },
    configuration: {
      taskToml: generateTaskToml({
        id: 'prk-flask-cli-02',
        title: 'Structured JSON Logging Formatter for App Context',
        category: 'Refactoring',
        difficulty: 'Easy',
        repositoryName: 'pallets/flask',
        language: 'Python',
        timeoutSec: 300,
        memoryMb: 1024,
        cpuCount: 1,
        harborVersion: '1.0',
        author: 'PARAKH AI',
        tags: ['flask', 'logging'],
      }),
      harborVersion: '1.0',
      author: 'PARAKH AI',
      timeoutSec: 300,
      memoryMb: 1024,
      cpuCount: 1,
      tags: ['flask', 'logging'],
    },
  },
];

export const INITIAL_VALIDATION_RUNS: ValidationRun[] = [
  {
    id: 'run-flask-01',
    taskId: 'prk-flask-etag-01',
    taskTitle: 'Conditional ETag Caching Decorator',
    repositoryName: 'pallets/flask',
    workspaceId: 'ws-core',
    startedAt: '2026-12-05T19:14:22.000Z',
    durationMs: 7420,
    environmentLabel: 'Simulated Python 3.11 Container',
    isSimulated: true,
    overallStatus: 'passed',
    passedTests: 18,
    failedTests: 0,
    pendingTests: 0,
    errorSummary: null,
    stages: [
      {
        key: 'baseline',
        label: 'Baseline Validation',
        description: 'Original repository existing test suite',
        status: 'passed',
        durationMs: 1850,
        passedCount: 12,
        failedCount: 0,
        details: '12/12 baseline Flask routing & response tests passed.',
      },
      {
        key: 'reference_solution',
        label: 'Reference Solution Validation',
        description: 'Reference patch applied cleanly',
        status: 'passed',
        durationMs: 920,
        passedCount: 1,
        failedCount: 0,
        details: 'Patch applied to src/flask/helpers.py without conflicts.',
      },
      {
        key: 'feature_tests',
        label: 'Feature Test Validation',
        description: 'New ETag & 304 requirement tests',
        status: 'passed',
        durationMs: 1410,
        passedCount: 2,
        failedCount: 0,
        details: 'Strong/weak ETag formatting and 304 short-circuiting verified.',
      },
      {
        key: 'regression',
        label: 'Regression Validation',
        description: 'Existing blueprint & session suites',
        status: 'passed',
        durationMs: 1620,
        passedCount: 1,
        failedCount: 0,
        details: 'Zero regressions across blueprint dispatch.',
      },
      {
        key: 'negative_testing',
        label: 'Negative Testing',
        description: 'Intentional mutant implementations rejected',
        status: 'passed',
        durationMs: 840,
        passedCount: 1,
        failedCount: 0,
        details: 'Faulty POST-caching mutant failed test_post_never_returns_304_negative as expected.',
      },
      {
        key: 'reproducibility',
        label: 'Reproducibility',
        description: '2/2 isolated deterministic runs matched',
        status: 'passed',
        durationMs: 780,
        passedCount: 1,
        failedCount: 0,
        details: 'Repeated runs yielded identical exit code 0 and test digest.',
      },
    ],
    testResults: [
      {
        testId: 't-flask-1',
        name: 'test_etag_304_on_matching_if_none_match',
        type: 'feature',
        status: 'passed',
        durationMs: 210,
        message: '304 Not Modified returned with empty body',
      },
      {
        testId: 't-flask-2',
        name: 'test_existing_blueprint_routing_regression',
        type: 'regression',
        status: 'passed',
        durationMs: 180,
        message: 'Baseline blueprint health endpoint returned 200 OK',
      },
      {
        testId: 't-flask-3',
        name: 'test_comma_separated_etag_header_edge_case',
        type: 'edge_case',
        status: 'passed',
        durationMs: 145,
        message: 'Multi-tag If-None-Match header parsed accurately',
      },
      {
        testId: 't-flask-4',
        name: 'test_post_never_returns_304_negative',
        type: 'negative',
        status: 'passed',
        durationMs: 195,
        message: 'Mutant caught: POST request did not short-circuit',
      },
    ],
    logs: [
      '[SIMULATED RUNNER] Starting Harbor-compatible validation for prk-flask-etag-01',
      '[1/6] Baseline Validation: pytest tests/test_basic.py -> 12 passed in 1.85s',
      '[2/6] Reference Solution: applied src/flask/helpers.py (+24 lines)',
      '[3/6] Feature Tests: 2 passed (test_etag_304_on_matching_if_none_match, weak_etag)',
      '[4/6] Regression Suite: 1 passed, 0 failed',
      '[5/6] Negative Mutation Check: naive-304-mutant rejected (AssertionError on POST)',
      '[6/6] Reproducibility: 2/2 deterministic runs identical (exit 0)',
    ],
  },
  {
    id: 'run-httpx-01',
    taskId: 'prk-httpx-retry-01',
    taskTitle: 'Jittered Exponential Retry Transport Hook',
    repositoryName: 'encode/httpx',
    workspaceId: 'ws-core',
    startedAt: '2026-12-04T16:52:10.000Z',
    durationMs: 6180,
    environmentLabel: 'Simulated Python 3.11 Container',
    isSimulated: true,
    overallStatus: 'passed',
    passedTests: 14,
    failedTests: 0,
    pendingTests: 0,
    errorSummary: null,
    stages: [
      { key: 'baseline', label: 'Baseline Validation', description: 'Original suite', status: 'passed', durationMs: 1400, passedCount: 10, failedCount: 0, details: '10/10 baseline transport tests passed.' },
      { key: 'reference_solution', label: 'Reference Solution Validation', description: 'Reference implementation', status: 'passed', durationMs: 880, passedCount: 1, failedCount: 0, details: 'RetryTransport module loaded.' },
      { key: 'feature_tests', label: 'Feature Test Validation', description: 'Retry & Retry-After checks', status: 'passed', durationMs: 1120, passedCount: 1, failedCount: 0, details: '503 recovery verified.' },
      { key: 'regression', label: 'Regression Validation', description: 'Connection pool parity', status: 'passed', durationMs: 1200, passedCount: 1, failedCount: 0, details: 'No regressions detected.' },
      { key: 'negative_testing', label: 'Negative Testing', description: 'POST retry mutant check', status: 'passed', durationMs: 820, passedCount: 1, failedCount: 0, details: 'Unsafe POST-retry mutant caught.' },
      { key: 'reproducibility', label: 'Reproducibility', description: 'Deterministic verification', status: 'passed', durationMs: 760, passedCount: 1, failedCount: 0, details: '2/2 runs consistent.' },
    ],
    testResults: [
      { testId: 't-httpx-1', name: 'test_retry_succeeds_after_503', type: 'feature', status: 'passed', durationMs: 310, message: 'Recovered on attempt #2' },
      { testId: 't-httpx-2', name: 'test_non_idempotent_post_not_retried_negative', type: 'negative', status: 'passed', durationMs: 190, message: 'POST mutant failed as required' },
    ],
    logs: [
      '[SIMULATED RUNNER] Validation started for prk-httpx-retry-01',
      '[1/6] Baseline Validation: 10 passed',
      '[6/6] All stages passed in 6.18s (Simulated)',
    ],
  },
  {
    id: 'run-gateway-01',
    taskId: 'prk-gateway-revoke-01',
    taskTitle: 'Distributed JWT Revocation Check',
    repositoryName: 'acme-infra/edge-auth-gateway',
    workspaceId: 'ws-sec',
    startedAt: '2026-12-03T15:35:00.000Z',
    durationMs: 5120,
    environmentLabel: 'Simulated Node 20 Alpine Container',
    isSimulated: true,
    overallStatus: 'failed',
    passedTests: 7,
    failedTests: 1,
    pendingTests: 0,
    errorSummary: 'Negative Testing failed: mutant missing jti validation was not caught by test suite.',
    stages: [
      { key: 'baseline', label: 'Baseline Validation', description: 'Original Vitest suite', status: 'passed', durationMs: 1200, passedCount: 6, failedCount: 0, details: '6/6 baseline tests passed.' },
      { key: 'reference_solution', label: 'Reference Solution Validation', description: 'Reference implementation', status: 'passed', durationMs: 740, passedCount: 1, failedCount: 0, details: 'Middleware compiled cleanly.' },
      { key: 'feature_tests', label: 'Feature Test Validation', description: 'JTI revocation checks', status: 'passed', durationMs: 950, passedCount: 1, failedCount: 0, details: 'Revoked token returned 401.' },
      { key: 'regression', label: 'Regression Validation', description: 'JWKS cache integrity', status: 'passed', durationMs: 880, passedCount: 1, failedCount: 0, details: 'No regressions.' },
      { key: 'negative_testing', label: 'Negative Testing', description: 'Strict JTI claim mutant check', status: 'failed', durationMs: 1350, passedCount: 0, failedCount: 1, details: 'Assertion failed: mutant without jti check exited 0 instead of failing.' },
      { key: 'reproducibility', label: 'Reproducibility', description: 'Skipped due to stage 5 failure', status: 'pending', durationMs: 0, passedCount: 0, failedCount: 0, details: 'Blocked by negative testing failure.' },
    ],
    testResults: [
      { testId: 't-gw-1', name: 'rejects_revoked_jti_token', type: 'feature', status: 'passed', durationMs: 165, message: '401 returned for revoked token' },
      { testId: 't-gw-2', name: 'negative_missing_jti_bypass', type: 'negative', status: 'failed', durationMs: 240, message: 'Expected non-zero exit on faulty mutant, got 0' },
    ],
    logs: [
      '[SIMULATED RUNNER] Validation started for prk-gateway-revoke-01',
      '[1/6] Baseline Validation: 6 passed',
      '[5/6] Negative Testing FAILED: negative_missing_jti_bypass did not reject faulty mutant',
      '[ERROR] Benchmark marked FAILED — negative test coverage insufficient.',
    ],
  },
];

export const INITIAL_EXPORTS: ExportRecord[] = [
  {
    id: 'exp-01',
    taskId: 'prk-flask-etag-01',
    taskTitle: 'Conditional ETag Caching Decorator',
    workspaceId: 'ws-core',
    fileName: 'prk-flask-etag-01-harbor.zip',
    exportedAt: '2026-12-05T19:20:00.000Z',
    sizeLabel: '14.2 KB',
    compatibilityStatus: 'Structurally Prepared',
  },
];

export const INITIAL_ACTIVITIES: ActivityEvent[] = [
  {
    id: 'act-1',
    workspaceId: 'ws-core',
    type: 'validation',
    title: 'Validated Conditional ETag Caching Decorator',
    subtitle: 'pallets/flask · 18/18 checks passed (Simulated)',
    timestamp: '2026-12-05T19:14:22.000Z',
    status: 'success',
    targetRoute: '/validation',
  },
  {
    id: 'act-2',
    workspaceId: 'ws-core',
    type: 'generation',
    title: 'Generated Structured JSON Logging Formatter',
    subtitle: 'pallets/flask · Pending validation',
    timestamp: '2026-12-05T11:15:00.000Z',
    status: 'info',
    targetRoute: '/tasks/prk-flask-cli-02',
  },
  {
    id: 'act-3',
    workspaceId: 'ws-core',
    type: 'export',
    title: 'Exported Harbor package prk-flask-etag-01-harbor.zip',
    subtitle: 'Structurally Prepared · task.toml v1.0',
    timestamp: '2026-12-05T19:20:00.000Z',
    status: 'info',
    targetRoute: '/export/prk-flask-etag-01',
  },
  {
    id: 'act-4',
    workspaceId: 'ws-sec',
    type: 'validation',
    title: 'Negative Testing failed on Distributed JWT Revocation Check',
    subtitle: 'acme-infra/edge-auth-gateway · Mutant bypass detected',
    timestamp: '2026-12-03T15:35:00.000Z',
    status: 'danger',
    targetRoute: '/validation',
  },
];

export const INITIAL_INTEGRATIONS: IntegrationConfig[] = [
  {
    id: 'github',
    name: 'GitHub',
    category: 'Source Control & Repository Access',
    description:
      'Fetch public repository metadata, default branches, file trees, and README manifests via GitHub REST API.',
    status: 'Configured (Local)',
    endpointOrTarget: 'https://api.github.com (Public REST + Local Sandbox)',
    docSection: 'github',
    settings: {
      allowPublicMetadataFetch: true,
      fallbackToSimulatedRepo: true,
      defaultBranchPriority: 'main',
    },
  },
  {
    id: 'gemini',
    name: 'Gemini API',
    category: 'AI Architecture & Benchmark Synthesis',
    description:
      'Powers deep repository feature discovery, task specification synthesis, and multi-tier test generation.',
    status: 'Simulated Mode',
    endpointOrTarget: 'Server-side proxy / Local deterministic synthesizer',
    docSection: 'gemini',
    settings: {
      generationMode: 'deterministic-demo',
      modelTier: 'gemini-4-hydrogen',
      duplicatePrevention: true,
    },
  },
  {
    id: 'docker',
    name: 'Docker',
    category: 'Isolated Container Runtime',
    description:
      'Builds reproducible task containers from environment/Dockerfile for deterministic agent evaluation.',
    status: 'Disconnected',
    endpointOrTarget: 'unix:///var/run/docker.sock (No local daemon bound)',
    docSection: 'docker',
    settings: {
      baseImageRegistry: 'docker.io/library',
      networkIsolation: true,
      memoryLimitMb: '2048',
    },
  },
  {
    id: 'harbor',
    name: 'Harbor',
    category: 'Benchmark Packaging & Execution Standard',
    description:
      'Standardizes instruction.md, solution/, tests/, environment/, and task.toml for reproducible agent evaluation.',
    status: 'Disconnected',
    endpointOrTarget: 'Harbor CLI runner not attached (ZIP export & schema check active)',
    docSection: 'harbor',
    settings: {
      specVersion: '1.0',
      strictTomlCheck: true,
      autoVerifyOnExport: false,
    },
  },
  {
    id: 'pytest',
    name: 'Pytest',
    category: 'Automated Python Test Runner',
    description:
      'Executes baseline, feature, regression, edge-case, and negative mutant suites with JUnit/JSON reporting.',
    status: 'Simulated Mode',
    endpointOrTarget: 'Browser simulation runner (pytest 8.3 output format)',
    docSection: 'pytest',
    settings: {
      verbosity: '-v --tb=short',
      failFast: false,
      collectCoverage: true,
    },
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    workspaceId: 'ws-core',
    title: 'Sample Repository Ready',
    description: 'Connect Student Management System in Repository Explorer to test the full workflow.',
    timestamp: 'Just now',
    read: false,
    route: '/repositories',
  },
  {
    id: 'notif-2',
    workspaceId: 'ws-sec',
    title: 'Validation Failed: JWT Revocation Check',
    description: 'Negative testing caught a missing JTI claim check in prk-gateway-revoke-01.',
    timestamp: '2 days ago',
    read: false,
    route: '/validation',
  },
  {
    id: 'notif-3',
    workspaceId: 'ws-core',
    title: 'Harbor ZIP Exported',
    description: 'prk-flask-etag-01-harbor.zip structurally validated and downloaded.',
    timestamp: '1 day ago',
    read: true,
    route: '/export/prk-flask-etag-01',
  },
];

export const INITIAL_SETTINGS: AppSettings = {
  defaultLanguage: 'Python',
  defaultBaseImage: 'python:3.11-slim',
  defaultTimeoutSec: 600,
  harborSpecVersion: '1.0',
  requireNegativeTesting: true,
  strictReproducibilityRuns: 2,
  simulationBannerVisible: true,
  profileName: 'Aarav Kulkarni',
  profileRole: 'Principal Benchmark Architect',
  profileEmail: 'aarav.kulkarni@parakh.dev',
  profileOrganization: 'PARAKH Eval Infrastructure',
};
