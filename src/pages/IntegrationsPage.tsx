import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Cpu,
  Sliders,
  X,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import type { IntegrationConfig } from '../types/parakh';

export function IntegrationsPage() {
  const navigate = useNavigate();
  const { integrations, updateIntegration } = useParakh();
  const [configuring, setConfiguring] = useState<IntegrationConfig | null>(null);
  const [endpointDraft, setEndpointDraft] = useState('');

  const openConfigure = (item: IntegrationConfig) => {
    setConfiguring(item);
    setEndpointDraft(item.endpointOrTarget);
  };

  const saveConfigure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuring) return;
    updateIntegration(configuring.id, {
      endpointOrTarget: endpointDraft.trim() || configuring.endpointOrTarget,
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
            className="bg-white border border-[#E7EAF0] rounded-lg w-full max-w-md p-5 space-y-4 shadow-xl"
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
              Current status: <strong className="text-[#17202A]">{configuring.status}</strong>. Local browser execution uses simulated fallbacks unless a backend worker daemon is attached.
            </div>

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
