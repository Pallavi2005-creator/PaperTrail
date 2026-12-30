import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, CircleCheck, Clock, RotateCw } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { sendAgain } from '@/lib/api';
import { formatDateTime } from '@/lib/labels';
import type { Notification } from '@/lib/types';

const STATUS = {
  PENDING: { label: 'Waiting', icon: Clock, className: 'border-amber-300 bg-amber-50 text-amber-900' },
  SENT: { label: 'Sent', icon: CircleCheck, className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  FAILED: { label: 'Failed', icon: CircleAlert, className: 'border-red-200 bg-red-50 text-red-800' },
} as const;

interface Props {
  notifications: Notification[];
  /** Link each message to its order. Not needed on the order's own page. */
  linkToOrder?: boolean;
}

export function NotificationList({ notifications, linkToOrder = false }: Props) {
  return (
    <ul className="divide-y">
      {notifications.map((notification) => (
        <NotificationItem key={notification.id} notification={notification} linkToOrder={linkToOrder} />
      ))}
    </ul>
  );
}

function NotificationItem({ notification, linkToOrder }: { notification: Notification; linkToOrder: boolean }) {
  const queryClient = useQueryClient();
  const { label, icon: Icon, className } = STATUS[notification.status];
  const retry = useMutation({
    mutationFn: sendAgain,
    onSuccess: () => toast.success(`Sending the message for ${notification.reference} again`),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4 text-sm first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <p className="font-medium">
          {linkToOrder ? (
            <Link
              to={`/orders/${notification.reference}`}
              className="rounded-sm text-primary underline-offset-4 hover:underline"
            >
              {notification.subject}
            </Link>
          ) : (
            notification.subject
          )}
        </p>
        <p>{notification.body}</p>
        <p className="break-all text-muted-foreground">To {notification.to}</p>
        <Progress notification={notification} />
      </div>
      <div className="flex flex-col items-end gap-2">
        <Badge variant="outline" className={className}>
          <Icon aria-hidden /> {label}
        </Badge>
        {notification.canSendAgain && (
          <Button size="sm" disabled={retry.isPending} onClick={() => retry.mutate(notification.id)}>
            <RotateCw aria-hidden /> Send again
          </Button>
        )}
      </div>
    </li>
  );
}

function Progress({ notification }: { notification: Notification }) {
  const { status, attempts, maxAttempts, lastError, sentAt, canSendAgain } = notification;
  if (status === 'SENT' && sentAt) {
    return (
      <p className="text-xs text-muted-foreground">
        Sent {formatDateTime(sentAt)}
        {attempts > 1 && `, on attempt ${attempts}`}
      </p>
    );
  }
  if (attempts === 0) return <p className="text-xs text-muted-foreground">In the queue</p>;
  return (
    <p className="text-xs text-red-800">
      {status === 'FAILED'
        ? `Gave up after ${attempts} attempts.`
        : `Attempt ${attempts} of ${maxAttempts} failed. Trying again.`}{' '}
      {lastError}
      {status === 'FAILED' && !canSendAgain && ' A newer message has replaced this one.'}
    </p>
  );
}
