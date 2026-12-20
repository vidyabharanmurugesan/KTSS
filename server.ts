import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {GoogleGenAI} from '@google/genai';
import nodemailer from 'nodemailer';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = `You are the official Client Concierge chatbot for KAINO TECH SOFTWARE SOLUTION.
Your job is to warmly welcome customers, introduce the company clearly, answer questions accurately, and guide visitors toward the right service, product, process stage, career appointment, or contact form.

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

Careers Page:
- Open roles include Senior Full-Stack Web Engineer, Android Mobile Application Engineer, AI Models & Agent Systems Engineer, and Technical Product & Solutions Lead.
- Candidates can click "Send Appointment / Apply" on the Careers page to book a preferred interview date and time slot directly; every application and Contact inquiry is delivered straight into the KAINO TECH team inbox.

Response style:
- Be welcoming, concise, clear, and executive (typically 2–4 short sentences or up to 5 crisp bullet points using plain dashes).
- Never use raw HTML or markdown tables.
- When helpful, invite the customer to explore the Services, Products, Careers, or Contact page to start Discovery & Technical Scoping.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

const MAX_HISTORY_MESSAGES = 24;
const MAX_USER_MESSAGE_LENGTH = 2000;
const MAX_ASSISTANT_MESSAGE_LENGTH = 8000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 24;

const NOTIFY_EMAIL = (process.env.NOTIFY_EMAIL || 'kainotechsoftware@gmail.com').trim();
const SMTP_HOST = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
const SMTP_PORT = Number(process.env.SMTP_PORT) || 465;
const SMTP_USER = process.env.SMTP_USER?.trim() || '';
const SMTP_PASS = process.env.SMTP_PASS?.trim() || '';

const mailTransporter =
  SMTP_USER && SMTP_PASS
    ? nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      })
    : null;

const NOTIFY_RATE_MAX = 6;
const notifyRateBuckets = new Map<string, {count: number; resetAt: number}>();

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

const SAFE_EMAIL_REGEX = /^[^\s@<>()\\,;:\r\n]+@[^\s@<>()\\,;:\r\n]+\.[^\s@<>()\\,;:\r\n]+$/;
const SAFE_REF_REGEX = /^(INQ|APP)-[A-Z0-9]{4,12}$/;
const SAFE_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const ALLOWED_BUDGETS = new Set(['Under $15k', '$15k – $40k', '$40k – $100k', '$100k+']);
const ALLOWED_SLOTS = new Set(['10:00 AM', '11:30 AM', '02:30 PM', '04:30 PM']);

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

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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
app.set('trust proxy', 1);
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
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    })
  : null;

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

  try {
    const input = messages.map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{type: 'text' as const, text: msg.text}],
    }));

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: {thinking_level: 'low'},
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'Unable to generate a response right now. Please try asking again.',
      });
      return;
    }

    res.json({reply});
  } catch (err: unknown) {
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

  if (type === 'contact') {
    const name = sanitizeSingleLine((body as {name?: unknown}).name, 120);
    const company = sanitizeSingleLine((body as {company?: unknown}).company, 120) || 'Independent';
    const email = sanitizeSingleLine((body as {email?: unknown}).email, 160);
    const topic = sanitizeSingleLine((body as {topic?: unknown}).topic, 120);
    const budget = sanitizeSingleLine((body as {budget?: unknown}).budget, 40);
    const message = sanitizeMultiline((body as {message?: unknown}).message, 3000);

    if (
      !name ||
      !SAFE_EMAIL_REGEX.test(email) ||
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
          <tr><td style="padding:6px 0;color:#52525b;width:120px;"><strong>Name</strong></td><td>${escapeHtml(name)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Company</strong></td><td>${escapeHtml(company)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Email</strong></td><td>${escapeHtml(email)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Topic</strong></td><td>${escapeHtml(topic)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Budget</strong></td><td>${escapeHtml(budget)}</td></tr>
        </table>
        <div style="background:#f4f4f5;border:1px solid #e4e4e7;border-radius:8px;padding:14px;white-space:pre-wrap;font-size:14px;">${escapeHtml(message)}</div>
      </div>
    `;
  } else if (type === 'career') {
    const fullName = sanitizeSingleLine((body as {fullName?: unknown}).fullName, 120);
    const email = sanitizeSingleLine((body as {email?: unknown}).email, 160);
    const phone = sanitizeSingleLine((body as {phone?: unknown}).phone, 40);
    const roleTitle = sanitizeSingleLine((body as {roleTitle?: unknown}).roleTitle, 140);
    const appointmentDate = sanitizeSingleLine(
      (body as {appointmentDate?: unknown}).appointmentDate,
      20,
    );
    const appointmentSlot = sanitizeSingleLine(
      (body as {appointmentSlot?: unknown}).appointmentSlot,
      20,
    );
    const rawPortfolio = sanitizeSingleLine((body as {portfolioUrl?: unknown}).portfolioUrl, 400);
    const portfolioUrl = rawPortfolio && isSafeHttpUrl(rawPortfolio) ? rawPortfolio : '';
    const note = sanitizeMultiline((body as {note?: unknown}).note, 2000);

    if (
      !fullName ||
      !SAFE_EMAIL_REGEX.test(email) ||
      phone.length < 7 ||
      !roleTitle ||
      !SAFE_DATE_REGEX.test(appointmentDate) ||
      !ALLOWED_SLOTS.has(appointmentSlot)
    ) {
      res.status(400).json({sent: false, reason: 'invalid_fields'});
      return;
    }

    subject = `[${referenceCode}] Career Application: ${roleTitle} — ${fullName}`;
    replyTo = email;
    textContent = [
      `New Career Application & Appointment — KAINO TECH SOFTWARE SOLUTION`,
      `Reference: ${referenceCode}`,
      `Candidate: ${fullName}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Role: ${roleTitle}`,
      `Preferred Appointment: ${appointmentDate} at ${appointmentSlot}`,
      ...(portfolioUrl ? [`Portfolio / Resume: ${portfolioUrl}`] : []),
      ...(note ? [``, `Note:`, note] : []),
    ].join('\n');

    htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:600px;color:#18181b;line-height:1.6;">
        <h2 style="margin:0 0 12px;color:#1d4ed8;">New Career Application (${escapeHtml(referenceCode)})</h2>
        <table style="border-collapse:collapse;width:100%;margin-bottom:16px;font-size:14px;">
          <tr><td style="padding:6px 0;color:#52525b;width:140px;"><strong>Candidate</strong></td><td>${escapeHtml(fullName)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Email</strong></td><td>${escapeHtml(email)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Phone</strong></td><td>${escapeHtml(phone)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Role</strong></td><td>${escapeHtml(roleTitle)}</td></tr>
          <tr><td style="padding:6px 0;color:#52525b;"><strong>Appointment</strong></td><td>${escapeHtml(appointmentDate)} at ${escapeHtml(appointmentSlot)}</td></tr>
          ${
            portfolioUrl
              ? `<tr><td style="padding:6px 0;color:#52525b;"><strong>Portfolio / Resume</strong></td><td><a href="${escapeHtml(portfolioUrl)}">${escapeHtml(portfolioUrl)}</a></td></tr>`
              : ''
          }
        </table>
        ${
          note
            ? `<div style="background:#f4f4f5;border:1px solid #e4e4e7;border-radius:8px;padding:14px;white-space:pre-wrap;font-size:14px;">${escapeHtml(note)}</div>`
            : ''
        }
      </div>
    `;
  } else {
    res.status(400).json({sent: false, reason: 'invalid_type'});
    return;
  }

  if (!mailTransporter) {
    res.json({sent: false, reason: 'not_configured'});
    return;
  }

  try {
    await mailTransporter.sendMail({
      from: `"KAINO TECH Website" <${SMTP_USER}>`,
      to: NOTIFY_EMAIL,
      replyTo,
      subject,
      text: textContent,
      html: htmlContent,
    });
    res.json({sent: true});
  } catch (err: unknown) {
    console.error(
      'Email notification failed:',
      err instanceof Error ? err.message : 'Unknown SMTP error',
    );
    res.status(502).json({sent: false, reason: 'send_failed'});
  }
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
