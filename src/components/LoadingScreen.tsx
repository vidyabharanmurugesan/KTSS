import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';

interface LoadingScreenProps {
  visible: boolean;
  onComplete: () => void;
}

const COMPANY_WORDS = ['KAINO', 'TECH', 'SOFTWARE', 'SOLUTION'];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({visible, onComplete}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) {
      setProgress(0);
      return;
    }

    const start = performance.now();
    const duration = 1850;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          onComplete();
        }, 260);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="kaino-loader"
          initial={{opacity: 1}}
          exit={{
            opacity: 0,
            scale: 1.015,
            transition: {duration: 0.45, ease: [0.16, 1, 0.3, 1]},
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-50 px-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
          role="status"
          aria-live="polite"
          aria-label="Loading KAINO TECH SOFTWARE SOLUTION"
        >
          <div className="w-full max-w-2xl">
            <div className="flex flex-col items-center text-center">
              {/* Animated architectural geometric monogram */}
              <motion.div
                initial={{opacity: 0, scale: 0.88}}
                animate={{opacity: 1, scale: 1}}
                transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
                className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 28 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M6 4V24"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="square"
                    className="text-blue-700 dark:text-blue-500"
                    initial={{pathLength: 0}}
                    animate={{pathLength: 1}}
                    transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
                  />
                  <motion.path
                    d="M6 14L18 4"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="square"
                    className="text-blue-700 dark:text-blue-500"
                    initial={{pathLength: 0}}
                    animate={{pathLength: 1}}
                    transition={{duration: 0.45, delay: 0.18, ease: [0.16, 1, 0.3, 1]}}
                  />
                  <motion.path
                    d="M10.5 10.5L22 24"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="square"
                    className="text-zinc-900 dark:text-zinc-100"
                    initial={{pathLength: 0}}
                    animate={{pathLength: 1}}
                    transition={{duration: 0.45, delay: 0.34, ease: [0.16, 1, 0.3, 1]}}
                  />
                </svg>
              </motion.div>

              {/* Word-by-word staggered reveal for company name */}
              <h1 className="font-display flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-2xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
                {COMPANY_WORDS.map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={{opacity: 0, y: 14}}
                    animate={{opacity: 1, y: 0}}
                    transition={{
                      duration: 0.42,
                      delay: 0.14 + idx * 0.08,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              <motion.p
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.45, delay: 0.46, ease: [0.16, 1, 0.3, 1]}}
                className="mt-3 text-sm text-zinc-600 dark:text-zinc-400"
              >
                Web Applications · Websites · Android Mobile · AI Models · AI Agents
              </motion.p>

              {/* Progress hairline */}
              <motion.div
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                transition={{duration: 0.35, delay: 0.35}}
                className="mt-9 w-full max-w-xs"
              >
                <div className="h-[2px] w-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full w-full origin-left bg-blue-700 transition-transform duration-100 ease-out dark:bg-blue-500"
                    style={{transform: `scaleX(${progress / 100})`}}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Initializing studio</span>
                  <span className="font-mono-num">{progress}%</span>
                </div>
              </motion.div>

              <motion.button
                type="button"
                onClick={onComplete}
                whileHover={{scale: 1.03}}
                whileTap={{scale: 0.97}}
                className="mt-8 rounded-lg px-4 py-2 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
              >
                Skip intro
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
