import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {BrandLogoMark} from './BrandLogo';

interface LoadingScreenProps {
  visible: boolean;
  onComplete: () => void;
}

const PRACTICE_STAGES = [
  {step: '01', label: 'Web Applications & Platforms'},
  {step: '02', label: 'Corporate & Product Websites'},
  {step: '03', label: 'Android Mobile Engineering'},
  {step: '04', label: 'AI Models & Autonomous Agents'},
  {step: '05', label: 'Ready for Production'},
] as const;

const TICK_MARKS = [0, 25, 50, 75, 100] as const;

function getStageIndex(progress: number): number {
  if (progress >= 100) return 4;
  if (progress >= 75) return 3;
  if (progress >= 50) return 2;
  if (progress >= 25) return 1;
  return 0;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({visible, onComplete}) => {
  const [ratio, setRatio] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      completedRef.current = false;
      setRatio(0);
      return;
    }

    completedRef.current = false;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const start = performance.now();
    // Wait briefly (~420ms) for the ordered brand entrance before sweeping 00 -> 100 smoothly
    const sweepDelay = prefersReducedMotion ? 0 : 420;
    const sweepDuration = prefersReducedMotion ? 380 : 2100;
    let rafId = 0;
    let completeTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start - sweepDelay;
      if (elapsed <= 0) {
        setRatio(0);
        rafId = requestAnimationFrame(tick);
        return;
      }

      const raw = Math.min(1, elapsed / sweepDuration);
      // Balanced blended S-curve so each 25% milestone gets even visual pacing in exact order
      const sineEase = 0.5 - Math.cos(raw * Math.PI) / 2;
      const paced = prefersReducedMotion ? raw : raw * 0.45 + sineEase * 0.55;
      setRatio(paced);

      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setRatio(1);
        completeTimer = window.setTimeout(() => {
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        }, prefersReducedMotion ? 120 : 280);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(completeTimer);
    };
  }, [visible, onComplete]);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  const progress = Math.min(100, Math.round(ratio * 100));
  const stageIndex = getStageIndex(progress);
  const currentStage = PRACTICE_STAGES[stageIndex];
  const formattedProgress = String(progress).padStart(2, '0');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="kaino-editorial-loader"
          initial={{y: '0%', opacity: 1}}
          exit={{
            y: '-100%',
            transition: {duration: 0.58, ease: [0.76, 0, 0.24, 1]},
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-zinc-50 px-6 py-7 text-zinc-950 sm:px-10 sm:py-9 lg:px-14 lg:py-10 dark:bg-[#09090b] dark:text-zinc-50"
          role="status"
          aria-live="polite"
          aria-label="Loading KAINO TECH SOFTWARE SOLUTION"
        >
          {/* Ambient precision grid & subtle atmospheric wash */}
          <div aria-hidden="true" className="vfx-grid-bg pointer-events-none absolute inset-0" />
          <div
            aria-hidden="true"
            className="animate-vfx-drift-a pointer-events-none absolute top-1/2 left-1/2 h-[480px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/[0.08] blur-[120px] dark:bg-blue-500/[0.15]"
          />

          {/* Bottom leading edge accent visible as curtain lifts */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-blue-700/70 to-transparent dark:via-blue-500/80"
          />

          {/* Step 1: Top Header Bar */}
          <motion.div
            initial={{opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.35, delay: 0, ease: [0.16, 1, 0.3, 1]}}
            className="relative z-10 flex items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800/80"
          >
            <span className="font-mono-num text-xs font-medium tracking-wide text-zinc-500 whitespace-nowrap dark:text-zinc-400">
              Software Engineering Studio
            </span>

            <button
              type="button"
              onClick={handleSkip}
              className="rounded-lg border border-zinc-200/90 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:bg-zinc-900/85 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
            >
              Skip intro
            </button>
          </motion.div>

          {/* Centerpiece Architectural Sequence (strict top-to-bottom order) */}
          <div className="relative z-10 mx-auto w-full max-w-5xl py-8">
            <div className="flex flex-col items-start">
              {/* Step 1b: Logo Emblem */}
              <motion.div
                initial={{scale: 0.86, opacity: 0}}
                animate={{scale: 1, opacity: 1}}
                transition={{duration: 0.42, delay: 0.04, ease: [0.16, 1, 0.3, 1]}}
                className="mb-6 inline-flex items-center justify-center rounded-full p-1 ring-1 ring-blue-700/15 dark:ring-blue-400/20"
              >
                <BrandLogoMark
                  sizeClass="h-16 w-16 sm:h-20 sm:w-20 shadow-[0_12px_36px_rgba(21,79,245,0.26)]"
                />
              </motion.div>

              {/* Step 2: Primary Brand Title */}
              <div className="overflow-hidden">
                <motion.h1
                  initial={{y: '105%', opacity: 0}}
                  animate={{y: '0%', opacity: 1}}
                  transition={{duration: 0.52, delay: 0.14, ease: [0.16, 1, 0.3, 1]}}
                  className="font-display font-bold tracking-[-0.04em] text-zinc-950 dark:text-white"
                  style={{fontSize: 'clamp(2.75rem, 8.2vw, 6.75rem)', lineHeight: 0.96}}
                >
                  KAINO TECH
                </motion.h1>
              </div>

              {/* Step 3: Secondary Brand Title (grouped right under KAINO TECH in proper reading order) */}
              <div className="mt-2.5 overflow-hidden">
                <motion.p
                  initial={{y: '105%', opacity: 0}}
                  animate={{y: '0%', opacity: 1}}
                  transition={{duration: 0.48, delay: 0.26, ease: [0.16, 1, 0.3, 1]}}
                  className="font-display font-semibold tracking-[0.14em] text-zinc-700 uppercase dark:text-zinc-300"
                  style={{fontSize: 'clamp(1.05rem, 2.3vw, 1.85rem)', lineHeight: 1.15}}
                >
                  Software Solution
                </motion.p>
              </div>

              {/* Step 4: Expanding Precision Rule & Practice Readout Below Full Brand */}
              <div className="my-5 flex w-full items-center gap-4 sm:my-6">
                <motion.div
                  initial={{scaleX: 0}}
                  animate={{scaleX: 1}}
                  transition={{duration: 0.55, delay: 0.38, ease: [0.16, 1, 0.3, 1]}}
                  className="h-[1px] flex-1 origin-left bg-gradient-to-r from-blue-700 via-zinc-300 to-zinc-200 dark:from-blue-500 dark:via-zinc-700 dark:to-zinc-800"
                />
                <motion.span
                  initial={{opacity: 0, x: -6}}
                  animate={{opacity: 1, x: 0}}
                  transition={{duration: 0.36, delay: 0.48, ease: [0.16, 1, 0.3, 1]}}
                  className="font-mono-num text-xs font-medium tracking-wide text-blue-700 whitespace-nowrap shrink-0 dark:text-blue-400"
                >
                  Enterprise &amp; AI
                </motion.span>
              </div>

              {/* Step 5a: Ordered Stage Indicator */}
              <motion.div
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.36, delay: 0.48, ease: [0.16, 1, 0.3, 1]}}
                className="flex min-h-[1.75rem] w-full items-center justify-between gap-4"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStage.step}
                    initial={{opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -6}}
                    transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                    className="flex items-center gap-2.5 text-xs font-medium text-zinc-600 sm:text-sm dark:text-zinc-300"
                  >
                    <span className="font-mono-num font-semibold text-blue-700 dark:text-blue-400">
                      {currentStage.step}
                    </span>
                    <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
                      ·
                    </span>
                    <span>{currentStage.label}</span>
                  </motion.div>
                </AnimatePresence>

                {/* Ordered Step Progress Dots/Numbers */}
                <div
                  aria-hidden="true"
                  className="hidden items-center gap-3 font-mono-num text-[11px] sm:flex"
                >
                  {PRACTICE_STAGES.slice(0, 4).map((stage, idx) => {
                    const isDone = stageIndex > idx;
                    const isCurrent = stageIndex === idx;
                    return (
                      <span
                        key={stage.step}
                        className={`transition-colors duration-200 ${
                          isCurrent
                            ? 'font-semibold text-blue-700 dark:text-blue-400'
                            : isDone
                              ? 'font-medium text-zinc-900 dark:text-zinc-200'
                              : 'text-zinc-400 dark:text-zinc-600'
                        }`}
                      >
                        {stage.step}
                      </span>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </div>

          {/* Step 5b: Bottom Counter & Synchronized Compositor Progress Rail */}
          <motion.div
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.38, delay: 0.5, ease: [0.16, 1, 0.3, 1]}}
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
                {/* Progress Track synced 1:1 with requestAnimationFrame (no competing CSS transition) */}
                <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="relative h-full w-full origin-left overflow-hidden bg-gradient-to-r from-blue-700 via-sky-500 to-blue-600 will-change-transform dark:from-blue-500 dark:via-sky-400 dark:to-blue-500"
                    style={{transform: `scaleX(${ratio})`}}
                  >
                    <span
                      aria-hidden="true"
                      className="vfx-beam-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/85 to-transparent"
                    />
                  </div>
                </div>

                {/* Milestone Tick Marks */}
                <div className="mt-2.5 flex items-center justify-between">
                  {TICK_MARKS.map((mark) => {
                    const active = progress >= mark;
                    return (
                      <span
                        key={mark}
                        className={`font-mono-num text-[10px] transition-colors duration-150 ${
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
