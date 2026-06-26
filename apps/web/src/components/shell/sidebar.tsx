import { NavLink } from 'react-router-dom';
import {
  Home,
  Network,
  Building2,
  Briefcase,
  Target,
  MessageSquare,
  BarChart3,
  User,
  Settings,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/find-referrals', label: 'Find Referrals', icon: Target },
  { to: '/network', label: 'Network', icon: Network },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/referrals', label: 'Referral Opportunities', icon: Briefcase },
  { to: '/outreach', label: 'Messages', icon: MessageSquare },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 bg-surface border-r border-default',
          'flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between h-14 px-4 border-b border-default">
          <div className="flex items-center gap-2">
            <img src="/hashi.svg" alt="Hashi" className="h-7 w-7" />
            <span className="text-lg font-bold tracking-tight">Hashi</span>
          </div>
          <button
            className="lg:hidden text-muted hover:text-foreground"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-surface-2 text-foreground'
                    : 'text-muted hover:bg-surface-hover hover:text-foreground',
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-default">
          <p className="px-3 text-xs text-muted-2">
            Bridging Talent and Opportunity
          </p>
        </div>
      </aside>
    </>
  );
}
