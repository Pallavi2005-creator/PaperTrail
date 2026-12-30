import { formatDate, formatDateTime, STAGE_LABELS } from '@/lib/labels';
import type { HistoryEntry } from '@/lib/types';

function describe(entry: HistoryEntry): string {
  switch (entry.type) {
    case 'ADVANCED':
      return `Moved from ${STAGE_LABELS[entry.fromStage]} to ${STAGE_LABELS[entry.toStage]}`;
    case 'HELD':
      return `Put on hold at ${STAGE_LABELS[entry.fromStage]}`;
    case 'RESUMED':
      return `Taken off hold, back to ${STAGE_LABELS[entry.toStage]}`;
    case 'CHASED':
      return 'Asked for an update';
  }
}

export function HistoryTimeline({ history }: { history: HistoryEntry[] }) {
  if (history.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No changes yet. Changes made in PaperTrail will appear here, with who made them.
      </p>
    );
  }
  return (
    <ol className="space-y-5 border-l pl-5">
      {history.map((entry) => (
        <li key={entry.id} className="relative text-sm">
          <span
            aria-hidden
            className="absolute top-1.5 -left-[1.5625rem] size-2.5 rounded-full border-2 border-card bg-primary"
          />
          <p className="font-medium">{describe(entry)}</p>
          {entry.reason && <p className="break-words whitespace-pre-line">{entry.type === 'HELD' ? 'Reason' : 'Note'}: {entry.reason}</p>}
          <p className="break-words text-muted-foreground">
            {entry.changedBy}, {formatDate(entry.changedOn)}
          </p>
          <p className="text-xs text-muted-foreground">Clock time: {formatDateTime(entry.createdAt)}</p>
        </li>
      ))}
    </ol>
  );
}
