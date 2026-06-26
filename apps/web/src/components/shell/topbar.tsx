import { Menu, Moon, Sun, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/app/theme-provider';
import { useAuth } from '@/app/auth-provider';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="h-14 shrink-0 border-b border-default bg-surface/80 backdrop-blur sticky top-0 z-20 flex items-center gap-3 px-4">
      <button
        className="lg:hidden text-muted hover:text-foreground"
        onClick={onMenu}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      <Button
        variant="ghost"
        size="icon"
        onClick={toggle}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? (
          <Sun className="h-[18px] w-[18px]" />
        ) : (
          <Moon className="h-[18px] w-[18px]" />
        )}
      </Button>

      {user && (
        <div className="flex items-center gap-2">
          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-hover transition-colors"
            title="View profile"
          >
            <Avatar name={user.fullName} size={32} />
            <span className="hidden sm:block text-sm font-medium max-w-[140px] truncate">
              {user.fullName}
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            aria-label="Log out"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </Button>
        </div>
      )}
    </header>
  );
}
