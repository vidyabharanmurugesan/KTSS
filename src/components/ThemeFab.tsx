import React from 'react';
import {Moon, Sun} from 'lucide-react';

interface ThemeFabProps {
  isDark: boolean;
  onToggle: () => void;
}

export const ThemeFab: React.FC<ThemeFabProps> = ({isDark, onToggle}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Activate light mode' : 'Activate dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="fixed bottom-5 left-5 z-40 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-white/95 text-zinc-800 shadow-sm backdrop-blur-sm transition-transform duration-150 hover:scale-105 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-100 dark:hover:bg-zinc-800"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
};
