/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useState} from 'react';
import {AnimatePresence, MotionConfig, motion, useScroll, useSpring} from 'motion/react';
import {AmbientBackdrop} from './components/AmbientBackdrop';
import {CustomerChatbot} from './components/CustomerChatbot';
import {Footer} from './components/Footer';
import {LoadingScreen} from './components/LoadingScreen';
import {Navbar} from './components/Navbar';
import {ThemeFab} from './components/ThemeFab';
import {AboutPage} from './pages/AboutPage';
import {CareersPage} from './pages/CareersPage';
import {ContactPage} from './pages/ContactPage';
import {HomePage} from './pages/HomePage';
import {ProductsPage} from './pages/ProductsPage';
import {ServicesPage} from './pages/ServicesPage';
import {PageRoute} from './types';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'services',
  'products',
  'about',
  'careers',
  'contact',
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

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({top: 0});
    setShowLoader(true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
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
          <AnimatePresence mode="wait">
            <motion.main
              key={currentPage}
              initial={{opacity: 0, y: 10, filter: 'blur(3px)'}}
              animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
              exit={{opacity: 0, y: -8, filter: 'blur(2px)'}}
              transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
            >
              {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
              {currentPage === 'services' && <ServicesPage onNavigate={handleNavigate} />}
              {currentPage === 'products' && <ProductsPage onNavigate={handleNavigate} />}
              {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
              {currentPage === 'careers' && <CareersPage />}
              {currentPage === 'contact' && <ContactPage initialTopic={contactTopic} />}
            </motion.main>
          </AnimatePresence>

          <Footer
            onNavigate={handleNavigate}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onReplayIntro={handleReplayIntro}
          />
        </div>

        <ThemeFab isDark={isDark} onToggle={toggleTheme} />
        <CustomerChatbot onNavigate={handleNavigate} loaderActive={showLoader} />
      </div>
    </MotionConfig>
  );
}
