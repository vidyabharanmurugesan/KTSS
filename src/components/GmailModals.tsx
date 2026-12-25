import React, {useEffect, useState} from 'react';
import {AlertTriangle, FileText, Loader2, Mail, Send, Trash2, X} from 'lucide-react';

export interface GoogleSignInButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onClick,
  disabled,
  label = 'Sign in with Google',
  className = '',
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={`inline-flex items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 shadow-xs transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900 ${className}`}
  >
    {disabled ? (
      <Loader2 className="h-4 w-4 animate-spin text-zinc-600 dark:text-zinc-300" />
    ) : (
      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="h-4 w-4 shrink-0"
      >
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
        <path fill="none" d="M0 0h48v48H0z" />
      </svg>
    )}
    <span>{label}</span>
  </button>
);

export interface GmailComposeDraft {
  to: string;
  subject: string;
  body: string;
  title?: string;
  onSuccessMarkReplied?: {
    collection: 'contactInquiries';
    docId: string;
  };
}

interface GmailComposeModalProps {
  draft: GmailComposeDraft | null;
  sending: boolean;
  savingDraft?: boolean;
  error: string;
  onClose: () => void;
  onSaveDraft?: (payload: {to: string; subject: string; body: string}) => void;
  onConfirmSend: (payload: {
    to: string;
    subject: string;
    body: string;
    onSuccessMarkReplied?: GmailComposeDraft['onSuccessMarkReplied'];
  }) => void;
}

export const GmailComposeModal: React.FC<GmailComposeModalProps> = ({
  draft,
  sending,
  savingDraft = false,
  error,
  onClose,
  onSaveDraft,
  onConfirmSend,
}) => {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [step, setStep] = useState<'edit' | 'confirm'>('edit');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (draft) {
      setTo(draft.to);
      setSubject(draft.subject);
      setBody(draft.body);
      setStep('edit');
      setLocalError('');
    }
  }, [draft]);

  if (!draft) return null;

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!/^[^\s@<>()\\,;:\r\n]+@[^\s@<>()\\,;:\r\n]+\.[^\s@<>()\\,;:\r\n]+$/.test(to.trim())) {
      setLocalError('Please enter a valid recipient email address.');
      return;
    }
    if (!subject.trim()) {
      setLocalError('Please enter a subject line.');
      return;
    }
    if (!body.trim()) {
      setLocalError('Please enter your message before sending.');
      return;
    }
    setStep('confirm');
  };

  const handleSaveDraftClick = () => {
    if (!onSaveDraft || sending || savingDraft) return;
    setLocalError('');
    const trimmedTo = to.trim();
    if (
      trimmedTo &&
      !/^[^\s@<>()\\,;:\r\n]+@[^\s@<>()\\,;:\r\n]+\.[^\s@<>()\\,;:\r\n]+$/.test(trimmedTo)
    ) {
      setLocalError('Please enter a valid recipient email address (or leave To blank for a draft).');
      return;
    }
    if (!trimmedTo && !subject.trim() && !body.trim()) {
      setLocalError('Add a recipient, subject, or message before saving a draft.');
      return;
    }
    onSaveDraft({to: trimmedTo, subject: subject.trim(), body});
  };

  const isBusy = sending || savingDraft;
  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-compose-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400">
              <Mail className="h-3.5 w-3.5" />
              <span>Gmail</span>
            </p>
            <h2
              id="gmail-compose-title"
              className="font-display mt-1 text-lg font-bold text-zinc-950 dark:text-zinc-50"
            >
              {step === 'confirm'
                ? 'Confirm Email Before Sending'
                : draft.title || 'Compose Gmail Message'}
            </h2>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close compose dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'edit' ? (
          <form onSubmit={handleReview} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="gmail-to"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                To *
              </label>
              <input
                id="gmail-to"
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="recipient@company.com"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="gmail-subject"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Subject *
              </label>
              <input
                id="gmail-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject line"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="gmail-body"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Message *
              </label>
              <textarea
                id="gmail-body"
                rows={7}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your message..."
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
              />
            </div>

            {displayError && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {displayError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              {onSaveDraft && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleSaveDraftClick}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  {savingDraft ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                  <span>{savingDraft ? 'Saving Draft...' : 'Save to Drafts'}</span>
                </button>
              )}
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Review &amp; Send</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/35">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                This will immediately send an email from your connected Gmail account to{' '}
                <strong>{to.trim()}</strong>.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950">
              <p className="text-zinc-600 dark:text-zinc-400">
                <strong className="text-zinc-900 dark:text-zinc-100">To:</strong> {to.trim()}
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">
                <strong className="text-zinc-900 dark:text-zinc-100">Subject:</strong>{' '}
                {subject.trim()}
              </p>
              <div className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap border-t border-zinc-200 pt-3 text-sm leading-relaxed text-zinc-800 dark:border-zinc-800 dark:text-zinc-200">
                {body}
              </div>
            </div>

            {displayError && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                {displayError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={sending}
                onClick={() => setStep('edit')}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Back to Edit
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={onClose}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  onConfirmSend({
                    to: to.trim(),
                    subject: subject.trim(),
                    body,
                    onSuccessMarkReplied: draft.onSuccessMarkReplied,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-65 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{sending ? 'Sending...' : 'Confirm & Send Email'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface GmailTrashConfirmModalProps {
  target: {id: string; subject: string; from: string} | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const GmailTrashConfirmModal: React.FC<GmailTrashConfirmModalProps> = ({
  target,
  busy,
  onCancel,
  onConfirm,
}) => {
  if (!target) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-trash-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
            <Trash2 className="h-4 w-4" />
          </div>
          <div>
            <h2
              id="gmail-trash-title"
              className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50"
            >
              Move Email to Trash?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              This will move <strong className="text-zinc-900 dark:text-zinc-100">{target.subject}</strong>{' '}
              from <strong className="text-zinc-900 dark:text-zinc-100">{target.from}</strong> to your
              Gmail Trash.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-65"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{busy ? 'Moving...' : 'Move to Trash'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
