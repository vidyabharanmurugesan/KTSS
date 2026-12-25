/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {Suspense, lazy, useCallback, useEffect, useState} from 'react';
import {AnimatePresence, MotionConfig, motion, useScroll, useSpring} from 'motion/react';
import {AmbientBackdrop} from './components/AmbientBackdrop';
import {CustomerChatbot} from './components/CustomerChatbot';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Footer} from './components/Footer';
import {LoadingScreen} from './components/LoadingScreen';
import {Navbar} from './components/Navbar';
import {ThemeFab} from './components/ThemeFab';
import {CatalogProvider} from './context/CatalogContext';
import {HomePage} from './pages/HomePage';
import {PageRoute} from './types';

const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((m) => ({default: m.ServicesPage})),
);
const ProductsPage = lazy(() =>
  import('./pages/ProductsPage').then((m) => ({default: m.ProductsPage})),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({default: m.AboutPage})),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({default: m.ContactPage})),
);
const AdminInboxPage = lazy(() =>
  import('./pages/AdminInboxPage').then((m) => ({default: m.AdminInboxPage})),
);

const VALID_ROUTES: PageRoute[] = [
  'home',
  'services',
  'products',
  'about',
  'contact',
  'inbox',
];

function getInitialRoute(): PageRoute {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (VALID_ROUTES.includes(hash as PageRoute)) {
    return hash as PageRoute;
  }
  return 'home';
}

export default function App() {
  const [showLoader, setShowLoader] = useState(true);
  const [currentPage, setCurrentPage] = useState<PageRoute>(getInitialRoute);
  const [contactTopic, setContactTopic] = useState<string | undefined>(undefined);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const {scrollYProgress} = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPage(getInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('kaino-theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleNavigate = useCallback((page: PageRoute, contextTopic?: string) => {
    if (contextTopic) {
      setContactTopic(contextTopic);
    }
    setCurrentPage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setShowLoader(false);
  }, []);

  return (
    <MotionConfig reducedMotion="never" skipAnimations={prefersReducedMotion}>
      <CatalogProvider>
        <div className="relative min-h-screen bg-zinc-50 text-zinc-900 transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-100">
        <AmbientBackdrop />
        <LoadingScreen visible={showLoader} onComplete={handleLoaderComplete} />

        <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

        {/* Subtle compositor-only scroll progress indicator */}
        <motion.div
          aria-hidden="true"
          style={{scaleX: smoothProgress}}
          className="fixed top-16 right-0 left-0 z-30 h-[2px] origin-left bg-gradient-to-r from-blue-700 via-sky-500 to-blue-600 shadow-[0_0_12px_rgba(37,99,235,0.45)] dark:from-blue-500 dark:via-sky-400 dark:to-blue-500"
        />

        <div className="relative z-10">
          <ErrorBoundary>
            <AnimatePresence mode="wait">
              <motion.main
                key={currentPage}
                initial={{opacity: 0, y: 10, filter: 'blur(3px)'}}
                animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
                exit={{opacity: 0, y: -8, filter: 'blur(2px)'}}
                transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
              >
                <Suspense
                  fallback={
                    <div className="mx-auto flex min-h-[50vh] max-w-6xl items-center justify-center px-6 py-20 text-sm text-zinc-500 dark:text-zinc-400">
                      Loading view...
                    </div>
                  }
                >
                  {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
                  {currentPage === 'services' && <ServicesPage onNavigate={handleNavigate} />}
                  {currentPage === 'products' && <ProductsPage onNavigate={handleNavigate} />}
                  {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
                  {currentPage === 'contact' && <ContactPage initialTopic={contactTopic} />}
                  {currentPage === 'inbox' && <AdminInboxPage />}
                </Suspense>
              </motion.main>
            </AnimatePresence>
          </ErrorBoundary>

          <Footer onNavigate={handleNavigate} />
        </div>

        <ThemeFab isDark={isDark} onToggle={toggleTheme} />
        <CustomerChatbot onNavigate={handleNavigate} loaderActive={showLoader} />
        </div>
      </CatalogProvider>
    </MotionConfig>
  );
}
