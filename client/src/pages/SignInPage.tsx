import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { GoogleButton } from '@/components/GoogleButton';
import { Brand, Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fetchSignInOptions, signInWithGoogle, signInWithPassword } from '@/lib/api';
import { SESSION_KEY } from '@/lib/useSession';

/** Shown in place of any operations page, so people see the page they asked for once they are in. */
export function SignInPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { data: options } = useQuery({
    queryKey: ['sign-in-options'],
    queryFn: ({ signal }) => fetchSignInOptions(signal),
  });

  const onSuccess = () => queryClient.invalidateQueries({ queryKey: SESSION_KEY });
  const withPassword = useMutation({ mutationFn: signInWithPassword, onSuccess });
  const withGoogle = useMutation({ mutationFn: signInWithGoogle, onSuccess });
  const latest = withGoogle.submittedAt > withPassword.submittedAt ? withGoogle : withPassword;

  function submit(event: FormEvent) {
    event.preventDefault();
    withPassword.mutate({ email, password });
  }

  return (
    <>
      <title>Sign in · PaperTrail</title>
      <Header brand={<Brand />} />
      <main className="mx-auto max-w-md space-y-6 px-4 py-12">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-muted-foreground">For the PaperTrail operations team.</p>
        </div>

        <Card>
          <CardContent className="space-y-5">
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  maxLength={200}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              {latest.error && (
                <p role="alert" className="text-sm font-medium text-red-800">
                  {latest.error.message}
                </p>
              )}
              <Button type="submit" disabled={latest.isPending}>
                {latest.isPending ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            {options?.googleClientId && (
              <div className="space-y-5">
                <p className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                  or
                </p>
                <GoogleButton clientId={options.googleClientId} onToken={withGoogle.mutate} />
              </div>
            )}
          </CardContent>
        </Card>

        {options?.demoAccount && (
          <section className="space-y-3 rounded-xl border border-dashed p-4 text-sm">
            <h2 className="font-medium">Just trying PaperTrail?</h2>
            <p className="break-words text-muted-foreground">
              {options.demoAccount.email}
              <br />
              Password: {options.demoAccount.password}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={latest.isPending}
              onClick={() => options.demoAccount && withPassword.mutate(options.demoAccount)}
            >
              Use the demo account
            </Button>
          </section>
        )}

        <p className="text-sm text-muted-foreground">
          Are you a customer?{' '}
          <Link to="/track" className="font-medium text-primary underline-offset-4 hover:underline">
            Track your order
          </Link>
        </p>
      </main>
    </>
  );
}
