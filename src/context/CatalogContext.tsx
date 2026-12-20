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
import {DEVELOPED_PRODUCTS, SERVICES} from '../data/companyData';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {ServiceItem, SoftwareProduct} from '../types';

export type ServiceInput = Omit<ServiceItem, 'id'> & {id?: string};
export type ProductInput = Omit<SoftwareProduct, 'id'> & {id?: string};

interface CatalogContextValue {
  services: ServiceItem[];
  products: SoftwareProduct[];
  servicesFromCloud: boolean;
  productsFromCloud: boolean;
  catalogLoading: boolean;
  saveService: (input: ServiceInput) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  restoreDefaultServices: () => Promise<void>;
  saveProduct: (input: ProductInput) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  restoreDefaultProducts: () => Promise<void>;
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
    category: input.category === 'ai-systems' ? 'ai-systems' : 'web-mobile',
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
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [productsLoaded, setProductsLoaded] = useState(false);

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
              category: data.category === 'ai-systems' ? 'ai-systems' : 'web-mobile',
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

    return () => {
      unsubscribeServices();
      unsubscribeProducts();
    };
  }, []);

  const services = cloudServices ?? SERVICES;
  const products = cloudProducts ?? DEVELOPED_PRODUCTS;
  const servicesFromCloud = cloudServices !== null;
  const productsFromCloud = cloudProducts !== null;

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

  const value = useMemo<CatalogContextValue>(
    () => ({
      services,
      products,
      servicesFromCloud,
      productsFromCloud,
      catalogLoading: !servicesLoaded || !productsLoaded,
      saveService,
      deleteService,
      restoreDefaultServices,
      saveProduct,
      deleteProduct,
      restoreDefaultProducts,
    }),
    [
      services,
      products,
      servicesFromCloud,
      productsFromCloud,
      servicesLoaded,
      productsLoaded,
      saveService,
      deleteService,
      restoreDefaultServices,
      saveProduct,
      deleteProduct,
      restoreDefaultProducts,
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
