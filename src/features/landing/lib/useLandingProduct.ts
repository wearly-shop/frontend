'use client';

import { useCatalogListing } from '@/features/catalog/lib/useCatalogListing';

export function useLandingProduct(productKey: string) {
  const { products } = useCatalogListing('all');
  return products.find((product) => product.slug === productKey || product.id === productKey);
}
