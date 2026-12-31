'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CalendarCheck,
  CalendarDays,
  Camera,
  ChefHat,
  FileText,
  Flag,
  Globe,
  Languages,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ScrollText,
  Settings,
  Search,
  Ticket,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth, useToast } from './providers';
import { logoutRequest } from '@/lib/api';
import { initials } from '@/lib/format';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
  { href: '/auto-scout', label: 'Auto-Scout', icon: Search },
  { href: '/guest-photos', label: 'Guest photos', icon: Camera },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/reservations', label: 'Reservations', icon: CalendarCheck },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/bookings', label: 'Ticket bookings', icon: Ticket },
  { href: '/cuisines', label: 'Cuisines', icon: ChefHat },
  { href: '/reports', label: 'Reports', icon: Flag },
  { href: '/broadcasts', label: 'Broadcasts', icon: Megaphone },
  { href: '/content', label: 'Content blocks', icon: FileText },
  { href: '/languages', label: 'Languages', icon: Languages },
  { href: '/translations', label: 'Translations', icon: Globe },
  { href: '/audit-logs', label: 'Audit logs', icon: ScrollText },
  { href: '/settings', label: 'Settings', icon: Settings },
];

function titleForPath(pathname: string): string {
  const sorted = [...NAV].sort((a, b) => b.href.length - a.href.length);
  const match = sorted.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return match ? match.label : 'Hidden Food Spots Admin';
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function handleLogout() {
    await logoutRequest();
    logout();
    toast('info', 'You have been signed out.');
    router.replace('/login');
  }

  // Prevent background scroll while the drawer is open.
  useEffect(() => {
    if (mobileNavOpen) {
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previous;
      };
    }
    return undefined;
  }, [mobileNavOpen]);

  const navLinks = (onNavigate?: () => void) =>
    NAV.map((item) => {
      const Icon = item.icon;
      const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
            active ? 'bg-teal-700 text-white' : 'text-stone-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Icon className="h-4.5 w-4.5 shrink-0" />
          {item.label}
        </Link>
      );
    });

  return (
    <div className="min-h-screen bg-stone-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-stone-900 text-stone-200 lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 font-bold text-white">H</div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">Hidden Food Spots</p>
            <p className="text-xs text-stone-400">Admin panel</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">{navLinks()}</nav>
        <div className="border-t border-white/10 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
              {initials(user?.full_name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.full_name || 'Administrator'}</p>
              <p className="truncate text-xs text-stone-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg p-2 text-stone-300 transition hover:bg-white/10 hover:text-white"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobileNavOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!mobileNavOpen}
      >
        <div
          className={`absolute inset-0 bg-stone-900/50 transition-opacity ${mobileNavOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMobileNavOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-stone-900 text-stone-200 shadow-xl transition-transform duration-200 ${
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 font-bold text-white">H</div>
              <div>
                <p className="text-sm font-bold leading-tight text-white">Hidden Food Spots</p>
                <p className="text-xs text-stone-400">Admin panel</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="rounded-lg p-2 text-stone-300 transition hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">{navLinks(() => setMobileNavOpen(false))}</nav>
          <div className="border-t border-white/10 px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {initials(user?.full_name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user?.full_name || 'Administrator'}</p>
                <p className="truncate text-xs text-stone-400">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-lg p-2 text-stone-300 transition hover:bg-white/10 hover:text-white"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg p-2 text-stone-700 transition hover:bg-stone-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-xs font-bold text-white lg:hidden">H</div>
              <div>
                <p className="text-sm font-bold text-stone-900 sm:text-base">{titleForPath(pathname)}</p>
                <p className="hidden text-xs text-stone-500 sm:block">Hidden Food Spots administration</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 sm:inline-flex">
                Admin
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
