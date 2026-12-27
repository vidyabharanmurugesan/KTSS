import React, {useEffect, useState} from 'react';
import {doc, serverTimestamp, setDoc} from 'firebase/firestore';
import {CheckCircle2, Loader2, Mail, MapPin, Phone, Send} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCatalog} from '../context/CatalogContext';
import {toTelHref} from '../data/companyData';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {ContactSubmission} from '../types';

interface ContactPageProps {
  initialTopic?: string;
}

const CONTACT_STORAGE_KEY = 'kaino-contact-submissions-v1';

const TOPIC_OPTIONS = [
  'Discovery & Technical Scoping',
  'Web Application',
  'Website',
  'Android Mobile Application',
  'AI Models',
  'AI Agents',
  'Developed Product Evaluation',
];

const BUDGET_RANGES = ['Under ₹5L', '₹5L – ₹15L', '₹15L – ₹40L', '₹40L+'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+0-9()\s-]+$/;

function createReferenceCode(prefix: string): string {
  const timePart = Date.now().toString(36).toUpperCase().slice(-5);
  const randPart = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${timePart}${randPart}`;
}

export const ContactPage: React.FC<ContactPageProps> = ({initialTopic}) => {
  const {contactContent} = useCatalog();
  const contactEmail = contactContent.email;
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState(initialTopic || TOPIC_OPTIONS[0]);
  const [budget, setBudget] = useState(BUDGET_RANGES[1]);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ContactSubmission | null>(null);
  const [emailStatus, setEmailStatus] = useState<
    'sent' | 'not_configured' | 'auth_failed' | 'failed' | null
  >(null);
  const [autoReplySent, setAutoReplySent] = useState(false);

  const [history, setHistory] = useState<ContactSubmission[]>(() => {
    try {
      const raw = localStorage.getItem(CONTACT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ContactSubmission[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    try {
      localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedCompany = company.trim() || 'Independent';
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    const trimmedTopic = (topic.trim() || TOPIC_OPTIONS[0]).slice(0, 120);
    const trimmedMessage = message.trim();

    if (!trimmedName || trimmedName.length > 120) {
      setErrorMsg('Please enter your name (under 120 characters).');
      return;
    }
    if (trimmedCompany.length > 120) {
      setErrorMsg('Company name must be under 120 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail) || trimmedEmail.length > 160) {
      setErrorMsg('Please enter a valid work or personal email.');
      return;
    }
    if (!trimmedPhone) {
      setErrorMsg('Please enter your contact number.');
      return;
    }
    if (
      !PHONE_REGEX.test(trimmedPhone) ||
      trimmedPhone.length > 40 ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15
    ) {
      setErrorMsg('Please enter a valid contact number (7 to 15 digits).');
      return;
    }
    if (!BUDGET_RANGES.includes(budget)) {
      setErrorMsg('Please select a valid budget range.');
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorMsg('Please share a brief overview of your project (at least 10 characters).');
      return;
    }
    if (trimmedMessage.length > 3000) {
      setErrorMsg('Project details must be under 3,000 characters.');
      return;
    }

    const referenceCode = createReferenceCode('INQ');
    const docId = referenceCode.toLowerCase();

    setIsSubmitting(true);
    try {
      try {
        await setDoc(doc(db, 'contactInquiries', docId), {
          referenceCode,
          name: trimmedName,
          company: trimmedCompany,
          email: trimmedEmail,
          phone: trimmedPhone,
          topic: trimmedTopic,
          budget,
          message: trimmedMessage,
          status: 'new',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `contactInquiries/${docId}`);
      }

      const submission: ContactSubmission = {
        id: referenceCode,
        name: trimmedName,
        company: trimmedCompany,
        email: trimmedEmail,
        phone: trimmedPhone,
        topic: trimmedTopic,
        budget,
        message: trimmedMessage,
        submittedAt: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      let nextEmailStatus: 'sent' | 'not_configured' | 'auth_failed' | 'failed' = 'failed';
      let nextAutoReplySent = false;
      try {
        const notifyRes = await fetch('/api/notify', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            type: 'contact',
            referenceCode,
            name: trimmedName,
            company: trimmedCompany,
            email: trimmedEmail,
            phone: trimmedPhone,
            topic: trimmedTopic,
            budget,
            message: trimmedMessage,
          }),
        });
        const notifyData = (await notifyRes.json().catch(() => null)) as {
          sent?: boolean;
          autoReplySent?: boolean;
          reason?: string;
        } | null;
        if (notifyRes.ok && notifyData?.sent) {
          nextEmailStatus = 'sent';
          nextAutoReplySent = Boolean(notifyData?.autoReplySent);
        } else if (notifyData?.reason === 'not_configured') {
          nextEmailStatus = 'not_configured';
        } else if (notifyData?.reason === 'auth_failed') {
          nextEmailStatus = 'auth_failed';
        }
      } catch {
        nextEmailStatus = 'failed';
      }

      setHistory((prev) => [submission, ...prev].slice(0, 5));
      setEmailStatus(nextEmailStatus);
      setAutoReplySent(nextAutoReplySent);
      setConfirmed(submission);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      let detail = '';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as {error?: string};
          if (parsed?.error) detail = ` (${parsed.error})`;
        } catch {
          // Ignore non-JSON error message
        }
      }
      setErrorMsg(
        `We could not save your inquiry right now${detail}. Please try again or email ${contactEmail} directly.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const buildMailtoHref = (item: ContactSubmission) => {
    const subject = encodeURIComponent(`[${item.id}] ${item.topic} — ${item.company}`);
    const body = encodeURIComponent(
      `Reference: ${item.id}\nName: ${item.name}\nCompany: ${item.company}\nEmail: ${item.email}\nContact Number: ${item.phone}\nTopic: ${item.topic}\nBudget: ${item.budget}\n\nProject Details:\n${item.message}`,
    );
    return `mailto:${encodeURIComponent(contactEmail)}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="space-y-16 pb-24">
      <section className="mx-auto max-w-6xl px-6 pt-12 md:pt-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Direct Channels & Details */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {contactContent.eyebrow}
            </p>
            <h1
              className="font-display mt-3 font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
              style={{fontSize: 'clamp(2.1rem, 3.6vw, 3.2rem)', lineHeight: 1.1}}
            >
              {contactContent.headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              {contactContent.description}
            </p>

            <div className="mt-10 space-y-6 border-t border-zinc-200 pt-8 dark:border-zinc-800">
              <div className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {contactContent.emailLabel}
                  </p>
                  <a
                    href={`mailto:${contactEmail}`}
                    className="mt-0.5 block text-sm text-zinc-600 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
                  >
                    {contactEmail}
                  </a>
                  {contactContent.secondaryEmail?.trim() && (
                    <a
                      href={`mailto:${contactContent.secondaryEmail.trim()}`}
                      className="mt-0.5 block text-sm text-zinc-600 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
                    >
                      {contactContent.secondaryEmail.trim()}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {contactContent.hoursLabel}
                  </p>
                  <a
                    href={toTelHref(contactContent.phone)}
                    className="font-mono-num mt-0.5 block text-sm text-zinc-600 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
                  >
                    {contactContent.phone}
                  </a>
                  {contactContent.secondaryPhone?.trim() && (
                    <a
                      href={toTelHref(contactContent.secondaryPhone.trim())}
                      className="font-mono-num mt-0.5 block text-sm text-zinc-600 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
                    >
                      {contactContent.secondaryPhone.trim()}
                    </a>
                  )}
                  {contactContent.tertiaryPhone?.trim() && (
                    <a
                      href={toTelHref(contactContent.tertiaryPhone.trim())}
                      className="font-mono-num mt-0.5 block text-sm text-zinc-600 hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
                    >
                      {contactContent.tertiaryPhone.trim()}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {contactContent.deliveryLabel}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {contactContent.deliveryLine1}
                    <br />
                    {contactContent.deliveryLine2}
                  </p>
                </div>
              </div>
            </div>

            {history.length > 0 && (
              <div className="mt-10 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Your Recent Inquiries ({history.length})
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Confirmation references saved in this browser.
                </p>
                <ul className="mt-3 space-y-2.5">
                  {history.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400"
                    >
                      <span className="truncate">
                        <strong className="font-mono-num text-zinc-900 dark:text-zinc-200">
                          {item.id}
                        </strong>{' '}
                        · {item.topic}
                      </span>
                      <span className="font-mono-num shrink-0">{item.submittedAt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Modern Interactive Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-zinc-200 bg-white p-7 md:p-9 dark:border-zinc-800 dark:bg-zinc-900">
              <AnimatePresence mode="wait">
                {confirmed ? (
                  <motion.div
                    key="contact-confirmed"
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -6}}
                    transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                    className="py-8"
                  >
                    <div className="flex items-start gap-3.5 rounded-xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <div>
                        <h2 className="font-display text-lg font-semibold text-emerald-950 dark:text-emerald-100">
                          Your Response Has Been Received · {confirmed.id}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
                          Thank you, {confirmed.name}. Your inquiry regarding{' '}
                          <strong>{confirmed.topic}</strong> ({confirmed.budget}) has been received.
                          We will contact you soon through email at{' '}
                          <strong>{confirmed.email}</strong> (typically within one business day).
                        </p>
                        {autoReplySent ? (
                          <p className="mt-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                            A confirmation receipt has also been sent automatically to{' '}
                            <strong>{confirmed.email}</strong>.
                          </p>
                        ) : emailStatus === 'sent' ? (
                          <p className="mt-2 text-xs text-emerald-800/90 dark:text-emerald-300/90">
                            Our team at <strong>{contactEmail}</strong> has been notified.
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <motion.button
                        type="button"
                        whileTap={{scale: 0.97}}
                        onClick={() => {
                          setConfirmed(null);
                          setEmailStatus(null);
                          setAutoReplySent(false);
                        }}
                        className="rounded-lg bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 whitespace-nowrap shrink-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                      >
                        Send Another Inquiry
                      </motion.button>
                      <a
                        href={buildMailtoHref(confirmed)}
                        className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Send Copy via Email App</span>
                      </a>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="contact-form"
                    initial={{opacity: 0}}
                    animate={{opacity: 1}}
                    exit={{opacity: 0}}
                    transition={{duration: 0.18}}
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    <div>
                      <h2 className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                        {contactContent.formHeading}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {contactContent.formSubtitle}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Your Name *
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your Good Name"
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-company"
                          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Company / Organization
                        </label>
                        <input
                          id="contact-company"
                          type="text"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder="Acme Systems Ltd."
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
                        />
                      </div>
                    </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Work Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Contact Number *
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-topic"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Inquiry Topic
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
                    >
                      {!TOPIC_OPTIONS.includes(topic) && (
                        <option value={topic} className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
                          {topic}
                        </option>
                      )}
                      {TOPIC_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Estimated Budget Range
                    </span>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {BUDGET_RANGES.map((range) => (
                        <button
                          key={range}
                          type="button"
                          onClick={() => setBudget(range)}
                          className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            budget === range
                              ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                          }`}
                        >
                          {range}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Project Goals &amp; Timeline *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your web application, Android app, AI model/agent goals, and target launch timeline..."
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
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

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileTap={{scale: 0.98}}
                    className="vfx-btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Sending Inquiry...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>{contactContent.submitLabel}</span>
                      </>
                    )}
                  </motion.button>
                </motion.form>
              )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
