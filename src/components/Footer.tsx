import React from 'react';
import {useCatalog} from '../context/CatalogContext';
import {toTelHref} from '../data/companyData';
import {PageRoute} from '../types';
import {BrandLogoMark} from './BrandLogo';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({onNavigate}) => {
  const {contactContent} = useCatalog();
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
          </div>

          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <button
                type="button"
                onClick={() => onNavigate('inbox')}
                className="cursor-default rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Company
              </button>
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
              {contactContent.deliveryLine1}
              <br />
              {contactContent.hoursLabel}
            </p>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              {contactContent.email}
            </p>
            {contactContent.secondaryEmail?.trim() && (
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                {contactContent.secondaryEmail.trim()}
              </p>
            )}
            <a
              href={toTelHref(contactContent.phone)}
              className="font-mono-num mt-1 block text-xs text-zinc-500 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
            >
              {contactContent.phone}
            </a>
            {contactContent.secondaryPhone?.trim() && (
              <a
                href={toTelHref(contactContent.secondaryPhone.trim())}
                className="font-mono-num mt-0.5 block text-xs text-zinc-500 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
              >
                {contactContent.secondaryPhone.trim()}
              </a>
            )}
            {contactContent.tertiaryPhone?.trim() && (
              <a
                href={toTelHref(contactContent.tertiaryPhone.trim())}
                className="font-mono-num mt-0.5 block text-xs text-zinc-500 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
              >
                {contactContent.tertiaryPhone.trim()}
              </a>
            )}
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
