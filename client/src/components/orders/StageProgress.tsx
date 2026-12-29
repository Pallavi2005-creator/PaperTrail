import { Check, Pause } from 'lucide-react';
import { cn } from 'cn';
import { STAGE_LABELS } from '@/lib/labels';
import type { Order, Stage } from '@/lib/types';

const STEPS: Stage[] = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'];

/** The five stages, with the order's place in them. An order on hold is shown at the stage it left. */
export function StageProgress({ order }: { order: Order }) {
  const onHold = order.stage === 'ON_HOLD';
  const current = STEPS.indexOf(order.heldFrom ?? order.stage);

  return (
    <ol aria-label="Progress" className="flex flex-col gap-3 sm:flex-row sm:gap-2">
      {STEPS.map((step, index) => {
        const done = index < current || order.stage === 'DELIVERED';
        const isCurrent = index === current;
        return (
          <li
            key={step}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'flex flex-1 items-center gap-2 text-sm sm:flex-col sm:items-start sm:border-t-2 sm:pt-2',
              done || isCurrent ? 'border-primary' : 'text-muted-foreground',
              isCurrent && 'font-semibold',
              isCurrent && onHold && 'border-violet-500 text-violet-800',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'grid size-6 shrink-0 place-items-center rounded-full border bg-card text-xs',
                (done || isCurrent) && 'border-primary bg-primary text-primary-foreground',
                isCurrent && onHold && 'border-violet-600 bg-violet-600',
              )}
            >
              {isCurrent && onHold ? (
                <Pause className="size-3.5" />
              ) : done ? (
                <Check className="size-3.5" />
              ) : (
                index + 1
              )}
            </span>
            <span>
              {STAGE_LABELS[step]}
              {isCurrent && onHold && ' (on hold)'}
              {done && !isCurrent && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
