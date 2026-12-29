import { TriangleAlert } from 'lucide-react';
import { formatDate } from '@/lib/labels';
import type { Order } from '@/lib/types';

/** The customer's own date, with a warning when it comes before our due date. */
export function NeededBy({ order }: { order: Order }) {
  if (!order.neededBy) return <span className="text-muted-foreground">Not given</span>;
  return (
    <span>
      {formatDate(order.neededBy)}
      {order.neededBeforeDue && (
        <span className="flex items-center gap-1 text-xs font-medium text-amber-900">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> Before due date
        </span>
      )}
    </span>
  );
}
