import { Link, Outlet } from 'react-router';
import { Toaster } from '@/components/ui/sonner';

export function Layout() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-baseline gap-3 px-4 py-4 sm:px-6">
          <Link to="/" className="rounded-sm text-lg font-semibold tracking-tight text-primary">
            PaperTrail
          </Link>
          <span className="text-sm text-muted-foreground">Operations</span>
          <Link to="/track" className="ml-auto text-sm text-primary underline-offset-4 hover:underline">
            Customer page
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Toaster position="bottom-right" />
    </>
  );
}
