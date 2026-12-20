import React, {useState} from 'react';
import {ArrowLeft, ArrowRight, Check, ChevronDown} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {DELIVERY_PROCESS} from '../data/companyData';
import {Reveal} from './Reveal';
import {SpotlightCard} from './SpotlightCard';

interface ProcessSectionProps {
  onStartDiscovery?: () => void;
  eyebrow?: string;
  heading?: string;
  subtitle?: string;
}

export const ProcessSection: React.FC<ProcessSectionProps> = ({
  onStartDiscovery,
  eyebrow = 'Engineering Process',
  heading = 'A disciplined five-stage delivery model',
  subtitle = 'Structured milestones, live staging demos, and documented sign-off gates keep every web, Android, and AI engagement predictable from day one.',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileOpenId, setMobileOpenId] = useState(DELIVERY_PROCESS[0].id);

  const activePhase = DELIVERY_PROCESS[activeIndex];
  const progressRatio = (activeIndex + 1) / DELIVERY_PROCESS.length;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIndex((idx + 1) % DELIVERY_PROCESS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIndex((idx - 1 + DELIVERY_PROCESS.length) % DELIVERY_PROCESS.length);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-6" aria-labelledby="delivery-process-heading">
      <Reveal>
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400">
              {eyebrow}
            </p>
            <h2
              id="delivery-process-heading"
              className="font-display mt-2.5 text-2xl font-bold text-zinc-950 sm:text-3xl dark:text-zinc-50"
            >
              {heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
              {subtitle}
            </p>
          </div>

          <div className="flex items-center gap-6 border-t border-zinc-200 pt-4 text-xs text-zinc-600 lg:border-t-0 lg:pt-0 dark:border-zinc-800 dark:text-zinc-400">
            <div>
              <p className="font-mono-num text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                05 Stages
              </p>
              <p className="mt-0.5">Documented exit gates</p>
            </div>
            <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800" aria-hidden="true" />
            <div>
              <p className="font-mono-num text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                Weekly Demos
              </p>
              <p className="mt-0.5">Direct engineering access</p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Desktop Interactive Architectural Stepper */}
      <Reveal delay={0.06} className="mt-10 hidden lg:block">
        <SpotlightCard className="overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/95">
          {/* Top Connected Step Rail */}
          <div className="relative border-b border-zinc-200 dark:border-zinc-800">
            <div
              role="tablist"
              aria-label="Engineering delivery stages"
              className="grid grid-cols-5"
            >
              {DELIVERY_PROCESS.map((phase, idx) => {
                const isActive = idx === activeIndex;
                const isCompleted = idx < activeIndex;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    role="tab"
                    id={`process-tab-${phase.id}`}
                    aria-selected={isActive}
                    aria-controls={`process-panel-${phase.id}`}
                    onClick={() => setActiveIndex(idx)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    className={`group flex flex-col items-start px-6 py-5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 ${
                      idx > 0 ? 'border-l border-zinc-100 dark:border-zinc-800/80' : ''
                    } ${
                      isActive
                        ? 'bg-zinc-50/90 dark:bg-zinc-950/60'
                        : 'hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`font-mono-num text-xs font-semibold transition-colors ${
                          isActive
                            ? 'text-blue-700 dark:text-blue-400'
                            : isCompleted
                              ? 'text-zinc-900 dark:text-zinc-200'
                              : 'text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-300'
                        }`}
                      >
                        {phase.number}
                      </span>
                      <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                        {phase.duration}
                      </span>
                    </div>
                    <span
                      className={`font-display mt-2 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'text-zinc-950 dark:text-white'
                          : 'text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-zinc-100'
                      }`}
                    >
                      {phase.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Gliding hairline progress indicator */}
            <div className="h-[2px] w-full bg-zinc-100 dark:bg-zinc-800" aria-hidden="true">
              <motion.div
                initial={false}
                animate={{scaleX: progressRatio}}
                transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                className="h-full w-full origin-left bg-blue-700 dark:bg-blue-500"
              />
            </div>
          </div>

          {/* Phase Detail Canvas */}
          <div className="px-8 py-9 xl:px-10 xl:py-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePhase.id}
                role="tabpanel"
                id={`process-panel-${activePhase.id}`}
                aria-labelledby={`process-tab-${activePhase.id}`}
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -6}}
                transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                className="grid grid-cols-12 items-start gap-12"
              >
                {/* Left Narrative Column */}
                <div className="col-span-7 flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono-num font-semibold text-blue-700 dark:text-blue-400">
                        Stage {activePhase.number} of 05
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{activePhase.duration}</span>
                    </div>

                    <h3 className="font-display mt-3 text-2xl font-bold text-zinc-950 xl:text-[1.7rem] dark:text-zinc-50">
                      {activePhase.title}
                    </h3>

                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-[15px] dark:text-zinc-400">
                      {activePhase.summary}
                    </p>
                  </div>

                  <div className="mt-8 border-t border-zinc-200 pt-5 dark:border-zinc-800">
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Client Involvement
                    </p>
                    <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200">
                      {activePhase.clientRole}
                    </p>
                  </div>
                </div>

                {/* Right Deliverables Column */}
                <div className="col-span-5 border-l border-zinc-200 pl-10 dark:border-zinc-800">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Stage Deliverables
                  </p>
                  <ul className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {activePhase.deliverables.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 py-3 text-sm text-zinc-700 first:pt-0 last:pb-0 dark:text-zinc-300"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 border-t border-zinc-200 pt-5 dark:border-zinc-800">
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Phase Exit Gate
                    </p>
                    <p className="font-display mt-1 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                      {activePhase.exitGate}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Footer Controls Bar */}
            <div className="mt-9 flex items-center justify-between gap-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                  disabled={activeIndex === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => Math.min(DELIVERY_PROCESS.length - 1, prev + 1))
                  }
                  disabled={activeIndex === DELIVERY_PROCESS.length - 1}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <span>Next Stage</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {onStartDiscovery && (
                <button
                  type="button"
                  onClick={onStartDiscovery}
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <span>Begin with Stage 01 Discovery</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </SpotlightCard>
      </Reveal>

      {/* Mobile & Tablet Clean Accordion Index */}
      <Reveal delay={0.05} className="mt-8 lg:hidden">
        <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {DELIVERY_PROCESS.map((phase) => {
            const isOpen = mobileOpenId === phase.id;
            return (
              <div key={phase.id}>
                <button
                  type="button"
                  onClick={() => setMobileOpenId(isOpen ? '' : phase.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                >
                  <div className="min-w-0">
                    <p className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-semibold text-blue-700 dark:text-blue-400">
                        {phase.number}
                      </span>{' '}
                      · {phase.duration}
                    </p>
                    <h3 className="font-display mt-1 text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      {phase.title}
                    </h3>
                  </div>
                  <motion.span
                    animate={{rotate: isOpen ? 180 : 0}}
                    transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{opacity: 0, y: -4}}
                      animate={{opacity: 1, y: 0}}
                      exit={{opacity: 0, y: -4}}
                      transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                      className="border-t border-zinc-100 bg-zinc-50/60 px-5 py-5 dark:border-zinc-800 dark:bg-zinc-950/50"
                    >
                      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {phase.summary}
                      </p>
                      <ul className="mt-4 space-y-2">
                        {phase.deliverables.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 border-t border-zinc-200 pt-3.5 text-xs dark:border-zinc-800">
                        <span className="text-zinc-500 dark:text-zinc-400">Exit Gate: </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {phase.exitGate}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {onStartDiscovery && (
          <button
            type="button"
            onClick={onStartDiscovery}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <span>Begin with Stage 01 Discovery</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </Reveal>
    </section>
  );
};
