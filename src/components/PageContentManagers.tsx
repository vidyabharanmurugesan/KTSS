import React, {useEffect, useState} from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {useCatalog} from '../context/CatalogContext';
import {
  AboutContent,
  AboutMilestone,
  CaseStudy,
  ContactContent,
  HomeContent,
  LeadershipPrinciple,
} from '../types';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950';

const LABEL_CLASS = 'block text-xs font-medium text-zinc-700 dark:text-zinc-300';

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

function makeItemId(prefix: string, title: string, idx: number): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || `${prefix}-${idx + 1}-${Date.now().toString(36)}`;
}

export const HomeContentManager: React.FC = () => {
  const {
    homeContent,
    homeContentFromCloud,
    saveHomeContent,
    restoreDefaultHomeContent,
  } = useCatalog();

  const [draft, setDraft] = useState<HomeContent>(homeContent);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!dirty) {
      setDraft(homeContent);
    }
  }, [homeContent, dirty]);

  const updateField = <K extends keyof HomeContent>(key: K, value: HomeContent[K]) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({...prev, [key]: value}));
  };

  const updateCaseStudy = <K extends keyof CaseStudy>(
    index: number,
    key: K,
    value: CaseStudy[K],
  ) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      caseStudies: prev.caseStudies.map((cs, i) =>
        i === index ? {...cs, [key]: value} : cs,
      ),
    }));
  };

  const addCaseStudy = () => {
    if (draft.caseStudies.length >= 6) return;
    setDirty(true);
    setNotice('');
    const nextIdx = draft.caseStudies.length;
    setDraft((prev) => ({
      ...prev,
      caseStudies: [
        ...prev.caseStudies,
        {
          id: `study-${nextIdx + 1}-${Date.now().toString(36)}`,
          client: '',
          sector: '',
          title: '',
          challenge: '',
          outcome: '',
          metric: '',
          timeframe: '',
        },
      ],
    }));
  };

  const removeCaseStudy = (index: number) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      caseStudies: prev.caseStudies.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || restoring) return;
    setError('');
    setNotice('');

    const requiredTextFields: [keyof HomeContent, string][] = [
      ['heroKicker', 'Hero Kicker'],
      ['heroHeadline', 'Hero Headline'],
      ['heroDescription', 'Hero Description'],
      ['heroFootnote', 'Hero Footnote'],
      ['capabilitiesEyebrow', 'Capabilities Eyebrow'],
      ['capabilitiesHeading', 'Capabilities Heading'],
      ['productsSectionEyebrow', 'Products Section Eyebrow'],
      ['productsSectionHeading', 'Products Section Heading'],
      ['caseStudiesEyebrow', 'Case Studies Eyebrow'],
      ['caseStudiesHeading', 'Case Studies Heading'],
      ['ctaEyebrow', 'CTA Eyebrow'],
      ['ctaHeading', 'CTA Heading'],
      ['ctaDescription', 'CTA Description'],
    ];

    for (const [key, label] of requiredTextFields) {
      const val = draft[key];
      if (typeof val !== 'string' || !val.trim()) {
        setError(`Please fill in ${label}.`);
        return;
      }
    }

    for (let i = 0; i < draft.caseStudies.length; i += 1) {
      const cs = draft.caseStudies[i];
      if (!cs.client.trim() || !cs.title.trim()) {
        setError(`Case Study ${i + 1} requires both a Client name and Title.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload: HomeContent = {
        ...draft,
        caseStudies: draft.caseStudies.map((cs, idx) => ({
          ...cs,
          id:
            /^[a-zA-Z0-9_-]{1,64}$/.test(cs.id.trim())
              ? cs.id.trim()
              : makeItemId('study', cs.title, idx),
        })),
      };
      await saveHomeContent(payload);
      setDirty(false);
      setNotice('Home page content saved and live on the website.');
    } catch (err) {
      setError(formatSaveError(err, 'Could not save Home page content.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    if (saving || restoring) return;
    setError('');
    setNotice('');
    setRestoring(true);
    try {
      await restoreDefaultHomeContent();
      setDirty(false);
      setConfirmRestore(false);
      setNotice('Default Home page content restored.');
    } catch (err) {
      setError(formatSaveError(err, 'Could not restore default Home page content.'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 md:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Home Page Editor · {homeContentFromCloud ? 'Synced with Cloud' : 'Using Defaults'}
          </p>
          <h2 className="font-display mt-1 text-xl font-bold text-zinc-950 dark:text-zinc-50">
            Home Page Copy &amp; Case Studies
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Update the hero headline, section titles, client case studies, and bottom call-to-action.
            KPI metrics appear directly below this editor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmRestore ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 dark:border-amber-800 dark:bg-amber-950/40">
              <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
                Reset Home text?
              </span>
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleRestore()}
                className="rounded bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {restoring ? 'Resetting...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </p>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-8">
        {/* Hero Section */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Hero Section
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="home-hero-kicker" className={LABEL_CLASS}>
                Hero Kicker
              </label>
              <input
                id="home-hero-kicker"
                type="text"
                maxLength={120}
                value={draft.heroKicker}
                onChange={(e) => updateField('heroKicker', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-hero-footnote" className={LABEL_CLASS}>
                Hero Footnote
              </label>
              <input
                id="home-hero-footnote"
                type="text"
                maxLength={200}
                value={draft.heroFootnote}
                onChange={(e) => updateField('heroFootnote', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="home-hero-headline" className={LABEL_CLASS}>
                Hero Headline
              </label>
              <input
                id="home-hero-headline"
                type="text"
                maxLength={200}
                value={draft.heroHeadline}
                onChange={(e) => updateField('heroHeadline', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="home-hero-description" className={LABEL_CLASS}>
                Hero Description
              </label>
              <textarea
                id="home-hero-description"
                rows={3}
                maxLength={500}
                value={draft.heroDescription}
                onChange={(e) => updateField('heroDescription', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        {/* Section Headings */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Section Headings
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="home-cap-eyebrow" className={LABEL_CLASS}>
                Capabilities Eyebrow
              </label>
              <input
                id="home-cap-eyebrow"
                type="text"
                maxLength={80}
                value={draft.capabilitiesEyebrow}
                onChange={(e) => updateField('capabilitiesEyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-cap-heading" className={LABEL_CLASS}>
                Capabilities Heading
              </label>
              <input
                id="home-cap-heading"
                type="text"
                maxLength={160}
                value={draft.capabilitiesHeading}
                onChange={(e) => updateField('capabilitiesHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-prod-eyebrow" className={LABEL_CLASS}>
                Products Section Eyebrow
              </label>
              <input
                id="home-prod-eyebrow"
                type="text"
                maxLength={80}
                value={draft.productsSectionEyebrow}
                onChange={(e) => updateField('productsSectionEyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-prod-heading" className={LABEL_CLASS}>
                Products Section Heading
              </label>
              <input
                id="home-prod-heading"
                type="text"
                maxLength={160}
                value={draft.productsSectionHeading}
                onChange={(e) => updateField('productsSectionHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-cs-eyebrow" className={LABEL_CLASS}>
                Case Studies Eyebrow
              </label>
              <input
                id="home-cs-eyebrow"
                type="text"
                maxLength={80}
                value={draft.caseStudiesEyebrow}
                onChange={(e) => updateField('caseStudiesEyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-cs-heading" className={LABEL_CLASS}>
                Case Studies Heading
              </label>
              <input
                id="home-cs-heading"
                type="text"
                maxLength={160}
                value={draft.caseStudiesHeading}
                onChange={(e) => updateField('caseStudiesHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        {/* Case Studies */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Case Studies ({draft.caseStudies.length}/6)
              </h3>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Remove all case studies to hide that section on the Home page.
              </p>
            </div>
            <button
              type="button"
              disabled={draft.caseStudies.length >= 6}
              onClick={addCaseStudy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Case Study</span>
            </button>
          </div>

          {draft.caseStudies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-400">
              No case studies configured. The Case Studies section will stay hidden until you add one.
            </div>
          ) : (
            <div className="space-y-4">
              {draft.caseStudies.map((study, idx) => (
                <div
                  key={`${study.id}-${idx}`}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/50"
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Case Study #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCaseStudy(idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor={`cs-client-${idx}`} className={LABEL_CLASS}>
                        Client Name
                      </label>
                      <input
                        id={`cs-client-${idx}`}
                        type="text"
                        maxLength={120}
                        value={study.client}
                        onChange={(e) => updateCaseStudy(idx, 'client', e.target.value)}
                        className={INPUT_CLASS}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor={`cs-sector-${idx}`} className={LABEL_CLASS}>
                        Sector / Industry
                      </label>
                      <input
                        id={`cs-sector-${idx}`}
                        type="text"
                        maxLength={120}
                        value={study.sector}
                        onChange={(e) => updateCaseStudy(idx, 'sector', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor={`cs-title-${idx}`} className={LABEL_CLASS}>
                        Case Study Title
                      </label>
                      <input
                        id={`cs-title-${idx}`}
                        type="text"
                        maxLength={180}
                        value={study.title}
                        onChange={(e) => updateCaseStudy(idx, 'title', e.target.value)}
                        className={INPUT_CLASS}
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor={`cs-challenge-${idx}`} className={LABEL_CLASS}>
                        Challenge
                      </label>
                      <textarea
                        id={`cs-challenge-${idx}`}
                        rows={2}
                        maxLength={500}
                        value={study.challenge}
                        onChange={(e) => updateCaseStudy(idx, 'challenge', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor={`cs-outcome-${idx}`} className={LABEL_CLASS}>
                        Outcome
                      </label>
                      <textarea
                        id={`cs-outcome-${idx}`}
                        rows={2}
                        maxLength={500}
                        value={study.outcome}
                        onChange={(e) => updateCaseStudy(idx, 'outcome', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={`cs-metric-${idx}`} className={LABEL_CLASS}>
                        Result Metric
                      </label>
                      <input
                        id={`cs-metric-${idx}`}
                        type="text"
                        maxLength={100}
                        value={study.metric}
                        onChange={(e) => updateCaseStudy(idx, 'metric', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor={`cs-timeframe-${idx}`} className={LABEL_CLASS}>
                        Timeframe
                      </label>
                      <input
                        id={`cs-timeframe-${idx}`}
                        type="text"
                        maxLength={100}
                        value={study.timeframe}
                        onChange={(e) => updateCaseStudy(idx, 'timeframe', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom CTA */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Bottom Call-to-Action
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="home-cta-eyebrow" className={LABEL_CLASS}>
                CTA Eyebrow
              </label>
              <input
                id="home-cta-eyebrow"
                type="text"
                maxLength={80}
                value={draft.ctaEyebrow}
                onChange={(e) => updateField('ctaEyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="home-cta-heading" className={LABEL_CLASS}>
                CTA Heading
              </label>
              <input
                id="home-cta-heading"
                type="text"
                maxLength={160}
                value={draft.ctaHeading}
                onChange={(e) => updateField('ctaHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="home-cta-description" className={LABEL_CLASS}>
                CTA Description
              </label>
              <textarea
                id="home-cta-description"
                rows={2}
                maxLength={400}
                value={draft.ctaDescription}
                onChange={(e) => updateField('ctaDescription', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {dirty ? 'You have unsaved changes.' : 'All changes are synced.'}
          </p>
          <button
            type="submit"
            disabled={saving || restoring}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Saving...' : 'Save Home Page'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const AboutContentManager: React.FC = () => {
  const {
    aboutContent,
    aboutContentFromCloud,
    saveAboutContent,
    restoreDefaultAboutContent,
  } = useCatalog();

  const [draft, setDraft] = useState<AboutContent>(aboutContent);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!dirty) {
      setDraft(aboutContent);
    }
  }, [aboutContent, dirty]);

  const updateField = <K extends keyof AboutContent>(key: K, value: AboutContent[K]) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({...prev, [key]: value}));
  };

  const updateMilestone = <K extends keyof AboutMilestone>(
    index: number,
    key: K,
    value: AboutMilestone[K],
  ) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m, i) => (i === index ? {...m, [key]: value} : m)),
    }));
  };

  const addMilestone = () => {
    if (draft.milestones.length >= 8) return;
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      milestones: [...prev.milestones, {year: String(new Date().getFullYear()), title: '', detail: ''}],
    }));
  };

  const removeMilestone = (index: number) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== index),
    }));
  };

  const updatePrinciple = <K extends keyof LeadershipPrinciple>(
    index: number,
    key: K,
    value: LeadershipPrinciple[K],
  ) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      principles: prev.principles.map((p, i) => (i === index ? {...p, [key]: value} : p)),
    }));
  };

  const addPrinciple = () => {
    if (draft.principles.length >= 6) return;
    setDirty(true);
    setNotice('');
    const nextNum = String(draft.principles.length + 1).padStart(2, '0');
    setDraft((prev) => ({
      ...prev,
      principles: [...prev.principles, {number: nextNum, title: '', description: ''}],
    }));
  };

  const removePrinciple = (index: number) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({
      ...prev,
      principles: prev.principles.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || restoring) return;
    setError('');
    setNotice('');

    const requiredTextFields: [keyof AboutContent, string][] = [
      ['eyebrow', 'Intro Eyebrow'],
      ['headline', 'Intro Headline'],
      ['description', 'Intro Description'],
      ['imageAlt', 'Studio Image Alt Text'],
      ['timelineEyebrow', 'Timeline Eyebrow'],
      ['timelineHeading', 'Timeline Heading'],
      ['principlesEyebrow', 'Principles Eyebrow'],
      ['principlesHeading', 'Principles Heading'],
      ['ctaHeading', 'CTA Heading'],
      ['ctaDescription', 'CTA Description'],
      ['ctaButtonLabel', 'CTA Button Label'],
    ];

    for (const [key, label] of requiredTextFields) {
      const val = draft[key];
      if (typeof val !== 'string' || !val.trim()) {
        setError(`Please fill in ${label}.`);
        return;
      }
    }

    for (let i = 0; i < draft.milestones.length; i += 1) {
      const m = draft.milestones[i];
      if (!m.year.trim() || !m.title.trim()) {
        setError(`Milestone ${i + 1} requires both a Year and Title.`);
        return;
      }
    }

    for (let i = 0; i < draft.principles.length; i += 1) {
      const p = draft.principles[i];
      if (!p.title.trim()) {
        setError(`Principle ${i + 1} requires a Title.`);
        return;
      }
    }

    setSaving(true);
    try {
      await saveAboutContent(draft);
      setDirty(false);
      setNotice('About page content saved and live on the website.');
    } catch (err) {
      setError(formatSaveError(err, 'Could not save About page content.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    if (saving || restoring) return;
    setError('');
    setNotice('');
    setRestoring(true);
    try {
      await restoreDefaultAboutContent();
      setDirty(false);
      setConfirmRestore(false);
      setNotice('Default About page content restored.');
    } catch (err) {
      setError(formatSaveError(err, 'Could not restore default About page content.'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 md:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            About Page Editor · {aboutContentFromCloud ? 'Synced with Cloud' : 'Using Defaults'}
          </p>
          <h2 className="font-display mt-1 text-xl font-bold text-zinc-950 dark:text-zinc-50">
            About Page Copy, Timeline &amp; Principles
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Edit the company overview, interactive milestone timeline, operating principles, and
            bottom call-to-action.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmRestore ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 dark:border-amber-800 dark:bg-amber-950/40">
              <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
                Reset About page?
              </span>
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleRestore()}
                className="rounded bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {restoring ? 'Resetting...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </p>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-8">
        {/* Intro */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Introduction
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="about-eyebrow" className={LABEL_CLASS}>
                Eyebrow
              </label>
              <input
                id="about-eyebrow"
                type="text"
                maxLength={120}
                value={draft.eyebrow}
                onChange={(e) => updateField('eyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="about-image-alt" className={LABEL_CLASS}>
                Studio Image Alt Text
              </label>
              <input
                id="about-image-alt"
                type="text"
                maxLength={200}
                value={draft.imageAlt}
                onChange={(e) => updateField('imageAlt', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="about-headline" className={LABEL_CLASS}>
                Headline
              </label>
              <input
                id="about-headline"
                type="text"
                maxLength={200}
                value={draft.headline}
                onChange={(e) => updateField('headline', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="about-description" className={LABEL_CLASS}>
                Description
              </label>
              <textarea
                id="about-description"
                rows={4}
                maxLength={800}
                value={draft.description}
                onChange={(e) => updateField('description', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        {/* Timeline Milestones */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Company Timeline ({draft.milestones.length}/8)
            </h3>
            <button
              type="button"
              disabled={draft.milestones.length >= 8}
              onClick={addMilestone}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Milestone</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="about-timeline-eyebrow" className={LABEL_CLASS}>
                Timeline Eyebrow
              </label>
              <input
                id="about-timeline-eyebrow"
                type="text"
                maxLength={80}
                value={draft.timelineEyebrow}
                onChange={(e) => updateField('timelineEyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="about-timeline-heading" className={LABEL_CLASS}>
                Timeline Heading
              </label>
              <input
                id="about-timeline-heading"
                type="text"
                maxLength={160}
                value={draft.timelineHeading}
                onChange={(e) => updateField('timelineHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>

          {draft.milestones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-400">
              No milestones added. The timeline section will stay hidden until you add one.
            </div>
          ) : (
            <div className="space-y-3">
              {draft.milestones.map((m, idx) => (
                <div
                  key={`milestone-${idx}`}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Milestone #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMilestone(idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div>
                      <label htmlFor={`ms-year-${idx}`} className={LABEL_CLASS}>
                        Year
                      </label>
                      <input
                        id={`ms-year-${idx}`}
                        type="text"
                        maxLength={20}
                        value={m.year}
                        onChange={(e) => updateMilestone(idx, 'year', e.target.value)}
                        className={INPUT_CLASS}
                        required
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label htmlFor={`ms-title-${idx}`} className={LABEL_CLASS}>
                        Title
                      </label>
                      <input
                        id={`ms-title-${idx}`}
                        type="text"
                        maxLength={140}
                        value={m.title}
                        onChange={(e) => updateMilestone(idx, 'title', e.target.value)}
                        className={INPUT_CLASS}
                        required
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label htmlFor={`ms-detail-${idx}`} className={LABEL_CLASS}>
                        Details
                      </label>
                      <textarea
                        id={`ms-detail-${idx}`}
                        rows={2}
                        maxLength={500}
                        value={m.detail}
                        onChange={(e) => updateMilestone(idx, 'detail', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Operating Principles */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Operating Principles ({draft.principles.length}/6)
            </h3>
            <button
              type="button"
              disabled={draft.principles.length >= 6}
              onClick={addPrinciple}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Principle</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="about-principles-eyebrow" className={LABEL_CLASS}>
                Principles Eyebrow
              </label>
              <input
                id="about-principles-eyebrow"
                type="text"
                maxLength={80}
                value={draft.principlesEyebrow}
                onChange={(e) => updateField('principlesEyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="about-principles-heading" className={LABEL_CLASS}>
                Principles Heading
              </label>
              <input
                id="about-principles-heading"
                type="text"
                maxLength={160}
                value={draft.principlesHeading}
                onChange={(e) => updateField('principlesHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>

          {draft.principles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-400">
              No principles added. The operating principles grid will stay hidden until you add one.
            </div>
          ) : (
            <div className="space-y-3">
              {draft.principles.map((p, idx) => (
                <div
                  key={`principle-${idx}`}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Principle #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePrinciple(idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div>
                      <label htmlFor={`pr-num-${idx}`} className={LABEL_CLASS}>
                        Number
                      </label>
                      <input
                        id={`pr-num-${idx}`}
                        type="text"
                        maxLength={10}
                        value={p.number}
                        onChange={(e) => updatePrinciple(idx, 'number', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label htmlFor={`pr-title-${idx}`} className={LABEL_CLASS}>
                        Title
                      </label>
                      <input
                        id={`pr-title-${idx}`}
                        type="text"
                        maxLength={120}
                        value={p.title}
                        onChange={(e) => updatePrinciple(idx, 'title', e.target.value)}
                        className={INPUT_CLASS}
                        required
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label htmlFor={`pr-desc-${idx}`} className={LABEL_CLASS}>
                        Description
                      </label>
                      <textarea
                        id={`pr-desc-${idx}`}
                        rows={2}
                        maxLength={500}
                        value={p.description}
                        onChange={(e) => updatePrinciple(idx, 'description', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom CTA */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Bottom Call-to-Action
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="about-cta-heading" className={LABEL_CLASS}>
                CTA Heading
              </label>
              <input
                id="about-cta-heading"
                type="text"
                maxLength={160}
                value={draft.ctaHeading}
                onChange={(e) => updateField('ctaHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="about-cta-button" className={LABEL_CLASS}>
                CTA Button Label
              </label>
              <input
                id="about-cta-button"
                type="text"
                maxLength={60}
                value={draft.ctaButtonLabel}
                onChange={(e) => updateField('ctaButtonLabel', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="about-cta-description" className={LABEL_CLASS}>
                CTA Description
              </label>
              <textarea
                id="about-cta-description"
                rows={2}
                maxLength={400}
                value={draft.ctaDescription}
                onChange={(e) => updateField('ctaDescription', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {dirty ? 'You have unsaved changes.' : 'All changes are synced.'}
          </p>
          <button
            type="submit"
            disabled={saving || restoring}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Saving...' : 'Save About Page'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

const CONTACT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ContactContentManager: React.FC = () => {
  const {
    contactContent,
    contactContentFromCloud,
    saveContactContent,
    restoreDefaultContactContent,
  } = useCatalog();

  const [draft, setDraft] = useState<ContactContent>(contactContent);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!dirty) {
      setDraft(contactContent);
    }
  }, [contactContent, dirty]);

  const updateField = <K extends keyof ContactContent>(key: K, value: ContactContent[K]) => {
    setDirty(true);
    setNotice('');
    setDraft((prev) => ({...prev, [key]: value}));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || restoring) return;
    setError('');
    setNotice('');

    const requiredFields: Array<[keyof ContactContent, string, number]> = [
      ['eyebrow', 'Eyebrow', 120],
      ['headline', 'Headline', 200],
      ['description', 'Description', 600],
      ['emailLabel', 'Email Label', 80],
      ['email', 'Contact Email', 160],
      ['hoursLabel', 'Hours Label', 120],
      ['phone', 'Phone Number', 40],
      ['deliveryLabel', 'Delivery Label', 80],
      ['deliveryLine1', 'Delivery Line 1', 120],
      ['deliveryLine2', 'Delivery Line 2', 120],
      ['formHeading', 'Form Heading', 120],
      ['formSubtitle', 'Form Subtitle', 160],
      ['submitLabel', 'Submit Button Label', 80],
    ];

    for (const [key, label, maxLen] of requiredFields) {
      const value = (draft[key] ?? '').trim();
      if (!value) {
        setError(`Please fill in ${label}.`);
        return;
      }
      if (value.length > maxLen) {
        setError(`${label} must be ${maxLen} characters or fewer.`);
        return;
      }
    }

    const trimmedEmail = draft.email.trim();
    if (trimmedEmail.length < 5 || !CONTACT_EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid primary contact email address.');
      return;
    }

    const trimmedSecondaryEmail = (draft.secondaryEmail ?? '').trim();
    if (
      trimmedSecondaryEmail &&
      (trimmedSecondaryEmail.length < 5 ||
        trimmedSecondaryEmail.length > 160 ||
        !CONTACT_EMAIL_REGEX.test(trimmedSecondaryEmail))
    ) {
      setError('Please enter a valid Contact Email 2 address, or leave it blank.');
      return;
    }

    const trimmedSecondaryPhone = (draft.secondaryPhone ?? '').trim();
    if (trimmedSecondaryPhone.length > 40) {
      setError('Phone Number 2 must be 40 characters or fewer.');
      return;
    }

    const trimmedTertiaryPhone = (draft.tertiaryPhone ?? '').trim();
    if (trimmedTertiaryPhone.length > 40) {
      setError('Phone Number 3 must be 40 characters or fewer.');
      return;
    }

    setSaving(true);
    try {
      await saveContactContent(draft);
      setDirty(false);
      setNotice('Contact Us content saved and synced live to the Contact page and footer.');
    } catch (err) {
      setError(formatSaveError(err, 'Could not save Contact Us content.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    if (saving || restoring) return;
    setError('');
    setNotice('');
    setRestoring(true);
    try {
      await restoreDefaultContactContent();
      setDirty(false);
      setConfirmRestore(false);
      setNotice('Default Contact Us content restored.');
    } catch (err) {
      setError(formatSaveError(err, 'Could not restore default Contact Us content.'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 md:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Contact Us Editor · {contactContentFromCloud ? 'Synced with Cloud' : 'Using Defaults'}
          </p>
          <h2 className="font-display mt-1 text-xl font-bold text-zinc-950 dark:text-zinc-50">
            Contact Details, Header &amp; Form Copy
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Update the Contact Us page copy, direct contact channels, and inquiry form labels.
            Email, phone, hours, and primary delivery line also sync live to the website footer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmRestore ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 dark:border-amber-800 dark:bg-amber-950/40">
              <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
                Reset Contact Us?
              </span>
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleRestore()}
                className="rounded bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {restoring ? 'Resetting...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="rounded px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-8">
        {/* Page Header */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Page Header
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="contact-eyebrow" className={LABEL_CLASS}>
                Eyebrow
              </label>
              <input
                id="contact-eyebrow"
                type="text"
                maxLength={120}
                value={draft.eyebrow}
                onChange={(e) => updateField('eyebrow', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="contact-headline" className={LABEL_CLASS}>
                Headline
              </label>
              <input
                id="contact-headline"
                type="text"
                maxLength={200}
                value={draft.headline}
                onChange={(e) => updateField('headline', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="contact-description" className={LABEL_CLASS}>
                Description
              </label>
              <textarea
                id="contact-description"
                rows={3}
                maxLength={600}
                value={draft.description}
                onChange={(e) => updateField('description', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        {/* Direct Contact Details */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Direct Contact Details
            </h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Contact Email, Phone Number, Hours Label, and Delivery Line 1 are also shown in the
              site footer.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="contact-email-label" className={LABEL_CLASS}>
                Email Section Label
              </label>
              <input
                id="contact-email-label"
                type="text"
                maxLength={80}
                value={draft.emailLabel}
                onChange={(e) => updateField('emailLabel', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="contact-email" className={LABEL_CLASS}>
                Contact Email 1 (Primary)
              </label>
              <input
                id="contact-email"
                type="email"
                maxLength={160}
                value={draft.email}
                onChange={(e) => updateField('email', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="contact-email-2" className={LABEL_CLASS}>
                Contact Email 2 (Optional)
              </label>
              <input
                id="contact-email-2"
                type="email"
                maxLength={160}
                value={draft.secondaryEmail ?? ''}
                onChange={(e) => updateField('secondaryEmail', e.target.value)}
                placeholder="support@company.com (leave blank to hide)"
                className={INPUT_CLASS}
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="contact-hours-label" className={LABEL_CLASS}>
                Hours Label
              </label>
              <input
                id="contact-hours-label"
                type="text"
                maxLength={120}
                value={draft.hoursLabel}
                onChange={(e) => updateField('hoursLabel', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-3">
              <div>
                <label htmlFor="contact-phone" className={LABEL_CLASS}>
                  Phone Number 1 (Primary)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  maxLength={40}
                  value={draft.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className={INPUT_CLASS}
                  required
                />
              </div>
              <div>
                <label htmlFor="contact-phone-2" className={LABEL_CLASS}>
                  Phone Number 2 (Optional)
                </label>
                <input
                  id="contact-phone-2"
                  type="tel"
                  maxLength={40}
                  value={draft.secondaryPhone ?? ''}
                  onChange={(e) => updateField('secondaryPhone', e.target.value)}
                  placeholder="+91 98765 43210 (leave blank to hide)"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="contact-phone-3" className={LABEL_CLASS}>
                  Phone Number 3 (Optional)
                </label>
                <input
                  id="contact-phone-3"
                  type="tel"
                  maxLength={40}
                  value={draft.tertiaryPhone ?? ''}
                  onChange={(e) => updateField('tertiaryPhone', e.target.value)}
                  placeholder="+91 98765 43211 (leave blank to hide)"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label htmlFor="contact-delivery-label" className={LABEL_CLASS}>
                Delivery Section Label
              </label>
              <input
                id="contact-delivery-label"
                type="text"
                maxLength={80}
                value={draft.deliveryLabel}
                onChange={(e) => updateField('deliveryLabel', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="contact-delivery-line1" className={LABEL_CLASS}>
                Delivery Line 1
              </label>
              <input
                id="contact-delivery-line1"
                type="text"
                maxLength={120}
                value={draft.deliveryLine1}
                onChange={(e) => updateField('deliveryLine1', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="contact-delivery-line2" className={LABEL_CLASS}>
                Delivery Line 2
              </label>
              <input
                id="contact-delivery-line2"
                type="text"
                maxLength={120}
                value={draft.deliveryLine2}
                onChange={(e) => updateField('deliveryLine2', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        {/* Inquiry Form Copy */}
        <div className="space-y-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Inquiry Form Copy
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="contact-form-heading" className={LABEL_CLASS}>
                Form Heading
              </label>
              <input
                id="contact-form-heading"
                type="text"
                maxLength={120}
                value={draft.formHeading}
                onChange={(e) => updateField('formHeading', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="contact-submit-label" className={LABEL_CLASS}>
                Submit Button Label
              </label>
              <input
                id="contact-submit-label"
                type="text"
                maxLength={80}
                value={draft.submitLabel}
                onChange={(e) => updateField('submitLabel', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="contact-form-subtitle" className={LABEL_CLASS}>
                Form Subtitle
              </label>
              <input
                id="contact-form-subtitle"
                type="text"
                maxLength={160}
                value={draft.formSubtitle}
                onChange={(e) => updateField('formSubtitle', e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {dirty ? 'You have unsaved changes.' : 'All changes are synced.'}
          </p>
          <button
            type="submit"
            disabled={saving || restoring}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Saving...' : 'Save Contact Us'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
