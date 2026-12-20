import React from 'react';
import {Moon, RotateCcw, Sun} from 'lucide-react';
import {PageRoute} from '../types';
import {BrandLogoMark} from './BrandLogo';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onReplayIntro: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  isDark,
  onToggleTheme,
  onReplayIntro,
}) => {
  return (
    <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <BrandLogoMark sizeClass="h-9 w-9" />
              <p className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                KAINO TECH SOFTWARE SOLUTION
              </p>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Engineering reliable enterprise software, cloud infrastructure, and
              modular SaaS products built for modern technology and operations teams.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
              </button>

              <button
                type="button"
                onClick={onReplayIntro}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay Intro</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Company
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('careers')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  Careers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Solutions
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  Web &amp; Mobile Apps
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  Developed Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  AI Models &amp; Agents
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Engineering Desk
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Global Software Delivery Studio
              <br />
              Mon–Fri · 09:00–18:30
            </p>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              kainotechsoftware@gmail.com
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center dark:border-zinc-800 dark:text-zinc-400">
          <p>© {new Date().getFullYear()} KAINO TECH SOFTWARE SOLUTION. All rights reserved.</p>
          <p>ISO 27001 Aligned Practices · Built for Long-Term Production</p>
        </div>
      </div>
    </footer>
  );
};
