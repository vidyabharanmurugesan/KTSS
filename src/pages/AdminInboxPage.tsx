import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  GoogleAuthProvider,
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
  CheckCircle2,
  ExternalLink,
  Forward,
  Home,
  Inbox,
  Info,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {HomeMetricsManager, ProductsManager, ServicesManager} from '../components/CatalogManager';
import {
  AboutContentManager,
  ContactContentManager,
  HomeContentManager,
} from '../components/PageContentManagers';
import {toTelHref} from '../data/companyData';
import {
  GmailComposeDraft,
  GmailComposeModal,
  GmailTrashConfirmModal,
  GoogleSignInButton,
} from '../components/GmailModals';
import {
  adminGoogleProvider,
  auth,
  clearCachedGoogleAccessToken,
  COMPANY_EMAIL,
  db,
  getCachedGoogleAccessToken,
  googleProvider,
  handleFirestoreError,
  isBootstrappedAdminEmail,
  OperationType,
  setCachedGoogleAccessToken,
  setGoogleSignInInProgress,
} from '../firebase';
import {
  createGmailDraft,
  extractEmailAddress,
  getGmailMessageDetail,
  GmailApiError,
  GmailMessageDetail,
  GmailMessageSummary,
  listGmailMessages,
  sendGmailMessage,
  trashGmailMessage,
} from '../lib/gmailApi';
import {RequestStatus} from '../types';

interface StoredInquiry {
  id: string;
  referenceCode: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
  topic: string;
  budget: string;
  message: string;
  status: RequestStatus;
  createdAt?: Timestamp | null;
}

type InboxTab = 'inquiries' | 'home' | 'services' | 'products' | 'about' | 'contact' | 'gmail';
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
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [gmailToken, setGmailToken] = useState<string | null>(() => getCachedGoogleAccessToken());
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [gmailSearch, setGmailSearch] = useState('');
  const [gmailAppliedQuery, setGmailAppliedQuery] = useState('');
  const [loadingGmail, setLoadingGmail] = useState(false);
  const [gmailError, setGmailError] = useState('');
  const [gmailNotice, setGmailNotice] = useState('');
  const [selectedGmailId, setSelectedGmailId] = useState<string | null>(null);
  const [selectedGmailDetail, setSelectedGmailDetail] = useState<GmailMessageDetail | null>(null);
  const [loadingGmailDetail, setLoadingGmailDetail] = useState(false);

  const [composeDraft, setComposeDraft] = useState<GmailComposeDraft | null>(null);
  const [sendingGmail, setSendingGmail] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [composeError, setComposeError] = useState('');
  const [trashTarget, setTrashTarget] = useState<{
    id: string;
    subject: string;
    from: string;
  } | null>(null);
  const [trashingGmail, setTrashingGmail] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      setDataError('');
      if (!nextUser) {
        clearCachedGoogleAccessToken();
        setGmailToken(null);
        setGmailMessages([]);
        setSelectedGmailId(null);
        setSelectedGmailDetail(null);
        setIsAdmin(false);
        setInquiries([]);
        setAuthReady(true);
        setCheckingRole(false);
        return;
      }

      setGmailToken(getCachedGoogleAccessToken());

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
    setGmailError('');
    setSigningIn(true);
    setGoogleSignInInProgress(true);
    try {
      await signInWithPopup(auth, adminGoogleProvider);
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
      setGoogleSignInInProgress(false);
      setSigningIn(false);
    }
  };

  const handleConnectGmail = async () => {
    setAuthError('');
    setGmailError('');
    setSigningIn(true);
    setGoogleSignInInProgress(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = credential?.accessToken || null;
      if (accessToken) {
        setCachedGoogleAccessToken(accessToken);
        setGmailToken(accessToken);
      } else {
        clearCachedGoogleAccessToken();
        setGmailToken(null);
        setGmailError('Google did not return a Gmail access token. Please try connecting again.');
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-blocked') {
        setGmailError('Your browser blocked the Gmail authorization popup. Please allow popups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setGmailError('This domain is not authorized in Firebase Auth settings.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setGmailError(
          `Gmail connection could not complete (${code || 'access denied'}). If Google shows "Access blocked", add this email as a Test User in Google Cloud OAuth settings.`,
        );
      }
    } finally {
      setGoogleSignInInProgress(false);
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    clearCachedGoogleAccessToken();
    setGmailToken(null);
    setGmailMessages([]);
    setSelectedGmailId(null);
    setSelectedGmailDetail(null);
    setComposeDraft(null);
    setTrashTarget(null);
    await signOut(auth);
  };

  const loadGmailMessages = useCallback(
    async (queryText = gmailAppliedQuery) => {
      if (!authReady || !isAdmin || !gmailToken) return;
      setLoadingGmail(true);
      setGmailError('');
      try {
        const items = await listGmailMessages(gmailToken, {query: queryText, maxResults: 12});
        setGmailMessages(items);
      } catch (err: unknown) {
        if (err instanceof GmailApiError && (err.status === 401 || err.status === 403)) {
          clearCachedGoogleAccessToken();
          setGmailToken(null);
          setGmailError('Your Gmail session expired or lacks permission. Please reconnect with Google.');
        } else {
          setGmailError(err instanceof Error ? err.message : 'Unable to load Gmail messages.');
        }
      } finally {
        setLoadingGmail(false);
      }
    },
    [authReady, isAdmin, gmailToken, gmailAppliedQuery],
  );

  useEffect(() => {
    if (activeTab === 'gmail' && gmailToken && isAdmin) {
      void loadGmailMessages(gmailAppliedQuery);
    }
  }, [activeTab, gmailToken, isAdmin, gmailAppliedQuery, loadGmailMessages]);

  const handleSelectGmailMessage = async (messageId: string) => {
    if (!gmailToken) return;
    setSelectedGmailId(messageId);
    setSelectedGmailDetail(null);
    setLoadingGmailDetail(true);
    setGmailError('');
    try {
      const detail = await getGmailMessageDetail(gmailToken, messageId);
      setSelectedGmailDetail(detail);
    } catch (err: unknown) {
      if (err instanceof GmailApiError && (err.status === 401 || err.status === 403)) {
        clearCachedGoogleAccessToken();
        setGmailToken(null);
        setGmailError('Your Gmail session expired. Please reconnect with Google.');
      } else {
        setGmailError(err instanceof Error ? err.message : 'Unable to open this email.');
      }
    } finally {
      setLoadingGmailDetail(false);
    }
  };

  const openGmailCompose = (draft: GmailComposeDraft) => {
    setComposeError('');
    setGmailNotice('');
    if (!gmailToken) {
      setActiveTab('gmail');
      setGmailError('Connect your Gmail account first to send messages directly from this inbox.');
      return;
    }
    setComposeDraft(draft);
  };

  const handleConfirmSendGmail = async (payload: {
    to: string;
    subject: string;
    body: string;
    onSuccessMarkReplied?: GmailComposeDraft['onSuccessMarkReplied'];
  }) => {
    if (!gmailToken) {
      setComposeError('Your Gmail session expired. Please reconnect with Google.');
      return;
    }
    setSendingGmail(true);
    setComposeError('');
    try {
      await sendGmailMessage(gmailToken, {
        to: payload.to,
        subject: payload.subject,
        body: payload.body,
      });

      if (payload.onSuccessMarkReplied) {
        await handleStatusChange(
          payload.onSuccessMarkReplied.collection,
          payload.onSuccessMarkReplied.docId,
          'replied',
        );
      }

      setComposeDraft(null);
      setGmailNotice(`Email sent to ${payload.to} via Gmail.`);
      if (activeTab === 'gmail') {
        void loadGmailMessages(gmailAppliedQuery);
      }
    } catch (err: unknown) {
      if (err instanceof GmailApiError && (err.status === 401 || err.status === 403)) {
        clearCachedGoogleAccessToken();
        setGmailToken(null);
        setComposeError('Gmail session expired or missing send permission. Please reconnect with Google.');
      } else {
        setComposeError(err instanceof Error ? err.message : 'Unable to send email via Gmail.');
      }
    } finally {
      setSendingGmail(false);
    }
  };

  const handleSaveGmailDraft = async (payload: {
    to: string;
    subject: string;
    body: string;
  }) => {
    if (!gmailToken) {
      setComposeError('Your Gmail session expired. Please reconnect with Google.');
      return;
    }
    setSavingDraft(true);
    setComposeError('');
    try {
      await createGmailDraft(gmailToken, payload);
      setComposeDraft(null);
      setGmailNotice(
        `Saved ${payload.subject ? `"${payload.subject}"` : 'message'} to your Gmail Drafts folder.`,
      );
      if (activeTab === 'gmail') {
        void loadGmailMessages(gmailAppliedQuery);
      }
    } catch (err: unknown) {
      if (err instanceof GmailApiError && (err.status === 401 || err.status === 403)) {
        clearCachedGoogleAccessToken();
        setGmailToken(null);
        setComposeError('Gmail session expired or missing draft permission. Please reconnect with Google.');
      } else {
        setComposeError(err instanceof Error ? err.message : 'Unable to save draft to Gmail.');
      }
    } finally {
      setSavingDraft(false);
    }
  };

  const handleConfirmTrashGmail = async () => {
    if (!trashTarget || !gmailToken) return;
    setTrashingGmail(true);
    setGmailError('');
    try {
      await trashGmailMessage(gmailToken, trashTarget.id);
      setGmailMessages((prev) => prev.filter((m) => m.id !== trashTarget.id));
      if (selectedGmailId === trashTarget.id) {
        setSelectedGmailId(null);
        setSelectedGmailDetail(null);
      }
      setGmailNotice(`Moved "${trashTarget.subject}" to Gmail Trash.`);
      setTrashTarget(null);
    } catch (err: unknown) {
      if (err instanceof GmailApiError && (err.status === 401 || err.status === 403)) {
        clearCachedGoogleAccessToken();
        setGmailToken(null);
        setGmailError('Gmail session expired. Please reconnect with Google.');
      } else {
        setGmailError(err instanceof Error ? err.message : 'Unable to move email to Trash.');
      }
      setTrashTarget(null);
    } finally {
      setTrashingGmail(false);
    }
  };

  const handleStatusChange = async (
    col: 'contactInquiries',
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

      setInquiries((prev) =>
        prev.map((item) => (item.id === docId ? {...item, status: nextStatus} : item)),
      );
    } catch {
      setDataError('Unable to update status. Please verify your connection and retry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (col: 'contactInquiries', docId: string) => {
    setBusyId(docId);
    setDataError('');
    try {
      try {
        await deleteDoc(doc(db, col, docId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${col}/${docId}`);
      }

      setInquiries((prev) => prev.filter((item) => item.id !== docId));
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

  const newInquiryCount = inquiries.filter((i) => i.status === 'new').length;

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
            Sign in with your authorized Google account to review customer inquiries and reply
            directly via email.
          </p>

          {authError && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {authError}
            </p>
          )}

          <GoogleSignInButton
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            label={signingIn ? 'Signing in...' : 'Sign in with Google'}
            className="mt-6 w-full py-3"
          />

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
            which is not authorized to view KAINO TECH customer inquiries.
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
              Received Inquiries &amp; Catalog
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Review Contact submissions, edit the live Home, Services, Products, About, and
              Contact Us pages, or reply directly from {COMPANY_EMAIL}.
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Primary Reply Address</p>
            <p className="mt-2 truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {COMPANY_EMAIL}
            </p>
          </div>
        </div>

        {/* Tabs & Status Filter */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-center dark:border-zinc-800">
          <div className="flex flex-wrap rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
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
              onClick={() => setActiveTab('home')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'home'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'services'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Services</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'products'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              <span>Products</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'about'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Info className="h-3.5 w-3.5" />
              <span>About</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contact')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'contact'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Contact Us</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gmail')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'gmail'
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Gmail Inbox</span>
            </button>
          </div>

          {activeTab === 'inquiries' ? (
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
          ) : activeTab === 'gmail' && gmailToken ? (
            <button
              type="button"
              onClick={() =>
                openGmailCompose({
                  to: '',
                  subject: '',
                  body: '',
                  title: 'New Gmail Message',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Compose Email</span>
            </button>
          ) : null}
        </div>

        {gmailNotice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>{gmailNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setGmailNotice('')}
              className="text-emerald-800 underline hover:no-underline dark:text-emerald-300"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'home' ? (
          <div className="space-y-8">
            <HomeContentManager />
            <HomeMetricsManager />
          </div>
        ) : activeTab === 'services' ? (
          <ServicesManager />
        ) : activeTab === 'products' ? (
          <ProductsManager />
        ) : activeTab === 'about' ? (
          <AboutContentManager />
        ) : activeTab === 'contact' ? (
          <ContactContentManager />
        ) : activeTab === 'gmail' ? (
          !gmailToken ? (
            <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-400">
                <Mail className="h-5 w-5" />
              </div>
              <h2 className="font-display mt-4 text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Connect Gmail to Manage Emails
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
                Sign in with Google to view live Gmail messages, reply to inquiries directly from
                this workspace, or forward requests to {COMPANY_EMAIL} with your permission.
              </p>
              {(gmailError || authError) && (
                <p
                  role="alert"
                  className="mx-auto mt-4 max-w-md rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {gmailError || authError}
                </p>
              )}
              <div className="mt-6 flex justify-center">
                <GoogleSignInButton
                  onClick={() => void handleConnectGmail()}
                  disabled={signingIn}
                  label={signingIn ? 'Connecting...' : 'Connect Gmail with Google'}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setGmailAppliedQuery(gmailSearch.trim());
                }}
                className="flex flex-wrap items-center gap-2.5"
              >
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={gmailSearch}
                    onChange={(e) => setGmailSearch(e.target.value)}
                    placeholder="Search Gmail messages (e.g., from:, subject:, in:inbox)..."
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-3.5 pl-9 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Search
                </button>
                <button
                  type="button"
                  disabled={loadingGmail}
                  onClick={() => void loadGmailMessages(gmailAppliedQuery)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingGmail ? 'animate-spin' : ''}`} />
                  <span>Sync</span>
                </button>
              </form>

              {gmailError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {gmailError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  {loadingGmail ? (
                    Array.from({length: 5}).map((_, idx) => (
                      <div
                        key={idx}
                        className="animate-pulse rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <div className="h-3 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                        <div className="mt-2 h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
                        <div className="mt-2.5 h-2.5 w-full rounded bg-zinc-100 dark:bg-zinc-800/60" />
                      </div>
                    ))
                  ) : gmailMessages.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
                      <Mail className="mx-auto h-6 w-6 text-zinc-400 dark:text-zinc-500" />
                      <p className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        No emails found
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {gmailAppliedQuery
                          ? 'Try a different search query.'
                          : 'Your Gmail inbox currently has no messages to display.'}
                      </p>
                    </div>
                  ) : (
                    gmailMessages.map((msg) => {
                      const isSelected = selectedGmailId === msg.id;
                      return (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => void handleSelectGmailMessage(msg.id)}
                          className={`w-full rounded-xl border p-4 text-left transition-colors ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                              : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`truncate text-sm ${
                                msg.isUnread
                                  ? 'font-bold text-zinc-950 dark:text-zinc-50'
                                  : 'font-medium text-zinc-800 dark:text-zinc-200'
                              }`}
                            >
                              {msg.subject}
                            </p>
                            {msg.isUnread && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-zinc-600 dark:text-zinc-400">
                            {msg.from}
                          </p>
                          <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                            {msg.snippet}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="lg:col-span-7">
                  {loadingGmailDetail ? (
                    <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-700 dark:text-blue-400" />
                      <span>Loading message...</span>
                    </div>
                  ) : selectedGmailDetail ? (
                    <article className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="border-b border-zinc-200 pb-4 dark:border-zinc-800">
                        <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                          {selectedGmailDetail.subject}
                        </h3>
                        <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                          <strong className="text-zinc-900 dark:text-zinc-200">From:</strong>{' '}
                          {selectedGmailDetail.from}
                        </p>
                        {selectedGmailDetail.to && (
                          <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                            <strong className="text-zinc-900 dark:text-zinc-200">To:</strong>{' '}
                            {selectedGmailDetail.to}
                          </p>
                        )}
                        {selectedGmailDetail.date && (
                          <p className="font-mono-num mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {selectedGmailDetail.date}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 max-h-[420px] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                        {selectedGmailDetail.bodyText}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openGmailCompose({
                                to: extractEmailAddress(selectedGmailDetail.from),
                                subject: selectedGmailDetail.subject.startsWith('Re:')
                                  ? selectedGmailDetail.subject
                                  : `Re: ${selectedGmailDetail.subject}`,
                                body: `\n\n--- Original message ---\n${selectedGmailDetail.bodyText}`,
                                title: 'Reply via Gmail',
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Reply via Gmail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openGmailCompose({
                                to: COMPANY_EMAIL,
                                subject: `Fwd: ${selectedGmailDetail.subject}`,
                                body: `Forwarded message:\nFrom: ${selectedGmailDetail.from}\nDate: ${selectedGmailDetail.date}\n\n${selectedGmailDetail.bodyText}`,
                                title: `Forward to ${COMPANY_EMAIL}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          >
                            <Forward className="h-3.5 w-3.5" />
                            <span>Forward</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setTrashTarget({
                              id: selectedGmailDetail.id,
                              subject: selectedGmailDetail.subject,
                              from: selectedGmailDetail.from,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Move to Trash</span>
                        </button>
                      </div>
                    </article>
                  ) : (
                    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-8 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
                      <Mail className="h-6 w-6 text-zinc-400 dark:text-zinc-500" />
                      <p className="mt-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        Select an email to read it here
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Reply, forward, or manage messages directly through Gmail.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        ) : (
        <>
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
        ) : filteredInquiries.length === 0 ? (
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
                          {item.company}
                          {item.phone ? (
                            <>
                              {' '}
                              · Contact:{' '}
                              <a
                                href={toTelHref(item.phone)}
                                className="font-mono-num text-zinc-800 hover:text-blue-700 hover:underline dark:text-zinc-200 dark:hover:text-blue-400"
                              >
                                {item.phone}
                              </a>
                            </>
                          ) : null}{' '}
                          · Budget: {item.budget}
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
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openGmailCompose({
                              to: item.email,
                              subject: `Re: [${item.referenceCode}] ${item.topic} — KAINO TECH`,
                              body: `Hi ${item.name},\n\nThank you for reaching out to KAINO TECH SOFTWARE SOLUTION regarding ${item.topic}.\n\n`,
                              title: `Reply to ${item.name} via Gmail`,
                              onSuccessMarkReplied: {
                                collection: 'contactInquiries',
                                docId: item.id,
                              },
                            })
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Send Reply via Gmail</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openGmailCompose({
                              to: COMPANY_EMAIL,
                              subject: `[${item.referenceCode}] ${item.topic} — ${item.company}`,
                              body: `Reference: ${item.referenceCode}\nName: ${item.name}\nCompany: ${item.company}\nEmail: ${item.email}\n${item.phone ? `Contact Number: ${item.phone}\n` : ''}Topic: ${item.topic}\nBudget: ${item.budget}\n\nProject Details:\n${item.message}`,
                              title: `Send Copy to ${COMPANY_EMAIL}`,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                          <Forward className="h-3.5 w-3.5" />
                          <span>Forward to Company</span>
                        </button>
                        <a
                          href={replyHref}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Email App</span>
                        </a>
                      </div>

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
        )}
        </>
        )}
      </section>

      <GmailComposeModal
        draft={composeDraft}
        sending={sendingGmail}
        savingDraft={savingDraft}
        error={composeError}
        onClose={() => {
          if (!sendingGmail && !savingDraft) setComposeDraft(null);
        }}
        onSaveDraft={(payload) => void handleSaveGmailDraft(payload)}
        onConfirmSend={(payload) => void handleConfirmSendGmail(payload)}
      />

      <GmailTrashConfirmModal
        target={trashTarget}
        busy={trashingGmail}
        onCancel={() => {
          if (!trashingGmail) setTrashTarget(null);
        }}
        onConfirm={() => void handleConfirmTrashGmail()}
      />
    </div>
  );
};
