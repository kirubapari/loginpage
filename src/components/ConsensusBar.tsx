import { VoteSummary } from '../types';

interface ConsensusBarProps {
  summary: VoteSummary;
  compact?: boolean;
}

export function ConsensusBar({ summary, compact = false }: ConsensusBarProps) {
  if (summary.total === 0) {
    return (
      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-limestone overflow-hidden" />
        <p className="text-xs text-stone-subtle tabular-nums">
          No community votes recorded yet
        </p>
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-limestone"
        role="img"
        aria-label={`Consensus: ${summary.supportedPct}% Supported, ${summary.mixedPct}% Mixed Context, ${summary.unsupportedPct}% Unsupported`}
      >
        {summary.supported > 0 && (
          <div
            className="h-full bg-forest transition-all duration-200"
            style={{ width: `${summary.supportedPct}%` }}
          />
        )}
        {summary.mixed > 0 && (
          <div
            className="h-full bg-ochre transition-all duration-200"
            style={{ width: `${summary.mixedPct}%` }}
          />
        )}
        {summary.unsupported > 0 && (
          <div
            className="h-full bg-crimson transition-all duration-200"
            style={{ width: `${summary.unsupportedPct}%` }}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-stone-muted">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-forest">Supported {summary.supportedPct}%</span>
          <span aria-hidden="true" className="text-hairline-strong">·</span>
          <span className="text-ochre">Mixed {summary.mixedPct}%</span>
          <span aria-hidden="true" className="text-hairline-strong">·</span>
          <span className="text-crimson">Unsupported {summary.unsupportedPct}%</span>
        </div>
        <span className="text-stone-subtle">
          {summary.total} {summary.total === 1 ? 'vote' : 'votes'}
        </span>
      </div>
    </div>
  );
}
