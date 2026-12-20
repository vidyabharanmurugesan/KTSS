import React, {useEffect, useState} from 'react';
import {CheckCircle2, Mail, MapPin, Phone, Send} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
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

const BUDGET_RANGES = ['Under $15k', '$15k – $40k', '$40k – $100k', '$100k+'];

export const ContactPage: React.FC<ContactPageProps> = ({initialTopic}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(initialTopic || TOPIC_OPTIONS[0]);
  const [budget, setBudget] = useState(BUDGET_RANGES[1]);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState<ContactSubmission | null>(null);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid work or personal email.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setErrorMsg('Please share a brief overview of your project (at least 10 characters).');
      return;
    }

    const submission: ContactSubmission = {
      id: `INQ-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      company: company.trim() || 'Independent',
      email: email.trim(),
      topic,
      budget,
      message: message.trim(),
      submittedAt: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setHistory((prev) => [submission, ...prev].slice(0, 5));
    setConfirmed(submission);
    setName('');
    setCompany('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="space-y-16 pb-24">
      <section className="mx-auto max-w-6xl px-6 pt-12 md:pt-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Direct Channels & Details */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Contact · KAINO TECH SOFTWARE SOLUTION
            </p>
            <h1
              className="font-display mt-3 font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
              style={{fontSize: 'clamp(2.1rem, 3.6vw, 3.2rem)', lineHeight: 1.1}}
            >
              Start a technical conversation with our team.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Tell us about the system you want to build or request a tailored product
              walkthrough. Every inquiry is routed directly to an engineering lead—no sales
              scripts.
            </p>

            <div className="mt-10 space-y-6 border-t border-zinc-200 pt-8 dark:border-zinc-800">
              <div className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Direct Engineering &amp; Product Desk
                  </p>
                  <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                    hello@kainotech.com · products@kainotech.com
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Consultation Hours (Mon–Fri, 09:00–18:30)
                  </p>
                  <p className="font-mono-num mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                    +1 (800) 555-0148
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Delivery Model
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Global Software Delivery Studio
                    <br />
                    Remote Collaboration &amp; Enterprise On-Site
                  </p>
                </div>
              </div>
            </div>

            {history.length > 0 && (
              <div className="mt-10 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Recent Inquiries Sent ({history.length})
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
                          Inquiry Received · Reference {confirmed.id}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
                          Thank you, {confirmed.name}. Our engineering team has received your
                          inquiry regarding <strong>{confirmed.topic}</strong> ({confirmed.budget})
                          and will reply to <strong>{confirmed.email}</strong> within one business
                          day.
                        </p>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{scale: 0.97}}
                      onClick={() => setConfirmed(null)}
                      className="mt-6 rounded-lg bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      Send Another Inquiry
                    </motion.button>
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
                        Project &amp; Product Inquiry Form
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Average response time: under 1 business day.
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
                          placeholder="Priya Nair"
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950"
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
                          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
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
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="priya@company.com"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      />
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
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      >
                        {!TOPIC_OPTIONS.includes(topic) && (
                          <option value={topic}>{topic}</option>
                        )}
                        {TOPIC_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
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
                      className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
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
                    whileTap={{scale: 0.98}}
                    className="vfx-btn-sheen inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Inquiry to KAINO TECH</span>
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
