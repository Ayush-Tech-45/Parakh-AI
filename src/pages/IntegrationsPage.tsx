import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Cpu,
  Loader2,
  Sliders,
  Wifi,
  X,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { testGitHubReachability } from '../services/githubService';
import type { IntegrationConfig } from '../types/parakh';

function formatSettingLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

export function IntegrationsPage() {
  const navigate = useNavigate();
  const { integrations, updateIntegration } = useParakh();
  const [configuring, setConfiguring] = useState<IntegrationConfig | null>(null);
  const [endpointDraft, setEndpointDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<IntegrationConfig['status']>('Disconnected');
  const [settingsDraft, setSettingsDraft] = useState<Record<string, boolean | string>>({});
  const [testingGithub, setTestingGithub] = useState(false);
  const [githubProbeResult, setGithubProbeResult] = useState<{
    reachable: boolean;
    detail: string;
  } | null>(null);

  const openConfigure = (item: IntegrationConfig) => {
    setConfiguring(item);
    setEndpointDraft(item.endpointOrTarget);
    setStatusDraft(item.status);
    setSettingsDraft({ ...item.settings });
    setGithubProbeResult(null);
  };

  const handleTestGithub = async () => {
    if (!configuring || configuring.id !== 'github' || testingGithub) return;
    setTestingGithub(true);
    const result = await testGitHubReachability();
    setGithubProbeResult(result);
    setStatusDraft(result.reachable ? 'Configured (Local)' : 'Disconnected');
    updateIntegration('github', {
      status: result.reachable ? 'Configured (Local)' : 'Disconnected',
    });
    setTestingGithub(false);
  };

  const saveConfigure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuring) return;
    updateIntegration(configuring.id, {
      endpointOrTarget: endpointDraft.trim() || configuring.endpointOrTarget,
      status: statusDraft,
      settings: settingsDraft,
    });
    setConfiguring(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">
          Integrations
        </h1>
        <p className="text-xs text-[#737B87] mt-1">
          Configure source control, synthesis engines, container execution runtimes, and Harbor verification targets.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {integrations.map((item) => {
          const isDisconnected = item.status === 'Disconnected';
          const isConfigured = item.status === 'Configured (Local)';
          return (
            <section
              key={item.id}
              className="bg-white border border-[#E7EAF0] rounded-lg p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                    {item.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isDisconnected
                        ? 'text-[#D9534F]'
                        : isConfigured
                        ? 'text-[#15956B]'
                        : 'text-[#D99A36]'
                    }`}
                  >
                    {isDisconnected ? (
                      <AlertCircle className="w-3.5 h-3.5" />
                    ) : isConfigured ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Cpu className="w-3.5 h-3.5" />
                    )}
                    <span>{item.status}</span>
                  </span>
                </div>

                <h2 className="text-base font-bold text-[#17202A] mt-2">{item.name}</h2>
                <p className="text-xs text-[#4B5563] mt-1.5 leading-relaxed">
                  {item.description}
                </p>
                <div className="mt-3 p-2.5 rounded bg-[#F7F8FA] border border-[#E7EAF0] text-[11px] font-mono text-[#737B87] truncate">
                  {item.endpointOrTarget}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E7EAF0] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openConfigure(item)}
                  className="flex-1 py-1.5 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#17202A] bg-[#F7F8FA] hover:bg-[#EEF2FD] border border-[#E7EAF0] rounded-md transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Configure</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/docs#${item.docSection}`)}
                  className="py-1.5 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#3156D8] hover:bg-[#EEF2FD] border border-[#E7EAF0] rounded-md transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Documentation</span>
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Configure Modal */}
      {configuring && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="configure-modal-title"
          className="fixed inset-0 z-50 bg-[#17202A]/40 flex items-center justify-center p-4"
        >
          <form
            onSubmit={saveConfigure}
            className="bg-white border border-[#E7EAF0] rounded-lg w-full max-w-md p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 id="configure-modal-title" className="text-sm font-bold text-[#17202A]">
                Configure {configuring.name}
              </h2>
              <button
                type="button"
                onClick={() => setConfiguring(null)}
                className="p-1 text-[#737B87] hover:text-[#17202A]"
                aria-label="Close configuration modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#4B5563]">
              Current status: <strong className="text-[#17202A]">{statusDraft}</strong>. External runtimes cannot be marked connected without a live backend verification check.
            </div>

            {configuring.id === 'github' && (
              <div className="space-y-2 p-3 rounded-md bg-[#F7F8FA] border border-[#E7EAF0]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#17202A]">
                    Live API Connectivity
                  </span>
                  <button
                    type="button"
                    onClick={handleTestGithub}
                    disabled={testingGithub}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#3156D8] bg-white border border-[#E7EAF0] hover:bg-[#EEF2FD] rounded-md disabled:opacity-60"
                  >
                    {testingGithub ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wifi className="w-3.5 h-3.5" />
                    )}
                    <span>{testingGithub ? 'Testing...' : 'Test GitHub Reachability'}</span>
                  </button>
                </div>
                {githubProbeResult && (
                  <p
                    className={`text-[11px] font-medium ${
                      githubProbeResult.reachable ? 'text-[#15956B]' : 'text-[#D9534F]'
                    }`}
                  >
                    {githubProbeResult.detail}
                  </p>
                )}
              </div>
            )}

            {(configuring.id === 'gemini' || configuring.id === 'pytest') && (
              <div>
                <label
                  htmlFor="integration-mode"
                  className="block text-xs font-semibold text-[#17202A] mb-1.5"
                >
                  Execution Mode
                </label>
                <select
                  id="integration-mode"
                  value={statusDraft}
                  onChange={(e) =>
                    setStatusDraft(e.target.value as IntegrationConfig['status'])
                  }
                  className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
                >
                  <option value="Simulated Mode">Simulated Mode (Local Deterministic)</option>
                  <option value="Disconnected">Disconnected</option>
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="integration-endpoint"
                className="block text-xs font-semibold text-[#17202A] mb-1.5"
              >
                Target Endpoint / Runtime Address
              </label>
              <input
                id="integration-endpoint"
                value={endpointDraft}
                onChange={(e) => setEndpointDraft(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
              />
            </div>

            {Object.keys(settingsDraft).length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#E7EAF0]">
                <div className="text-xs font-semibold text-[#17202A]">
                  Integration Parameters
                </div>
                {Object.entries(settingsDraft).map(([key, value]) =>
                  typeof value === 'boolean' ? (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-3 text-xs text-[#17202A] cursor-pointer"
                    >
                      <span>{formatSettingLabel(key)}</span>
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            [key]: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded border-[#CBD5E1]"
                      />
                    </label>
                  ) : (
                    <div key={key}>
                      <label
                        htmlFor={`setting-${key}`}
                        className="block text-xs font-medium text-[#4B5563] mb-1"
                      >
                        {formatSettingLabel(key)}
                      </label>
                      <input
                        id={`setting-${key}`}
                        value={String(value)}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        className="w-full h-8 px-2.5 text-xs font-mono bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
                      />
                    </div>
                  )
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfiguring(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-[#737B87] border border-[#E7EAF0] rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
