import JSZip from 'jszip';
import type { BenchmarkTask } from '../types/parakh';
import {
  buildHarborSolveScript,
  buildHarborTestScript,
  getLanguageTestConfig,
} from '../utils/benchmarkLogic';

export interface HarborPackageFile {
  path: string;
  name: string;
  folder: string;
  content: string;
  language: string;
}

export function buildHarborPackageFiles(task: BenchmarkTask): HarborPackageFile[] {
  const testCfg = getLanguageTestConfig(task.language);
  const testOutputsContent = task.tests
    .map(
      (t) =>
        `${testCfg.commentPrefix} [${t.type.toUpperCase()}] ${t.description}\n${t.code}\n`
    )
    .join('\n');

  const testSh = buildHarborTestScript(task.language);
  const rawSolve = task.referenceSolution.solveScript.trim();
  const solveHasApply =
    rawSolve.includes('TARGET_DIR') ||
    rawSolve.includes('/app') ||
    rawSolve.includes('cp ') ||
    rawSolve.includes('patch ') ||
    rawSolve.includes('git apply');
  const solveSh = solveHasApply
    ? task.referenceSolution.solveScript
    : buildHarborSolveScript(task.language);

  const files: HarborPackageFile[] = [
    {
      path: `${task.id}/instruction.md`,
      name: 'instruction.md',
      folder: task.id,
      content: task.instructionMd,
      language: 'markdown',
    },
    {
      path: `${task.id}/solution/solve.sh`,
      name: 'solve.sh',
      folder: 'solution/',
      content: solveSh,
      language: 'bash',
    },
    ...task.referenceSolution.files.map((f) => ({
      path: `${task.id}/solution/${f.path}`,
      name: f.path,
      folder: 'solution/',
      content: f.content,
      language: task.referenceSolution.language,
    })),
    {
      path: `${task.id}/tests/${testCfg.testFileName}`,
      name: testCfg.testFileName,
      folder: 'tests/',
      content: testOutputsContent,
      language: testCfg.testFileLanguage,
    },
    {
      path: `${task.id}/tests/test.sh`,
      name: 'test.sh',
      folder: 'tests/',
      content: testSh,
      language: 'bash',
    },
    {
      path: `${task.id}/environment/Dockerfile`,
      name: 'Dockerfile',
      folder: 'environment/',
      content: task.environment.dockerfile,
      language: 'dockerfile',
    },
    {
      path: `${task.id}/task.toml`,
      name: 'task.toml',
      folder: task.id,
      content: task.configuration.taskToml,
      language: 'toml',
    },
  ];

  return files;
}

export async function createHarborZipArchive(task: BenchmarkTask): Promise<{
  zip: JSZip;
  files: HarborPackageFile[];
  fileName: string;
}> {
  const zip = new JSZip();
  const files = buildHarborPackageFiles(task);

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  return {
    zip,
    files,
    fileName: `${task.id}-harbor.zip`,
  };
}

export async function exportHarborPackageZip(
  task: BenchmarkTask
): Promise<{ fileName: string; sizeLabel: string }> {
  const { zip, fileName } = await createHarborZipArchive(task);
  const blob = await zip.generateAsync({ type: 'blob' });
  const sizeKb = (blob.size / 1024).toFixed(1);

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return {
    fileName,
    sizeLabel: `${sizeKb} KB`,
  };
}
