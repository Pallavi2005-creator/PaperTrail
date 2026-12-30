import { useQuery } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BackButton } from '@/components/BackButton';
import { ErrorMessage } from '@/components/ErrorMessage';
import { NotificationList } from '@/components/NotificationList';
import { StageLabel, UrgencyBadge } from '@/components/orders/badges';
import { ChangeOrderDialog } from '@/components/orders/ChangeOrderDialog';
import { HistoryTimeline } from '@/components/orders/HistoryTimeline';
import { NeededBy } from '@/components/orders/NeededBy';
import { StageProgress } from '@/components/orders/StageProgress';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, fetchOrder, type OrderAction } from '@/lib/api';
import { formatDate, SERVICE_LABELS, STAGE_LABELS } from '@/lib/labels';
import { useNotifications } from '@/lib/useNotifications';
import type { OrderDetail } from '@/lib/types';
import { NotFoundPage } from './NotFoundPage';

export function OrderPage() {
  const { reference = '' } = useParams();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['order', reference],
    queryFn: ({ signal }) => fetchOrder(reference, signal),
  });

  if (error instanceof ApiError && error.status === 404) {
    return <NotFoundPage message={`There is no order with the reference ${reference}.`} />;
  }
  return (
    <>
      <title>{`${reference} · PaperTrail`}</title>
      <BackButton fallback="/" />
      {isPending && <LoadingOrder />}
      {error && <ErrorMessage title="This order could not be loaded" error={error} onRetry={refetch} />}
      {data && <OrderContent order={data} />}
    </>
  );
}

function OrderContent({ order }: { order: OrderDetail }) {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{order.reference}</h1>
          <p className="text-muted-foreground">
            {SERVICE_LABELS[order.service]} for {order.customerName}
          </p>
        </div>
        <UrgencyBadge urgency={order.urgency} />
      </header>

      <Warnings order={order} />

      <Card>
        <CardContent className="space-y-6">
          <StageProgress order={order} />
          <Actions order={order} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Details</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm [&_dt]:text-muted-foreground">
              <dt>Stage</dt>
              <dd>
                <StageLabel stage={order.stage} /> since {formatDate(order.stageSince)}
              </dd>
              {order.stage === 'ON_HOLD' && (
                <>
                  <dt>Hold reason</dt>
                  <dd className="break-words whitespace-pre-line">
                    {order.holdReason ?? <span className="font-medium text-red-800">Missing</span>}
                  </dd>
                </>
              )}
              {order.chasedOn && (
                <>
                  <dt>Last chased</dt>
                  <dd>{formatDate(order.chasedOn)}</dd>
                </>
              )}
              <dt>Received</dt>
              <dd>{formatDate(order.receivedOn)}</dd>
              <dt>Due</dt>
              <dd>{formatDate(order.dueOn)}</dd>
              <dt>Needed by</dt>
              <dd>
                <NeededBy order={order} />
              </dd>
              <dt>Email</dt>
              <dd className="break-all">{order.email}</dd>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>History</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <HistoryTimeline history={order.history} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Customer notifications</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <OrderNotifications reference={order.reference} />
        </CardContent>
      </Card>
    </div>
  );
}

function OrderNotifications({ reference }: { reference: string }) {
  const { data, error, isPending, refetch } = useNotifications(reference);
  if (isPending) return <Skeleton className="h-16" aria-label="Loading notifications" />;
  if (!data) return <ErrorMessage title="Notifications could not be loaded" error={error} onRetry={refetch} />;
  if (data.notifications.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No messages yet. The customer gets one each time this order changes stage.
      </p>
    );
  }
  return <NotificationList notifications={data.notifications} />;
}

function Warnings({ order }: { order: OrderDetail }) {
  const warnings: ReactNode[] = [];
  if (order.neededBeforeDue && order.neededBy) {
    warnings.push(
      `The customer needs this by ${formatDate(order.neededBy)}, before our due date of ${formatDate(order.dueOn)}.`,
    );
  }
  if (order.stage === 'ON_HOLD' && !order.holdReason) {
    warnings.push('This order is on hold, but nobody recorded why.');
  }
  if (order.possibleDuplicate) {
    warnings.push(
      <>
        This may be a duplicate: another order has the same customer, service and received date.{' '}
        <Link className="font-medium underline" to={`/?${new URLSearchParams({ search: order.email })}`}>
          See this customer's orders
        </Link>
      </>,
    );
  }
  if (warnings.length === 0) return null;

  return (
    <ul className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      {warnings.map((warning, index) => (
        <li key={index} className="flex gap-2">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{warning}</span>
        </li>
      ))}
    </ul>
  );
}

/** The server says which actions are allowed, so no stage rules are repeated here. */
function Actions({ order }: { order: OrderDetail }) {
  const [open, setOpen] = useState<{ action: OrderAction; order: OrderDetail } | null>(null);
  const { advanceTo, canHold, canResume, canChase } = order.actions;

  return (
    <div className="flex flex-wrap gap-2 border-t pt-5">
      {advanceTo && (
        <Button onClick={() => setOpen({ action: 'advance', order })}>Move to {STAGE_LABELS[advanceTo]}</Button>
      )}
      {canHold && (
        <Button variant="outline" onClick={() => setOpen({ action: 'hold', order })}>
          Put on hold
        </Button>
      )}
      {canResume && <Button onClick={() => setOpen({ action: 'resume', order })}>Take off hold</Button>}
      {canChase && (
        <Button variant="outline" onClick={() => setOpen({ action: 'chase', order })}>
          I chased this
        </Button>
      )}
      {!advanceTo && !canHold && !canResume && (
        <p className="text-sm text-muted-foreground">This order is delivered. Nothing more to do.</p>
      )}
      {open && <ChangeOrderDialog action={open.action} order={open.order} onClose={() => setOpen(null)} />}
    </div>
  );
}

function LoadingOrder() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading order</span>
      <Skeleton className="h-14 w-64" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
