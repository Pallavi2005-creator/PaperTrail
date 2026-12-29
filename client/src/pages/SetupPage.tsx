import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiGet } from '@/lib/api';

interface Health {
  status: string;
  today: string;
  orders: number;
}

/** Temporary page: proves the browser, API and database are connected. The order list replaces it. */
export function SetupPage() {
  const health = useQuery({ queryKey: ['health'], queryFn: () => apiGet<Health>('/health') });

  return (
    <main className="mx-auto max-w-lg p-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>PaperTrail</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {health.isPending && <p>Connecting to the server…</p>}
          {health.isError && <p role="alert">Could not reach the server: {health.error.message}</p>}
          {health.isSuccess && (
            <p>
              Connected. {health.data.orders} orders loaded. Today is {health.data.today}.
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
