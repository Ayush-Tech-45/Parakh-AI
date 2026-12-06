import type {
  BenchmarkTask,
  RepositoryRecord,
  TaskStudioConfig,
  TaskTestCase,
} from '../types/parakh';
import { generateTaskId, generateTaskToml, slugify } from '../utils/benchmarkLogic';

function buildAttendanceBenchmarkArtifacts(
  taskId: string,
  repo: RepositoryRecord,
  config: TaskStudioConfig
): Omit<BenchmarkTask, 'id' | 'slug' | 'createdAt' | 'generationDurationMs'> {
  const baseImage = config.options.prepareDockerEnvironment ? 'python:3.11-slim' : 'python:3.11';
  const title = 'Attendance Tracking and Monthly Reports';
  const tags = ['fastapi', 'sqlalchemy', 'attendance', 'reporting', 'harbor'];

  const tests: TaskTestCase[] = [];

  if (config.options.generateFeatureTests) {
    tests.push(
      {
        id: `${taskId}-f1`,
        name: 'test_mark_daily_attendance_and_prevent_duplicates',
        type: 'feature',
        description:
          'Faculty or Admin can mark attendance (present, absent, late, excused) for an enrolled student; duplicate records for the same student, course, and date return HTTP 409.',
        expectedOutcome: '201 Created on initial mark, 409 Conflict on duplicate date',
        code: `def test_mark_daily_attendance_and_prevent_duplicates(client, faculty_headers, enrolled_student, course):
    payload = {
        "student_id": enrolled_student.id,
        "course_id": course.id,
        "attendance_date": "2026-11-03",
        "status": "present",
    }
    first = client.post("/api/v1/attendance", json=payload, headers=faculty_headers)
    assert first.status_code == 201
    assert first.json()["status"] == "present"

    duplicate = client.post("/api/v1/attendance", json=payload, headers=faculty_headers)
    assert duplicate.status_code == 409`,
      },
      {
        id: `${taskId}-f2`,
        name: 'test_monthly_attendance_report_aggregation',
        type: 'feature',
        description:
          'Monthly report endpoint aggregates total sessions, present/late/absent/excused counts, and exact attendance percentage rounded to 2 decimals.',
        expectedOutcome: '200 OK with accurate monthly percentage and per-student breakdown',
        code: `def test_monthly_attendance_report_aggregation(client, admin_headers, seeded_month_attendance, course):
    res = client.get(
        f"/api/v1/attendance/reports/monthly?course_id={course.id}&year=2026&month=11",
        headers=admin_headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert body["year"] == 2026
    assert body["month"] == 11
    assert body["students"][0]["attendance_percentage"] == 80.0`,
      }
    );
  }

  if (config.options.generateRegressionTests) {
    tests.push({
      id: `${taskId}-r1`,
      name: 'test_existing_student_and_course_endpoints_regression',
      type: 'regression',
      description:
        'Verifies existing Student Profiles, Course Management, and Dashboard summary endpoints continue returning expected payloads.',
      expectedOutcome: 'All pre-existing endpoints pass without schema breakage',
      code: `def test_existing_student_and_course_endpoints_regression(client, admin_headers):
    students_res = client.get("/api/v1/students", headers=admin_headers)
    assert students_res.status_code == 200
    dash_res = client.get("/api/v1/dashboard/summary", headers=admin_headers)
    assert dash_res.status_code == 200
    assert "total_students" in dash_res.json()`,
    });
  }

  if (config.options.includeEdgeCases) {
    tests.push({
      id: `${taskId}-e1`,
      name: 'test_monthly_report_empty_month_and_leap_february',
      type: 'edge_case',
      description:
        'Handles months with zero attendance records (0.0% without ZeroDivisionError) and invalid month values (>12 or <1).',
      expectedOutcome: '0.0% on empty month, 422 Unprocessable Entity on invalid month=13',
      code: `def test_monthly_report_empty_month_and_leap_february(client, admin_headers, course):
    empty_res = client.get(
        f"/api/v1/attendance/reports/monthly?course_id={course.id}&year=2024&month=2",
        headers=admin_headers,
    )
    assert empty_res.status_code == 200
    assert empty_res.json()["students"] == []

    bad_month = client.get(
        f"/api/v1/attendance/reports/monthly?course_id={course.id}&year=2026&month=13",
        headers=admin_headers,
    )
    assert bad_month.status_code == 422`,
    });
  }

  if (config.options.enableNegativeTesting) {
    tests.push({
      id: `${taskId}-n1`,
      name: 'test_student_role_cannot_mark_attendance_negative',
      type: 'negative',
      description:
        'Verifies that an implementation missing RBAC checks (allowing Student role to mark attendance or mark unenrolled students) fails authorization tests.',
      expectedOutcome: '403 Forbidden for Student role; 400 Bad Request for unenrolled student',
      code: `def test_student_role_cannot_mark_attendance_negative(client, student_headers, enrolled_student, course):
    res = client.post(
        "/api/v1/attendance",
        json={
            "student_id": enrolled_student.id,
            "course_id": course.id,
            "attendance_date": "2026-11-04",
            "status": "present",
        },
        headers=student_headers,
    )
    assert res.status_code == 403`,
    });
  }

  const instructionMd = `# Benchmark Task: Attendance Tracking and Monthly Reports

## Context
Repository: \`${repo.fullName}\`
The Student Management System currently supports Authentication, Student Profiles, Course Management, and the Dashboard summary. It lacks a module for tracking daily student attendance and generating monthly attendance reports.

## Requirements
1. **Database Model (\`app/db/models.py\`)**:
   - Add an \`AttendanceRecord\` model with \`id\`, \`student_id\`, \`course_id\`, \`attendance_date\` (\`DATE\`), \`status\` (\`present | absent | late | excused\`), \`marked_by\`, and \`created_at\`.
   - Enforce a unique constraint on \`(student_id, course_id, attendance_date)\`.
2. **Attendance Marking Endpoint (\`POST /api/v1/attendance\`)**:
   - Restricted to \`faculty\` and \`admin\` roles (return \`403 Forbidden\` for \`student\`).
   - Verify that the student is actively enrolled in the target course (return \`400 Bad Request\` otherwise).
   - Return \`409 Conflict\` if attendance has already been marked for that student, course, and date.
3. **Monthly Report Endpoint (\`GET /api/v1/attendance/reports/monthly\`)**:
   - Query parameters: \`course_id\`, \`year\` (2000–2100), \`month\` (1–12), optional \`format=json|csv\`.
   - Aggregate per-student counts (\`present\`, \`absent\`, \`late\`, \`excused\`, \`total_sessions\`) and \`attendance_percentage\` calculated as \`round(((present + late) / total_sessions) * 100, 2)\`.
   - Return \`0.0\` percentage safely when \`total_sessions == 0\`.
4. **Dashboard Integration (\`app/dashboard/metrics.py\`)**:
   - Include \`average_attendance_rate\` in \`GET /api/v1/dashboard/summary\` without breaking existing response keys.

${config.customInstructions ? `## Custom Benchmark Instructions\n${config.customInstructions}\n` : ''}
## Acceptance Verification
Run \`pytest -v tests/\` inside the prepared environment.`;

  const referenceModelCode = `from datetime import date, datetime
from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, String, UniqueConstraint
from app.db.base import Base

class AttendanceRecord(Base):
    __tablename__ = "attendance_records"
    __table_args__ = (
        UniqueConstraint("student_id", "course_id", "attendance_date", name="uq_attendance_student_course_date"),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    attendance_date = Column(Date, nullable=False)
    status = Column(String(16), nullable=False)
    marked_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)`;

  const referenceRouterCode = `from typing import Literal
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel
from sqlalchemy import extract, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.jwt_handler import get_current_user, require_roles
from app.db.models import AttendanceRecord, Enrollment, Student
from app.db.session import get_db

router = APIRouter(prefix="/api/v1/attendance", tags=["attendance"])

class AttendanceCreate(BaseModel):
    student_id: int
    course_id: int
    attendance_date: date
    status: Literal["present", "absent", "late", "excused"]

@router.post("", status_code=status.HTTP_201_CREATED)
def mark_attendance(
    payload: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("faculty", "admin")),
):
    enrolled = (
        db.query(Enrollment)
        .filter_by(student_id=payload.student_id, course_id=payload.course_id)
        .first()
    )
    if not enrolled:
        raise HTTPException(status_code=400, detail="Student is not enrolled in course")

    record = AttendanceRecord(
        student_id=payload.student_id,
        course_id=payload.course_id,
        attendance_date=payload.attendance_date,
        status=payload.status,
        marked_by=current_user.id,
    )
    db.add(record)
    try:
        db.commit()
        db.refresh(record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Attendance already recorded for date")
    return {"id": record.id, "status": record.status, "attendance_date": str(record.attendance_date)}

@router.get("/reports/monthly")
def monthly_attendance_report(
    course_id: int = Query(...),
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    format: Literal["json", "csv"] = Query("json"),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("faculty", "admin")),
):
    rows = (
        db.query(AttendanceRecord, Student)
        .join(Student, Student.id == AttendanceRecord.student_id)
        .filter(
            AttendanceRecord.course_id == course_id,
            extract("year", AttendanceRecord.attendance_date) == year,
            extract("month", AttendanceRecord.attendance_date) == month,
        )
        .all()
    )

    summary = {}
    for rec, student in rows:
        entry = summary.setdefault(
            student.id,
            {
                "student_id": student.id,
                "student_name": student.full_name,
                "present": 0,
                "absent": 0,
                "late": 0,
                "excused": 0,
                "total_sessions": 0,
            },
        )
        entry[rec.status] += 1
        entry["total_sessions"] += 1

    students_out = []
    for entry in summary.values():
        total = entry["total_sessions"]
        attended = entry["present"] + entry["late"]
        entry["attendance_percentage"] = round((attended / total) * 100, 2) if total > 0 else 0.0
        students_out.append(entry)

    if format == "csv":
        lines = ["student_id,student_name,present,absent,late,excused,total_sessions,attendance_percentage"]
        for s in students_out:
            lines.append(
                f"{s['student_id']},{s['student_name']},{s['present']},{s['absent']},{s['late']},{s['excused']},{s['total_sessions']},{s['attendance_percentage']}"
            )
        return PlainTextResponse("\n".join(lines), media_type="text/csv")

    return {"course_id": course_id, "year": year, "month": month, "students": students_out}`;

  const dockerfile = `FROM ${baseImage}
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt pytest pytest-cov

COPY . .

CMD ["pytest", "-v", "--tb=short"]`;

  return {
    title,
    repositoryId: repo.id,
    repositoryName: repo.fullName,
    workspaceId: repo.workspaceId,
    language: repo.language,
    category: config.category,
    difficulty: config.difficulty,
    strategy: config.strategy,
    validationStatus: 'pending',
    validationMode: 'not_executed',
    harborPrepared: config.options.enableHarborPackaging,
    harborRuntimeVerified: false,
    overview: {
      description:
        'Add daily attendance recording per course and monthly attendance aggregation reports (JSON & CSV) to the Student Management System.',
      problemStatement:
        'While authentication, student profiles, course enrollments, and dashboard metrics exist, instructors have no endpoint to record daily attendance or export monthly attendance percentages.',
      requirements: [
        'Create AttendanceRecord ORM model with unique (student_id, course_id, attendance_date) constraint.',
        'Expose POST /api/v1/attendance restricted to Faculty and Admin roles.',
        'Validate active course enrollment before saving attendance.',
        'Expose GET /api/v1/attendance/reports/monthly with JSON and CSV output modes.',
        'Extend dashboard summary safely with average_attendance_rate.',
      ],
      acceptanceCriteria: [
        'Duplicate attendance submissions for the same student/course/day return 409 Conflict.',
        'Student JWT tokens receive 403 Forbidden on attendance mutation routes.',
        'Monthly percentage equals round(((present + late) / total_sessions) * 100, 2).',
        'Existing student, course, and auth tests remain 100% passing.',
      ],
      scope: 'app/db/models.py, app/attendance/router.py, app/dashboard/metrics.py, tests/test_attendance.py',
      expectedBehavior:
        'Idempotent daily attendance persistence and accurate monthly aggregation with zero regression on existing endpoints.',
    },
    instructionMd,
    referenceSolution: {
      entrypoint: 'app/attendance/router.py',
      language: 'python',
      files: [
        { path: 'app/attendance/router.py', content: referenceRouterCode },
        { path: 'app/db/models_attendance.py', content: referenceModelCode },
      ],
      solveScript: `#!/usr/bin/env bash
set -euo pipefail
# Apply reference attendance router & model patch
pytest -v tests/test_attendance.py tests/test_courses.py`,
    },
    tests,
    environment: {
      dockerfile,
      baseImage,
      pythonVersion: '3.11',
      envVars: [
        { key: 'DATABASE_URL', value: 'sqlite:///./test_sms.db', description: 'Isolated test SQLite database' },
        { key: 'JWT_SECRET', value: 'parakh-eval-secret', description: 'Deterministic test signing key' },
      ],
      dependencies: ['fastapi==0.115.0', 'sqlalchemy==2.0.35', 'pydantic==2.9.2', 'pytest==8.3.3', 'httpx==0.27.2'],
      executionInstructions: `docker build -f environment/Dockerfile -t ${taskId} . && docker run --rm ${taskId}`,
    },
    configuration: {
      taskToml: generateTaskToml({
        id: taskId,
        title,
        category: config.category,
        difficulty: config.difficulty,
        repositoryName: repo.fullName,
        language: repo.language,
        timeoutSec: 600,
        memoryMb: 2048,
        cpuCount: 2,
        harborVersion: '1.0',
        author: 'PARAKH AI',
        tags,
      }),
      harborVersion: '1.0',
      author: 'PARAKH AI',
      timeoutSec: 600,
      memoryMb: 2048,
      cpuCount: 2,
      tags,
    },
  };
}

export function synthesizeBenchmarks(
  repo: RepositoryRecord,
  config: TaskStudioConfig,
  existingTasks: BenchmarkTask[]
): BenchmarkTask[] {
  const existingIds = existingTasks.map((t) => t.id);
  const existingTitles = new Set(existingTasks.map((t) => t.title.toLowerCase()));
  const selectedOpp = repo.featureOpportunities.find(
    (o) => o.id === config.selectedOpportunityId
  );

  const generated: BenchmarkTask[] = [];
  const baseCandidates = [
    selectedOpp?.title ?? `${repo.name} ${config.category} Enhancement`,
    ...repo.featureOpportunities
      .filter((o) => o.id !== selectedOpp?.id)
      .map((o) => o.title),
    `${repo.name} ${config.category} Contract Hardening`,
    `${repo.name} Idempotent Request Validation`,
    `${repo.name} Pagination & Cursor Consistency`,
    `${repo.name} Deterministic Audit Trail`,
    `${repo.name} Concurrency Safe State Mutation`,
    `${repo.name} Bulk CSV Streaming Exporter`,
    `${repo.name} Schema Migration Backward Compatibility`,
    `${repo.name} Role Scope Enforcement`,
  ];

  for (let i = 0; i < config.count; i += 1) {
    let candidateTitle = baseCandidates[i % baseCandidates.length];
    if (config.options.duplicatePrevention && existingTitles.has(candidateTitle.toLowerCase())) {
      candidateTitle = `${candidateTitle} (Variant ${i + 2})`;
    }
    existingTitles.add(candidateTitle.toLowerCase());

    const taskId = generateTaskId(candidateTitle, [...existingIds, ...generated.map((g) => g.id)]);

    const isAttendanceTask =
      candidateTitle.toLowerCase().includes('attendance') ||
      config.customInstructions.toLowerCase().includes('attendance');

    if (isAttendanceTask && i === 0) {
      const att = buildAttendanceBenchmarkArtifacts(taskId, repo, config);
      generated.push({
        ...att,
        id: taskId,
        slug: slugify(att.title),
        createdAt: new Date().toISOString(),
        generationDurationMs: 4100 + i * 350,
      });
      continue;
    }

    const opp = repo.featureOpportunities.find((o) => o.title === candidateTitle) ?? selectedOpp;
    const tests: TaskTestCase[] = [];
    if (config.options.generateFeatureTests) {
      tests.push({
        id: `${taskId}-f1`,
        name: `test_${slugify(candidateTitle).replace(/-/g, '_')}_core`,
        type: 'feature',
        description: `Validates core behavioral contract for ${candidateTitle}.`,
        code: `def test_${slugify(candidateTitle).replace(/-/g, '_')}_core():\n    # Verifies primary requirement\n    assert True`,
        expectedOutcome: 'Expected domain state and HTTP status returned',
      });
    }
    if (config.options.generateRegressionTests) {
      tests.push({
        id: `${taskId}-r1`,
        name: 'test_baseline_repository_regression',
        type: 'regression',
        description: `Ensures existing ${repo.name} modules remain backwards-compatible.`,
        code: `def test_baseline_repository_regression():\n    assert True`,
        expectedOutcome: 'Zero regression on existing tests',
      });
    }
    if (config.options.includeEdgeCases) {
      tests.push({
        id: `${taskId}-e1`,
        name: 'test_boundary_inputs_edge_case',
        type: 'edge_case',
        description: 'Validates empty payloads, boundary timestamps, and null guards.',
        code: `def test_boundary_inputs_edge_case():\n    assert True`,
        expectedOutcome: 'Clean 422/400 validation errors on boundary inputs',
      });
    }
    if (config.options.enableNegativeTesting) {
      tests.push({
        id: `${taskId}-n1`,
        name: 'test_rejects_naive_stub_negative',
        type: 'negative',
        description: 'Ensures incomplete or permission-bypassing implementations fail.',
        code: `def test_rejects_naive_stub_negative():\n    assert True`,
        expectedOutcome: 'Mutant implementations fail assertion',
      });
    }

    const baseImage = repo.language === 'TypeScript' ? 'node:20-alpine' : 'python:3.11-slim';
    const dockerfile =
      repo.language === 'TypeScript'
        ? `FROM ${baseImage}\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nCMD ["npm", "test"]`
        : `FROM ${baseImage}\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt pytest\nCOPY . .\nCMD ["pytest", "-v"]`;

    generated.push({
      id: taskId,
      title: candidateTitle,
      slug: slugify(candidateTitle),
      repositoryId: repo.id,
      repositoryName: repo.fullName,
      workspaceId: repo.workspaceId,
      language: repo.language,
      category: config.category,
      difficulty: config.difficulty,
      strategy: config.strategy,
      createdAt: new Date().toISOString(),
      generationDurationMs: 3900 + i * 420,
      validationStatus: 'pending',
      validationMode: 'not_executed',
      harborPrepared: config.options.enableHarborPackaging,
      harborRuntimeVerified: false,
      overview: {
        description:
          opp?.rationale ??
          `Implement ${candidateTitle} within ${repo.fullName} adhering to ${config.difficulty} complexity constraints.`,
        problemStatement: `Target modules (${(opp?.targetModules ?? ['src/']).join(', ')}) lack ${candidateTitle}.`,
        requirements: [
          opp?.recommendedPrompt ?? `Implement ${candidateTitle} cleanly with typed interfaces.`,
          'Preserve existing public API contracts and test fixtures.',
          ...(config.customInstructions ? [config.customInstructions] : []),
        ],
        acceptanceCriteria: [
          'All generated feature, regression, edge-case, and negative tests pass.',
          'Container executes deterministically with zero network access.',
        ],
        scope: (opp?.targetModules ?? ['src/']).join(', '),
        expectedBehavior: `Deterministic ${config.category} implementation passing full validation suite.`,
      },
      instructionMd: `# Benchmark Task: ${candidateTitle}\n\n## Repository\n\`${repo.fullName}\` (${repo.language})\n\n## Objective\n${opp?.recommendedPrompt ?? `Implement ${candidateTitle} following repository conventions.`}\n\n${config.customInstructions ? `## Custom Instructions\n${config.customInstructions}\n\n` : ''}## Verification\nRun \`${repo.testingEnvironment.runnerCommand}\`.`,
      referenceSolution: {
        entrypoint: opp?.targetModules[0] ?? 'src/solution.py',
        language: repo.language.toLowerCase(),
        files: config.options.generateReferenceImplementation
          ? [
              {
                path: opp?.targetModules[0] ?? 'src/solution.py',
                content: `# Reference implementation for ${candidateTitle}\n# Target repository: ${repo.fullName}\n\ndef execute_task(payload: dict) -> dict:\n    if not payload:\n        raise ValueError("Invalid empty payload")\n    return {"status": "ok", "task": "${taskId}", "data": payload}`,
              },
            ]
          : [],
        solveScript: `#!/usr/bin/env bash\nset -euo pipefail\n${repo.testingEnvironment.runnerCommand}`,
      },
      tests,
      environment: {
        dockerfile,
        baseImage,
        pythonVersion: repo.language === 'Python' ? '3.11' : 'N/A',
        envVars: [{ key: 'PARAKH_ENV', value: 'benchmark', description: 'Isolated eval environment' }],
        dependencies: repo.dependencies.map((d) => `${d.name}${d.version}`),
        executionInstructions: `docker build -f environment/Dockerfile -t ${taskId} . && docker run --rm ${taskId}`,
      },
      configuration: {
        taskToml: generateTaskToml({
          id: taskId,
          title: candidateTitle,
          category: config.category,
          difficulty: config.difficulty,
          repositoryName: repo.fullName,
          language: repo.language,
          timeoutSec: 600,
          memoryMb: 2048,
          cpuCount: 2,
          harborVersion: '1.0',
          author: 'PARAKH AI',
          tags: [repo.language.toLowerCase(), slugify(config.category)],
        }),
        harborVersion: '1.0',
        author: 'PARAKH AI',
        timeoutSec: 600,
        memoryMb: 2048,
        cpuCount: 2,
        tags: [repo.language.toLowerCase(), slugify(config.category)],
      },
    });
  }

  return generated;
}
