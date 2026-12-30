import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { BackButton } from '@/components/BackButton';
import { ErrorMessage } from '@/components/ErrorMessage';
import { StageLabel } from '@/components/orders/badges';
import { ChangeOrderDialog } from '@/components/orders/ChangeOrderDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchTodaysPicks } from '@/lib/api';
import { formatDate, SERVICE_LABELS } from '@/lib/labels';
import type { Pick, TodaysPicks } from '@/lib/types';

export function TodayPage() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['today'],
    queryFn: ({ signal }) => fetchTodaysPicks(signal),
  });

  return (
    <div className="mx-auto max-w-3xl">
      <title>Today's 10 · PaperTrail</title>
      <BackButton fallback="/" />
      <h1 className="text-2xl font-semibold tracking-tight">Today's 10</h1>
      <p className="mb-6 min-h-5 text-sm text-muted-foreground">
        {data && `The best orders to work on for ${formatDate(data.today)}, from ${data.openCount} open orders.`}
      </p>
      {isPending && (
        <div role="status" className="space-y-3">
          <span className="sr-only">Loading today's orders</span>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      )}
      {error && <ErrorMessage title="Today's orders could not be loaded" error={error} onRetry={refetch} />}
      {data && <Picks data={data} />}
    </div>
  );
}

function Picks({ data }: { data: TodaysPicks }) {
  // Kept here and not in the card, because the card leaves the list once the chase is saved.
  const [chasing, setChasing] = useState<Pick | null>(null);

  return (
    <div className="space-y-6">
      {data.picks.length > 0 ? (
        <ol className="space-y-3">
          {data.picks.map((pick, index) => (
            <PickCard key={pick.reference} pick={pick} rank={index + 1} onChase={() => setChasing(pick)} />
          ))}
        </ol>
      ) : (
        <p className="rounded-lg border border-dashed bg-card px-6 py-12 text-center font-medium">
          No orders need work today.
        </p>
      )}

      <section aria-labelledby="how" className="space-y-2 rounded-lg border bg-card p-5 text-sm">
        <h2 id="how" className="font-semibold">
          How this list is made
        </h2>
        <p>
          <strong>Urgency:</strong> up to 75 points. It uses the due date or the customer's needed-by date, whichever is
          earlier. Late orders get the most.
        </p>
        <p>
          <strong>Action:</strong> 20 points if the document is ready to deliver, 15 if the team can do the next step,
          and 0 if they can only ask someone else.
        </p>
        <p>
          <strong>Left out today:</strong>{' '}
          {data.nothingToDo.length > 0
            ? `${data.nothingToDo.join(', ')}. Waiting on someone else, and either chased recently or not close to the deadline.`
            : 'none.'}
          {data.nextCount > 0 && ` Another ${data.nextCount} would come next after these 10.`}
        </p>
      </section>

      {chasing && <ChangeOrderDialog action="chase" order={chasing} onClose={() => setChasing(null)} />}
    </div>
  );
}

function PickCard({ pick, rank, onChase }: { pick: Pick; rank: number; onChase: () => void }) {
  const { score, urgencyPoints, actionPoints, reason, action } = pick.priority;
  return (
    <li className="relative flex gap-4 rounded-lg border bg-card p-4 hover:bg-accent">
      <span className="w-6 shrink-0 text-right text-xl font-semibold text-primary tabular-nums">{rank}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">
          {reason}. {action}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <Link
            to={`/orders/${pick.reference}`}
            className="rounded-sm font-medium text-primary after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {pick.reference}
          </Link>
          <span>{pick.customerName}</span>
          <span>{SERVICE_LABELS[pick.service]}</span>
          <StageLabel stage={pick.stage} />
        </p>
        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
          Score {score}: {urgencyPoints} for urgency, {actionPoints} for action
        </p>
        {pick.actions.canChase && (
          // Above the link that covers the whole card.
          <Button variant="outline" size="sm" className="relative z-1 mt-3 hover:border-primary" onClick={onChase}>
            I chased this
          </Button>
        )}
      </div>
      <ChevronRight className="size-4 shrink-0 self-center text-muted-foreground" aria-hidden />
    </li>
  );
}
