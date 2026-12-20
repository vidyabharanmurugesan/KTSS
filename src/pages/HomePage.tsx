import React, {useState} from 'react';
import {ArrowRight, ArrowUpRight, Check} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {HeroGridVfx} from '../components/HeroGridVfx';
import {ProcessSection} from '../components/ProcessSection';
import {Reveal} from '../components/Reveal';
import {SpotlightCard} from '../components/SpotlightCard';
import {useCatalog} from '../context/CatalogContext';
import {CASE_STUDIES} from '../data/companyData';
import {PageRoute} from '../types';

interface HomePageProps {
  onNavigate: (page: PageRoute, contextTopic?: string) => void;
}

const QUICK_SCOPES = [
  {
    id: 'web-app',
    label: 'Web Application & Website',
    detail: 'Custom SaaS portals, internal enterprise platforms, and responsive business websites.',
    topic: 'Web Application',
  },
  {
    id: 'android',
    label: 'Android Mobile Application',
    detail: 'Native Kotlin & Compose Android apps engineered for field operations and customer scale.',
    topic: 'Android Mobile Application',
  },
  {
    id: 'ai',
    label: 'AI Models & AI Agents',
    detail: 'Domain-tuned machine learning models and tool-connected autonomous AI agents.',
    topic: 'AI Agents',
  },
];

export const HomePage: React.FC<HomePageProps> = ({onNavigate}) => {
  const {services, products, homeMetrics} = useCatalog();
  const [selectedScopeId, setSelectedScopeId] = useState(QUICK_SCOPES[0].id);
  const activeScope = QUICK_SCOPES.find((s) => s.id === selectedScopeId) ?? QUICK_SCOPES[0];
  const primaryService = services[0];
  const secondaryService = services[1];
  const remainingServices = services.slice(2);

  return (
    <div className="space-y-24 pb-24">
      {/* Hero Section — Clean Typographic & Interactive Practice Index */}
      <section className="relative mx-auto max-w-6xl px-6 pt-12 md:pt-16">
        <HeroGridVfx />
        <div className="relative z-10 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <motion.div
            initial={{opacity: 0, y: 14}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
            className="flex flex-col justify-between lg:col-span-7"
          >
            <div>
              <p className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
                KAINO TECH SOFTWARE SOLUTION · Global Delivery
              </p>
              <h1
                className="font-display mt-4 font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                style={{fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', lineHeight: 1.08}}
              >
                Reliable software, mobile apps, and AI systems engineered for production.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                We partner with ambitious businesses to build custom Web Applications,
                Websites, Android Mobile Applications, AI Models, and autonomous AI Agents—alongside
                our own developed software products.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <motion.button
                  type="button"
                  whileHover={{y: -1}}
                  whileTap={{scale: 0.97}}
                  onClick={() => onNavigate('services')}
                  className="vfx-btn-sheen inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>Explore Our Services</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{y: -1}}
                  whileTap={{scale: 0.97}}
                  onClick={() => onNavigate('products')}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 transition-colors duration-150 hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <span>View Developed Products</span>
                </motion.button>
              </div>
            </div>

            <div className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Web Application · Website · Android Mobile Application · AI Models · AI Agents
              </p>
            </div>
          </motion.div>

          {/* Interactive Core Practice Directory Card */}
          <motion.div
            initial={{opacity: 0, y: 16}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1]}}
            className="lg:col-span-5"
          >
            <SpotlightCard className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white/90 p-7 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/90">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Core Engineering Practices
              </p>
              <h2 className="font-display mt-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                {services.length} specialized delivery tracks
              </h2>

              <div className="mt-5 divide-y divide-zinc-200 dark:divide-zinc-800">
                {services.map((service, idx) => (
                  <motion.button
                    key={service.id}
                    type="button"
                    initial={{opacity: 0, x: -6}}
                    animate={{opacity: 1, x: 0}}
                    transition={{duration: 0.32, delay: 0.14 + idx * 0.05, ease: [0.16, 1, 0.3, 1]}}
                    whileHover={{x: 4}}
                    onClick={() => onNavigate('services')}
                    className="group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-num mr-2.5 text-xs font-semibold text-zinc-400 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                        {service.number}
                      </span>
                      <span className="text-sm font-semibold text-zinc-900 group-hover:text-blue-700 dark:text-zinc-100 dark:group-hover:text-blue-400">
                        {service.title}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs text-zinc-500 shrink-0 dark:text-zinc-400">
                      {service.timeline}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
              <motion.button
                type="button"
                whileHover={{x: 2}}
                whileTap={{scale: 0.985}}
                onClick={() => onNavigate('contact', 'Web Application')}
                className="inline-flex w-full items-center justify-between rounded-lg bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <span>Schedule a Technical Discovery Call</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            </div>
            </SpotlightCard>
          </motion.div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <Reveal delay={0.05}>
          <div className="mt-12 grid grid-cols-2 gap-4 border-y border-zinc-200 py-8 md:grid-cols-4 dark:border-zinc-800">
            <div>
              <p className="font-mono-num text-2xl font-semibold text-zinc-950 md:text-3xl dark:text-zinc-50">
                {homeMetrics.systemsValue}
              </p>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {homeMetrics.systemsLabel}
              </p>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-semibold text-zinc-950 md:text-3xl dark:text-zinc-50">
                {homeMetrics.availabilityValue}
              </p>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {homeMetrics.availabilityLabel}
              </p>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-semibold text-zinc-950 md:text-3xl dark:text-zinc-50">
                {products.length} {homeMetrics.productsSuffix}
              </p>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {homeMetrics.productsLabel}
              </p>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-semibold text-zinc-950 md:text-3xl dark:text-zinc-50">
                {homeMetrics.sprintValue}
              </p>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {homeMetrics.sprintLabel}
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Capabilities Bento Section */}
      <section className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Engineering Capabilities
              </p>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50 text-balance">
                Focused software, mobile, and AI practices
              </h2>
            </div>
            <motion.button
              type="button"
              whileHover={{x: 2}}
              onClick={() => onNavigate('services')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-blue-700 whitespace-nowrap shrink-0 dark:text-zinc-100 dark:hover:text-blue-400"
            >
              <span>Inspect all {services.length} services</span>
              <ArrowUpRight className="h-4 w-4" />
            </motion.button>
          </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Marquee Col-Span-2 Card */}
          {primaryService && (
            <Reveal className="md:col-span-2" delay={0.04}>
              <motion.div
                whileHover={{y: -3}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="h-full"
              >
                <SpotlightCard className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200 bg-white/95 p-7 dark:border-zinc-800 dark:bg-zinc-900/95">
                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {primaryService.number}. Primary Practice · {primaryService.timeline}
                  </p>
                  <h3 className="font-display mt-3 text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                    {primaryService.title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {primaryService.summary}
                  </p>
                  <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {primaryService.deliverables.map((item, idx) => (
                      <li
                        key={`${primaryService.id}-del-${idx}`}
                        className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Verified impact: {primaryService.outcomeMetric}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('services')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 dark:text-blue-400"
                  >
                    <span>View deliverables</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                </SpotlightCard>
              </motion.div>
            </Reveal>
          )}

          {/* Secondary Card */}
          {secondaryService && (
            <Reveal delay={0.08}>
              <motion.div
                whileHover={{y: -3}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {secondaryService.number}. {secondaryService.timeline}
                  </p>
                  <h3 className="font-display mt-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    {secondaryService.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {secondaryService.summary}
                  </p>
                </div>
                <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {secondaryService.outcomeMetric}
                  </p>
                </div>
              </motion.div>
            </Reveal>
          )}

          {/* Remaining Service Cards */}
          {remainingServices.map((service, idx) => (
            <Reveal key={service.id} delay={0.05 + idx * 0.05}>
              <motion.div
                whileHover={{y: -3}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
              >
                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {service.number}. {service.timeline}
                  </p>
                  <h3 className="font-display mt-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {service.summary}
                  </p>
                </div>
                <p className="mt-5 border-t border-zinc-100 pt-4 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                  {service.outcomeMetric}
                </p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Structured Engineering Delivery Process */}
      <ProcessSection onStartDiscovery={() => onNavigate('contact', 'Discovery & Technical Scoping')} />

      {/* Developed Software Products Overview */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 md:p-10 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-end dark:border-zinc-800">
              <div>
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  In-House Developed Products
                </p>
                <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50 text-balance">
                  Software products built by KAINO TECH
                </h2>
              </div>
              <motion.button
                type="button"
                whileTap={{scale: 0.97}}
                onClick={() => onNavigate('products')}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                <span>Open Products Page</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
              {products.map((product) => (
                <motion.div
                  key={product.id}
                  whileHover={{y: -3}}
                  transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {product.code} · {product.platform}
                    </p>
                    <h3 className="font-display mt-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                      {product.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {product.tagline}
                    </p>
                  </div>
                  <p className="mt-5 border-t border-zinc-200 pt-3 text-xs font-medium text-blue-700 dark:border-zinc-800 dark:text-blue-400">
                    {product.status}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Proof of Impact / Case Studies */}
      <section className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="mb-8">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Client Outcomes
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50 text-balance">
              Measured impact across production deployments
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {CASE_STUDIES.map((study, idx) => (
            <Reveal key={study.id} delay={idx * 0.07}>
              <motion.article
                whileHover={{y: -3}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {study.client} · {study.sector}
                  </p>
                  <h3 className="font-display mt-3 text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                    {study.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {study.challenge}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {study.outcome}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-5 dark:border-zinc-800">
                  <span className="font-mono-num text-base font-semibold text-blue-700 dark:text-blue-400">
                    {study.metric}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {study.timeframe}
                  </span>
                </div>
              </motion.article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Interactive Scope Launcher */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 md:p-10 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  Start a Conversation
                </p>
                <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50 text-balance">
                  Select what you are building next
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Choose a track below to open our project inquiry builder with your topic
                  pre-configured. Our engineering leads respond within one business day.
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Project track selector">
                  {QUICK_SCOPES.map((scope) => {
                    const selected = scope.id === selectedScopeId;
                    return (
                      <button
                        key={scope.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setSelectedScopeId(scope.id)}
                        className={`relative rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'text-white dark:text-zinc-900'
                            : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="home-scope-pill"
                            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                            className="absolute inset-0 rounded-lg bg-zinc-900 dark:bg-zinc-100"
                          />
                        )}
                        <span className="relative z-10">{scope.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeScope.id}
                      initial={{opacity: 0, y: 6}}
                      animate={{opacity: 1, y: 0}}
                      exit={{opacity: 0, y: -6}}
                      transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                    >
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {activeScope.label}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {activeScope.detail}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <motion.button
                          type="button"
                          whileTap={{scale: 0.97}}
                          onClick={() => onNavigate('contact', activeScope.topic)}
                          className="vfx-btn-sheen inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          <span>Continue with This Track</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </motion.button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
};
