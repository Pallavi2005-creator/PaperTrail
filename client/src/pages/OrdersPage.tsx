import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { ErrorMessage } from '@/components/ErrorMessage';
import { OrderResults } from '@/components/orders/OrderResults';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchOrders } from '@/lib/api';
import { formatDate, STAGE_LABELS } from '@/lib/labels';
import type { OrderList } from '@/lib/types';

const URGENCY_FILTERS = [
  { value: '', label: 'All', count: 'all' },
  { value: 'LATE', label: 'Late', count: 'late' },
  { value: 'AT_RISK', label: 'At risk', count: 'atRisk' },
] as const;

export function OrdersPage() {
  // Filters live in the address, so Back, refresh and shared links all keep them.
  const [params, setParams] = useSearchParams();
  const filters = {
    stage: params.get('stage') ?? '',
    urgency: params.get('urgency') ?? '',
    search: params.get('search') ?? '',
  };
  const hasFilters = Object.values(filters).some((value) => value !== '');

  function setFilter(name: keyof typeof filters, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }
  const clearFilters = () => setParams({}, { replace: true });

  const { data, error, isPending, isPlaceholderData, refetch } = useQuery({
    queryKey: ['orders', filters],
    queryFn: ({ signal }) => fetchOrders(filters, signal),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <title>Orders · PaperTrail</title>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="min-h-5 text-sm text-muted-foreground">{data && `Today is ${formatDate(data.today)}`}</p>
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div role="group" aria-label="Filter by status" className="flex gap-1 self-start rounded-lg border bg-card p-1">
          {URGENCY_FILTERS.map(({ value, label, count }) => {
            const active = filters.urgency === value;
            return (
              <Button
                key={label}
                size="sm"
                variant={active ? 'default' : 'ghost'}
                aria-pressed={active}
                onClick={() => setFilter('urgency', value)}
              >
                {label} <span className="tabular-nums">{data?.counts[count]}</span>
              </Button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="grid gap-1.5">
            <Label htmlFor="stage">Stage</Label>
            <NativeSelect
              id="stage"
              className="bg-card"
              value={filters.stage}
              onChange={(event) => setFilter('stage', event.target.value)}
            >
              <NativeSelectOption value="">All stages</NativeSelectOption>
              {Object.entries(STAGE_LABELS).map(([stage, label]) => (
                <NativeSelectOption key={stage} value={stage}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden />
              <Input
                id="search"
                type="search"
                maxLength={100}
                placeholder="Reference, name or email"
                className="bg-card pl-9 sm:w-64"
                value={filters.search}
                onChange={(event) => setFilter('search', event.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {isPending && <LoadingOrders />}
      {error && (
        <div className="mb-4">
          <ErrorMessage title="Orders could not be loaded" error={error} onRetry={refetch} />
        </div>
      )}
      {data && (
        <div className={isPlaceholderData ? 'opacity-60' : undefined}>
          <Results data={data} hasFilters={hasFilters} onClear={clearFilters} />
        </div>
      )}
    </>
  );
}

function Results({ data, hasFilters, onClear }: { data: OrderList; hasFilters: boolean; onClear: () => void }) {
  const count = data.orders.length;
  return (
    <>
      <div className="mb-2 flex min-h-8 items-center gap-2 text-sm text-muted-foreground">
        <p role="status">{count === 1 ? '1 order' : `${count} orders`}, earliest due first. Click an order to open it.</p>
        {hasFilters && (
          <Button variant="link" size="sm" className="px-1" onClick={onClear}>
            Clear filters
          </Button>
        )}
      </div>
      {count > 0 ? (
        <OrderResults orders={data.orders} />
      ) : (
        <div className="rounded-lg border border-dashed bg-card px-6 py-12 text-center">
          <p className="font-medium">{hasFilters ? 'No orders match these filters' : 'There are no orders yet'}</p>
          <p className="text-sm text-muted-foreground">
            {hasFilters ? 'Try another stage, or clear the filters.' : 'Load the sample data with npm run db:seed.'}
          </p>
        </div>
      )}
    </>
  );
}

function LoadingOrders() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading orders</span>
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-14 w-full" />
      ))}
    </div>
  );
}
