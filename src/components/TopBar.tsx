import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppView } from '../types';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: Exclude<AppView, 'claim'>; label: string }> = [
  { id: 'feed', label: 'Feed' },
  { id: 'submit', label: 'Submit' },
  { id: 'contributors', label: 'Contributors' },
  { id: 'guide', label: 'Guide' },
];

export function TopBar({ currentView, onNavigate, onSignOut }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (view: Exclude<AppView, 'claim'>) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-hairline">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <button
          type="button"
          onClick={() => handleNavClick('feed')}
          className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis rounded-sm"
        >
          VeriPress
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentView === item.id || (currentView === 'claim' && item.id === 'feed');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis rounded-sm ${
                  isActive
                    ? 'text-ink'
                    : 'text-stone-muted hover:text-ink'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[2px] h-[1.5px] bg-lapis" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onSignOut}
            className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-lapis"
          >
            Sign Out
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-ink rounded-md hover:bg-limestone transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-hairline bg-paper px-5 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentView === item.id || (currentView === 'claim' && item.id === 'feed');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-limestone text-ink'
                    : 'text-stone-muted hover:bg-limestone/60 hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignOut();
              }}
              className="w-full px-4 py-2.5 text-sm font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
