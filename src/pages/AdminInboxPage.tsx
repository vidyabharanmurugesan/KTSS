import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  Briefcase,
  CalendarClock,
  ExternalLink,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  auth,
  COMPANY_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  isBootstrappedAdminEmail,
  OperationType,
} from '../firebase';
import {RequestStatus} from '../types';

interface StoredInquiry {
  id: string;
  referenceCode: string;
  name: string;
  company: string;
  email: string;
  topic: string;
  budget: string;
  message: string;
  status: RequestStatus;
  createdAt?: Timestamp | null;
}

interface StoredAppointment {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  phone: string;
  roleId: string;
  roleTitle: string;
  appointmentDate: string;
  appointmentSlot: string;
  portfolioUrl: string;
  note: string;
  status: RequestStatus;
  createdAt?: Timestamp | null;
}

type InboxTab = 'inquiries' | 'appointments';
type StatusFilter = 'all' | RequestStatus;

const STATUS_OPTIONS: RequestStatus[] = ['new', 'reviewed', 'replied', 'archived'];

const STATUS_STYLES: Record<RequestStatus, string> = {
  new: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-300',
  reviewed:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-300',
  replied:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300',
  archived:
    'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\/.+/.test(url.trim());
}

export const AdminInboxPage: React.FC = () => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<InboxTab>('inquiries');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [inquiries, setInquiries] = useState<StoredInquiry[]>([]);
  const [appointments, setAppointments] = useState<StoredAppointment[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      setDataError('');
      if (!nextUser) {
        setIsAdmin(false);
        setInquiries([]);
        setAppointments([]);
        setAuthReady(true);
        setCheckingRole(false);
        return;
      }

      if (nextUser.emailVerified && isBootstrappedAdminEmail(nextUser.email)) {
        setIsAdmin(true);
        setAuthReady(true);
        setCheckingRole(false);
        return;
      }

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAuthReady(true);
        setCheckingRole(false);
        return;
      }

      setCheckingRole(true);
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(snap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckingRole(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const loadInbox = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    setLoadingData(true);
    setDataError('');
    const errors: string[] = [];

    const inquiriesQuery = query(
      collection(db, 'contactInquiries'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const appointmentsQuery = query(
      collection(db, 'careerAppointments'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );

    const formatErr = (err: unknown, fallbackLabel: string) => {
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as {error?: string; path?: string | null};
          if (parsed?.error) {
            return `${parsed.path || fallbackLabel}: ${parsed.error}`;
          }
        } catch {
          if (err.message) return `${fallbackLabel}: ${err.message}`;
        }
      }
      return `Unable to load ${fallbackLabel}.`;
    };

    try {
      try {
        const inqSnap = await getDocs(inquiriesQuery);
        setInquiries(
          inqSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StoredInquiry, 'id'>),
          })),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'contactInquiries');
      }
    } catch (err) {
      errors.push(formatErr(err, 'contact inquiries'));
    }

    try {
      try {
        const appSnap = await getDocs(appointmentsQuery);
        setAppointments(
          appSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StoredAppointment, 'id'>),
          })),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'careerAppointments');
      }
    } catch (err) {
      errors.push(formatErr(err, 'career appointments'));
    }

    if (errors.length > 0) {
      setDataError(`Could not load inbox data — ${errors.join(' | ')}`);
    }
    setLoadingData(false);
  }, [authReady, isAdmin]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not yet authorized for Google sign-in in Firebase Auth settings.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Google sign-in is disabled in Firebase Auth. Please enable the Google provider in your console.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError(`Sign-in did not complete (${code || 'unknown error'}). Please try again.`);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleStatusChange = async (
    col: 'contactInquiries' | 'careerAppointments',
    docId: string,
    nextStatus: RequestStatus,
  ) => {
    setBusyId(docId);
    setDataError('');
    try {
      try {
        await updateDoc(doc(db, col, docId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${col}/${docId}`);
      }

      if (col === 'contactInquiries') {
        setInquiries((prev) =>
          prev.map((item) => (item.id === docId ? {...item, status: nextStatus} : item)),
        );
      } else {
        setAppointments((prev) =>
          prev.map((item) => (item.id === docId ? {...item, status: nextStatus} : item)),
        );
      }
    } catch {
      setDataError('Unable to update status. Please verify your connection and retry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (
    col: 'contactInquiries' | 'careerAppointments',
    docId: string,
  ) => {
    setBusyId(docId);
    setDataError('');
    try {
      try {
        await deleteDoc(doc(db, col, docId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${col}/${docId}`);
      }

      if (col === 'contactInquiries') {
        setInquiries((prev) => prev.filter((item) => item.id !== docId));
      } else {
        setAppointments((prev) => prev.filter((item) => item.id !== docId));
      }
      setConfirmDeleteId(null);
    } catch {
      setDataError('Unable to delete this record right now.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredInquiries = useMemo(() => {
    if (statusFilter === 'all') return inquiries;
    return inquiries.filter((i) => i.status === statusFilter);
  }, [inquiries, statusFilter]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  const newInquiryCount = inquiries.filter((i) => i.status === 'new').length;
  const newAppointmentCount = appointments.filter((a) => a.status === 'new').length;

  if (!authReady || checkingRole) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl items-center justify-center px-6 py-24">
        <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-700 dark:text-blue-400" />
          <span>Verifying inbox access...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 md:py-28">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 md:p-10 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-400">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-5 text-xs font-medium text-blue-700 dark:text-blue-400">
            KAINO TECH SOFTWARE SOLUTION · Private Workspace
          </p>
          <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Admin Request Inbox
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Sign in with your authorized Google account to review customer inquiries, manage career
            interview appointments, and reply directly via email.
          </p>

          {authError && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="vfx-btn-sheen mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-70 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {signingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Inbox className="h-4 w-4" />
            )}
            <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <div className="mt-4 flex justify-center">
            <a
              href={typeof window !== 'undefined' ? `${window.location.origin}/#inbox` : '#inbox'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-blue-700 dark:text-zinc-400 dark:hover:text-blue-400"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open Admin Inbox in a new tab</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 md:py-28">
        <div className="rounded-2xl border border-amber-200 bg-white p-8 md:p-10 dark:border-amber-900/60 dark:bg-zinc-900">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Access Restricted
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            You are signed in as <strong className="text-zinc-900 dark:text-zinc-100">{user.email}</strong>,
            which is not authorized to view KAINO TECH customer inquiries or candidate records.
          </p>
          {authError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {authError}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-70 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {signingIn ? 'Switching...' : 'Switch Google Account'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      <section className="border-b border-zinc-200 bg-white py-10 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Admin Inbox · Signed in as {user.email}
            </p>
            <h1
              className="font-display mt-2 font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              style={{fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', lineHeight: 1.15}}
            >
              Received Inquiries &amp; Appointments
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Every submission from the Contact and Careers pages appears here in real time. Update
              status to keep your desk organized or click Reply via Email to respond from{' '}
              {COMPANY_EMAIL}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadInbox()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-6 px-6">
        {/* Compact Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">New Project Inquiries</p>
            <p className="font-mono-num mt-1.5 text-2xl font-bold text-zinc-950 dark:text-zinc-50">
              {newInquiryCount}
              <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                of {inquiries.length} loaded
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">New Career Appointments</p>
            <p className="font-mono-num mt-1.5 text-2xl font-bold text-zinc-950 dark:text-zinc-50">
              {newAppointmentCount}
              <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                of {appointments.length} loaded
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Primary Reply Address</p>
            <p className="mt-2 truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {COMPANY_EMAIL}
            </p>
          </div>
        </div>

        {/* Tabs & Status Filter */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center dark:border-zinc-800">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'inquiries'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Contact Inquiries ({inquiries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('appointments')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'appointments'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Career Appointments ({appointments.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="inbox-status-filter"
              className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Filter:
            </label>
            <select
              id="inbox-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-blue-500"
            >
              <option value="all" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">All Statuses</option>
              <option value="new" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">New</option>
              <option value="reviewed" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">Reviewed</option>
              <option value="replied" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">Replied</option>
              <option value="archived" className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">Archived</option>
            </select>
          </div>
        </div>

        {dataError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            {dataError}
          </p>
        )}

        {loadingData ? (
          <div className="flex items-center justify-center rounded-2xl border border-zinc-200 bg-white py-16 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            <Loader2 className="mr-2.5 h-4 w-4 animate-spin text-blue-700 dark:text-blue-400" />
            <span>Loading latest submissions...</span>
          </div>
        ) : activeTab === 'inquiries' ? (
          filteredInquiries.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <Inbox className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-500" />
              <p className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                No contact inquiries found
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {statusFilter === 'all'
                  ? 'New submissions from the Contact page will appear here automatically. Requests sent before the live inbox was enabled were only stored in the visitor browser.'
                  : `No inquiries match the "${statusFilter}" filter.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInquiries.map((item) => {
                const replyHref = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(
                  `Re: [${item.referenceCode}] ${item.topic} — KAINO TECH`,
                )}&body=${encodeURIComponent(
                  `Hi ${item.name},\n\nThank you for reaching out to KAINO TECH SOFTWARE SOLUTION regarding ${item.topic}.\n\n`,
                )}`;
                const isBusy = busyId === item.id;
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 pb-4 sm:flex-row sm:items-start dark:border-zinc-800">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.referenceCode}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES[item.status] || STATUS_STYLES.new}`}
                          >
                            {item.status}
                          </span>
                          <span className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                            {formatTimestamp(item.createdAt)}
                          </span>
                        </div>
                        <h2 className="font-display mt-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                          {item.topic}
                        </h2>
                        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                          <strong className="text-zinc-900 dark:text-zinc-200">{item.name}</strong> ·{' '}
                          {item.company} · Budget: {item.budget}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${item.referenceCode}`}
                          disabled={isBusy}
                          value={item.status}
                          onChange={(e) =>
                            void handleStatusChange(
                              'contactInquiries',
                              item.id,
                              e.target.value as RequestStatus,
                            )
                          }
                          className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-blue-600 focus:outline-none disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt} className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
                              {opt.charAt(0).toUpperCase() + opt.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {item.message}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <a
                        href={replyHref}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Reply to {item.email}</span>
                      </a>

                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-zinc-600 dark:text-zinc-400">Delete?</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete('contactInquiries', item.id)}
                            className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete inquiry ${item.referenceCode}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : filteredAppointments.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
            <CalendarClock className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-500" />
            <p className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No career appointments found
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {statusFilter === 'all'
                ? 'New applications from the Careers page will appear here automatically. Applications sent before the live inbox was enabled were only stored in the visitor browser.'
                : `No appointments match the "${statusFilter}" filter.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAppointments.map((app) => {
              const replyHref = `mailto:${encodeURIComponent(app.email)}?subject=${encodeURIComponent(
                `Re: [${app.referenceCode}] Interview Appointment — ${app.roleTitle}`,
              )}&body=${encodeURIComponent(
                `Hi ${app.fullName},\n\nThank you for applying for ${app.roleTitle} at KAINO TECH SOFTWARE SOLUTION.\nRegarding your preferred appointment on ${app.appointmentDate} at ${app.appointmentSlot}:\n\n`,
              )}`;
              const isBusy = busyId === app.id;
              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 pb-4 sm:flex-row sm:items-start dark:border-zinc-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {app.referenceCode}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES[app.status] || STATUS_STYLES.new}`}
                        >
                          {app.status}
                        </span>
                        <span className="font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
                          {formatTimestamp(app.createdAt)}
                        </span>
                      </div>
                      <h2 className="font-display mt-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                        {app.roleTitle}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                        <strong className="text-zinc-900 dark:text-zinc-200">
                          {app.fullName}
                        </strong>{' '}
                        · Phone: <span className="font-mono-num">{app.phone}</span> · Requested:{' '}
                        <span className="font-mono-num">{app.appointmentDate}</span> at{' '}
                        {app.appointmentSlot}
                      </p>
                    </div>

                    <select
                      aria-label={`Status for ${app.referenceCode}`}
                      disabled={isBusy}
                      value={app.status}
                      onChange={(e) =>
                        void handleStatusChange(
                          'careerAppointments',
                          app.id,
                          e.target.value as RequestStatus,
                        )
                      }
                      className="rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-blue-600 focus:outline-none disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
                          {opt.charAt(0).toUpperCase() + opt.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(app.note || (app.portfolioUrl && isSafeHttpUrl(app.portfolioUrl))) && (
                    <div className="mt-4 space-y-2.5">
                      {app.note && (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {app.note}
                        </p>
                      )}
                      {app.portfolioUrl && isSafeHttpUrl(app.portfolioUrl) && (
                        <a
                          href={app.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>View Resume / Portfolio Link</span>
                        </a>
                      )}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <a
                      href={replyHref}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Reply to {app.email}</span>
                    </a>

                    {confirmDeleteId === app.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-600 dark:text-zinc-400">Delete?</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete('careerAppointments', app.id)}
                          className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(app.id)}
                        aria-label={`Delete appointment ${app.referenceCode}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
