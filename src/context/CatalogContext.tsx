import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_HOME_CONTENT,
  DEFAULT_HOME_METRICS,
  DEVELOPED_PRODUCTS,
  SERVICES,
} from '../data/companyData';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {
  AboutContent,
  AboutMilestone,
  CaseStudy,
  ContactContent,
  HomeContent,
  HomeMetrics,
  LeadershipPrinciple,
  ServiceItem,
  SoftwareProduct,
} from '../types';

export type ServiceInput = Omit<ServiceItem, 'id'> & {id?: string};
export type ProductInput = Omit<SoftwareProduct, 'id'> & {id?: string};

interface CatalogContextValue {
  services: ServiceItem[];
  products: SoftwareProduct[];
  homeMetrics: HomeMetrics;
  homeContent: HomeContent;
  aboutContent: AboutContent;
  contactContent: ContactContent;
  servicesFromCloud: boolean;
  productsFromCloud: boolean;
  homeMetricsFromCloud: boolean;
  homeContentFromCloud: boolean;
  aboutContentFromCloud: boolean;
  contactContentFromCloud: boolean;
  catalogLoading: boolean;
  saveService: (input: ServiceInput) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  restoreDefaultServices: () => Promise<void>;
  saveProduct: (input: ProductInput) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  restoreDefaultProducts: () => Promise<void>;
  saveHomeMetrics: (input: HomeMetrics) => Promise<void>;
  restoreDefaultHomeMetrics: () => Promise<void>;
  saveHomeContent: (input: HomeContent) => Promise<void>;
  restoreDefaultHomeContent: () => Promise<void>;
  saveAboutContent: (input: AboutContent) => Promise<void>;
  restoreDefaultAboutContent: () => Promise<void>;
  saveContactContent: (input: ContactContent) => Promise<void>;
  restoreDefaultContactContent: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

function makeSafeId(raw: string, fallbackPrefix: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  if (slug) return slug;
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function normalizeServicePayload(input: ServiceInput) {
  return {
    number: input.number.trim().slice(0, 10) || '01',
    title: input.title.trim().slice(0, 120),
    category: input.category.trim().slice(0, 60) || 'web-mobile',
    summary: input.summary.trim().slice(0, 1000),
    deliverables: input.deliverables
      .map((item) => item.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 10),
    outcomeMetric: input.outcomeMetric.trim().slice(0, 160),
    timeline: input.timeline.trim().slice(0, 80),
    technologies: input.technologies
      .map((item) => item.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 12),
    updatedAt: serverTimestamp(),
  };
}

function normalizeProductPayload(input: ProductInput) {
  const validPlatform: SoftwareProduct['platform'] =
    input.platform === 'Android Mobile' || input.platform === 'AI Platform'
      ? input.platform
      : 'Web Application';

  return {
    code: input.code.trim().slice(0, 40) || 'Product',
    name: input.name.trim().slice(0, 120),
    platform: validPlatform,
    status: input.status.trim().slice(0, 80),
    tagline: input.tagline.trim().slice(0, 240),
    description: input.description.trim().slice(0, 1500),
    capabilities: input.capabilities
      .map((item) => item.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 10),
    architectureStack: input.architectureStack
      .map((item) => item.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 12),
    deploymentModel: input.deploymentModel.trim().slice(0, 160),
    updatedAt: serverTimestamp(),
  };
}

function normalizeHomeMetricsPayload(input: HomeMetrics) {
  return {
    systemsValue: input.systemsValue.trim().slice(0, 40) || DEFAULT_HOME_METRICS.systemsValue,
    systemsLabel: input.systemsLabel.trim().slice(0, 120) || DEFAULT_HOME_METRICS.systemsLabel,
    availabilityValue:
      input.availabilityValue.trim().slice(0, 40) || DEFAULT_HOME_METRICS.availabilityValue,
    availabilityLabel:
      input.availabilityLabel.trim().slice(0, 120) || DEFAULT_HOME_METRICS.availabilityLabel,
    productsSuffix:
      input.productsSuffix.trim().slice(0, 24) || DEFAULT_HOME_METRICS.productsSuffix,
    productsLabel: input.productsLabel.trim().slice(0, 120) || DEFAULT_HOME_METRICS.productsLabel,
    sprintValue: input.sprintValue.trim().slice(0, 40) || DEFAULT_HOME_METRICS.sprintValue,
    sprintLabel: input.sprintLabel.trim().slice(0, 120) || DEFAULT_HOME_METRICS.sprintLabel,
    updatedAt: serverTimestamp(),
  };
}

function safeString(val: unknown, fallback: string, maxLen: number): string {
  return typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : fallback;
}

function normalizeCaseStudies(raw: unknown): CaseStudy[] {
  if (!Array.isArray(raw)) return DEFAULT_HOME_CONTENT.caseStudies;
  const cleaned: CaseStudy[] = raw
    .map((item, idx) => {
      if (typeof item !== 'object' || item === null) return null;
      const obj = item as Partial<CaseStudy>;
      const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 180) : '';
      const client = typeof obj.client === 'string' ? obj.client.trim().slice(0, 120) : '';
      if (!title || !client) return null;
      const id =
        typeof obj.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(obj.id.trim())
          ? obj.id.trim()
          : makeSafeId(title, `study-${idx + 1}`);
      return {
        id,
        client,
        sector: typeof obj.sector === 'string' ? obj.sector.trim().slice(0, 120) : '',
        title,
        challenge: typeof obj.challenge === 'string' ? obj.challenge.trim().slice(0, 500) : '',
        outcome: typeof obj.outcome === 'string' ? obj.outcome.trim().slice(0, 500) : '',
        metric: typeof obj.metric === 'string' ? obj.metric.trim().slice(0, 100) : '',
        timeframe: typeof obj.timeframe === 'string' ? obj.timeframe.trim().slice(0, 100) : '',
      };
    })
    .filter((item): item is CaseStudy => item !== null)
    .slice(0, 6);
  return cleaned;
}

function normalizeHomeContentPayload(input: HomeContent) {
  return {
    heroKicker: safeString(input.heroKicker, DEFAULT_HOME_CONTENT.heroKicker, 120),
    heroHeadline: safeString(input.heroHeadline, DEFAULT_HOME_CONTENT.heroHeadline, 200),
    heroDescription: safeString(input.heroDescription, DEFAULT_HOME_CONTENT.heroDescription, 500),
    heroFootnote: safeString(input.heroFootnote, DEFAULT_HOME_CONTENT.heroFootnote, 200),
    capabilitiesEyebrow: safeString(
      input.capabilitiesEyebrow,
      DEFAULT_HOME_CONTENT.capabilitiesEyebrow,
      80,
    ),
    capabilitiesHeading: safeString(
      input.capabilitiesHeading,
      DEFAULT_HOME_CONTENT.capabilitiesHeading,
      160,
    ),
    productsSectionEyebrow: safeString(
      input.productsSectionEyebrow,
      DEFAULT_HOME_CONTENT.productsSectionEyebrow,
      80,
    ),
    productsSectionHeading: safeString(
      input.productsSectionHeading,
      DEFAULT_HOME_CONTENT.productsSectionHeading,
      160,
    ),
    caseStudiesEyebrow: safeString(
      input.caseStudiesEyebrow,
      DEFAULT_HOME_CONTENT.caseStudiesEyebrow,
      80,
    ),
    caseStudiesHeading: safeString(
      input.caseStudiesHeading,
      DEFAULT_HOME_CONTENT.caseStudiesHeading,
      160,
    ),
    ctaEyebrow: safeString(input.ctaEyebrow, DEFAULT_HOME_CONTENT.ctaEyebrow, 80),
    ctaHeading: safeString(input.ctaHeading, DEFAULT_HOME_CONTENT.ctaHeading, 160),
    ctaDescription: safeString(input.ctaDescription, DEFAULT_HOME_CONTENT.ctaDescription, 400),
    caseStudies: normalizeCaseStudies(input.caseStudies),
    updatedAt: serverTimestamp(),
  };
}

function normalizeMilestones(raw: unknown): AboutMilestone[] {
  if (!Array.isArray(raw)) return DEFAULT_ABOUT_CONTENT.milestones;
  return raw
    .map((item) => {
      if (typeof item !== 'object' || item === null) return null;
      const obj = item as Partial<AboutMilestone>;
      const year = typeof obj.year === 'string' ? obj.year.trim().slice(0, 20) : '';
      const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 140) : '';
      const detail = typeof obj.detail === 'string' ? obj.detail.trim().slice(0, 500) : '';
      if (!year || !title) return null;
      return {year, title, detail};
    })
    .filter((item): item is AboutMilestone => item !== null)
    .slice(0, 8);
}

function normalizePrinciples(raw: unknown): LeadershipPrinciple[] {
  if (!Array.isArray(raw)) return DEFAULT_ABOUT_CONTENT.principles;
  return raw
    .map((item, idx) => {
      if (typeof item !== 'object' || item === null) return null;
      const obj = item as Partial<LeadershipPrinciple>;
      const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 120) : '';
      const description =
        typeof obj.description === 'string' ? obj.description.trim().slice(0, 500) : '';
      if (!title) return null;
      const number =
        typeof obj.number === 'string' && obj.number.trim()
          ? obj.number.trim().slice(0, 10)
          : String(idx + 1).padStart(2, '0');
      return {number, title, description};
    })
    .filter((item): item is LeadershipPrinciple => item !== null)
    .slice(0, 6);
}

function normalizeAboutContentPayload(input: AboutContent) {
  return {
    eyebrow: safeString(input.eyebrow, DEFAULT_ABOUT_CONTENT.eyebrow, 120),
    headline: safeString(input.headline, DEFAULT_ABOUT_CONTENT.headline, 200),
    description: safeString(input.description, DEFAULT_ABOUT_CONTENT.description, 800),
    imageAlt: safeString(input.imageAlt, DEFAULT_ABOUT_CONTENT.imageAlt, 200),
    timelineEyebrow: safeString(
      input.timelineEyebrow,
      DEFAULT_ABOUT_CONTENT.timelineEyebrow,
      80,
    ),
    timelineHeading: safeString(
      input.timelineHeading,
      DEFAULT_ABOUT_CONTENT.timelineHeading,
      160,
    ),
    milestones: normalizeMilestones(input.milestones),
    principlesEyebrow: safeString(
      input.principlesEyebrow,
      DEFAULT_ABOUT_CONTENT.principlesEyebrow,
      80,
    ),
    principlesHeading: safeString(
      input.principlesHeading,
      DEFAULT_ABOUT_CONTENT.principlesHeading,
      160,
    ),
    principles: normalizePrinciples(input.principles),
    ctaHeading: safeString(input.ctaHeading, DEFAULT_ABOUT_CONTENT.ctaHeading, 160),
    ctaDescription: safeString(input.ctaDescription, DEFAULT_ABOUT_CONTENT.ctaDescription, 400),
    ctaButtonLabel: safeString(input.ctaButtonLabel, DEFAULT_ABOUT_CONTENT.ctaButtonLabel, 60),
    updatedAt: serverTimestamp(),
  };
}

const CONTACT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeContactEmail(val: unknown, fallback: string): string {
  if (typeof val === 'string') {
    const trimmed = val.trim().slice(0, 160);
    if (trimmed.length >= 5 && CONTACT_EMAIL_REGEX.test(trimmed)) return trimmed;
  }
  return fallback;
}

function normalizeContactContentPayload(input: ContactContent) {
  return {
    eyebrow: safeString(input.eyebrow, DEFAULT_CONTACT_CONTENT.eyebrow, 120),
    headline: safeString(input.headline, DEFAULT_CONTACT_CONTENT.headline, 200),
    description: safeString(input.description, DEFAULT_CONTACT_CONTENT.description, 600),
    emailLabel: safeString(input.emailLabel, DEFAULT_CONTACT_CONTENT.emailLabel, 80),
    email: safeContactEmail(input.email, DEFAULT_CONTACT_CONTENT.email),
    secondaryEmail:
      typeof input.secondaryEmail === 'string' && input.secondaryEmail.trim()
        ? safeContactEmail(input.secondaryEmail, '')
        : '',
    hoursLabel: safeString(input.hoursLabel, DEFAULT_CONTACT_CONTENT.hoursLabel, 120),
    phone: safeString(input.phone, DEFAULT_CONTACT_CONTENT.phone, 40),
    secondaryPhone:
      typeof input.secondaryPhone === 'string' ? input.secondaryPhone.trim().slice(0, 40) : '',
    tertiaryPhone:
      typeof input.tertiaryPhone === 'string' ? input.tertiaryPhone.trim().slice(0, 40) : '',
    deliveryLabel: safeString(input.deliveryLabel, DEFAULT_CONTACT_CONTENT.deliveryLabel, 80),
    deliveryLine1: safeString(input.deliveryLine1, DEFAULT_CONTACT_CONTENT.deliveryLine1, 120),
    deliveryLine2: safeString(input.deliveryLine2, DEFAULT_CONTACT_CONTENT.deliveryLine2, 120),
    formHeading: safeString(input.formHeading, DEFAULT_CONTACT_CONTENT.formHeading, 120),
    formSubtitle: safeString(input.formSubtitle, DEFAULT_CONTACT_CONTENT.formSubtitle, 160),
    submitLabel: safeString(input.submitLabel, DEFAULT_CONTACT_CONTENT.submitLabel, 80),
    updatedAt: serverTimestamp(),
  };
}

function sortServices(list: ServiceItem[]): ServiceItem[] {
  return [...list].sort((a, b) => {
    const numA = parseInt(a.number, 10);
    const numB = parseInt(b.number, 10);
    if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
      return numA - numB;
    }
    return a.number.localeCompare(b.number);
  });
}

function sortProducts(list: SoftwareProduct[]): SoftwareProduct[] {
  return [...list].sort((a, b) => a.code.localeCompare(b.code, undefined, {numeric: true}));
}

export const CatalogProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [cloudServices, setCloudServices] = useState<ServiceItem[] | null>(null);
  const [cloudProducts, setCloudProducts] = useState<SoftwareProduct[] | null>(null);
  const [cloudMetrics, setCloudMetrics] = useState<HomeMetrics | null>(null);
  const [cloudHomeContent, setCloudHomeContent] = useState<HomeContent | null>(null);
  const [cloudAboutContent, setCloudAboutContent] = useState<AboutContent | null>(null);
  const [cloudContactContent, setCloudContactContent] = useState<ContactContent | null>(null);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [metricsLoaded, setMetricsLoaded] = useState(false);
  const [homeContentLoaded, setHomeContentLoaded] = useState(false);
  const [aboutContentLoaded, setAboutContentLoaded] = useState(false);
  const [contactContentLoaded, setContactContentLoaded] = useState(false);

  useEffect(() => {
    const servicesQuery = query(collection(db, 'services'), limit(50));
    const unsubscribeServices = onSnapshot(
      servicesQuery,
      (snap) => {
        if (snap.empty) {
          setCloudServices(null);
        } else {
          const items: ServiceItem[] = snap.docs.map((d) => {
            const data = d.data() as Partial<ServiceItem>;
            return {
              id: d.id,
              number: typeof data.number === 'string' ? data.number : '01',
              title: typeof data.title === 'string' ? data.title : 'Untitled Service',
              category:
                typeof data.category === 'string' && data.category.trim()
                  ? data.category.trim().slice(0, 60)
                  : 'web-mobile',
              summary: typeof data.summary === 'string' ? data.summary : '',
              deliverables: Array.isArray(data.deliverables)
                ? data.deliverables.filter((x): x is string => typeof x === 'string')
                : [],
              outcomeMetric: typeof data.outcomeMetric === 'string' ? data.outcomeMetric : '',
              timeline: typeof data.timeline === 'string' ? data.timeline : '',
              technologies: Array.isArray(data.technologies)
                ? data.technologies.filter((x): x is string => typeof x === 'string')
                : [],
            };
          });
          setCloudServices(sortServices(items));
        }
        setServicesLoaded(true);
      },
      (err) => {
        console.warn('Could not sync services catalog:', err);
        setServicesLoaded(true);
      },
    );

    const productsQuery = query(collection(db, 'products'), limit(50));
    const unsubscribeProducts = onSnapshot(
      productsQuery,
      (snap) => {
        if (snap.empty) {
          setCloudProducts(null);
        } else {
          const items: SoftwareProduct[] = snap.docs.map((d) => {
            const data = d.data() as Partial<SoftwareProduct>;
            const platform: SoftwareProduct['platform'] =
              data.platform === 'Android Mobile' || data.platform === 'AI Platform'
                ? data.platform
                : 'Web Application';
            return {
              id: d.id,
              code: typeof data.code === 'string' ? data.code : 'Product',
              name: typeof data.name === 'string' ? data.name : 'Untitled Product',
              platform,
              status: typeof data.status === 'string' ? data.status : '',
              tagline: typeof data.tagline === 'string' ? data.tagline : '',
              description: typeof data.description === 'string' ? data.description : '',
              capabilities: Array.isArray(data.capabilities)
                ? data.capabilities.filter((x): x is string => typeof x === 'string')
                : [],
              architectureStack: Array.isArray(data.architectureStack)
                ? data.architectureStack.filter((x): x is string => typeof x === 'string')
                : [],
              deploymentModel: typeof data.deploymentModel === 'string' ? data.deploymentModel : '',
            };
          });
          setCloudProducts(sortProducts(items));
        }
        setProductsLoaded(true);
      },
      (err) => {
        console.warn('Could not sync products catalog:', err);
        setProductsLoaded(true);
      },
    );

    const metricsRef = doc(db, 'siteMetrics', 'home');
    const unsubscribeMetrics = onSnapshot(
      metricsRef,
      (snap) => {
        if (!snap.exists()) {
          setCloudMetrics(null);
        } else {
          const data = snap.data() as Partial<HomeMetrics>;
          setCloudMetrics({
            systemsValue:
              typeof data.systemsValue === 'string' && data.systemsValue.trim()
                ? data.systemsValue
                : DEFAULT_HOME_METRICS.systemsValue,
            systemsLabel:
              typeof data.systemsLabel === 'string' && data.systemsLabel.trim()
                ? data.systemsLabel
                : DEFAULT_HOME_METRICS.systemsLabel,
            availabilityValue:
              typeof data.availabilityValue === 'string' && data.availabilityValue.trim()
                ? data.availabilityValue
                : DEFAULT_HOME_METRICS.availabilityValue,
            availabilityLabel:
              typeof data.availabilityLabel === 'string' && data.availabilityLabel.trim()
                ? data.availabilityLabel
                : DEFAULT_HOME_METRICS.availabilityLabel,
            productsSuffix:
              typeof data.productsSuffix === 'string' && data.productsSuffix.trim()
                ? data.productsSuffix
                : DEFAULT_HOME_METRICS.productsSuffix,
            productsLabel:
              typeof data.productsLabel === 'string' && data.productsLabel.trim()
                ? data.productsLabel
                : DEFAULT_HOME_METRICS.productsLabel,
            sprintValue:
              typeof data.sprintValue === 'string' && data.sprintValue.trim()
                ? data.sprintValue
                : DEFAULT_HOME_METRICS.sprintValue,
            sprintLabel:
              typeof data.sprintLabel === 'string' && data.sprintLabel.trim()
                ? data.sprintLabel
                : DEFAULT_HOME_METRICS.sprintLabel,
          });
        }
        setMetricsLoaded(true);
      },
      (err) => {
        console.warn('Could not sync homepage metrics:', err);
        setMetricsLoaded(true);
      },
    );

    const homeContentRef = doc(db, 'siteContent', 'home');
    const unsubscribeHomeContent = onSnapshot(
      homeContentRef,
      (snap) => {
        if (!snap.exists()) {
          setCloudHomeContent(null);
        } else {
          const d = snap.data() as Partial<HomeContent>;
          setCloudHomeContent({
            heroKicker: safeString(d.heroKicker, DEFAULT_HOME_CONTENT.heroKicker, 120),
            heroHeadline: safeString(d.heroHeadline, DEFAULT_HOME_CONTENT.heroHeadline, 200),
            heroDescription: safeString(
              d.heroDescription,
              DEFAULT_HOME_CONTENT.heroDescription,
              500,
            ),
            heroFootnote: safeString(d.heroFootnote, DEFAULT_HOME_CONTENT.heroFootnote, 200),
            capabilitiesEyebrow: safeString(
              d.capabilitiesEyebrow,
              DEFAULT_HOME_CONTENT.capabilitiesEyebrow,
              80,
            ),
            capabilitiesHeading: safeString(
              d.capabilitiesHeading,
              DEFAULT_HOME_CONTENT.capabilitiesHeading,
              160,
            ),
            productsSectionEyebrow: safeString(
              d.productsSectionEyebrow,
              DEFAULT_HOME_CONTENT.productsSectionEyebrow,
              80,
            ),
            productsSectionHeading: safeString(
              d.productsSectionHeading,
              DEFAULT_HOME_CONTENT.productsSectionHeading,
              160,
            ),
            caseStudiesEyebrow: safeString(
              d.caseStudiesEyebrow,
              DEFAULT_HOME_CONTENT.caseStudiesEyebrow,
              80,
            ),
            caseStudiesHeading: safeString(
              d.caseStudiesHeading,
              DEFAULT_HOME_CONTENT.caseStudiesHeading,
              160,
            ),
            ctaEyebrow: safeString(d.ctaEyebrow, DEFAULT_HOME_CONTENT.ctaEyebrow, 80),
            ctaHeading: safeString(d.ctaHeading, DEFAULT_HOME_CONTENT.ctaHeading, 160),
            ctaDescription: safeString(d.ctaDescription, DEFAULT_HOME_CONTENT.ctaDescription, 400),
            caseStudies: normalizeCaseStudies(d.caseStudies),
          });
        }
        setHomeContentLoaded(true);
      },
      (err) => {
        console.warn('Could not sync home page content:', err);
        setHomeContentLoaded(true);
      },
    );

    const aboutContentRef = doc(db, 'siteContent', 'about');
    const unsubscribeAboutContent = onSnapshot(
      aboutContentRef,
      (snap) => {
        if (!snap.exists()) {
          setCloudAboutContent(null);
        } else {
          const d = snap.data() as Partial<AboutContent>;
          setCloudAboutContent({
            eyebrow: safeString(d.eyebrow, DEFAULT_ABOUT_CONTENT.eyebrow, 120),
            headline: safeString(d.headline, DEFAULT_ABOUT_CONTENT.headline, 200),
            description: safeString(d.description, DEFAULT_ABOUT_CONTENT.description, 800),
            imageAlt: safeString(d.imageAlt, DEFAULT_ABOUT_CONTENT.imageAlt, 200),
            timelineEyebrow: safeString(
              d.timelineEyebrow,
              DEFAULT_ABOUT_CONTENT.timelineEyebrow,
              80,
            ),
            timelineHeading: safeString(
              d.timelineHeading,
              DEFAULT_ABOUT_CONTENT.timelineHeading,
              160,
            ),
            milestones: normalizeMilestones(d.milestones),
            principlesEyebrow: safeString(
              d.principlesEyebrow,
              DEFAULT_ABOUT_CONTENT.principlesEyebrow,
              80,
            ),
            principlesHeading: safeString(
              d.principlesHeading,
              DEFAULT_ABOUT_CONTENT.principlesHeading,
              160,
            ),
            principles: normalizePrinciples(d.principles),
            ctaHeading: safeString(d.ctaHeading, DEFAULT_ABOUT_CONTENT.ctaHeading, 160),
            ctaDescription: safeString(d.ctaDescription, DEFAULT_ABOUT_CONTENT.ctaDescription, 400),
            ctaButtonLabel: safeString(d.ctaButtonLabel, DEFAULT_ABOUT_CONTENT.ctaButtonLabel, 60),
          });
        }
        setAboutContentLoaded(true);
      },
      (err) => {
        console.warn('Could not sync about page content:', err);
        setAboutContentLoaded(true);
      },
    );

    const contactContentRef = doc(db, 'siteContent', 'contact');
    const unsubscribeContactContent = onSnapshot(
      contactContentRef,
      (snap) => {
        if (!snap.exists()) {
          setCloudContactContent(null);
        } else {
          const d = snap.data() as Partial<ContactContent>;
          setCloudContactContent({
            eyebrow: safeString(d.eyebrow, DEFAULT_CONTACT_CONTENT.eyebrow, 120),
            headline: safeString(d.headline, DEFAULT_CONTACT_CONTENT.headline, 200),
            description: safeString(d.description, DEFAULT_CONTACT_CONTENT.description, 600),
            emailLabel: safeString(d.emailLabel, DEFAULT_CONTACT_CONTENT.emailLabel, 80),
            email: safeContactEmail(d.email, DEFAULT_CONTACT_CONTENT.email),
            secondaryEmail:
              typeof d.secondaryEmail === 'string' && CONTACT_EMAIL_REGEX.test(d.secondaryEmail.trim())
                ? d.secondaryEmail.trim().slice(0, 160)
                : '',
            hoursLabel: safeString(d.hoursLabel, DEFAULT_CONTACT_CONTENT.hoursLabel, 120),
            phone: safeString(d.phone, DEFAULT_CONTACT_CONTENT.phone, 40),
            secondaryPhone:
              typeof d.secondaryPhone === 'string' ? d.secondaryPhone.trim().slice(0, 40) : '',
            tertiaryPhone:
              typeof d.tertiaryPhone === 'string' ? d.tertiaryPhone.trim().slice(0, 40) : '',
            deliveryLabel: safeString(d.deliveryLabel, DEFAULT_CONTACT_CONTENT.deliveryLabel, 80),
            deliveryLine1: safeString(d.deliveryLine1, DEFAULT_CONTACT_CONTENT.deliveryLine1, 120),
            deliveryLine2: safeString(d.deliveryLine2, DEFAULT_CONTACT_CONTENT.deliveryLine2, 120),
            formHeading: safeString(d.formHeading, DEFAULT_CONTACT_CONTENT.formHeading, 120),
            formSubtitle: safeString(d.formSubtitle, DEFAULT_CONTACT_CONTENT.formSubtitle, 160),
            submitLabel: safeString(d.submitLabel, DEFAULT_CONTACT_CONTENT.submitLabel, 80),
          });
        }
        setContactContentLoaded(true);
      },
      (err) => {
        console.warn('Could not sync contact page content:', err);
        setContactContentLoaded(true);
      },
    );

    return () => {
      unsubscribeServices();
      unsubscribeProducts();
      unsubscribeMetrics();
      unsubscribeHomeContent();
      unsubscribeAboutContent();
      unsubscribeContactContent();
    };
  }, []);

  const services = cloudServices ?? SERVICES;
  const products = cloudProducts ?? DEVELOPED_PRODUCTS;
  const homeMetrics = cloudMetrics ?? DEFAULT_HOME_METRICS;
  const homeContent = cloudHomeContent ?? DEFAULT_HOME_CONTENT;
  const aboutContent = cloudAboutContent ?? DEFAULT_ABOUT_CONTENT;
  const contactContent = cloudContactContent ?? DEFAULT_CONTACT_CONTENT;
  const servicesFromCloud = cloudServices !== null;
  const productsFromCloud = cloudProducts !== null;
  const homeMetricsFromCloud = cloudMetrics !== null;
  const homeContentFromCloud = cloudHomeContent !== null;
  const aboutContentFromCloud = cloudAboutContent !== null;
  const contactContentFromCloud = cloudContactContent !== null;

  const saveService = useCallback(
    async (input: ServiceInput) => {
      let targetId: string;
      if (input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id)) {
        targetId = input.id;
      } else {
        const base = makeSafeId(input.title, 'service');
        const usedIds = new Set(services.map((s) => s.id));
        targetId = usedIds.has(base) ? `${base}-${Date.now().toString(36).slice(-4)}` : base;
      }
      const payload = normalizeServicePayload(input);

      try {
        if (!servicesFromCloud) {
          // Seed existing defaults alongside the new/edited item so nothing disappears.
          const batch = writeBatch(db);
          let replaced = false;
          for (const existingItem of SERVICES) {
            if (existingItem.id === targetId) {
              batch.set(doc(db, 'services', targetId), payload);
              replaced = true;
            } else {
              batch.set(doc(db, 'services', existingItem.id), normalizeServicePayload(existingItem));
            }
          }
          if (!replaced) {
            batch.set(doc(db, 'services', targetId), payload);
          }
          await batch.commit();
        } else {
          await setDoc(doc(db, 'services', targetId), payload);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `services/${targetId}`);
      }
    },
    [servicesFromCloud, services],
  );

  const deleteService = useCallback(
    async (id: string) => {
      try {
        if (!servicesFromCloud) {
          const remaining = SERVICES.filter((s) => s.id !== id);
          if (remaining.length === 0) return;
          const batch = writeBatch(db);
          for (const item of remaining) {
            batch.set(doc(db, 'services', item.id), normalizeServicePayload(item));
          }
          await batch.commit();
        } else {
          await deleteDoc(doc(db, 'services', id));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `services/${id}`);
      }
    },
    [servicesFromCloud],
  );

  const restoreDefaultServices = useCallback(async () => {
    try {
      const batch = writeBatch(db);
      const defaultIds = new Set(SERVICES.map((s) => s.id));
      for (const existingItem of services) {
        if (!defaultIds.has(existingItem.id)) {
          batch.delete(doc(db, 'services', existingItem.id));
        }
      }
      for (const item of SERVICES) {
        batch.set(doc(db, 'services', item.id), normalizeServicePayload(item));
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'services');
    }
  }, [services]);

  const saveProduct = useCallback(
    async (input: ProductInput) => {
      let targetId: string;
      if (input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id)) {
        targetId = input.id;
      } else {
        const base = makeSafeId(input.name, 'product');
        const usedIds = new Set(products.map((p) => p.id));
        targetId = usedIds.has(base) ? `${base}-${Date.now().toString(36).slice(-4)}` : base;
      }
      const payload = normalizeProductPayload(input);

      try {
        if (!productsFromCloud) {
          const batch = writeBatch(db);
          let replaced = false;
          for (const existingItem of DEVELOPED_PRODUCTS) {
            if (existingItem.id === targetId) {
              batch.set(doc(db, 'products', targetId), payload);
              replaced = true;
            } else {
              batch.set(doc(db, 'products', existingItem.id), normalizeProductPayload(existingItem));
            }
          }
          if (!replaced) {
            batch.set(doc(db, 'products', targetId), payload);
          }
          await batch.commit();
        } else {
          await setDoc(doc(db, 'products', targetId), payload);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `products/${targetId}`);
      }
    },
    [productsFromCloud, products],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      try {
        if (!productsFromCloud) {
          const remaining = DEVELOPED_PRODUCTS.filter((p) => p.id !== id);
          if (remaining.length === 0) return;
          const batch = writeBatch(db);
          for (const item of remaining) {
            batch.set(doc(db, 'products', item.id), normalizeProductPayload(item));
          }
          await batch.commit();
        } else {
          await deleteDoc(doc(db, 'products', id));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
      }
    },
    [productsFromCloud],
  );

  const restoreDefaultProducts = useCallback(async () => {
    try {
      const batch = writeBatch(db);
      const defaultIds = new Set(DEVELOPED_PRODUCTS.map((p) => p.id));
      for (const existingItem of products) {
        if (!defaultIds.has(existingItem.id)) {
          batch.delete(doc(db, 'products', existingItem.id));
        }
      }
      for (const item of DEVELOPED_PRODUCTS) {
        batch.set(doc(db, 'products', item.id), normalizeProductPayload(item));
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  }, [products]);

  const saveHomeMetrics = useCallback(async (input: HomeMetrics) => {
    try {
      await setDoc(doc(db, 'siteMetrics', 'home'), normalizeHomeMetricsPayload(input));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteMetrics/home');
    }
  }, []);

  const restoreDefaultHomeMetrics = useCallback(async () => {
    try {
      await setDoc(
        doc(db, 'siteMetrics', 'home'),
        normalizeHomeMetricsPayload(DEFAULT_HOME_METRICS),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteMetrics/home');
    }
  }, []);

  const saveHomeContent = useCallback(async (input: HomeContent) => {
    try {
      await setDoc(doc(db, 'siteContent', 'home'), normalizeHomeContentPayload(input));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/home');
    }
  }, []);

  const restoreDefaultHomeContent = useCallback(async () => {
    try {
      await setDoc(
        doc(db, 'siteContent', 'home'),
        normalizeHomeContentPayload(DEFAULT_HOME_CONTENT),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/home');
    }
  }, []);

  const saveAboutContent = useCallback(async (input: AboutContent) => {
    try {
      await setDoc(doc(db, 'siteContent', 'about'), normalizeAboutContentPayload(input));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/about');
    }
  }, []);

  const restoreDefaultAboutContent = useCallback(async () => {
    try {
      await setDoc(
        doc(db, 'siteContent', 'about'),
        normalizeAboutContentPayload(DEFAULT_ABOUT_CONTENT),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/about');
    }
  }, []);

  const saveContactContent = useCallback(async (input: ContactContent) => {
    try {
      await setDoc(doc(db, 'siteContent', 'contact'), normalizeContactContentPayload(input));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/contact');
    }
  }, []);

  const restoreDefaultContactContent = useCallback(async () => {
    try {
      await setDoc(
        doc(db, 'siteContent', 'contact'),
        normalizeContactContentPayload(DEFAULT_CONTACT_CONTENT),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteContent/contact');
    }
  }, []);

  const value = useMemo<CatalogContextValue>(
    () => ({
      services,
      products,
      homeMetrics,
      homeContent,
      aboutContent,
      contactContent,
      servicesFromCloud,
      productsFromCloud,
      homeMetricsFromCloud,
      homeContentFromCloud,
      aboutContentFromCloud,
      contactContentFromCloud,
      catalogLoading:
        !servicesLoaded ||
        !productsLoaded ||
        !metricsLoaded ||
        !homeContentLoaded ||
        !aboutContentLoaded ||
        !contactContentLoaded,
      saveService,
      deleteService,
      restoreDefaultServices,
      saveProduct,
      deleteProduct,
      restoreDefaultProducts,
      saveHomeMetrics,
      restoreDefaultHomeMetrics,
      saveHomeContent,
      restoreDefaultHomeContent,
      saveAboutContent,
      restoreDefaultAboutContent,
      saveContactContent,
      restoreDefaultContactContent,
    }),
    [
      services,
      products,
      homeMetrics,
      homeContent,
      aboutContent,
      contactContent,
      servicesFromCloud,
      productsFromCloud,
      homeMetricsFromCloud,
      homeContentFromCloud,
      aboutContentFromCloud,
      contactContentFromCloud,
      servicesLoaded,
      productsLoaded,
      metricsLoaded,
      homeContentLoaded,
      aboutContentLoaded,
      contactContentLoaded,
      saveService,
      deleteService,
      restoreDefaultServices,
      saveProduct,
      deleteProduct,
      restoreDefaultProducts,
      saveHomeMetrics,
      restoreDefaultHomeMetrics,
      saveHomeContent,
      restoreDefaultHomeContent,
      saveAboutContent,
      restoreDefaultAboutContent,
      saveContactContent,
      restoreDefaultContactContent,
    ],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}
