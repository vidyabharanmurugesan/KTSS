import React, {useMemo, useState} from 'react';
import {ArrowRight, Check} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {Reveal} from '../components/Reveal';
import {SpotlightCard} from '../components/SpotlightCard';
import {useCatalog} from '../context/CatalogContext';
import {PageRoute} from '../types';

interface ProductsPageProps {
  onNavigate: (page: PageRoute, contextTopic?: string) => void;
}

type PlatformFilter = 'All' | 'Web Application' | 'Android Mobile' | 'AI Platform';

const DEPLOYMENT_OPTIONS = [
  {
    id: 'cloud-managed',
    label: 'Managed Cloud Edition',
    detail: 'Hosted multi-region deployment maintained and patched by KAINO TECH engineers.',
  },
  {
    id: 'private-vpc',
    label: 'Private Enterprise VPC',
    detail: 'Deployed inside your own cloud account or private infrastructure with strict isolation.',
  },
];

const TEAM_SCALES = ['Up to 25 Users', '25 – 150 Users', '150+ Enterprise'];

export const ProductsPage: React.FC<ProductsPageProps> = ({onNavigate}) => {
  const {products} = useCatalog();
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('All');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? '');
  const [deploymentId, setDeploymentId] = useState(DEPLOYMENT_OPTIONS[0].id);
  const [teamScale, setTeamScale] = useState(TEAM_SCALES[1]);

  const filteredProducts = useMemo(() => {
    if (platformFilter === 'All') return products;
    return products.filter((p) => p.platform === platformFilter);
  }, [platformFilter, products]);

  const activeProduct =
    filteredProducts.find((p) => p.id === selectedProductId) ?? filteredProducts[0] ?? null;

  const activeDeployment =
    DEPLOYMENT_OPTIONS.find((d) => d.id === deploymentId) ?? DEPLOYMENT_OPTIONS[0];

  return (
    <div className="space-y-20 pb-24">
      {/* Executive Header */}
      <section className="border-b border-zinc-200 bg-white py-14 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.42, ease: [0.16, 1, 0.3, 1]}}
            className="max-w-3xl"
          >
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Developed Products · KAINO TECH SOFTWARE SOLUTION
            </p>
            <h1
              className="font-display mt-3 font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
              style={{fontSize: 'clamp(2.1rem, 3.6vw, 3.3rem)', lineHeight: 1.1}}
            >
              Production software products engineered and maintained in-house.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Every product listed here is designed, built, and actively supported by
              KAINO TECH SOFTWARE SOLUTION across Web Applications, Android Mobile, and AI
              orchestration.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Developed Products Portfolio & Architecture Inspector */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            In-House Developed Products ({filteredProducts.length})
          </h2>

          <div
            className="flex flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
            role="tablist"
            aria-label="Filter developed products by platform"
          >
            {(['All', 'Web Application', 'Android Mobile', 'AI Platform'] as PlatformFilter[]).map(
              (platform) => {
                const active = platformFilter === platform;
                return (
                  <button
                    key={platform}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPlatformFilter(platform)}
                    className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-zinc-950 dark:text-white'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="products-filter-pill"
                        transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-zinc-800"
                      />
                    )}
                    <span className="relative z-10">{platform}</span>
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Product Selection Cards */}
        {filteredProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No products found under {platformFilter}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Switch back to All to inspect our available in-house software products.
            </p>
            <button
              type="button"
              onClick={() => setPlatformFilter('All')}
              className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Show All Products
            </button>
          </div>
        ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {filteredProducts.map((product) => {
            const selected = activeProduct?.id === product.id;
            return (
              <motion.button
                key={product.id}
                type="button"
                whileHover={{y: -3}}
                whileTap={{scale: 0.985}}
                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                onClick={() => setSelectedProductId(product.id)}
                className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-colors ${
                  selected
                    ? 'border-blue-700 bg-white shadow-sm dark:border-blue-500 dark:bg-zinc-900'
                    : 'border-zinc-200 bg-white/70 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:bg-zinc-900'
                }`}
              >
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {product.code} · {product.platform}
                  </p>
                  <h3 className="font-display mt-2.5 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    {product.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {product.tagline}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4 text-xs dark:border-zinc-800">
                  <span className="text-zinc-500 dark:text-zinc-400">{product.status}</span>
                  <span className="font-semibold text-blue-700 dark:text-blue-400">
                    {selected ? 'Selected' : 'Inspect →'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
        )}

        {/* Detailed Product Specification & Deployment Configurator */}
        {activeProduct && (
        <Reveal delay={0.06} className="mt-8">
          <SpotlightCard className="rounded-2xl border border-zinc-200 bg-white/95 p-7 backdrop-blur-sm md:p-9 dark:border-zinc-800 dark:bg-zinc-900/95">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeProduct.id}
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -6}}
                    transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                  >
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                      {activeProduct.code} · {activeProduct.platform} · {activeProduct.status}
                    </p>
                    <h3 className="font-display mt-2 text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                      {activeProduct.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {activeProduct.description}
                    </p>

                    <div className="mt-6">
                      <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        Verified Product Capabilities
                      </h4>
                      <ul className="mt-3 space-y-2.5">
                        {activeProduct.capabilities.map((cap, idx) => (
                          <li
                            key={`${activeProduct.id}-cap-${idx}`}
                            className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                          >
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Technology Stack: {activeProduct.architectureStack.join(' · ')}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Distribution: {activeProduct.deploymentModel}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Interactive Deployment & Licensing Configurator */}
              <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-6 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Configure Product Evaluation
                    </p>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Choose your preferred hosting option and organization size to request a
                      tailored walkthrough.
                    </p>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Deployment Model
                    </span>
                    <div className="mt-2 space-y-2">
                      {DEPLOYMENT_OPTIONS.map((opt) => {
                        const active = opt.id === deploymentId;
                        return (
                          <motion.button
                            key={opt.id}
                            type="button"
                            whileTap={{scale: 0.985}}
                            onClick={() => setDeploymentId(opt.id)}
                            className={`w-full rounded-lg border p-3 text-left transition-colors ${
                              active
                                ? 'border-blue-700 bg-white dark:border-blue-500 dark:bg-zinc-900'
                                : 'border-zinc-200 bg-transparent hover:bg-white/70 dark:border-zinc-800 dark:hover:bg-zinc-900/60'
                            }`}
                          >
                            <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                              {opt.label}
                            </p>
                            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                              {opt.detail}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Team Scale
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {TEAM_SCALES.map((scale) => (
                        <motion.button
                          key={scale}
                          type="button"
                          whileTap={{scale: 0.96}}
                          onClick={() => setTeamScale(scale)}
                          className={`rounded-lg border px-2.5 py-2 text-center text-xs font-medium leading-tight transition-colors ${
                            teamScale === scale
                              ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                          }`}
                        >
                          {scale}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={() =>
                    onNavigate(
                      'contact',
                      `${activeProduct.name} (${activeDeployment.label} · ${teamScale})`,
                    )
                  }
                  className="vfx-btn-sheen mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>Request {activeProduct.name} Demo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
        )}
      </section>
    </div>
  );
};
