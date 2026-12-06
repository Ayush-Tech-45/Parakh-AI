import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  FolderOpen,
  Info,
  PackageCheck,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { CodeBlock } from '../components/CodeBlock';
import { formatShortDate } from '../components/StatusText';
import { buildHarborPackageFiles } from '../services/exportService';
import { validateHarborPackage } from '../utils/benchmarkLogic';

export function HarborExportPage() {
  const { taskId } = useParams<{ taskId?: string }>();
  const { tasks, exports, exportTaskHarborZip } = useParakh();

  const [selectedTaskId, setSelectedTaskId] = useState(taskId ?? tasks[0]?.id ?? '');
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [lastDownloadMsg, setLastDownloadMsg] = useState<string | null>(null);

  useEffect(() => {
    if (taskId && tasks.some((t) => t.id === taskId)) {
      setSelectedTaskId(taskId);
      setSelectedFileIndex(0);
    } else if (tasks.length === 0) {
      setSelectedTaskId('');
      setSelectedFileIndex(0);
    } else if (!tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0].id);
      setSelectedFileIndex(0);
    }
  }, [taskId, tasks, selectedTaskId]);

  const activeTask = tasks.find((t) => t.id === selectedTaskId) ?? tasks[0];

  if (!activeTask) {
    return (
      <div className="bg-white border border-[#E7EAF0] rounded-lg p-8 text-center">
        <p className="text-sm font-semibold text-[#17202A]">No Benchmarks Available for Export</p>
      </div>
    );
  }

  const packageFiles = buildHarborPackageFiles(activeTask);
  const selectedFile = packageFiles[selectedFileIndex] ?? packageFiles[0];
  const validation = validateHarborPackage(activeTask);

  const handleExportZip = async () => {
    setExporting(true);
    setLastDownloadMsg(null);
    try {
      const record = await exportTaskHarborZip(activeTask.id);
      if (record) {
        setLastDownloadMsg(`Downloaded ${record.fileName} (${record.sizeLabel}).`);
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
            Harbor Export System
          </h1>
          <p className="text-xs text-[#737B87] mt-1">
            Inspect standard Harbor directory structure, verify task.toml schema, and export reproducible ZIP archives.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportZip}
          disabled={exporting || !validation.isStructurallyValid || !validation.isConfigValid}
          className="px-4 py-2 inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exporting ? 'Packaging ZIP...' : 'Export ZIP'}</span>
        </button>
      </div>

      {lastDownloadMsg && (
        <div className="bg-[#15956B]/10 border border-[#15956B]/30 text-[#15956B] rounded-lg px-4 py-2.5 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{lastDownloadMsg}</span>
        </div>
      )}

      {/* Task Selector + Validation Status */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5">
            <label
              htmlFor="harbor-task-select"
              className="block text-xs font-semibold text-[#17202A] mb-1.5"
            >
              Benchmark Package to Export
            </label>
            <select
              id="harbor-task-select"
              value={activeTask.id}
              onChange={(e) => {
                setSelectedTaskId(e.target.value);
                setSelectedFileIndex(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} — {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[#737B87]">Package Structure</div>
              <div className="font-semibold mt-0.5 flex items-center gap-1.5">
                {validation.isStructurallyValid ? (
                  <span className="text-[#15956B] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                  </span>
                ) : (
                  <span className="text-[#D9534F] inline-flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Incomplete
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[#737B87]">Configuration (task.toml)</div>
              <div className="font-semibold mt-0.5 flex items-center gap-1.5">
                {validation.isConfigValid ? (
                  <span className="text-[#15956B] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Schema Valid
                  </span>
                ) : (
                  <span className="text-[#D9534F] inline-flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Invalid
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
              <div className="text-[#737B87]">Harbor Compatibility</div>
              <div className="font-semibold text-[#3156D8] mt-0.5">
                {validation.harborCompatibility}
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-md bg-[#EEF2FD]/60 border border-[#3156D8]/20 text-xs text-[#17202A] flex items-start gap-2">
          <Info className="w-4 h-4 text-[#3156D8] shrink-0 mt-0.5" />
          <span>
            <strong className="font-semibold">Distinction Notice:</strong>{' '}
            <em>Structurally Prepared</em> confirms all required Harbor files and TOML keys exist in the archive.{' '}
            <em>Verified in Harbor Runtime</em> requires executing the package inside a connected Harbor CLI runner (see Integrations).
          </span>
        </div>
      </section>

      {/* Visual Package Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Tree + Checks (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-[#E7EAF0] rounded-lg p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#17202A] mb-3">
              <FolderOpen className="w-4 h-4 text-[#3156D8]" />
              <span className="font-mono">{activeTask.id}/</span>
            </div>
            <div className="space-y-1">
              {packageFiles.map((file, idx) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedFileIndex(idx)}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs font-mono flex items-center gap-2 transition-colors ${
                    idx === selectedFileIndex
                      ? 'bg-[#EEF2FD] text-[#3156D8] font-medium'
                      : 'text-[#4B5563] hover:bg-[#F7F8FA]'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{file.path.replace(`${activeTask.id}/`, '')}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#E7EAF0] rounded-lg p-4">
            <h2 className="text-xs font-semibold text-[#17202A] mb-3">
              Structural & Config Checks
            </h2>
            <div className="space-y-2.5">
              {validation.checks.map((chk) => (
                <div key={chk.id} className="flex items-start gap-2 text-xs">
                  {chk.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15956B] mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-[#D9534F] mt-0.5 shrink-0" />
                  )}
                  <div>
                    <div className="font-medium text-[#17202A]">{chk.label}</div>
                    <div className="text-[11px] text-[#737B87]">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* Right File Preview (8 cols) */}
        <section className="lg:col-span-8">
          {selectedFile && (
            <CodeBlock
              title={selectedFile.path}
              language={selectedFile.language}
              code={selectedFile.content}
              maxHeightClass="max-h-[540px]"
            />
          )}
        </section>
      </div>

      {/* Download History */}
      <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E7EAF0] flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-[#3156D8]" />
          <h2 className="text-sm font-semibold text-[#17202A]">Download History</h2>
        </div>
        {exports.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#737B87]">
            No Harbor archives exported yet. Click &ldquo;Export ZIP&rdquo; above to download a package.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F8FA] text-[#737B87] border-b border-[#E7EAF0]">
                <tr>
                  <th className="py-2.5 px-5 font-semibold">Archive File</th>
                  <th className="py-2.5 px-4 font-semibold">Benchmark</th>
                  <th className="py-2.5 px-4 font-semibold">Size</th>
                  <th className="py-2.5 px-4 font-semibold">Compatibility</th>
                  <th className="py-2.5 px-5 font-semibold">Exported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAF0]">
                {exports.map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-2.5 px-5 font-mono font-medium text-[#17202A]">
                      {exp.fileName}
                    </td>
                    <td className="py-2.5 px-4 text-[#4B5563]">{exp.taskTitle}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#737B87]">
                      {exp.sizeLabel}
                    </td>
                    <td className="py-2.5 px-4 text-[#3156D8] font-medium">
                      {exp.compatibilityStatus}
                    </td>
                    <td className="py-2.5 px-5 text-[#737B87] tabular-nums">
                      {formatShortDate(exp.exportedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
