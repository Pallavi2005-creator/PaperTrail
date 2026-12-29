import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, SERVICE_LABELS, STAGE_LABELS } from '@/lib/labels';
import type { Order } from '@/lib/types';
import { StageLabel, UrgencyBadge } from './badges';
import { NeededBy } from './NeededBy';

/** `after:inset-0` stretches the link over its whole row or card, so a click anywhere opens the order. */
function OrderLink({ order }: { order: Order }) {
  return (
    <Link
      to={`/orders/${order.reference}`}
      className="rounded-sm font-medium text-primary underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {order.reference}
    </Link>
  );
}

function StageCell({ order }: { order: Order }) {
  return (
    <div>
      <StageLabel stage={order.stage} />
      {order.stage === 'ON_HOLD' && (
        <p className="mt-1 max-w-56 text-xs whitespace-normal text-muted-foreground">
          {order.heldFrom && `From ${STAGE_LABELS[order.heldFrom]}. `}
          {order.holdReason ?? <span className="font-medium text-red-800">Reason missing</span>}
        </p>
      )}
    </div>
  );
}

function DuplicateNote({ order }: { order: Order }) {
  if (!order.possibleDuplicate) return null;
  return <p className="text-xs font-medium text-amber-900">Possible duplicate</p>;
}

/** A table on wide screens, and cards on small ones. */
export function OrderResults({ orders }: { orders: Order[] }) {
  return (
    <>
      <div className="hidden rounded-lg border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Needed by</TableHead>
              <TableHead className="pr-4">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.reference} className="relative align-top hover:bg-accent [&>td]:py-3">
                <TableCell className="pl-4 align-top">
                  <OrderLink order={order} />
                  <p className="text-xs text-muted-foreground">{SERVICE_LABELS[order.service]}</p>
                </TableCell>
                <TableCell className="align-top">
                  {order.customerName}
                  <DuplicateNote order={order} />
                </TableCell>
                <TableCell className="align-top">
                  <StageCell order={order} />
                </TableCell>
                <TableCell className="align-top tabular-nums">{formatDate(order.dueOn)}</TableCell>
                <TableCell className="align-top tabular-nums">
                  <NeededBy order={order} />
                </TableCell>
                <TableCell className="pr-4 align-top">
                  <div className="flex items-center justify-between gap-3">
                    <UrgencyBadge urgency={order.urgency} />
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {orders.map((order) => (
          <li key={order.reference} className="relative rounded-lg border bg-card p-4 text-sm hover:bg-accent">
            <div className="flex items-start justify-between gap-3">
              <div>
                <OrderLink order={order} />
                <p>{order.customerName}</p>
                <p className="text-muted-foreground">{SERVICE_LABELS[order.service]}</p>
                <DuplicateNote order={order} />
              </div>
              <UrgencyBadge urgency={order.urgency} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 border-t pt-3">
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Stage</dt>
                <dd>
                  <StageCell order={order} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Due</dt>
                <dd>{formatDate(order.dueOn)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Needed by</dt>
                <dd>
                  <NeededBy order={order} />
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
