import { Bell, ClipboardList, ListChecks, LogOut, UserSearch } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { Toaster } from '@/components/ui/sonner';
import { useSession, useSignOut } from '@/lib/useSession';
import { SignInPage } from '@/pages/SignInPage';
import { ErrorMessage } from './ErrorMessage';
import { Brand, Header } from './Header';

const TABS = [
  { to: '/', label: 'Orders', icon: ClipboardList },
  { to: '/today', label: "Today's 10", icon: ListChecks },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/track', label: 'Customer page', icon: UserSearch },
];

// The open page is a solid white tab. The others get an outline when pointed at.
const TAB =
  'flex items-center gap-2 rounded-lg border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-white/85 transition-colors outline-none hover:border-white/60 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white aria-[current=page]:bg-white aria-[current=page]:text-primary aria-[current=page]:shadow-sm';

/** The frame of every operations page. The server checks each request too: this only decides what to show. */
export function Layout() {
  const { data: staff, error, isPending, refetch } = useSession();
  const leave = useSignOut();

  if (isPending) return null;
  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <ErrorMessage title="PaperTrail could not be loaded" error={error} onRetry={refetch} />
      </main>
    );
  }
  if (!staff) return <SignInPage />;

  return (
    <>
      <Header
        brand={
          <Link to="/" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white">
            <Brand />
          </Link>
        }
      >
        <nav aria-label="Main" className="order-last -mx-1 flex w-full flex-wrap gap-1 lg:order-none lg:mx-0 lg:ml-auto lg:w-auto lg:gap-2">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={TAB}>
              <Icon className="hidden size-4 sm:block" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3 text-sm lg:ml-0 lg:border-l lg:border-white/25 lg:pl-6">
          <span className="max-w-32 truncate" title={staff.email}>
            {staff.name}
          </span>
          <button
            type="button"
            disabled={leave.isPending}
            onClick={() => leave.mutate()}
            className="flex items-center gap-1.5 rounded-lg border border-white/40 px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors outline-none hover:border-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </div>
      </Header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Toaster position="bottom-right" />
    </>
  );
}
