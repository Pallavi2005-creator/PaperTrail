import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { BackButton } from '@/components/BackButton';
import { Brand, Header } from '@/components/Header';
import { CustomerSteps } from '@/components/track/CustomerSteps';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { trackOrder } from '@/lib/api';
import { formatDate } from '@/lib/labels';
import type { TrackedOrder } from '@/lib/types';

export function TrackPage() {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  // A mutation and not a query, so nothing is looked up again in the background:
  // each lookup counts towards the customer's limit.
  const lookup = useMutation({ mutationFn: trackOrder });

  function submit(event: FormEvent) {
    event.preventDefault();
    lookup.mutate({ reference, email });
  }

  return (
    <>
      <title>Track your order · PaperTrail</title>
      <Header brand={<Brand />} />
      <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
        <div>
          {/* No fallback: a real customer opens this page directly, and must not be led to the team's pages. */}
          <BackButton />
          <h1 className="text-2xl font-semibold tracking-tight">Track your order</h1>
          <p className="text-muted-foreground">Enter your order reference and the email you ordered with.</p>
        </div>

        <Card>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="reference">Order reference</Label>
                <Input
                  id="reference"
                  required
                  maxLength={50}
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="For example: PT-1234"
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              {lookup.error && (
                <p role="alert" className="text-sm font-medium text-red-800">
                  {lookup.error.message}
                </p>
              )}
              <Button type="submit" disabled={lookup.isPending} className="justify-self-start">
                {lookup.isPending ? 'Looking…' : 'Track order'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div aria-live="polite">{lookup.data && <OrderStatus order={lookup.data} />}</div>
      </main>
    </>
  );
}

function OrderStatus({ order }: { order: TrackedOrder }) {
  return (
    <Card>
      <CardContent className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">
            {order.service}, {order.reference}
          </p>
          <h2 className="text-xl font-semibold tracking-tight">{order.headline}</h2>
          <p>{order.message}</p>
        </div>
        <CustomerSteps steps={order.steps} />
        <p className="border-t pt-4 text-sm text-muted-foreground">
          {order.expectedBy && (
            <>
              We aim to finish by <strong className="text-foreground">{formatDate(order.expectedBy)}</strong>.{' '}
            </>
          )}
          Last updated {formatDate(order.updatedOn)}.
        </p>
      </CardContent>
    </Card>
  );
}
