import { cn } from 'cn';
import { Check, Pause } from 'lucide-react';
import type { TrackedOrder } from '@/lib/types';

type Step = TrackedOrder['steps'][number];

const STATE_TEXT: Record<Step['state'], string> = {
  DONE: 'Done',
  CURRENT: 'You are here',
  PAUSED: 'Paused here',
  NEXT: 'Not yet',
};

function StepIcon({ state }: { state: Step['state'] }) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 bg-card',
        state === 'DONE' && 'border-primary bg-primary text-primary-foreground',
        state === 'CURRENT' && 'border-primary',
        state === 'PAUSED' && 'border-violet-600 bg-violet-600 text-white',
      )}
    >
      {state === 'DONE' && <Check className="size-4" />}
      {state === 'CURRENT' && <span className="size-2.5 rounded-full bg-primary" />}
      {state === 'PAUSED' && <Pause className="size-4" />}
    </span>
  );
}

export function CustomerSteps({ steps }: { steps: Step[] }) {
  return (
    <ol aria-label="Progress">
      {steps.map(({ label, state }, index) => {
        const here = state === 'CURRENT' || state === 'PAUSED';
        return (
          <li key={label} aria-current={here ? 'step' : undefined} className="relative flex gap-3 pb-6 last:pb-0">
            {index < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  'absolute top-7 bottom-0 left-[0.8125rem] w-0.5',
                  state === 'DONE' ? 'bg-primary' : 'bg-border',
                )}
              />
            )}
            <StepIcon state={state} />
            <div className="pt-0.5">
              <p className={cn(here && 'font-semibold', state === 'NEXT' && 'text-muted-foreground')}>{label}</p>
              <p className={cn('text-sm text-muted-foreground', state === 'PAUSED' && 'text-violet-800')}>
                {STATE_TEXT[state]}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
