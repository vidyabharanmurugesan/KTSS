import React, {useMemo, useState} from 'react';
import {ArrowRight, Check, ChevronDown} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {ProcessSection} from '../components/ProcessSection';
import {Reveal} from '../components/Reveal';
import {useCatalog} from '../context/CatalogContext';
import {formatServiceCategoryLabel, SERVICE_CATEGORY_PRESETS} from '../data/companyData';
import {PageRoute} from '../types';

interface ServicesPageProps {
  onNavigate: (page: PageRoute, contextTopic?: string) => void;
}

type CategoryFilter = string;

const DEFAULT_ESTIMATOR_META: Record<string, {weeks: number; squad: string}> = {
  'web-application': {weeks: 6, squad: '3 Full-Stack Eng'},
  website: {weeks: 3, squad: '2 Web Engineers'},
  'android-mobile': {weeks: 6, squad: '2 Android Eng'},
  'ai-models': {weeks: 5, squad: '2 ML Engineers'},
  'ai-agents': {weeks: 4, squad: '2 AI Engineers'},
};

export const ServicesPage: React.FC<ServicesPageProps> = ({onNavigate}) => {
  const {services} = useCatalog();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [expandedId, setExpandedId] = useState<string>(services[0]?.id ?? '');
  const [selectedModules, setSelectedModules] = useState<string[]>(() =>
    services[0]?.id ? [services[0].id] : [],
  );
  const [pace, setPace] = useState<'standard' | 'accelerated'>('standard');

  const estimatorModules = useMemo(
    () =>
      services.map((service) => {
        const meta = DEFAULT_ESTIMATOR_META[service.id];
        if (meta) {
          return {id: service.id, label: service.title, weeks: meta.weeks, squad: meta.squad};
        }
        return {
          id: service.id,
          label: service.title,
          weeks: service.category === 'ai-systems' ? 4 : 5,
          squad: service.category === 'ai-systems' ? '2 AI Engineers' : '2 Full-Stack Eng',
        };
      }),
    [services],
  );

  const effectiveSelectedModules = useMemo(() => {
    const validIds = new Set(estimatorModules.map((m) => m.id));
    const filtered = selectedModules.filter((id) => validIds.has(id));
    if (filtered.length > 0) return filtered;
    return estimatorModules[0] ? [estimatorModules[0].id] : [];
  }, [estimatorModules, selectedModules]);

  const filterOptions = useMemo<{id: CategoryFilter; label: string}[]>(() => {
    const base: {id: CategoryFilter; label: string}[] = [
      {id: 'all', label: `All Services (${services.length})`},
      ...SERVICE_CATEGORY_PRESETS.map((preset) => ({
        id: preset.id,
        label: preset.filterLabel,
      })),
    ];
    const seen = new Set(base.map((item) => item.id.toLowerCase()));
    for (const service of services) {
      const cat = service.category.trim();
      if (!cat) continue;
      const key = cat.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        base.push({id: cat, label: formatServiceCategoryLabel(cat, true)});
      }
    }
    return base;
  }, [services]);

  const effectiveFilter = useMemo(() => {
    if (filter === 'all') return 'all';
    const match = filterOptions.some((opt) => opt.id.toLowerCase() === filter.toLowerCase());
    return match ? filter : 'all';
  }, [filter, filterOptions]);

  const filteredServices = useMemo(() => {
    if (effectiveFilter === 'all') return services;
    const normalizedFilter = effectiveFilter.toLowerCase();
    return services.filter((s) => s.category.trim().toLowerCase() === normalizedFilter);
  }, [effectiveFilter, services]);

  const toggleModule = (id: string) => {
    setSelectedModules((prev) => {
      const validIds = new Set(estimatorModules.map((m) => m.id));
      const base = prev.filter((item) => validIds.has(item));
      const current = base.length > 0 ? base : estimatorModules[0] ? [estimatorModules[0].id] : [];
      return current.includes(id)
        ? current.length > 1
          ? current.filter((item) => item !== id)
          : current
        : [...current, id];
    });
  };

  const estimate = useMemo(() => {
    const picked = estimatorModules.filter((m) => effectiveSelectedModules.includes(m.id));
    const baseWeeks = picked.reduce((acc, m) => acc + m.weeks, 0);
    const adjustedWeeks =
      picked.length === 0
        ? 0
        : pace === 'accelerated'
          ? Math.max(3, Math.round(baseWeeks * 0.72))
          : baseWeeks;
    const sprints = picked.length === 0 ? 0 : Math.max(2, Math.ceil(adjustedWeeks / 2));
    return {
      picked,
      weeks: adjustedWeeks,
      sprints,
    };
  }, [estimatorModules, effectiveSelectedModules, pace]);

  return (
    <div className="space-y-20 pb-24">
      {/* Page Header */}
      <section className="border-b border-zinc-200 bg-white py-14 dark:border-zinc-800 dark:bg-zinc-900/50">
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.42, ease: [0.16, 1, 0.3, 1]}}
          className="mx-auto max-w-6xl px-6"
        >
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Services · KAINO TECH SOFTWARE SOLUTION
          </p>
          <h1
            className="font-display mt-3 max-w-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
            style={{fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', lineHeight: 1.1}}
          >
            Web Applications, Websites, Android Apps, AI Models &amp; AI Agents.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Inspect our {services.length} dedicated engineering service line
            {services.length === 1 ? '' : 's'} below, review technical deliverables, or configure
            your project delivery estimate before booking a call.
          </p>
        </motion.div>
      </section>

      {/* Filterable Service Catalog */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            Service Capabilities ({filteredServices.length})
          </h2>

          {/* Interactive Segmented Filter Bar with gliding highlight */}
          <div
            className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
            role="tablist"
            aria-label="Filter services by practice"
          >
            {filterOptions.map((opt) => {
              const active = effectiveFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(opt.id)}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="services-filter-pill"
                      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-zinc-800"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredServices.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No services match this category
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Try viewing all services to explore our full engineering catalog.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Show All Services
            </button>
          </div>
        ) : (
        <motion.div
          layout
          className="mt-8 divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {filteredServices.map((service) => {
            const isOpen = expandedId === service.id;
            return (
              <div key={service.id} className="transition-colors">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? '' : service.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-6 px-6 py-6 text-left hover:bg-zinc-50/80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-800/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono-num font-semibold text-blue-700 dark:text-blue-400">
                        {service.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Typical delivery: {service.timeline}</span>
                      <span aria-hidden="true">·</span>
                      <span>{service.outcomeMetric}</span>
                    </div>
                    <h3 className="font-display mt-2 text-lg font-semibold text-zinc-950 sm:text-xl dark:text-zinc-50">
                      {service.title}
                    </h3>
                  </div>

                  <motion.span
                    animate={{rotate: isOpen ? 180 : 0}}
                    transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{opacity: 0, y: -6}}
                      animate={{opacity: 1, y: 0}}
                      exit={{opacity: 0, y: -4}}
                      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                      className="border-t border-zinc-100 bg-zinc-50/60 px-6 py-6 dark:border-zinc-800 dark:bg-zinc-950/50"
                    >
                      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                        <div className="md:col-span-7">
                          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {service.summary}
                          </p>
                          <p className="mt-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            Core Stack: {service.technologies.join(' · ')}
                          </p>
                        </div>

                        <div className="md:col-span-5">
                          <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            Included Deliverables
                          </h4>
                          <ul className="mt-3 space-y-2">
                            {service.deliverables.map((d, idx) => (
                              <li
                                key={`${service.id}-del-${idx}`}
                                className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                              >
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>

                          <motion.button
                            type="button"
                            whileTap={{scale: 0.97}}
                            onClick={() => onNavigate('contact', service.title)}
                            className="mt-5 inline-flex max-w-full items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-left text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                          >
                            <span className="min-w-0 truncate">Request Scope for {service.title}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </motion.div>
        )}
      </section>

      {/* Structured Engineering Delivery Process */}
      <ProcessSection
        eyebrow="How We Deliver"
        heading="From technical scoping to long-term production SLA"
        subtitle="Every custom Web Application, Website, Android Mobile Application, AI Model, and AI Agent engagement follows the same transparent five-stage engineering process."
        onStartDiscovery={() => onNavigate('contact', 'Discovery & Technical Scoping')}
      />

      {/* Interactive Scope & Sprint Estimator */}
      {estimatorModules.length > 0 && (
      <Reveal>
        <section className="mx-auto max-w-6xl px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 md:p-10 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  Interactive Planning Tool
                </p>
                <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                  Project Delivery &amp; Sprint Estimator
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  Select one or more services your project requires to preview a realistic
                  KAINO TECH delivery cadence.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {estimatorModules.map((mod) => {
                    const active = effectiveSelectedModules.includes(mod.id);
                    return (
                      <motion.button
                        key={mod.id}
                        type="button"
                        whileTap={{scale: 0.985}}
                        onClick={() => toggleModule(mod.id)}
                        aria-pressed={active}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                            : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-800/60'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                            {mod.label}
                          </p>
                          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            {mod.squad} · {mod.weeks} weeks base
                          </p>
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            active
                              ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                              : 'border-zinc-300 dark:border-zinc-700'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Delivery Pace:
                  </span>
                  <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
                    {(['standard', 'accelerated'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setPace(option)}
                        className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          pace === option
                            ? 'text-zinc-950 dark:text-white'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {pace === option && (
                          <motion.span
                            layoutId="services-pace-pill"
                            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                            className="absolute inset-0 rounded-md bg-white shadow-sm dark:bg-zinc-800"
                          />
                        )}
                        <span className="relative z-10">
                          {option === 'standard' ? 'Standard Cadence' : 'Parallel Squads'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-6 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-950">
                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Estimated Engineering Plan
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">Target Launch</p>
                      <motion.p
                        key={estimate.weeks}
                        initial={{opacity: 0.4, y: 4}}
                        animate={{opacity: 1, y: 0}}
                        transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                        className="font-mono-num mt-1 text-3xl font-bold text-zinc-950 dark:text-zinc-50"
                      >
                        {estimate.weeks} wks
                      </motion.p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">Two-Week Sprints</p>
                      <motion.p
                        key={estimate.sprints}
                        initial={{opacity: 0.4, y: 4}}
                        animate={{opacity: 1, y: 0}}
                        transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                        className="font-mono-num mt-1 text-3xl font-bold text-zinc-950 dark:text-zinc-50"
                      >
                        {estimate.sprints}
                      </motion.p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Selected Services ({estimate.picked.length}):
                    </p>
                    {estimate.picked.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{opacity: 0, x: -4}}
                        animate={{opacity: 1, x: 0}}
                        className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400"
                      >
                        <span>{item.label}</span>
                        <span className="font-mono-num">{item.squad}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={() =>
                    onNavigate(
                      'contact',
                      `Service Scope (${estimate.weeks} wks · ${estimate.picked.map((p) => p.label).join(', ')})`,
                    )
                  }
                  className="vfx-btn-sheen mt-8 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>Schedule Architecture Review</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
      )}
    </div>
  );
};
