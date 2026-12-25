export type PageRoute =
  | 'home'
  | 'services'
  | 'products'
  | 'about'
  | 'contact'
  | 'inbox';

export type RequestStatus = 'new' | 'reviewed' | 'replied' | 'archived';

export interface SoftwareProduct {
  id: string;
  code: string;
  name: string;
  platform: 'Web Application' | 'Android Mobile' | 'AI Platform';
  status: string;
  tagline: string;
  description: string;
  capabilities: string[];
  architectureStack: string[];
  deploymentModel: string;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  category: 'web-mobile' | 'ai-systems';
  summary: string;
  deliverables: string[];
  outcomeMetric: string;
  timeline: string;
  technologies: string[];
}

export interface CaseStudy {
  id: string;
  client: string;
  sector: string;
  title: string;
  challenge: string;
  outcome: string;
  metric: string;
  timeframe: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  topic: string;
  budget: string;
  message: string;
  submittedAt: string;
}

export interface ProcessPhase {
  id: string;
  number: string;
  title: string;
  shortLabel: string;
  duration: string;
  summary: string;
  deliverables: string[];
  clientRole: string;
  exitGate: string;
}

export interface HomeMetrics {
  systemsValue: string;
  systemsLabel: string;
  availabilityValue: string;
  availabilityLabel: string;
  productsSuffix: string;
  productsLabel: string;
  sprintValue: string;
  sprintLabel: string;
}

export interface HomeContent {
  heroKicker: string;
  heroHeadline: string;
  heroDescription: string;
  heroFootnote: string;
  capabilitiesEyebrow: string;
  capabilitiesHeading: string;
  productsSectionEyebrow: string;
  productsSectionHeading: string;
  caseStudiesEyebrow: string;
  caseStudiesHeading: string;
  ctaEyebrow: string;
  ctaHeading: string;
  ctaDescription: string;
  caseStudies: CaseStudy[];
}

export interface AboutMilestone {
  year: string;
  title: string;
  detail: string;
}

export interface LeadershipPrinciple {
  number: string;
  title: string;
  description: string;
}

export interface AboutContent {
  eyebrow: string;
  headline: string;
  description: string;
  imageAlt: string;
  timelineEyebrow: string;
  timelineHeading: string;
  milestones: AboutMilestone[];
  principlesEyebrow: string;
  principlesHeading: string;
  principles: LeadershipPrinciple[];
  ctaHeading: string;
  ctaDescription: string;
  ctaButtonLabel: string;
}
