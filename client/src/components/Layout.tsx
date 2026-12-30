import { ClipboardList, ListChecks, UserSearch } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { Toaster } from '@/components/ui/sonner';
import { Brand, Header } from './Header';

const TABS = [
  { to: '/', label: 'Orders', icon: ClipboardList },
  { to: '/today', label: "Today's 10", icon: ListChecks },
  { to: '/track', label: 'Customer page', icon: UserSearch },
];

// The open page is a solid white tab. The others get an outline when pointed at.
const TAB =
  'flex items-center gap-2 rounded-lg border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-white/85 transition-colors outline-none hover:border-white/60 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white aria-[current=page]:bg-white aria-[current=page]:text-primary aria-[current=page]:shadow-sm';

export function Layout() {
  return (
    <>
      <Header
        brand={
          <Link to="/" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white">
            <Brand />
          </Link>
        }
      >
        <nav aria-label="Main" className="-mx-1 flex gap-1 sm:mx-0 sm:ml-auto sm:gap-2">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={TAB}>
              <Icon className="hidden size-4 sm:block" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </Header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Toaster position="bottom-right" />
    </>
  );
}
