import React, {useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {Reveal} from '../components/Reveal';
import {SafeImage} from '../components/SafeImage';
import {ASSETS, LEADERSHIP_PRINCIPLES} from '../data/companyData';
import {PageRoute} from '../types';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const MILESTONES = [
  {
    year: '2021',
    title: 'Foundation of KAINO TECH SOFTWARE SOLUTION',
    detail:
      'Started as an independent software engineering practice focused on custom Web Applications and Websites for growing businesses.',
  },
  {
    year: '2023',
    title: 'Android Mobile & Multi-Platform Expansion',
    detail:
      'Expanded into native Kotlin Android Mobile Applications and resilient cloud-backed systems for enterprise field teams.',
  },
  {
    year: '2025',
    title: 'AI Models, AI Agents & Developed Products',
    detail:
      'Launched our applied AI engineering division alongside KainoFlow, KainoDroid, and KainoMind software products.',
  },
  {
    year: '2026',
    title: '48+ Production Deployments Worldwide',
    detail:
      'Operating dedicated engineering squads across Web Applications, Websites, Android Apps, AI Models, and AI Agents.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({onNavigate}) => {
  const [activeYear, setActiveYear] = useState(MILESTONES[3].year);
  const activeMilestone =
    MILESTONES.find((m) => m.year === activeYear) ?? MILESTONES[0];

  return (
    <div className="space-y-20 pb-24">
      {/* Editorial Intro */}
      <section className="mx-auto max-w-6xl px-6 pt-12 md:pt-16">
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.42, ease: [0.16, 1, 0.3, 1]}}
        >
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            About Us · KAINO TECH SOFTWARE SOLUTION
          </p>
          <h1
            className="font-display mt-3 max-w-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
            style={{fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)', lineHeight: 1.1}}
          >
            An engineering company built on calm execution and accountable teams.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            KAINO TECH SOFTWARE SOLUTION brings senior software architects, Android mobile
            engineers, and applied AI specialists together under one roof. Whether we are
            building custom client software or advancing our in-house products, every
            engagement stays directly in the hands of the team that writes and supports the
            code.
          </p>
        </motion.div>

        <Reveal delay={0.1} className="mt-10 h-[340px] overflow-hidden rounded-2xl border border-zinc-200 md:h-[440px] dark:border-zinc-800">
          <SafeImage
            src={ASSETS.aboutTeam}
            alt="KAINO TECH SOFTWARE SOLUTION engineering and design team collaborating in studio"
            fallbackTitle="KAINO TECH Studio"
            className="h-full w-full object-cover"
          />
        </Reveal>
      </section>

      {/* Interactive Company Timeline */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 md:p-10 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Company Trajectory
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                  How KAINO TECH evolved
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
                {MILESTONES.map((m) => {
                  const active = activeYear === m.year;
                  return (
                    <button
                      key={m.year}
                      type="button"
                      onClick={() => setActiveYear(m.year)}
                      className={`relative font-mono-num rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'text-zinc-950 dark:text-white'
                          : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="about-year-pill"
                          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                          className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-zinc-800"
                        />
                      )}
                      <span className="relative z-10">{m.year}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 border-t border-zinc-200 pt-8 dark:border-zinc-800">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMilestone.year}
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                >
                  <p className="font-mono-num text-sm font-semibold text-blue-700 dark:text-blue-400">
                    {activeMilestone.year} Milestone
                  </p>
                  <h3 className="font-display mt-2 text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                    {activeMilestone.title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {activeMilestone.detail}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Operating Principles */}
      <section className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="mb-8">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Operating Philosophy
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              Principles that guide every release
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {LEADERSHIP_PRINCIPLES.map((item, idx) => (
            <Reveal key={item.number} delay={idx * 0.06}>
              <motion.div
                whileHover={{y: -3}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="h-full rounded-2xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {item.number}
                </p>
                <h3 className="font-display mt-3 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.description}
                </p>
              </motion.div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1} className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <h3 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                Want to build alongside our engineers?
              </h3>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Explore open roles or send an interview appointment directly on our Careers page.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <motion.button
                type="button"
                whileTap={{scale: 0.97}}
                onClick={() => onNavigate('careers')}
                className="vfx-btn-sheen inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>View Open Careers</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{scale: 0.97}}
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <span>Contact Leadership</span>
              </motion.button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
