import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BackButton } from '@/components/BackButton';
import { ErrorMessage } from '@/components/ErrorMessage';
import { NotificationList } from '@/components/NotificationList';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { simulateOutage } from '@/lib/api';
import { useNotifications } from '@/lib/useNotifications';

export function NotificationsPage() {
  const { data, error, isPending, refetch } = useNotifications();

  return (
    <div className="mx-auto max-w-3xl">
      <title>Notifications · PaperTrail</title>
      <BackButton fallback="/" />
      <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
      <p className="mb-6 text-muted-foreground">
        Messages to customers, newest first. One is sent each time an order changes stage.
      </p>

      {isPending && <Skeleton className="h-64" aria-label="Loading notifications" />}
      {error && <ErrorMessage title="Notifications could not be loaded" error={error} onRetry={refetch} />}
      {data && (
        <div className="space-y-6">
          <SimulatedEmailService down={data.emailDown} />
          <Card>
            <CardContent>
              {data.notifications.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No messages yet. Move an order to its next stage and its message will appear here.
                </p>
              ) : (
                <NotificationList notifications={data.notifications} linkToOrder />
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

/** For demonstrations: makes sending fail on purpose. `down` is null when the server cannot tell. */
function SimulatedEmailService({ down }: { down: boolean | null }) {
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: simulateOutage,
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const state = down === null ? 'unknown' : down ? 'not working' : 'working';

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-4 text-sm">
      <div className="flex-1 basis-64">
        <h2 className="font-medium">
          Simulated email service: <span className={down ? 'text-red-800' : undefined}>{state}</span>
        </h2>
        <p className="text-muted-foreground">
          {down
            ? 'New messages will fail. It starts working again by itself after 10 minutes.'
            : 'No real emails are sent. Turn it off to see how failed messages are handled.'}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={down === null || change.isPending}
        onClick={() => change.mutate(!down)}
      >
        {down ? 'Turn it on' : 'Turn it off'}
      </Button>
    </section>
  );
}
