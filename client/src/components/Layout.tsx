import { Link, NavLink, Outlet } from 'react-router';
import { Toaster } from '@/components/ui/sonner';

const NAV_LINK =
  'rounded-sm py-1 text-muted-foreground underline-offset-8 hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-primary aria-[current=page]:underline';

export function Layout() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-4 sm:px-6">
          <Link to="/" className="rounded-sm text-lg font-semibold tracking-tight text-primary">
            PaperTrail
          </Link>
          <nav aria-label="Main" className="flex flex-1 gap-5 text-sm">
            <NavLink to="/" end className={NAV_LINK}>
              Orders
            </NavLink>
            <NavLink to="/today" className={NAV_LINK}>
              Today's 10
            </NavLink>
            <Link to="/track" className={`${NAV_LINK} ml-auto`}>
              Customer page
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Toaster position="bottom-right" />
    </>
  );
}
