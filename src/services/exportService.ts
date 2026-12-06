import JSZip from 'jszip';
import type { BenchmarkTask } from '../types/parakh';

export interface HarborPackageFile {
  path: string;
  name: string;
  folder: string;
  content: string;
  language: string;
}

export function buildHarborPackageFiles(task: BenchmarkTask): HarborPackageFile[] {
  const testOutputsPy = task.tests
    .map(
      (t) =>
        `# [${t.type.toUpperCase()}] ${t.description}\n${t.code}\n`
    )
    .join('\n');

  const testSh = `#!/usr/bin/env bash
set -euo pipefail

pytest -v --tb=short tests/test_outputs.py
`;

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
      content: task.referenceSolution.solveScript,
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
      path: `${task.id}/tests/test_outputs.py`,
      name: 'test_outputs.py',
      folder: 'tests/',
      content: testOutputsPy,
      language: task.language.toLowerCase(),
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

export async function exportHarborPackageZip(
  task: BenchmarkTask
): Promise<{ fileName: string; sizeLabel: string }> {
  const zip = new JSZip();
  const files = buildHarborPackageFiles(task);

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const fileName = `${task.id}-harbor.zip`;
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
