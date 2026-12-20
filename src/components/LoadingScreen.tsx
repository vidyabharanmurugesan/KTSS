import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {BrandLogoMark} from './BrandLogo';

interface LoadingScreenProps {
  visible: boolean;
  onComplete: () => void;
}

const PRACTICE_STAGES = [
  'Web Applications & Platforms',
  'Corporate & Product Websites',
  'Android Mobile Engineering',
  'AI Models & Autonomous Agents',
  'Ready for Production',
];

const TICK_MARKS = [0, 25, 50, 75, 100];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({visible, onComplete}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) {
      setProgress(0);
      return;
    }

    const start = performance.now();
    const duration = 2150;
    let rafId = 0;
    let completeTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      // Smooth cubic ease-out for calm executive pacing
      const eased = 1 - Math.pow(1 - ratio, 2.6);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        completeTimer = window.setTimeout(() => {
          onComplete();
        }, 280);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(completeTimer);
    };
  }, [visible, onComplete]);

  const stageIndex = Math.min(
    PRACTICE_STAGES.length - 1,
    Math.floor((progress / 100) * PRACTICE_STAGES.length),
  );
  const formattedProgress = String(progress).padStart(2, '0');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="kaino-editorial-loader"
          initial={{y: '0%'}}
          exit={{
            y: '-100%',
            transition: {duration: 0.62, ease: [0.76, 0, 0.24, 1]},
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-zinc-50 px-6 py-7 text-zinc-950 sm:px-10 sm:py-9 lg:px-14 lg:py-10 dark:bg-[#09090b] dark:text-zinc-50"
          role="status"
          aria-live="polite"
          aria-label="Loading KAINO TECH SOFTWARE SOLUTION"
        >
          {/* Ambient precision grid & subtle cobalt atmospheric glow */}
          <div aria-hidden="true" className="vfx-grid-bg pointer-events-none absolute inset-0" />
          <div
            aria-hidden="true"
            className="animate-vfx-drift-a pointer-events-none absolute top-1/2 left-1/2 h-[480px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/[0.08] blur-[120px] dark:bg-blue-500/[0.15]"
          />

          {/* Top Leading Architectural Edge (subtle cobalt sheen along curtain bottom on exit) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-blue-700/70 to-transparent dark:via-blue-500/80"
          />

          {/* Top Frame Bar */}
          <motion.div
            initial={{opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.4, ease: [0.16, 1, 0.3, 1]}}
            className="relative z-10 flex items-center justify-between border-b border-zinc-200/80 pb-5 dark:border-zinc-800/80"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono-num text-[11px] font-medium tracking-[0.16em] text-zinc-500 uppercase dark:text-zinc-400">
                Software Engineering Studio
              </span>
            </div>

            <button
              type="button"
              onClick={onComplete}
              className="rounded-lg border border-zinc-200/90 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
            >
              Skip intro
            </button>
          </motion.div>

          {/* Centerpiece Architectural Wordmark */}
          <div className="relative z-10 mx-auto w-full max-w-5xl py-10">
            <div className="flex flex-col items-start">
              {/* Official Logo Emblem Reveal with Subtle Reflection */}
              <motion.div
                initial={{scale: 0.8, opacity: 0, filter: 'blur(6px)'}}
                animate={{scale: 1, opacity: 1, filter: 'blur(0px)'}}
                transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                className="relative mb-6 flex flex-col items-center"
              >
                <BrandLogoMark
                  sizeClass="relative z-10 h-16 w-16 sm:h-20 sm:w-20 shadow-[0_12px_40px_rgba(21,79,245,0.28)]"
                />
                <span
                  aria-hidden="true"
                  className="vfx-reflect-mask-tight pointer-events-none absolute top-full -mt-1 -scale-y-100 opacity-25 blur-[2px] dark:opacity-30"
                >
                  <BrandLogoMark sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
                </span>
              </motion.div>

              {/* Primary Masked Headline Reveal */}
              <div className="overflow-hidden">
                <motion.h1
                  initial={{y: '105%', opacity: 0.2}}
                  animate={{y: '0%', opacity: 1}}
                  transition={{duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1]}}
                  className="font-display font-bold tracking-[-0.04em] text-zinc-950 dark:text-white"
                  style={{fontSize: 'clamp(2.75rem, 8.2vw, 6.75rem)', lineHeight: 0.96}}
                >
                  KAINO TECH
                </motion.h1>
              </div>

              {/* Expanding Precision Rule */}
              <div className="my-5 flex w-full items-center gap-4 sm:my-6">
                <motion.div
                  initial={{scaleX: 0}}
                  animate={{scaleX: 1}}
                  transition={{duration: 0.72, delay: 0.26, ease: [0.16, 1, 0.3, 1]}}
                  className="h-[1px] flex-1 origin-left bg-gradient-to-r from-blue-700 via-zinc-300 to-zinc-200 dark:from-blue-500 dark:via-zinc-700 dark:to-zinc-800"
                />
                <motion.span
                  initial={{opacity: 0, x: -6}}
                  animate={{opacity: 1, x: 0}}
                  transition={{duration: 0.45, delay: 0.44, ease: [0.16, 1, 0.3, 1]}}
                  className="font-mono-num text-[11px] font-medium tracking-[0.2em] text-blue-700 uppercase whitespace-nowrap dark:text-blue-400"
                >
                  Enterprise &amp; AI
                </motion.span>
              </div>

              {/* Secondary Masked Subtitle Line */}
              <div className="flex w-full flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div className="overflow-hidden">
                  <motion.p
                    initial={{y: '110%', opacity: 0}}
                    animate={{y: '0%', opacity: 1}}
                    transition={{duration: 0.6, delay: 0.24, ease: [0.16, 1, 0.3, 1]}}
                    className="font-display font-semibold tracking-[0.14em] text-zinc-700 uppercase dark:text-zinc-300"
                    style={{fontSize: 'clamp(1.1rem, 2.5vw, 2rem)', lineHeight: 1.15}}
                  >
                    Software Solution
                  </motion.p>
                </div>

                {/* Cycling Practice Label */}
                <div className="h-6 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={PRACTICE_STAGES[stageIndex]}
                      initial={{opacity: 0, y: 10}}
                      animate={{opacity: 1, y: 0}}
                      exit={{opacity: 0, y: -10}}
                      transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                      className="text-xs font-medium text-zinc-500 sm:text-right sm:text-sm dark:text-zinc-400"
                    >
                      {PRACTICE_STAGES[stageIndex]}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Oversized Counter & Hairline Progress Rail */}
          <motion.div
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.45, delay: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="relative z-10 border-t border-zinc-200/80 pt-5 dark:border-zinc-800/80"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-baseline gap-1.5">
                <span
                  className="font-mono-num font-medium tracking-tight text-zinc-950 dark:text-white"
                  style={{fontSize: 'clamp(2.5rem, 5vw, 4.25rem)', lineHeight: 0.9}}
                >
                  {formattedProgress}
                </span>
                <span className="font-mono-num text-sm font-medium text-blue-700 dark:text-blue-400">
                  %
                </span>
              </div>

              <div className="w-full sm:max-w-md lg:max-w-lg">
                {/* Progress Track with Scanning Light Beam */}
                <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="relative h-full w-full origin-left overflow-hidden bg-gradient-to-r from-blue-700 via-sky-500 to-blue-600 transition-transform duration-100 ease-out dark:from-blue-500 dark:via-sky-400 dark:to-blue-500"
                    style={{transform: `scaleX(${progress / 100})`}}
                  >
                    <span
                      aria-hidden="true"
                      className="vfx-beam-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/85 to-transparent"
                    />
                  </div>
                </div>

                {/* Delicate Architectural Stage Ticks */}
                <div className="mt-2.5 flex items-center justify-between">
                  {TICK_MARKS.map((mark) => {
                    const active = progress >= mark;
                    return (
                      <span
                        key={mark}
                        className={`font-mono-num text-[10px] transition-colors duration-200 ${
                          active
                            ? 'font-semibold text-zinc-900 dark:text-zinc-200'
                            : 'text-zinc-400 dark:text-zinc-600'
                        }`}
                      >
                        {String(mark).padStart(2, '0')}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
