import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { ValidationStatus } from '../types/parakh';

export function ValidationStatusIndicator({
  status,
  mode,
}: {
  status: ValidationStatus;
  mode?: 'not_executed' | 'simulated' | 'harbor_verified';
}) {
  if (status === 'passed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15956B] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>
          Passed{mode === 'simulated' ? ' (Simulated)' : mode === 'harbor_verified' ? ' (Verified)' : ''}
        </span>
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9534F] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Failed{mode === 'simulated' ? ' (Simulated)' : ''}</span>
      </span>
    );
  }
  if (status === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3156D8] whitespace-nowrap">
        <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
        <span>Running</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99A36] whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>Pending Validation</span>
    </span>
  );
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return 'Not analyzed';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDuration(ms: number): string {
  if (ms <= 0) return '—';
  return `${(ms / 1000).toFixed(2)}s`;
}
