import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { useParakh } from '../context/ParakhContext';
import { CodeBlock } from '../components/CodeBlock';

export function SettingsPage() {
  const { settings, updateSettings, resetDemoData } = useParakh();
  const [saved, setSaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    setSaved(true);
    savedTimerRef.current = window.setTimeout(() => {
      setSaved(false);
      savedTimerRef.current = null;
    }, 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">Settings</h1>
        <p className="text-xs text-[#737B87] mt-1">
          Configure benchmark defaults, Harbor specification targets, and demonstration persistence.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-lang" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Default Target Language
            </label>
            <select
              id="set-lang"
              value={settings.defaultLanguage}
              onChange={(e) => updateSettings({ defaultLanguage: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            >
              <option value="Python">Python</option>
              <option value="TypeScript">TypeScript</option>
              <option value="Go">Go</option>
            </select>
          </div>

          <div>
            <label htmlFor="set-image" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Default Container Base Image
            </label>
            <input
              id="set-image"
              value={settings.defaultBaseImage}
              onChange={(e) => updateSettings({ defaultBaseImage: e.target.value })}
              className="w-full h-9 px-3 text-xs font-mono bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>

          <div>
            <label htmlFor="set-timeout" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Default Task Timeout (seconds)
            </label>
            <input
              id="set-timeout"
              type="number"
              min={60}
              max={3600}
              value={settings.defaultTimeoutSec}
              onChange={(e) => updateSettings({ defaultTimeoutSec: Number(e.target.value) || 600 })}
              className="w-full h-9 px-3 text-xs font-mono tabular-nums bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>

          <div>
            <label htmlFor="set-repro" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Reproducibility Verification Runs
            </label>
            <input
              id="set-repro"
              type="number"
              min={1}
              max={5}
              value={settings.strictReproducibilityRuns}
              onChange={(e) =>
                updateSettings({ strictReproducibilityRuns: Number(e.target.value) || 2 })
              }
              className="w-full h-9 px-3 text-xs font-mono tabular-nums bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#17202A] cursor-pointer">
          <input
            type="checkbox"
            checked={settings.requireNegativeTesting}
            onChange={(e) => updateSettings({ requireNegativeTesting: e.target.checked })}
            className="w-4 h-4 rounded border-[#CBD5E1]"
          />
          <span>Require negative mutant test gate before marking a benchmark validated</span>
        </label>

        <p className="text-[11px] text-[#737B87] leading-relaxed">
          Changes save immediately and propagate to Task Studio defaults, generated <span className="font-mono">task.toml</span> manifests, and Validation Center execution policies.
        </p>

        <div className="pt-4 border-t border-[#E7EAF0] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#D9534F] border border-[#D9534F]/30 hover:bg-[#D9534F]/5 rounded-md"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Workspace</span>
          </button>

          <div className="flex items-center gap-3">
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15956B]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Settings</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function DocumentationPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.replace(/^#/, '');
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">Documentation</h1>
        <p className="text-xs text-[#737B87] mt-1">
          PARAKH AI architecture, Harbor package contract, and six-stage validation specification.
        </p>
      </div>

      <section id="harbor" className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#17202A]">Harbor Benchmark Package Structure</h2>
        <p className="text-xs text-[#4B5563] leading-relaxed">
          Every exported benchmark conforms to the Harbor directory layout so evaluation harnesses can mount the repository snapshot, inject the prompt, execute the reference solution during sanity checks, and run isolated tests.
        </p>
        <CodeBlock
          title="Harbor Layout"
          language="text"
          code={`task-id/
  instruction.md
  solution/
    solve.sh
  tests/
    test_outputs.py   # or test_outputs.test.ts / outputs_test.go
    test.sh
  environment/
    Dockerfile
  task.toml`}
        />
      </section>

      <section id="validation-spec" className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-2.5 text-xs text-[#4B5563]">
        <h2 className="text-sm font-bold text-[#17202A]">Validation Guarantees</h2>
        <p>
          Generating test files does not validate a benchmark. Every task must pass Baseline Validation, Reference Solution Validation, Feature Tests, Regression Tests, Negative Testing (mutant rejection when enabled), and isolated Reproducibility before reaching Validated status.
        </p>
      </section>

      <section id="github" className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-2.5 text-xs text-[#4B5563]">
        <h2 className="text-sm font-bold text-[#17202A]">GitHub Repository Integration</h2>
        <p>
          Public GitHub metadata is fetched from <span className="font-mono">api.github.com</span> when reachable. When unauthenticated rate limits or offline sandboxes block API requests, Repository Explorer falls back cleanly to the simulated repository snapshot.
        </p>
      </section>

      <section id="gemini" className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-2.5 text-xs text-[#4B5563]">
        <h2 className="text-sm font-bold text-[#17202A]">Gemini Benchmark Synthesis Engine</h2>
        <p>
          Task Studio currently operates with a local deterministic benchmark synthesizer when no server-side Gemini synthesis endpoint is attached. Live <span className="font-mono">@google/genai</span> synthesis requires server-side API proxy integration.
        </p>
      </section>

      <section id="docker" className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-2.5 text-xs text-[#4B5563]">
        <h2 className="text-sm font-bold text-[#17202A]">Docker Container Runtime</h2>
        <p>
          Exported <span className="font-mono">environment/Dockerfile</span> recipes clone the target repository into <span className="font-mono">/app</span> and install language test dependencies. Live container image builds and isolated verification require attaching a backend Docker runner daemon.
        </p>
      </section>

      <section id="pytest" className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-2.5 text-xs text-[#4B5563]">
        <h2 className="text-sm font-bold text-[#17202A]">Pytest & Language Test Runners</h2>
        <p>
          Harbor <span className="font-mono">tests/test.sh</span> dispatches <span className="font-mono">pytest</span> for Python tasks, <span className="font-mono">npx vitest run</span> for TypeScript/JavaScript tasks, and <span className="font-mono">go test</span> for Go tasks, writing <span className="font-mono">1</span> or <span className="font-mono">0</span> to <span className="font-mono">/logs/verifier/reward.txt</span>.
        </p>
      </section>
    </div>
  );
}

export function SupportPage() {
  const { supportTickets, submitSupportRequest } = useParakh();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(false);
    setErrorMsg('');
    const res = submitSupportRequest(subject, message);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to save support request.');
      return;
    }
    setSubmitted(true);
    setSubject('');
    setMessage('');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">Help & Support</h1>
        <p className="text-xs text-[#737B87] mt-1">
          Submit a benchmark validation question, Harbor schema issue, or infrastructure inquiry.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-4">
        {submitted && (
          <div className="p-3 rounded-md bg-[#15956B]/10 border border-[#15956B]/30 text-xs text-[#15956B] font-medium">
            Support request recorded in local workspace queue.
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-md bg-[#D9534F]/10 border border-[#D9534F]/30 text-xs text-[#D9534F] font-medium">
            {errorMsg}
          </div>
        )}
        <div>
          <label htmlFor="support-subject" className="block text-xs font-semibold text-[#17202A] mb-1.5">
            Subject
          </label>
          <input
            id="support-subject"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Custom Docker base image for FastAPI benchmark"
            className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="support-message" className="block text-xs font-semibold text-[#17202A] mb-1.5">
            Details
          </label>
          <textarea
            id="support-message"
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe task ID, repository, and observed validation output..."
            className="w-full p-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md"
        >
          Submit Request
        </button>
      </form>

      {supportTickets.length > 0 && (
        <section className="bg-white border border-[#E7EAF0] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E7EAF0] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#17202A]">
              Workspace Support Queue ({supportTickets.length})
            </h2>
            <span className="text-[11px] font-mono text-[#737B87]">Persisted locally</span>
          </div>
          <div className="divide-y divide-[#E7EAF0]">
            {supportTickets.map((ticket) => (
              <div key={ticket.id} className="px-5 py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#17202A]">{ticket.subject}</span>
                  <span className="text-[11px] font-mono text-[#737B87] shrink-0">
                    {ticket.status}
                  </span>
                </div>
                <p className="text-xs text-[#4B5563] whitespace-pre-wrap">{ticket.message}</p>
                <div className="text-[11px] font-mono text-[#737B87]">
                  {ticket.id} · {new Date(ticket.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { settings, updateSettings } = useParakh();
  const [saved, setSaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    setSaved(true);
    savedTimerRef.current = window.setTimeout(() => {
      setSaved(false);
      savedTimerRef.current = null;
    }, 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#17202A]">User Profile</h1>
        <p className="text-xs text-[#737B87] mt-1">
          Manage benchmark author attribution included in generated task.toml manifests.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#E7EAF0] rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              value={settings.profileName}
              onChange={(e) => updateSettings({ profileName: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prof-role" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Role
            </label>
            <input
              id="prof-role"
              value={settings.profileRole}
              onChange={(e) => updateSettings({ profileRole: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Email
            </label>
            <input
              id="prof-email"
              type="email"
              value={settings.profileEmail}
              onChange={(e) => updateSettings({ profileEmail: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="prof-org" className="block text-xs font-semibold text-[#17202A] mb-1.5">
              Organization
            </label>
            <input
              id="prof-org"
              value={settings.profileOrganization}
              onChange={(e) => updateSettings({ profileOrganization: e.target.value })}
              className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#E7EAF0] flex items-center justify-end gap-3">
          {saved && (
            <span className="text-xs font-medium text-[#15956B]">Profile updated</span>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#3156D8] hover:bg-[#2746B5] rounded-md"
          >
            Update Profile
          </button>
        </div>
      </form>
    </div>
  );
}
