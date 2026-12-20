import React, {useEffect, useMemo, useState} from 'react';
import {CalendarCheck, CheckCircle2, Trash2, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {JOB_OPENINGS} from '../data/companyData';
import {AppointmentApplication} from '../types';

const STORAGE_KEY = 'kaino-career-appointments-v1';

const TIME_SLOTS = ['10:00 AM', '11:30 AM', '02:30 PM', '04:30 PM'];

type DepartmentFilter = 'All' | 'Engineering' | 'Mobile' | 'AI & Data' | 'Product';

function getDefaultAppointmentDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  if (date.getDay() === 0) date.setDate(date.getDate() + 1);
  if (date.getDay() === 6) date.setDate(date.getDate() + 2);
  return date.toISOString().split('T')[0];
}

export const CareersPage: React.FC = () => {
  const [deptFilter, setDeptFilter] = useState<DepartmentFilter>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [roleId, setRoleId] = useState<string>(JOB_OPENINGS[0].id);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [appointmentDate, setAppointmentDate] = useState<string>(getDefaultAppointmentDate);
  const [appointmentSlot, setAppointmentSlot] = useState(TIME_SLOTS[0]);
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [justSubmitted, setJustSubmitted] = useState<AppointmentApplication | null>(null);

  const [applications, setApplications] = useState<AppointmentApplication[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AppointmentApplication[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch {
      // Ignore storage quota errors
    }
  }, [applications]);

  const filteredJobs = useMemo(() => {
    if (deptFilter === 'All') return JOB_OPENINGS;
    return JOB_OPENINGS.filter((job) => job.department === deptFilter);
  }, [deptFilter]);

  const openApplicationModal = (targetRoleId?: string) => {
    setRoleId(targetRoleId || 'general-appointment');
    setErrorMsg('');
    setJustSubmitted(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (!appointmentDate) {
      setErrorMsg('Please choose a preferred appointment date.');
      return;
    }

    const matchedJob = JOB_OPENINGS.find((j) => j.id === roleId);
    const entry: AppointmentApplication = {
      id: `APP-${Date.now().toString().slice(-5)}`,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      roleId,
      roleTitle: matchedJob ? matchedJob.title : 'General Talent Appointment',
      appointmentDate,
      appointmentSlot,
      portfolioUrl: portfolioUrl.trim(),
      note: note.trim(),
      submittedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    setApplications((prev) => [entry, ...prev]);
    setJustSubmitted(entry);
    setFullName('');
    setEmail('');
    setPhone('');
    setPortfolioUrl('');
    setNote('');
  };

  const removeApplication = (id: string) => {
    setApplications((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-16 pb-24">
      {/* Careers Hero */}
      <section className="border-b border-zinc-200 bg-white py-14 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Careers · KAINO TECH SOFTWARE SOLUTION
            </p>
            <h1
              className="font-display mt-3 font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
              style={{fontSize: 'clamp(2.1rem, 3.6vw, 3.25rem)', lineHeight: 1.1}}
            >
              Join an engineering team where your work ships cleanly.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Apply directly to an open role or book a talent interview appointment with our
              hiring leads. Every submission receives a direct human review.
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{y: -1}}
            whileTap={{scale: 0.97}}
            onClick={() => openApplicationModal('general-appointment')}
            className="vfx-btn-sheen inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Send Appointment / Apply</span>
          </motion.button>
        </div>
      </section>

      {/* Open Roles Section */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            Open Positions ({filteredJobs.length})
          </h2>

          <div
            className="flex flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
            role="tablist"
            aria-label="Filter openings by department"
          >
            {(['All', 'Engineering', 'Mobile', 'AI & Data', 'Product'] as DepartmentFilter[]).map(
              (dept) => {
                const active = deptFilter === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDeptFilter(dept)}
                    className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-zinc-950 dark:text-white'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="careers-dept-pill"
                        transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-zinc-800"
                      />
                    )}
                    <span className="relative z-10">{dept}</span>
                  </button>
                );
              },
            )}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredJobs.map((job, idx) => (
            <motion.article
              key={job.id}
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.3, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1]}}
              whileHover={{y: -3}}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {job.department} · {job.location} · {job.type} · {job.experience}
                </p>
                <h3 className="font-display mt-2.5 text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                  {job.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {job.summary}
                </p>

                <ul className="mt-5 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  {job.requirements.map((req) => (
                    <li
                      key={req}
                      className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300"
                    >
                      • {req}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                <motion.button
                  type="button"
                  whileTap={{scale: 0.97}}
                  onClick={() => openApplicationModal(job.id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <CalendarCheck className="h-3.5 w-3.5" />
                  <span>Send Appointment / Apply for Role</span>
                </motion.button>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Submitted Appointments Tracker */}
      {applications.length > 0 && (
        <section className="mx-auto max-w-6xl px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-7 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Your Submitted Appointments &amp; Applications ({applications.length})
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Saved locally in your browser for quick reference.
            </p>

            <div className="mt-5 divide-y divide-zinc-200 dark:divide-zinc-800">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                      {app.roleTitle}
                    </p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      <span className="font-mono-num">{app.id}</span> · {app.fullName} ·{' '}
                      Appointment: <span className="font-mono-num">{app.appointmentDate}</span>{' '}
                      at {app.appointmentSlot}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Appointment Requested
                    </span>
                    <button
                      type="button"
                      onClick={() => removeApplication(app.id)}
                      aria-label={`Remove application ${app.id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Interactive Send Appointment / Applying Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="career-modal-title"
          >
            <motion.div
              initial={{opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 8, scale: 0.98}}
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 md:p-8 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
                <div>
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                    KAINO TECH SOFTWARE SOLUTION · Talent Desk
                  </p>
                  <h2
                    id="career-modal-title"
                    className="font-display mt-1 text-xl font-bold text-zinc-950 dark:text-zinc-50"
                  >
                    Send Appointment &amp; Job Application
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close application form"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {justSubmitted ? (
                <div className="py-6">
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                        Appointment Request Sent ({justSubmitted.id})
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                        Thank you, {justSubmitted.fullName}. Your application for{' '}
                        <strong>{justSubmitted.roleTitle}</strong> and preferred interview
                        appointment on{' '}
                        <span className="font-mono-num">{justSubmitted.appointmentDate}</span>{' '}
                        at {justSubmitted.appointmentSlot} has been logged.
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setJustSubmitted(null)}
                      className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      Submit Another
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="career-role"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Position or Appointment Type
                    </label>
                    <select
                      id="career-role"
                      value={roleId}
                      onChange={(e) => setRoleId(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    >
                      {JOB_OPENINGS.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title} ({j.department})
                        </option>
                      ))}
                      <option value="general-appointment">
                        General Talent Appointment / Open Application
                      </option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="career-name"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Full Name *
                      </label>
                      <input
                        id="career-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="career-email"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Email Address *
                      </label>
                      <input
                        id="career-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="career-phone"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="career-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 555 019 2834"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="career-date"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Preferred Appointment Date *
                      </label>
                      <input
                        id="career-date"
                        type="date"
                        value={appointmentDate}
                        onChange={(e) => setAppointmentDate(e.target.value)}
                        className="font-mono-num mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Preferred Time Slot
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setAppointmentSlot(slot)}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            appointmentSlot === slot
                              ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="career-portfolio"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Resume / GitHub / Portfolio URL
                    </label>
                    <input
                      id="career-portfolio"
                      type="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="https://github.com/username"
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="career-note"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Brief Note on Experience
                    </label>
                    <textarea
                      id="career-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Share your background, key systems shipped, or availability..."
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>

                  {errorMsg && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-lg border border-zinc-300 px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      Confirm Appointment &amp; Apply
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
