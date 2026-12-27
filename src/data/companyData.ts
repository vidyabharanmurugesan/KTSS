import {
  AboutContent,
  CaseStudy,
  ContactContent,
  HomeContent,
  HomeMetrics,
  ProcessPhase,
  ServiceItem,
  SoftwareProduct,
} from '../types';

export const ASSETS = {
  aboutTeam: '/src/assets/images/about_team_studio_1797065658336.jpg',
};

export const DEFAULT_HOME_METRICS: HomeMetrics = {
  systemsValue: '48+',
  systemsLabel: 'Web, Android & AI systems in production',
  availabilityValue: '99.98%',
  availabilityLabel: 'Measured annual service availability',
  productsSuffix: 'Core',
  productsLabel: 'Developed software products in release',
  sprintValue: '14 Days',
  sprintLabel: 'Predictable sprint delivery cadence',
};

export const DEFAULT_HOME_CONTENT: HomeContent = {
  heroKicker: 'KAINO TECH SOFTWARE SOLUTION · Global Delivery',
  heroHeadline:
    'Reliable software, mobile apps, and AI systems engineered for production.',
  heroDescription:
    'We partner with ambitious businesses to build custom Web Applications, Websites, Android Mobile Applications, AI Models, and autonomous AI Agents—alongside our own developed software products.',
  heroFootnote:
    'Web Application · Website · Android Mobile Application · AI Models · AI Agents',
  capabilitiesEyebrow: 'Engineering Capabilities',
  capabilitiesHeading: 'Focused software, mobile, and AI practices',
  productsSectionEyebrow: 'In-House Developed Products',
  productsSectionHeading: 'Software products built by KAINO TECH',
  caseStudiesEyebrow: 'Client Outcomes',
  caseStudiesHeading: 'Measured impact across production deployments',
  ctaEyebrow: 'Start a Conversation',
  ctaHeading: 'Select what you are building next',
  ctaDescription:
    'Choose a track below to open our project inquiry builder with your topic pre-configured. Our engineering leads respond within one business day.',
  caseStudies: [
    {
      id: 'fintech-web-platform',
      client: 'Veridian Clearing Systems',
      sector: 'Web Application & AI Models',
      title: 'Automated Multi-Entity Reconciliation & Document Extraction Platform',
      challenge:
        'Operations teams spent 35+ hours each week manually extracting figures from multi-format settlement statements.',
      outcome:
        'Delivered a custom Web Application paired with a calibrated document AI model and human verification queue.',
      metric: '-78% reconciliation cycle time',
      timeframe: 'Measured over 90 days post-launch',
    },
    {
      id: 'android-field-fleet',
      client: 'Meridian Field Logistics',
      sector: 'Android Mobile & AI Agents',
      title: 'Offline Android Dispatch App with Automated Ticket Routing Agents',
      challenge:
        'Field technicians struggled with dropped mobile connectivity and slow manual support escalations.',
      outcome:
        'Shipped a native Android Mobile Application backed by an AI Agent triage pipeline for instant route updates.',
      metric: '+112% faster field ticket closure',
      timeframe: 'First 6 months in production',
    },
  ],
};

export const DEFAULT_ABOUT_CONTENT: AboutContent = {
  eyebrow: 'About Us · KAINO TECH SOFTWARE SOLUTION',
  headline: 'An engineering company built on calm execution and accountable teams.',
  description:
    'KAINO TECH SOFTWARE SOLUTION brings senior software architects, Android mobile engineers, and applied AI specialists together under one roof. Whether we are building custom client software or advancing our in-house products, every engagement stays directly in the hands of the team that writes and supports the code.',
  imageAlt:
    'KAINO TECH SOFTWARE SOLUTION engineering and design team collaborating in studio',
  timelineEyebrow: 'Company Trajectory',
  timelineHeading: 'How KAINO TECH evolved',
  milestones: [
    {
      year: '2021',
      title: 'Foundation of KAINO TECH SOFTWARE SOLUTION',
      detail:
        'Started as an independent software engineering practice focused on custom Web Applications and Websites for growing businesses.',
    },
    {
      year: '2023',
      title: 'Android Mobile & Multi-Platform Expansion',
      detail:
        'Expanded into native Kotlin Android Mobile Applications and resilient cloud-backed systems for enterprise field teams.',
    },
    {
      year: '2025',
      title: 'AI Models, AI Agents & Developed Products',
      detail:
        'Launched our applied AI engineering division alongside KainoFlow, KainoDroid, and KainoMind software products.',
    },
    {
      year: '2026',
      title: '48+ Production Deployments Worldwide',
      detail:
        'Operating dedicated engineering squads across Web Applications, Websites, Android Apps, AI Models, and AI Agents.',
    },
  ],
  principlesEyebrow: 'Operating Philosophy',
  principlesHeading: 'Principles that guide every release',
  principles: [
    {
      number: '01',
      title: 'Clarity Before Code',
      description:
        'Every engagement begins by mapping real operational bottlenecks before a single architecture diagram or model pipeline is drafted.',
    },
    {
      number: '02',
      title: 'Measurable Craft',
      description:
        'We judge software by execution speed, reliability, and team adoption—never by feature bloat or visual gimmicks.',
    },
    {
      number: '03',
      title: 'Long-Term Ownership',
      description:
        'We build systems and AI workflows we are proud to support years after launch, complete with documentation and clean handover.',
    },
  ],
  ctaHeading: 'Ready to plan your next software system?',
  ctaDescription:
    'Speak directly with our engineering leadership to scope timelines, architecture, and delivery milestones.',
  ctaButtonLabel: 'Contact Leadership',
};

export const DEFAULT_CONTACT_CONTENT: ContactContent = {
  eyebrow: 'Contact · KAINO TECH SOFTWARE SOLUTION',
  headline: 'Start a technical conversation with our team.',
  description:
    'Tell us about the system you want to build or request a tailored product walkthrough. Every inquiry is saved directly to the KAINO TECH inbox for our engineering leads.',
  emailLabel: 'Direct Engineering & Product Desk',
  email: 'kainotechsoftware@gmail.com',
  secondaryEmail: '',
  hoursLabel: 'Consultation Hours (Mon–Fri, 09:00–18:30)',
  phone: '+1 (800) 555-0148',
  secondaryPhone: '',
  tertiaryPhone: '',
  deliveryLabel: 'Delivery Model',
  deliveryLine1: 'Global Software Delivery Studio',
  deliveryLine2: 'Remote Collaboration & Enterprise On-Site',
  formHeading: 'Project & Product Inquiry Form',
  formSubtitle: 'Average response time: under 1 business day.',
  submitLabel: 'Send Inquiry to KAINO TECH',
};

export const SERVICE_CATEGORY_PRESETS = [
  {id: 'web-mobile', label: 'Web & Mobile', filterLabel: 'Web & Android Mobile'},
  {id: 'ai-systems', label: 'AI Models & Agents', filterLabel: 'AI Models & AI Agents'},
] as const;

export function formatServiceCategoryLabel(category: string, verbose = false): string {
  const preset = SERVICE_CATEGORY_PRESETS.find((item) => item.id === category);
  if (preset) return verbose ? preset.filterLabel : preset.label;
  return category.trim() || 'Other';
}

export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'web-application',
    number: '01',
    title: 'Web Application',
    category: 'web-mobile',
    summary:
      'Full-stack SaaS portals, internal enterprise dashboards, and high-throughput web platforms engineered for daily operational reliability and clean scalability.',
    deliverables: [
      'Modular React & TypeScript architecture',
      'Role-based access control & secure REST/GraphQL APIs',
      'Automated testing & zero-downtime cloud deployment',
    ],
    outcomeMetric: '42% faster team workflow throughput',
    timeline: '6–12 weeks',
    technologies: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
  },
  {
    id: 'website',
    number: '02',
    title: 'Website',
    category: 'web-mobile',
    summary:
      'High-speed corporate websites, product launch sites, and responsive business portals crafted for clear brand authority, search visibility, and lead conversion.',
    deliverables: [
      'Responsive desktop & mobile-first layouts',
      'Technical SEO, metadata & Core Web Vitals tuning',
      'Interactive inquiry forms & CMS integration',
    ],
    outcomeMetric: '98+ Lighthouse performance score',
    timeline: '2–5 weeks',
    technologies: ['TypeScript', 'Tailwind CSS', 'Vite', 'SSR / Edge'],
  },
  {
    id: 'android-mobile',
    number: '03',
    title: 'Android Mobile Application',
    category: 'web-mobile',
    summary:
      'Dedicated Android mobile applications built for field operations, consumer services, and enterprise mobility with smooth offline sync and native hardware access.',
    deliverables: [
      'Native Kotlin / Jetpack Compose or cross-platform builds',
      'Biometric authentication & offline local storage',
      'Play Store release pipeline & crash telemetry',
    ],
    outcomeMetric: '99.9% crash-free mobile sessions',
    timeline: '6–10 weeks',
    technologies: ['Kotlin', 'Jetpack Compose', 'Android SDK', 'REST APIs'],
  },
  {
    id: 'ai-models',
    number: '04',
    title: 'AI Models',
    category: 'ai-systems',
    summary:
      'Custom machine learning pipelines, domain-tuned language models, document intelligence, and forecasting models calibrated to your private business data.',
    deliverables: [
      'Data preparation, embedding & retrieval pipelines (RAG)',
      'Model evaluation benchmarks & accuracy guardrails',
      'Private VPC or cloud API inference hosting',
    ],
    outcomeMetric: '3.4x faster document & data processing',
    timeline: '4–10 weeks',
    technologies: ['Python', 'PyTorch', 'Vector Search', 'Model APIs'],
  },
  {
    id: 'ai-agents',
    number: '05',
    title: 'AI Agents',
    category: 'ai-systems',
    summary:
      'Autonomous, tool-connected AI agents that triage support tickets, execute multi-step enterprise approvals, query live databases, and assist human operators safely.',
    deliverables: [
      'Deterministic tool-calling & human-in-the-loop approvals',
      'CRM, ERP, and ticketing system API connectors',
      'Full execution audit trails & latency monitoring',
    ],
    outcomeMetric: '65% reduction in repetitive manual triage',
    timeline: '4–8 weeks',
    technologies: ['Agent Frameworks', 'Function Calling', 'TypeScript', 'Webhooks'],
  },
];

export const DEVELOPED_PRODUCTS: SoftwareProduct[] = [
  {
    id: 'kainoflow-suite',
    code: 'Product 01',
    name: 'KainoFlow Enterprise Suite',
    platform: 'Web Application',
    status: 'Production Release · v3.2',
    tagline: 'Centralized approval routing, operations tracking, and compliance reporting.',
    description:
      'Developed in-house by KAINO TECH SOFTWARE SOLUTION, KainoFlow unifies multi-department approvals, SLA tracking, and real-time operational dashboards into a single secure web application.',
    capabilities: [
      'Configurable multi-stage approval chains with role permissions',
      'Automated SLA escalation alerts and immutable audit logs',
      'Department-level analytics and scheduled CSV/PDF exports',
    ],
    architectureStack: ['React', 'TypeScript', 'PostgreSQL', 'Node.js'],
    deploymentModel: 'Cloud SaaS or Private Enterprise Server',
  },
  {
    id: 'kainodroid-field',
    code: 'Product 02',
    name: 'KainoDroid Field Ops',
    platform: 'Android Mobile',
    status: 'Production Release · v2.4',
    tagline: 'Offline-capable Android workforce and dispatch companion application.',
    description:
      'Purpose-built for distributed field engineers, delivery teams, and site inspectors. KainoDroid Field Ops keeps tasks, digital checklists, and photo verification synchronized even in low-connectivity zones.',
    capabilities: [
      'Offline-first task queue with automatic background sync',
      'Barcode/QR scan verification and digital client sign-off',
      'Encrypted device session storage and instant dispatch alerts',
    ],
    architectureStack: ['Kotlin', 'Jetpack Compose', 'Room DB', 'REST Sync'],
    deploymentModel: 'Managed Enterprise APK & Google Play Private Channel',
  },
  {
    id: 'kainomind-agent',
    code: 'Product 03',
    name: 'KainoMind Agent Studio',
    platform: 'AI Platform',
    status: 'Production Release · v1.8',
    tagline: 'Orchestration platform for enterprise AI models and tool-using AI agents.',
    description:
      'KainoMind enables organizations to deploy private knowledge-grounded AI agents connected safely to internal APIs, support desks, and document repositories with strict human review controls.',
    capabilities: [
      'Grounded document retrieval (RAG) with source citation checks',
      'Scoped API tool permissions and human approval checkpoints',
      'Token cost telemetry and automated response quality evaluation',
    ],
    architectureStack: ['Python', 'TypeScript', 'Vector Index', 'Model APIs'],
    deploymentModel: 'Dedicated VPC Container or Managed Cloud API',
  },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'fintech-web-platform',
    client: 'Veridian Clearing Systems',
    sector: 'Web Application & AI Models',
    title: 'Automated Multi-Entity Reconciliation & Document Extraction Platform',
    challenge:
      'Operations teams spent 35+ hours each week manually extracting figures from multi-format settlement statements.',
    outcome:
      'Delivered a custom Web Application paired with a calibrated document AI model and human verification queue.',
    metric: '-78% reconciliation cycle time',
    timeframe: 'Measured over 90 days post-launch',
  },
  {
    id: 'android-field-fleet',
    client: 'Meridian Field Logistics',
    sector: 'Android Mobile & AI Agents',
    title: 'Offline Android Dispatch App with Automated Ticket Routing Agents',
    challenge:
      'Field technicians struggled with dropped mobile connectivity and slow manual support escalations.',
    outcome:
      'Shipped a native Android Mobile Application backed by an AI Agent triage pipeline for instant route updates.',
    metric: '+112% faster field ticket closure',
    timeframe: 'First 6 months in production',
  },
];

export const LEADERSHIP_PRINCIPLES = [
  {
    number: '01',
    title: 'Clarity Before Code',
    description:
      'Every engagement begins by mapping real operational bottlenecks before a single architecture diagram or model pipeline is drafted.',
  },
  {
    number: '02',
    title: 'Measurable Craft',
    description:
      'We judge software by execution speed, reliability, and team adoption—never by feature bloat or visual gimmicks.',
  },
  {
    number: '03',
    title: 'Long-Term Ownership',
    description:
      'We build systems and AI workflows we are proud to support years after launch, complete with documentation and clean handover.',
  },
];

export const DELIVERY_PROCESS: ProcessPhase[] = [
  {
    id: 'discovery',
    number: '01',
    title: 'Discovery & Technical Scoping',
    shortLabel: 'Discovery',
    duration: 'Week 1',
    summary:
      'We align directly with stakeholders to audit existing workflows, define measurable outcomes, identify integration risks, and document a concrete architecture blueprint before writing production code.',
    deliverables: [
      'Technical specification & boundary map',
      'System architecture & integration diagram',
      'Fixed milestone schedule & risk register',
    ],
    clientRole: 'Two structured scoping workshops to validate business rules and success criteria.',
    exitGate: 'Signed Technical Scope & Architecture Approval',
  },
  {
    id: 'design',
    number: '02',
    title: 'Interface & System Design',
    shortLabel: 'Architecture',
    duration: 'Weeks 2–3',
    summary:
      'UX architects and backend leads co-design interactive prototypes, relational schemas, API contracts, and AI evaluation rubrics so engineering proceeds without costly mid-sprint ambiguity.',
    deliverables: [
      'Interactive UI prototype across desktop & mobile',
      'API specifications & database schema contracts',
      'Security baseline & AI accuracy benchmark plan',
    ],
    clientRole: 'Asynchronous review cycles and one live design walkthrough for sign-off.',
    exitGate: 'Approved Prototype & Data Contract Freeze',
  },
  {
    id: 'engineering',
    number: '03',
    title: 'Iterative Engineering Sprints',
    shortLabel: 'Engineering',
    duration: '2-Week Cycles',
    summary:
      'Dedicated squads build web platforms, Android apps, AI models, and agent pipelines in parallel two-week sprints. Every sprint closes with a working staging build deployed for hands-on review.',
    deliverables: [
      'Live staging environment updated every Friday',
      'Modular, peer-reviewed TypeScript, Kotlin, or Python code',
      'Automated unit & integration test coverage',
    ],
    clientRole: 'Weekly 30-minute sprint demo to inspect live software and prioritize feedback.',
    exitGate: 'Feature-Complete Staging Acceptance',
  },
  {
    id: 'quality',
    number: '04',
    title: 'Quality, Security & AI Evaluation',
    shortLabel: 'Verification',
    duration: 'Pre-Launch',
    summary:
      'Every release passes end-to-end regression testing, load verification, OWASP hardening checks, and—for AI systems—deterministic accuracy, latency, and hallucination guardrail evaluations.',
    deliverables: [
      'End-to-end QA & performance load report',
      'Access control, encryption & vulnerability checklist',
      'AI model & agent evaluation scorecard',
    ],
    clientRole: 'User acceptance testing (UAT) inside the production-mirror environment.',
    exitGate: 'Zero-Blocker Production Readiness Sign-Off',
  },
  {
    id: 'launch',
    number: '05',
    title: 'Deployment & Long-Term Support',
    shortLabel: 'Deployment',
    duration: 'Go-Live & SLA',
    summary:
      'We execute zero-downtime cloud rollouts and Google Play publishing, train your internal operators, and transition into structured SLA monitoring, patching, and iterative enhancement.',
    deliverables: [
      'Production deployment & operational runbook',
      'Codebase handover & team onboarding workshops',
      'Uptime monitoring, patching & SLA support channel',
    ],
    clientRole: 'Joint launch verification and scheduled quarterly system health reviews.',
    exitGate: 'Verified Production Handover & Post-Launch Review',
  },
];
