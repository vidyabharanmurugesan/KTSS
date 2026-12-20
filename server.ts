import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {GoogleGenAI} from '@google/genai';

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
- Candidates can click "Send Appointment / Apply" on the Careers page to book a preferred interview date and time slot directly.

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

async function startServer() {
  if (!IS_PROD) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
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
