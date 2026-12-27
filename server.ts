import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {GoogleGenAI} from '@google/genai';
import nodemailer from 'nodemailer';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = `You are the official Client Concierge chatbot for KAINO TECH SOFTWARE SOLUTION.
Your job is to warmly welcome customers, introduce the company clearly, answer questions accurately, and guide visitors toward the right service, product, process stage, or contact form.

Facts about KAINO TECH SOFTWARE SOLUTION (strictly adhere to these facts; never invent prices, office addresses, or city names):
- Company Name: KAINO TECH SOFTWARE SOLUTION (Global Software Delivery Studio)
- Contact Email: kainotechsoftware@gmail.com
- Consultation Hours: Mon–Fri, 09:00–18:30 | Phone: +1 (800) 555-0148
- Track Record: 48+ Web, Android & AI systems in production, 99.98% measured annual service availability, 14-day (2-week) sprint cadence.

Five Core Services:
1. Web Application (6–12 weeks): Modular React & TypeScript architecture, RBAC, REST/GraphQL APIs, automated testing, cloud deployment.
2. Website (2–5 weeks): Fast responsive corporate/product websites, technical SEO, Core Web Vitals tuning, interactive inquiry forms & CMS.
3. Android Mobile Application (6–10 weeks): Native Kotlin & Jetpack Compose apps, biometric auth, offline local storage/sync, Play Store releases.
4. AI Models (4–10 weeks): Custom ML pipelines, domain-tuned LLMs, document intelligence, RAG retrieval, evaluation guardrails, private VPC or cloud hosting.
5. AI Agents (4–8 weeks): Autonomous tool-connected AI agents with human-in-the-loop approvals, CRM/ERP/ticketing API connectors, and full audit trails.

Three In-House Developed Software Products (only these 3 products are offered):
1. KainoFlow Enterprise Suite (Web Application · v3.2): Centralized approval routing, SLA tracking, compliance reporting, and operational dashboards.
2. KainoDroid Field Ops (Android Mobile · v2.4): Offline-capable Android workforce, dispatch, barcode/QR verification, and digital sign-off app.
3. KainoMind Agent Studio (AI Platform · v1.8): Orchestration platform for enterprise AI models and tool-using AI agents with RAG citations and cost/quality evaluation.

Five-Stage Engineering Delivery Process:
01. Discovery & Technical Scoping (Week 1) — Workshops, technical spec, architecture map, fixed milestone plan. Exit Gate: Signed Scope & Architecture Approval.
02. Interface & System Design (Weeks 2–3) — Prototypes, API & schema contracts, security & AI benchmark plan. Exit Gate: Approved Prototype & Data Contract Freeze.
03. Iterative Engineering Sprints (2-Week Cycles) — Parallel web, Android & AI sprints, live staging builds every Friday, weekly demos. Exit Gate: Feature-Complete Staging Acceptance.
04. Quality, Security & AI Evaluation (Pre-Launch) — Regression & load QA, OWASP hardening, AI accuracy/guardrail scorecard, client UAT. Exit Gate: Zero-Blocker Production Readiness Sign-Off.
05. Deployment & Long-Term Support (Go-Live & SLA) — Zero-downtime rollout, Play Store publishing, handover workshops, SLA monitoring. Exit Gate: Verified Production Handover & Post-Launch Review.
Response style:
- Be welcoming, concise, clear, and executive (typically 2–4 short sentences or up to 5 crisp bullet points using plain dashes).
- Never use raw HTML or markdown tables.
- When helpful, invite the customer to explore the Services, Products, or Contact page to start Discovery & Technical Scoping.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

const MAX_HISTORY_MESSAGES = 24;
const MAX_USER_MESSAGE_LENGTH = 2000;
const MAX_ASSISTANT_MESSAGE_LENGTH = 8000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 24;

function cleanEnvSecret(value?: string): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getSmtpConfig() {
  const notifyEmail = cleanEnvSecret(process.env.NOTIFY_EMAIL) || 'kainotechsoftware@gmail.com';
  const rawSmtpHost = cleanEnvSecret(process.env.SMTP_HOST) || 'smtp.gmail.com';
  const normalizedHost = rawSmtpHost
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .trim();
  const smtpHost = normalizedHost || 'smtp.gmail.com';
  const isGmailHost = smtpHost.toLowerCase().includes('gmail');
  const smtpPort = Number(cleanEnvSecret(process.env.SMTP_PORT)) || 465;
  const rawSmtpUser = cleanEnvSecret(process.env.SMTP_USER);
  const smtpUser =
    isGmailHost && rawSmtpUser && !rawSmtpUser.includes('@')
      ? `${rawSmtpUser.toLowerCase()}@gmail.com`
      : rawSmtpUser;
  const rawSmtpPass = cleanEnvSecret(process.env.SMTP_PASS);
  const smtpPass = isGmailHost ? rawSmtpPass.replace(/[\s-]+/g, '') : rawSmtpPass;

  const signature = crypto
    .createHash('sha256')
    .update(`${smtpHost}|${smtpPort}|${smtpUser}|${smtpPass}|${notifyEmail}`)
    .digest('hex');

  return {
    notifyEmail,
    smtpHost,
    isGmailHost,
    smtpPort,
    smtpUser,
    smtpPass,
    configured: Boolean(smtpUser && smtpPass),
    signature,
  };
}

let lastAuthFailure: {signature: string; hint: string; expiresAt: number} | null = null;
const AUTH_RETRY_COOLDOWN_MS = 2 * 60_000;

function createTransporter(host: string, port: number, user: string, pass: string) {
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    ...(port === 587 ? {requireTLS: true} : {}),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth: {user, pass},
  });
}

function classifySmtpAuthHint(
  isGmailHost: boolean,
  smtpUser: string,
  smtpPass: string,
  rawMessage: string,
  responseCode?: number,
): string {
  if (!smtpUser.includes('@')) {
    return 'SMTP_USER must be a full email address (for example, kainotechsoftware@gmail.com).';
  }
  if (isGmailHost && smtpPass.length !== 16) {
    return 'For Gmail, SMTP_PASS must be a 16-character App Password (not your normal Gmail login password). Create one in Google Account -> Security -> 2-Step Verification -> App passwords.';
  }
  if (responseCode === 534 || /application-specific password/i.test(rawMessage)) {
    return 'Gmail requires 2-Step Verification and a 16-character App Password for SMTP_PASS.';
  }
  if (isGmailHost) {
    return 'Gmail rejected the login. Confirm the 16-character App Password in SMTP_PASS was created inside the exact same Google account entered in SMTP_USER.';
  }
  return 'Email server rejected the SMTP_USER / SMTP_PASS login. Double-check your credentials in Settings -> Secrets.';
}

const NOTIFY_RATE_MAX = 6;
const notifyRateBuckets = new Map<string, {count: number; resetAt: number}>();
const AUTO_REPLY_COOLDOWN_MS = 10 * 60_000;
const autoReplyCooldowns = new Map<string, number>();

function isNotifyRateLimited(ip: string): boolean {
  const now = Date.now();
  if (notifyRateBuckets.size > 500) {
    for (const [key, val] of notifyRateBuckets) {
      if (now > val.resetAt) notifyRateBuckets.delete(key);
    }
  }
  const bucket = notifyRateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    notifyRateBuckets.set(ip, {count: 1, resetAt: now + RATE_WINDOW_MS});
    return false;
  }
  if (bucket.count >= NOTIFY_RATE_MAX) {
    return true;
  }
  bucket.count += 1;
  return false;
}

function canSendAutoReply(recipientEmail: string): boolean {
  const key = recipientEmail.trim().toLowerCase();
  const now = Date.now();
  if (autoReplyCooldowns.size > 500) {
    for (const [k, expiresAt] of autoReplyCooldowns) {
      if (now > expiresAt) autoReplyCooldowns.delete(k);
    }
  }
  const expiresAt = autoReplyCooldowns.get(key);
  if (expiresAt && now < expiresAt) {
    return false;
  }
  autoReplyCooldowns.set(key, now + AUTO_REPLY_COOLDOWN_MS);
  return true;
}

function buildAutoReplyEmail(params: {
  notifyEmail: string;
  recipientName: string;
  referenceCode: string;
  kindLabel: string;
  summaryRows: {label: string; value: string}[];
  nextStepText: string;
  contactLine?: string;
  hoursLine?: string;
}): {subject: string; text: string; html: string} {
  // Strip any URL-like fragments from user-entered names to prevent spam reflection.
  const safeName = params.recipientName
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/www\.\S+/gi, '')
    .trim()
    .slice(0, 80) || 'there';

  const subject = `We received your request (${params.referenceCode}) — KAINO TECH SOFTWARE SOLUTION`;

  const textSummary = params.summaryRows
    .map((row) => `- ${row.label}: ${row.value}`)
    .join('\n');

  const text = [
    `Hello ${safeName},`,
    ``,
    `Your ${params.kindLabel} has been received.`,
    `Our team is reviewing your details and will contact you soon through email—typically within one business day.`,
    ``,
    `Submission Summary`,
    `- Reference ID: ${params.referenceCode}`,
    textSummary,
    ``,
    `What happens next`,
    params.nextStepText,
    ``,
    `If you need to share additional information, simply reply to this email or write to ${params.notifyEmail}.`,
    ``,
    `Warm regards,`,
    `KAINO TECH SOFTWARE SOLUTION`,
    `Global Software Delivery Studio`,
    params.contactLine || `Email: ${params.notifyEmail} | Phone: +1 (800) 555-0148`,
    `Hours: ${params.hoursLine || 'Mon–Fri, 09:00–18:30'}`,
  ].join('\n');

  const htmlRows = params.summaryRows
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#52525b;font-size:13px;width:150px;">${escapeHtml(row.label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#18181b;font-size:13px;font-weight:600;">${escapeHtml(row.value)}</td>
        </tr>`,
    )
    .join('');

  const html = `
    <div style="margin:0;padding:24px 12px;background-color:#f4f4f5;font-family:'Public Sans',Arial,sans-serif;color:#18181b;">
      <table role="presentation" style="max-width:600px;width:100%;margin:0 auto;border-collapse:collapse;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#0f172a;padding:24px 28px;border-bottom:3px solid #1d4ed8;">
            <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#93c5fd;font-weight:600;">KAINO TECH SOFTWARE SOLUTION</p>
            <h1 style="margin:8px 0 0;font-size:20px;line-height:1.3;color:#ffffff;font-weight:700;">Your request has been received</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:28px;">
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#18181b;">Hello <strong>${escapeHtml(safeName)}</strong>,</p>
            <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#3f3f46;">
              Thank you for contacting <strong>KAINO TECH SOFTWARE SOLUTION</strong>. Your ${escapeHtml(params.kindLabel)} has been received, and we will contact you soon through email—typically within <strong>one business day</strong>.
            </p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 20px;margin:0 0 22px;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#1d4ed8;font-weight:700;">Confirmation Summary</p>
              <table role="presentation" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#52525b;font-size:13px;width:150px;">Reference ID</td>
                  <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#18181b;font-size:13px;font-weight:700;font-family:monospace;">${escapeHtml(params.referenceCode)}</td>
                </tr>
                ${htmlRows}
              </table>
            </div>
            <div style="border-left:3px solid #1d4ed8;padding:4px 0 4px 14px;margin:0 0 22px;">
              <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.05em;">What Happens Next</p>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#52525b;">${escapeHtml(params.nextStepText)}</p>
            </div>
            <p style="margin:0;font-size:13px;line-height:1.6;color:#52525b;">
              Have extra details to share? Simply reply directly to this email or contact us at
              <a href="mailto:${escapeHtml(params.notifyEmail)}" style="color:#1d4ed8;font-weight:600;text-decoration:none;">${escapeHtml(params.notifyEmail)}</a>.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#f8fafc;border-top:1px solid #e4e4e7;padding:18px 28px;">
            <p style="margin:0;font-size:12px;font-weight:600;color:#18181b;">KAINO TECH SOFTWARE SOLUTION</p>
            <p style="margin:4px 0 0;font-size:11px;color:#71717a;">${escapeHtml(params.hoursLine || 'Mon–Fri, 09:00–18:30')} · ${escapeHtml(params.contactLine || '+1 (800) 555-0148')}</p>
            <p style="margin:8px 0 0;font-size:11px;color:#a1a1aa;">This is an automated confirmation receipt sent because a request was submitted using your email address.</p>
          </td>
        </tr>
      </table>
    </div>
  `;

  return {subject, text, html};
}

const SAFE_EMAIL_REGEX = /^[^\s@<>()\\,;:\r\n]+@[^\s@<>()\\,;:\r\n]+\.[^\s@<>()\\,;:\r\n]+$/;
const SAFE_REF_REGEX = /^INQ-[A-Z0-9]{4,12}$/;
const ALLOWED_BUDGETS = new Set(['Under ₹5L', '₹5L – ₹15L', '₹15L – ₹40L', '₹40L+']);

function sanitizeSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\0]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const rateBuckets = new Map<string, {count: number; resetAt: number}>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, val] of rateBuckets) {
      if (now > val.resetAt) rateBuckets.delete(key);
    }
  }
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, {count: 1, resetAt: now + RATE_WINDOW_MS});
    return false;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    return true;
  }
  bucket.count += 1;
  return false;
}

function validateMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_HISTORY_MESSAGES) {
    return null;
  }
  const cleaned: IncomingMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as {role?: unknown}).role;
    const text = (item as {text?: unknown}).text;
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
      return null;
    }
    const trimmed = text.trim();
    const limit = role === 'user' ? MAX_USER_MESSAGE_LENGTH : MAX_ASSISTANT_MESSAGE_LENGTH;
    if (!trimmed) {
      return null;
    }
    if (role === 'user' && trimmed.length > limit) {
      return null;
    }
    cleaned.push({
      role,
      text: trimmed.length > limit ? trimmed.slice(0, limit) : trimmed,
    });
  }
  if (cleaned[cleaned.length - 1].role !== 'user') {
    return null;
  }
  return cleaned;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({limit: '64kb'}));
app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({error: 'Invalid JSON request body.'});
    return;
  }
  next(err);
});

const apiKey = process.env.GEMINI_API_KEY?.trim();
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {'User-Agent': 'aistudio-build'},
        timeout: 15_000,
      },
    })
  : null;

interface LiveContactInfo {
  emails: string[];
  phones: string[];
  hoursLabel: string;
  deliveryLine1: string;
}

const DEFAULT_LIVE_CONTACT: LiveContactInfo = {
  emails: ['kainotechsoftware@gmail.com'],
  phones: ['+1 (800) 555-0148'],
  hoursLabel: 'Consultation Hours (Mon–Fri, 09:00–18:30)',
  deliveryLine1: 'Global Software Delivery Studio',
};

let cachedContactInfo: {data: LiveContactInfo; expiresAt: number} | null = null;
const FIREBASE_CONFIG_PATH = path.resolve(import.meta.dirname, 'firebase-applet-config.json');

function readFirestoreDocUrl(): string | null {
  try {
    if (!fs.existsSync(FIREBASE_CONFIG_PATH)) return null;
    const cfg = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    if (!cfg.projectId || !cfg.firestoreDatabaseId) return null;
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/siteContent/contact`;
  } catch {
    return null;
  }
}

async function getLiveContactInfo(): Promise<LiveContactInfo> {
  if (cachedContactInfo && Date.now() < cachedContactInfo.expiresAt) {
    return cachedContactInfo.data;
  }
  const url = readFirestoreDocUrl();
  if (!url) return DEFAULT_LIVE_CONTACT;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2_000);
  try {
    const res = await fetch(url, {signal: ctrl.signal});
    if (!res.ok) {
      cachedContactInfo = {data: DEFAULT_LIVE_CONTACT, expiresAt: Date.now() + 30_000};
      return DEFAULT_LIVE_CONTACT;
    }
    const json = (await res.json()) as {
      fields?: Record<string, {stringValue?: string}>;
    };
    const f = json.fields ?? {};
    const str = (key: string) => (typeof f[key]?.stringValue === 'string' ? f[key].stringValue.trim() : '');
    const emails = [str('email'), str('secondaryEmail')].filter(Boolean);
    const phones = [str('phone'), str('secondaryPhone'), str('tertiaryPhone')].filter(Boolean);
    const data: LiveContactInfo = {
      emails: emails.length > 0 ? emails : DEFAULT_LIVE_CONTACT.emails,
      phones: phones.length > 0 ? phones : DEFAULT_LIVE_CONTACT.phones,
      hoursLabel: str('hoursLabel') || DEFAULT_LIVE_CONTACT.hoursLabel,
      deliveryLine1: str('deliveryLine1') || DEFAULT_LIVE_CONTACT.deliveryLine1,
    };
    cachedContactInfo = {data, expiresAt: Date.now() + 60_000};
    return data;
  } catch {
    return cachedContactInfo?.data ?? DEFAULT_LIVE_CONTACT;
  } finally {
    clearTimeout(timer);
  }
}

app.post('/api/chat', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Too many messages sent in a short window. Please wait a moment and try again.',
    });
    return;
  }

  const messages = validateMessages(req.body?.messages);
  if (!messages) {
    res.status(400).json({
      error: 'Please enter a valid message under 2,000 characters.',
    });
    return;
  }

  if (!ai) {
    res.status(503).json({
      error: 'The chat service is not configured yet. Please reach us directly via the Contact page.',
    });
    return;
  }

  const abortController = new AbortController();
  const timeoutTimer = setTimeout(() => abortController.abort(), 16_000);

  try {
    const input = messages.map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{type: 'text' as const, text: msg.text}],
    }));

    const timeoutPromise = new Promise<never>((_, reject) => {
      abortController.signal.addEventListener(
        'abort',
        () => reject(new Error('CHAT_UPSTREAM_TIMEOUT')),
        {once: true},
      );
    });

    const liveContact = await getLiveContactInfo();
    const dynamicInstruction = `${SYSTEM_INSTRUCTION}

Current live contact details (prefer these if asked for email, phone, or hours):
- Delivery Studio: ${liveContact.deliveryLine1}
- Contact Email(s): ${liveContact.emails.join(', ')}
- Phone Number(s): ${liveContact.phones.join(', ')}
- Hours: ${liveContact.hoursLabel}
- Project Budget Tiers (INR): Under ₹5L, ₹5L – ₹15L, ₹15L – ₹40L, ₹40L+`;

    const interaction = await Promise.race([
      ai.interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input,
          system_instruction: dynamicInstruction,
          store: false,
        },
        {signal: abortController.signal},
      ),
      timeoutPromise,
    ]);

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'Unable to generate a response right now. Please try asking again.',
      });
      return;
    }

    res.json({reply});
  } catch (err: unknown) {
    const isTimeout =
      (err instanceof Error &&
        (err.message === 'CHAT_UPSTREAM_TIMEOUT' ||
          err.name === 'AbortError' ||
          /timed out|timeout/i.test(err.message))) ||
      (typeof err === 'object' && err !== null && 'name' in err && err.name === 'TimeoutError');

    if (isTimeout) {
      res.status(504).json({
        error: 'The assistant took too long to respond. Please try sending your message again.',
      });
      return;
    }

    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const message =
      status === 429
        ? 'The assistant is briefly busy due to rate limits. Please try again in a few seconds.'
        : status === 401 || status === 403
          ? 'The chat service credentials could not be verified. Please contact support.'
          : 'Something went wrong reaching our assistant. Please try again shortly.';
    res.status(status >= 400 && status < 600 ? status : 500).json({error: message});
  } finally {
    clearTimeout(timeoutTimer);
  }
});

app.post('/api/notify', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (isNotifyRateLimited(clientIp)) {
    res.status(429).json({
      sent: false,
      reason: 'rate_limited',
      error: 'Too many requests in a short window. Please wait a minute.',
    });
    return;
  }

  const body = req.body;
  if (!body || typeof body !== 'object') {
    res.status(400).json({sent: false, reason: 'invalid_payload'});
    return;
  }

  const type = (body as {type?: unknown}).type;
  const referenceCode = sanitizeSingleLine((body as {referenceCode?: unknown}).referenceCode, 20);
  if (!SAFE_REF_REGEX.test(referenceCode)) {
    res.status(400).json({sent: false, reason: 'invalid_reference'});
    return;
  }

  let subject = '';
  let replyTo = '';
  let textContent = '';
  let htmlContent = '';
  let autoReplyEmail: {subject: string; text: string; html: string} | null = null;

  const smtp = getSmtpConfig();

  if (type === 'contact') {
    const name = sanitizeSingleLine((body as {name?: unknown}).name, 120);
    const company = sanitizeSingleLine((body as {company?: unknown}).company, 120) || 'Independent';
    const email = sanitizeSingleLine((body as {email?: unknown}).email, 160);
    const phone = sanitizeSingleLine((body as {phone?: unknown}).phone, 40);
    const phoneDigits = phone.replace(/\D/g, '');
    const topic = sanitizeSingleLine((body as {topic?: unknown}).topic, 120);
    const budget = sanitizeSingleLine((body as {budget?: unknown}).budget, 40);
    const message = sanitizeMultiline((body as {message?: unknown}).message, 3000);

    if (
      !name ||
      !SAFE_EMAIL_REGEX.test(email) ||
      !/^[+0-9()\s-]+$/.test(phone) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15 ||
      !topic ||
      !ALLOWED_BUDGETS.has(budget) ||
      message.length < 10
    ) {
      res.status(400).json({sent: false, reason: 'invalid_fields'});
      return;
    }

    subject = `[${referenceCode}] New Inquiry: ${topic} — ${company}`;
    replyTo = email;
    textContent = [
      `New Project Inquiry — KAINO TECH SOFTWARE SOLUTION`,
      `Reference: ${referenceCode}`,
      `Name: ${name}`,
      `Company: ${company}`,
      `Email: ${email}`,
      `Contact Number: ${phone}`,
      `Topic: ${topic}`,
      `Budget: ${budget}`,
      ``,
      `Project Details:`,
      message,
    ].join('\n');

    htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:600px;color:#18181b;line-height:1.6;">
        <h2 style="margin:0 0 12px;color:#1d4ed8;">New Project Inquiry (${escapeHtml(referenceCode)})</h2>
        <table style="border-collapse:collapse;width:100%;margin-bottom:16px;font-size:14px;">
          <tr><td style="padding:6px 0;color:#52525b;width:130px;"><strong>Name</strong></td><td>${escapeHtml(name)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Company</strong></td><td>${escapeHtml(company)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Email</strong></td><td>${escapeHtml(email)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Contact Number</strong></td><td>${escapeHtml(phone)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Topic</strong></td><td>${escapeHtml(topic)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Budget</strong></td><td>${escapeHtml(budget)}</td></tr>
        </table>
        <div style="background:#f4f4f5;border:1px solid #e4e4e7;border-radius:8px;padding:14px;white-space:pre-wrap;font-size:14px;">${escapeHtml(message)}</div>
      </div>
    `;

    const liveContact = await getLiveContactInfo();
    const emailDisplay = liveContact.emails.join(', ') || smtp.notifyEmail;
    const phoneDisplay = liveContact.phones.join(' / ');
    autoReplyEmail = buildAutoReplyEmail({
      notifyEmail: smtp.notifyEmail,
      recipientName: name,
      referenceCode,
      kindLabel: 'project inquiry',
      summaryRows: [
        {label: 'Contact Number', value: phone},
        {label: 'Inquiry Topic', value: topic},
        {label: 'Estimated Budget', value: budget},
      ],
      nextStepText:
        'A solutions lead will review your scope and follow up via email with recommended next steps and discovery call availability.',
      contactLine: `${emailDisplay}${phoneDisplay ? ` · ${phoneDisplay}` : ''}`,
      hoursLine: `${liveContact.deliveryLine1} · ${liveContact.hoursLabel}`,
    });
  } else {
    res.status(400).json({sent: false, reason: 'invalid_type'});
    return;
  }

  if (!smtp.configured) {
    res.json({
      sent: false,
      autoReplySent: false,
      reason: 'not_configured',
      hint: 'Add SMTP_USER and SMTP_PASS (a 16-character Gmail App Password) in Settings -> Secrets to enable automatic emails.',
    });
    return;
  }

  if (
    lastAuthFailure &&
    lastAuthFailure.signature === smtp.signature &&
    Date.now() < lastAuthFailure.expiresAt
  ) {
    res.json({
      sent: false,
      autoReplySent: false,
      reason: 'auth_failed',
      hint: lastAuthFailure.hint,
    });
    return;
  }

  let transporter = createTransporter(smtp.smtpHost, smtp.smtpPort, smtp.smtpUser, smtp.smtpPass);

  const sendBoth = async (activeTransporter: ReturnType<typeof createTransporter>) => {
    await activeTransporter.sendMail({
      from: `"KAINO TECH Website" <${smtp.smtpUser}>`,
      to: smtp.notifyEmail,
      replyTo,
      subject,
      text: textContent,
      html: htmlContent,
    });

    let autoReplySent = false;
    if (
      autoReplyEmail &&
      replyTo.toLowerCase() !== smtp.notifyEmail.toLowerCase() &&
      canSendAutoReply(replyTo)
    ) {
      try {
        await activeTransporter.sendMail({
          from: `"KAINO TECH SOFTWARE SOLUTION" <${smtp.smtpUser}>`,
          to: replyTo,
          replyTo: smtp.notifyEmail,
          subject: autoReplyEmail.subject,
          text: autoReplyEmail.text,
          html: autoReplyEmail.html,
        });
        autoReplySent = true;
      } catch (replyErr: unknown) {
        console.warn(
          'Auto-reply confirmation failed:',
          replyErr instanceof Error ? replyErr.message : 'Unknown SMTP error',
        );
      }
    }
    return autoReplySent;
  };

  try {
    const autoReplySent = await sendBoth(transporter);
    lastAuthFailure = null;
    res.json({sent: true, autoReplySent});
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
    const responseCode =
      typeof err === 'object' && err !== null && 'responseCode' in err
        ? Number(err.responseCode)
        : undefined;
    const message = err instanceof Error ? err.message : 'Unknown SMTP error';

    // Retry once via STARTTLS port 587 if port 465 fails to connect on Gmail.
    if (
      smtp.isGmailHost &&
      smtp.smtpPort === 465 &&
      (code === 'ETIMEDOUT' || code === 'ECONNECTION' || code === 'ESOCKET')
    ) {
      try {
        transporter = createTransporter(smtp.smtpHost, 587, smtp.smtpUser, smtp.smtpPass);
        const autoReplySent = await sendBoth(transporter);
        lastAuthFailure = null;
        res.json({sent: true, autoReplySent});
        return;
      } catch {
        // Fall through to structured warning below
      }
    }

    if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
      const hint = classifySmtpAuthHint(
        smtp.isGmailHost,
        smtp.smtpUser,
        smtp.smtpPass,
        message,
        responseCode,
      );
      lastAuthFailure = {
        signature: smtp.signature,
        hint,
        expiresAt: Date.now() + AUTH_RETRY_COOLDOWN_MS,
      };
      console.warn(`Email notification skipped (${code || responseCode}): ${hint}`);
      res.json({sent: false, autoReplySent: false, reason: 'auth_failed', hint});
      return;
    }

    console.warn('Email notification failed:', code || message);
    res.json({
      sent: false,
      autoReplySent: false,
      reason: 'send_failed',
      hint: 'Could not reach the email server right now. Your request has been saved.',
    });
  }
});

const FALLBACK_SITE_ORIGIN =
  'https://ais-pre-n4dmkxu7phbzrqnkujbygj-747806951125.asia-southeast1.run.app';

function getSafeSiteOrigin(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to request host check
    }
  }
  const host = (req.get('host') || '').trim();
  if (host && /^[a-zA-Z0-9.:-]+$/.test(host)) {
    const proto = req.protocol === 'https' ? 'https' : 'http';
    return `${proto}://${host}`;
  }
  return FALLBACK_SITE_ORIGIN;
}

app.get('/sitemap.xml', (req, res) => {
  const origin = escapeHtml(getSafeSiteOrigin(req));
  const lastmod = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(xml);
});

app.get('/robots.txt', (req, res) => {
  const origin = getSafeSiteOrigin(req);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
});

async function startServer() {
  if (!IS_PROD) {
    const publicAssetsDir = path.resolve(import.meta.dirname, 'public/assets');
    if (fs.existsSync(publicAssetsDir)) {
      app.use('/assets', express.static(publicAssetsDir, {maxAge: '1d'}));
    }
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders: (res, filePath) => {
            if (filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        }),
      );
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KAINO TECH server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
