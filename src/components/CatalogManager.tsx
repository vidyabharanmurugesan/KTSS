import React, {useEffect, useState} from 'react';
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {useCatalog} from '../context/CatalogContext';
import {formatServiceCategoryLabel, SERVICE_CATEGORY_PRESETS} from '../data/companyData';
import {HomeMetrics, ServiceItem, SoftwareProduct} from '../types';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950';

const OPTION_CLASS = 'bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100';

function parseLines(raw: string, maxItems: number): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

function parseCommaList(raw: string, maxItems: number): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

function formatSaveError(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as {error?: string};
      if (parsed?.error) return parsed.error;
    } catch {
      if (err.message) return err.message;
    }
  }
  return fallback;
}

export const ServicesManager: React.FC = () => {
  const {services, servicesFromCloud, saveService, deleteService, restoreDefaultServices} =
    useCatalog();

  const [editing, setEditing] = useState<ServiceItem | 'new' | null>(null);
  const [number, setNumber] = useState('');
  const [title, setTitle] = useState('');
  const [categoryMode, setCategoryMode] = useState<string>('web-mobile');
  const [customCategory, setCustomCategory] = useState('');
  const [timeline, setTimeline] = useState('');
  const [outcomeMetric, setOutcomeMetric] = useState('');
  const [summary, setSummary] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [technologiesText, setTechnologiesText] = useState('');

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const openNew = () => {
    const nextNum = String(services.length + 1).padStart(2, '0');
    setEditing('new');
    setNumber(nextNum);
    setTitle('');
    setCategoryMode('web-mobile');
    setCustomCategory('');
    setTimeline('4–8 weeks');
    setOutcomeMetric('');
    setSummary('');
    setDeliverablesText('');
    setTechnologiesText('');
    setError('');
    setNotice('');
  };

  const openEdit = (item: ServiceItem) => {
    setEditing(item);
    setNumber(item.number);
    setTitle(item.title);
    const isPreset = SERVICE_CATEGORY_PRESETS.some((preset) => preset.id === item.category);
    if (isPreset) {
      setCategoryMode(item.category);
      setCustomCategory('');
    } else {
      setCategoryMode('other');
      setCustomCategory(item.category);
    }
    setTimeline(item.timeline);
    setOutcomeMetric(item.outcomeMetric);
    setSummary(item.summary);
    setDeliverablesText(item.deliverables.join('\n'));
    setTechnologiesText(item.technologies.join(', '));
    setError('');
    setNotice('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !editing) return;
    setError('');
    setNotice('');

    if (!title.trim() || !summary.trim() || !timeline.trim() || !outcomeMetric.trim()) {
      setError('Please complete Title, Timeline, Outcome Metric, and Summary.');
      return;
    }

    const resolvedCategory =
      categoryMode === 'other' ? customCategory.trim() : categoryMode;
    if (!resolvedCategory) {
      setError('Please enter a custom Practice Category.');
      return;
    }

    setSaving(true);
    try {
      await saveService({
        id: editing === 'new' ? undefined : editing.id,
        number: number.trim() || '01',
        title: title.trim(),
        category: resolvedCategory,
        timeline: timeline.trim(),
        outcomeMetric: outcomeMetric.trim(),
        summary: summary.trim(),
        deliverables: parseLines(deliverablesText, 10),
        technologies: parseCommaList(technologiesText, 12),
      });
      setNotice(
        editing === 'new'
          ? `Added "${title.trim()}" to the live Services catalog.`
          : `Saved changes to "${title.trim()}".`,
      );
      setEditing(null);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to save service. Please retry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ServiceItem) => {
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await deleteService(item.id);
      setNotice(`Deleted "${item.title}" from Services.`);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to delete this service.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async () => {
    setBusyId('restore');
    setError('');
    setNotice('');
    try {
      await restoreDefaultServices();
      setNotice('Restored the default 5 Services.');
      setConfirmRestore(false);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to restore default services.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Manage Services ({services.length})
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {servicesFromCloud
              ? 'Changes update immediately on both the Home and Services pages.'
              : 'Showing built-in defaults. Your first edit or new service saves the full list to Firestore.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmRestore ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600 dark:text-zinc-400">Restore defaults?</span>
              <button
                type="button"
                disabled={busyId === 'restore'}
                onClick={() => void handleRestore()}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {busyId === 'restore' ? 'Restoring...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && !editing && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm dark:border-blue-900/70 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
              {editing === 'new' ? 'Add New Service' : `Edit Service — ${editing.title}`}
            </h3>
            <button
              type="button"
              aria-label="Close service editor"
              onClick={() => {
                setEditing(null);
                setError('');
              }}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="svc-number" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Order No. *
              </label>
              <input
                id="svc-number"
                type="text"
                required
                maxLength={10}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="01"
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="svc-title" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Service Title *
              </label>
              <input
                id="svc-title"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Web Application"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="svc-category" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Practice Category
              </label>
              <select
                id="svc-category"
                value={categoryMode}
                onChange={(e) => setCategoryMode(e.target.value)}
                className={INPUT_CLASS}
              >
                {SERVICE_CATEGORY_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id} className={OPTION_CLASS}>
                    {preset.label}
                  </option>
                ))}
                <option value="other" className={OPTION_CLASS}>
                  Other (Custom)
                </option>
              </select>
            </div>
          </div>

          {categoryMode === 'other' && (
            <div>
              <label
                htmlFor="svc-category-custom"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Custom Practice Category *
              </label>
              <input
                id="svc-category-custom"
                type="text"
                required
                maxLength={60}
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g., Cloud & DevOps, Data Engineering, UI/UX Design"
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="svc-timeline" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Typical Timeline *
              </label>
              <input
                id="svc-timeline"
                type="text"
                required
                maxLength={80}
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                placeholder="6–12 weeks"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="svc-outcome" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Outcome Metric *
              </label>
              <input
                id="svc-outcome"
                type="text"
                required
                maxLength={160}
                value={outcomeMetric}
                onChange={(e) => setOutcomeMetric(e.target.value)}
                placeholder="42% faster team workflow throughput"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="svc-summary" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Summary *
            </label>
            <textarea
              id="svc-summary"
              rows={3}
              required
              maxLength={1000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe the engineering service..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="svc-deliverables"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Deliverables (one per line, up to 10)
              </label>
              <textarea
                id="svc-deliverables"
                rows={4}
                value={deliverablesText}
                onChange={(e) => setDeliverablesText(e.target.value)}
                placeholder="Modular React & TypeScript architecture&#10;Role-based access control & APIs"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="svc-tech"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Core Technologies (comma-separated, up to 12)
              </label>
              <textarea
                id="svc-tech"
                rows={4}
                value={technologiesText}
                onChange={(e) => setTechnologiesText(e.target.value)}
                placeholder="React, TypeScript, Node.js, PostgreSQL"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setEditing(null);
                setError('');
              }}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{editing === 'new' ? 'Create Service' : 'Save Changes'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {services.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            No services configured. Click Add Service or Restore Defaults.
          </div>
        ) : (
          services.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono-num font-semibold text-blue-700 dark:text-blue-400">
                      {item.number}
                    </span>
                    <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {formatServiceCategoryLabel(item.category)}
                    </span>
                    <span>{item.timeline}</span>
                    <span>· {item.outcomeMetric}</span>
                  </div>
                  <h3 className="font-display mt-1.5 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.summary}
                  </p>
                  {item.technologies.length > 0 && (
                    <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      Stack: {item.technologies.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleDelete(item)}
                        className="rounded-lg bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete service ${item.title}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export const ProductsManager: React.FC = () => {
  const {products, productsFromCloud, saveProduct, deleteProduct, restoreDefaultProducts} =
    useCatalog();

  const [editing, setEditing] = useState<SoftwareProduct | 'new' | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<SoftwareProduct['platform']>('Web Application');
  const [status, setStatus] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [capabilitiesText, setCapabilitiesText] = useState('');
  const [stackText, setStackText] = useState('');
  const [deploymentModel, setDeploymentModel] = useState('');

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const openNew = () => {
    const nextNum = String(products.length + 1).padStart(2, '0');
    setEditing('new');
    setCode(`Product ${nextNum}`);
    setName('');
    setPlatform('Web Application');
    setStatus('Production Release · v1.0');
    setTagline('');
    setDescription('');
    setCapabilitiesText('');
    setStackText('');
    setDeploymentModel('Cloud SaaS or Private Enterprise Server');
    setError('');
    setNotice('');
  };

  const openEdit = (item: SoftwareProduct) => {
    setEditing(item);
    setCode(item.code);
    setName(item.name);
    setPlatform(item.platform);
    setStatus(item.status);
    setTagline(item.tagline);
    setDescription(item.description);
    setCapabilitiesText(item.capabilities.join('\n'));
    setStackText(item.architectureStack.join(', '));
    setDeploymentModel(item.deploymentModel);
    setError('');
    setNotice('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !editing) return;
    setError('');
    setNotice('');

    if (
      !name.trim() ||
      !code.trim() ||
      !status.trim() ||
      !tagline.trim() ||
      !description.trim() ||
      !deploymentModel.trim()
    ) {
      setError('Please complete all required product fields.');
      return;
    }

    setSaving(true);
    try {
      await saveProduct({
        id: editing === 'new' ? undefined : editing.id,
        code: code.trim(),
        name: name.trim(),
        platform,
        status: status.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        capabilities: parseLines(capabilitiesText, 10),
        architectureStack: parseCommaList(stackText, 12),
        deploymentModel: deploymentModel.trim(),
      });
      setNotice(
        editing === 'new'
          ? `Added "${name.trim()}" to the live Products catalog.`
          : `Saved changes to "${name.trim()}".`,
      );
      setEditing(null);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to save product. Please retry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: SoftwareProduct) => {
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await deleteProduct(item.id);
      setNotice(`Deleted "${item.name}" from Products.`);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to delete this product.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async () => {
    setBusyId('restore');
    setError('');
    setNotice('');
    try {
      await restoreDefaultProducts();
      setNotice('Restored the default 3 Products.');
      setConfirmRestore(false);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to restore default products.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Manage Products ({products.length})
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {productsFromCloud
              ? 'Changes update immediately on both the Home and Products pages.'
              : 'Showing built-in defaults. Your first edit or new product saves the full list to Firestore.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmRestore ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600 dark:text-zinc-400">Restore defaults?</span>
              <button
                type="button"
                disabled={busyId === 'restore'}
                onClick={() => void handleRestore()}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {busyId === 'restore' ? 'Restoring...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && !editing && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm dark:border-blue-900/70 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
            <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
              {editing === 'new' ? 'Add New Product' : `Edit Product — ${editing.name}`}
            </h3>
            <button
              type="button"
              aria-label="Close product editor"
              onClick={() => {
                setEditing(null);
                setError('');
              }}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="prod-code" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Code Label *
              </label>
              <input
                id="prod-code"
                type="text"
                required
                maxLength={40}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Product 01"
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="prod-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="KainoFlow Enterprise Suite"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="prod-platform" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Platform
              </label>
              <select
                id="prod-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SoftwareProduct['platform'])}
                className={INPUT_CLASS}
              >
                <option value="Web Application" className={OPTION_CLASS}>
                  Web Application
                </option>
                <option value="Android Mobile" className={OPTION_CLASS}>
                  Android Mobile
                </option>
                <option value="AI Platform" className={OPTION_CLASS}>
                  AI Platform
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-status" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Release Status *
              </label>
              <input
                id="prod-status"
                type="text"
                required
                maxLength={80}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                placeholder="Production Release · v3.2"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="prod-deploy" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Deployment / Distribution Model *
              </label>
              <input
                id="prod-deploy"
                type="text"
                required
                maxLength={160}
                value={deploymentModel}
                onChange={(e) => setDeploymentModel(e.target.value)}
                placeholder="Cloud SaaS or Private Enterprise Server"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="prod-tagline" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Tagline *
            </label>
            <input
              id="prod-tagline"
              type="text"
              required
              maxLength={240}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Short one-line product summary"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Description *
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              required
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed overview of the product..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prod-capabilities"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Capabilities (one per line, up to 10)
              </label>
              <textarea
                id="prod-capabilities"
                rows={4}
                value={capabilitiesText}
                onChange={(e) => setCapabilitiesText(e.target.value)}
                placeholder="Configurable multi-stage approval chains&#10;Automated SLA escalation alerts"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="prod-stack"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Architecture Stack (comma-separated, up to 12)
              </label>
              <textarea
                id="prod-stack"
                rows={4}
                value={stackText}
                onChange={(e) => setStackText(e.target.value)}
                placeholder="React, TypeScript, PostgreSQL, Node.js"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setEditing(null);
                setError('');
              }}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{editing === 'new' ? 'Create Product' : 'Save Changes'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {products.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            No products configured. Click Add Product or Restore Defaults.
          </div>
        ) : (
          products.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono-num font-semibold text-blue-700 dark:text-blue-400">
                      {item.code}
                    </span>
                    <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {item.platform}
                    </span>
                    <span>{item.status}</span>
                  </div>
                  <h3 className="font-display mt-1.5 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {item.tagline}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.description}
                  </p>
                  {item.architectureStack.length > 0 && (
                    <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      Stack: {item.architectureStack.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleDelete(item)}
                        className="rounded-lg bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete product ${item.name}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export const HomeMetricsManager: React.FC = () => {
  const {
    homeMetrics,
    homeMetricsFromCloud,
    products,
    saveHomeMetrics,
    restoreDefaultHomeMetrics,
  } = useCatalog();

  const [draft, setDraft] = useState<HomeMetrics>(homeMetrics);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setDraft(homeMetrics);
  }, [homeMetrics]);

  const updateField = (key: keyof HomeMetrics, value: string) => {
    setDraft((prev) => ({...prev, [key]: value}));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');

    if (
      !draft.systemsValue.trim() ||
      !draft.systemsLabel.trim() ||
      !draft.availabilityValue.trim() ||
      !draft.availabilityLabel.trim() ||
      !draft.productsSuffix.trim() ||
      !draft.productsLabel.trim() ||
      !draft.sprintValue.trim() ||
      !draft.sprintLabel.trim()
    ) {
      setError('Please complete all metric values and descriptions before saving.');
      return;
    }

    setSaving(true);
    try {
      await saveHomeMetrics(draft);
      setNotice('Homepage metrics saved. Changes are now live on the Home page.');
    } catch (err) {
      setError(formatSaveError(err, 'Unable to save homepage metrics. Please retry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    setError('');
    setNotice('');
    try {
      await restoreDefaultHomeMetrics();
      setNotice('Restored the default homepage metrics.');
      setConfirmRestore(false);
    } catch (err) {
      setError(formatSaveError(err, 'Unable to restore default homepage metrics.'));
    } finally {
      setRestoring(false);
    }
  };

  const previewSuffix = draft.productsSuffix.trim() || 'Core';

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Manage Homepage Metrics
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {homeMetricsFromCloud
              ? 'Updates sync immediately to the 4-column stats bar on the Home page.'
              : 'Showing built-in defaults. Saving stores your custom figures in Firestore.'}{' '}
            The product count updates automatically from your live Products list ({products.length}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmRestore ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600 dark:text-zinc-400">Restore defaults?</span>
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleRestore()}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {restoring ? 'Restoring...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Preview Strip */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Live Homepage Preview
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 border-y border-zinc-200 py-6 md:grid-cols-4 dark:border-zinc-800">
          <div>
            <p className="font-mono-num text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
              {draft.systemsValue || '—'}
            </p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {draft.systemsLabel || '—'}
            </p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
              {draft.availabilityValue || '—'}
            </p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {draft.availabilityLabel || '—'}
            </p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-semibold text-blue-700 dark:text-blue-400">
              {products.length} {previewSuffix}
            </p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {draft.productsLabel || '—'}
            </p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
              {draft.sprintValue || '—'}
            </p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {draft.sprintLabel || '—'}
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* KPI 1 */}
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Stat 1 — Production Systems
            </p>
            <div>
              <label htmlFor="metric-sys-val" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Value *
              </label>
              <input
                id="metric-sys-val"
                type="text"
                required
                maxLength={40}
                value={draft.systemsValue}
                onChange={(e) => updateField('systemsValue', e.target.value)}
                placeholder="48+"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="metric-sys-lbl" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Description *
              </label>
              <input
                id="metric-sys-lbl"
                type="text"
                required
                maxLength={120}
                value={draft.systemsLabel}
                onChange={(e) => updateField('systemsLabel', e.target.value)}
                placeholder="Web, Android & AI systems in production"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* KPI 2 */}
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Stat 2 — Service Availability
            </p>
            <div>
              <label htmlFor="metric-avail-val" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Value *
              </label>
              <input
                id="metric-avail-val"
                type="text"
                required
                maxLength={40}
                value={draft.availabilityValue}
                onChange={(e) => updateField('availabilityValue', e.target.value)}
                placeholder="99.98%"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="metric-avail-lbl" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Description *
              </label>
              <input
                id="metric-avail-lbl"
                type="text"
                required
                maxLength={120}
                value={draft.availabilityLabel}
                onChange={(e) => updateField('availabilityLabel', e.target.value)}
                placeholder="Measured annual service availability"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* KPI 3 — Automatic Product Count */}
          <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Stat 3 — Core Products (Auto Count)
              </p>
              <span className="font-mono-num text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                Auto: {products.length} {previewSuffix}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="metric-prod-count" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Live Count (Auto)
                </label>
                <input
                  id="metric-prod-count"
                  type="text"
                  readOnly
                  value={`${products.length}`}
                  className={`${INPUT_CLASS} cursor-not-allowed opacity-75`}
                />
              </div>
              <div>
                <label htmlFor="metric-prod-suffix" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Label Suffix *
                </label>
                <input
                  id="metric-prod-suffix"
                  type="text"
                  required
                  maxLength={24}
                  value={draft.productsSuffix}
                  onChange={(e) => updateField('productsSuffix', e.target.value)}
                  placeholder="Core"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label htmlFor="metric-prod-lbl" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Description *
              </label>
              <input
                id="metric-prod-lbl"
                type="text"
                required
                maxLength={120}
                value={draft.productsLabel}
                onChange={(e) => updateField('productsLabel', e.target.value)}
                placeholder="Developed software products in release"
                className={INPUT_CLASS}
              />
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
              Add or remove items in the Products tab and this number changes automatically.
            </p>
          </div>

          {/* KPI 4 */}
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Stat 4 — Sprint Cadence
            </p>
            <div>
              <label htmlFor="metric-sprint-val" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Value *
              </label>
              <input
                id="metric-sprint-val"
                type="text"
                required
                maxLength={40}
                value={draft.sprintValue}
                onChange={(e) => updateField('sprintValue', e.target.value)}
                placeholder="14 Days"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="metric-sprint-lbl" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Description *
              </label>
              <input
                id="metric-sprint-lbl"
                type="text"
                required
                maxLength={120}
                value={draft.sprintLabel}
                onChange={(e) => updateField('sprintLabel', e.target.value)}
                placeholder="Predictable sprint delivery cadence"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>Save Metrics</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
