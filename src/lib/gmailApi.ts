export class GmailApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'GmailApiError';
    this.status = status;
  }
}

export interface GmailHeader {
  name: string;
  value: string;
}

interface GmailMessagePart {
  mimeType?: string;
  body?: {data?: string};
  parts?: GmailMessagePart[];
}

interface GmailRawMessage {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: {
    mimeType?: string;
    headers?: GmailHeader[];
    body?: {data?: string};
    parts?: GmailMessagePart[];
  };
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  isUnread: boolean;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';
const SAFE_EMAIL_REGEX = /^[^\s@<>()\\,;:\r\n]+@[^\s@<>()\\,;:\r\n]+\.[^\s@<>()\\,;:\r\n]+$/;

function getHeader(headers: GmailHeader[] | undefined, name: string): string {
  if (!headers) return '';
  const match = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return match?.value || '';
}

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const normalized = padded + '='.repeat(padLength);
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', {fatal: false}).decode(bytes);
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeWord(text: string): string {
  const clean = text.replace(/[\r\n]+/g, ' ').trim();
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  const bytes = new TextEncoder().encode(clean);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function stripHtmlToPlainText(html: string): string {
  // Parse safely using DOMParser without inserting into the active document.
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
  const text = doc.body?.textContent || '';
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function extractPlainBody(payload?: GmailRawMessage['payload']): string {
  if (!payload) return '';

  const findPart = (
    part: GmailMessagePart | undefined,
    mimeType: string,
  ): string | null => {
    if (!part) return null;
    if (part.mimeType === mimeType && part.body?.data) {
      return decodeBase64Url(part.body.data);
    }
    if (part.parts) {
      for (const child of part.parts) {
        const found = findPart(child, mimeType);
        if (found !== null) return found;
      }
    }
    return null;
  };

  const plain = findPart(payload, 'text/plain');
  if (plain !== null) return plain.trim();

  const html = findPart(payload, 'text/html');
  if (html !== null) return stripHtmlToPlainText(html);

  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data).trim();
  }
  return '';
}

async function gmailFetch<T>(
  accessToken: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${GMAIL_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Gmail request failed (${response.status}).`;
    try {
      const data = (await response.json()) as {error?: {message?: string}};
      if (data?.error?.message) {
        message = data.error.message;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new GmailApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function listGmailMessages(
  accessToken: string,
  options?: {query?: string; maxResults?: number},
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams({
    maxResults: String(options?.maxResults ?? 12),
  });
  const trimmedQuery = options?.query?.trim();
  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }

  const listData = await gmailFetch<{messages?: {id: string; threadId: string}[]}>(
    accessToken,
    `/messages?${params.toString()}`,
  );

  const refs = listData.messages || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((ref) =>
      gmailFetch<GmailRawMessage>(
        accessToken,
        `/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
      ),
    ),
  );

  return details.map((msg) => {
    const headers = msg.payload?.headers;
    return {
      id: msg.id,
      threadId: msg.threadId,
      subject: getHeader(headers, 'Subject') || '(No subject)',
      from: getHeader(headers, 'From') || 'Unknown sender',
      to: getHeader(headers, 'To') || '',
      date: getHeader(headers, 'Date') || '',
      snippet: msg.snippet || '',
      isUnread: Boolean(msg.labelIds?.includes('UNREAD')),
    };
  });
}

export async function getGmailMessageDetail(
  accessToken: string,
  messageId: string,
): Promise<GmailMessageDetail> {
  const msg = await gmailFetch<GmailRawMessage>(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}?format=full`,
  );
  const headers = msg.payload?.headers;
  return {
    id: msg.id,
    threadId: msg.threadId,
    subject: getHeader(headers, 'Subject') || '(No subject)',
    from: getHeader(headers, 'From') || 'Unknown sender',
    to: getHeader(headers, 'To') || '',
    date: getHeader(headers, 'Date') || '',
    snippet: msg.snippet || '',
    isUnread: Boolean(msg.labelIds?.includes('UNREAD')),
    bodyText: extractPlainBody(msg.payload) || msg.snippet || '(Empty message)',
  };
}

function buildRawMimeMessage(
  payload: {to: string; subject: string; body: string},
  options: {requireRecipient: boolean},
): string {
  const cleanTo = payload.to.replace(/[\r\n]+/g, '').trim();
  const cleanSubject = payload.subject.replace(/[\r\n]+/g, ' ').trim();
  const cleanBody = payload.body.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (options.requireRecipient) {
    if (!SAFE_EMAIL_REGEX.test(cleanTo)) {
      throw new GmailApiError('Please enter a valid recipient email address.', 400);
    }
    if (!cleanSubject) {
      throw new GmailApiError('Please enter an email subject.', 400);
    }
    if (!cleanBody.trim()) {
      throw new GmailApiError('Please enter an email message.', 400);
    }
  } else {
    if (cleanTo && !SAFE_EMAIL_REGEX.test(cleanTo)) {
      throw new GmailApiError('Please enter a valid recipient email address.', 400);
    }
    if (!cleanTo && !cleanSubject && !cleanBody.trim()) {
      throw new GmailApiError('Add a recipient, subject, or message before saving a draft.', 400);
    }
  }

  const headers: string[] = [];
  if (cleanTo) headers.push(`To: ${cleanTo}`);
  if (cleanSubject) headers.push(`Subject: ${encodeMimeWord(cleanSubject)}`);
  headers.push(
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    cleanBody,
  );
  return headers.join('\r\n');
}

export async function sendGmailMessage(
  accessToken: string,
  payload: {to: string; subject: string; body: string},
): Promise<{id: string}> {
  const rawMessage = buildRawMimeMessage(payload, {requireRecipient: true});
  return gmailFetch<{id: string}>(accessToken, '/messages/send', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({raw: encodeBase64Url(rawMessage)}),
  });
}

export async function createGmailDraft(
  accessToken: string,
  payload: {to: string; subject: string; body: string},
): Promise<{id: string}> {
  const rawMessage = buildRawMimeMessage(payload, {requireRecipient: false});
  return gmailFetch<{id: string}>(accessToken, '/drafts', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({message: {raw: encodeBase64Url(rawMessage)}}),
  });
}

export async function trashGmailMessage(
  accessToken: string,
  messageId: string,
): Promise<void> {
  await gmailFetch<unknown>(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}/trash`,
    {method: 'POST'},
  );
}

export function extractEmailAddress(headerValue: string): string {
  const angleMatch = headerValue.match(/<([^>]+)>/);
  const candidate = (angleMatch ? angleMatch[1] : headerValue).trim();
  return SAFE_EMAIL_REGEX.test(candidate) ? candidate : '';
}
