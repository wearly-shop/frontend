import type { CatalogVariantOption } from '@/features/catalog/model/catalogProduct';

export type CatalogSortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest' | 'bestsellers';

export type CatalogGenderFilter = 'men' | 'women';
export type CatalogGroupFilter = 'clothing' | 'accessories' | 'fragrances';

export type CatalogListingFilters = {
  q?: string;
  subcategory?: string[];
  type?: string;
  gender?: CatalogGenderFilter[];
  group?: CatalogGroupFilter[];
  brand?: string[];
  color?: string[];
  size?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: CatalogSortOption;
};

export const CATALOG_SORT_OPTIONS: CatalogSortOption[] = [
  'featured',
  'price_asc',
  'price_desc',
  'newest',
  'bestsellers',
];

export const CATALOG_GENDER_FILTERS: CatalogGenderFilter[] = ['men', 'women'];
export const CATALOG_GROUP_FILTERS: CatalogGroupFilter[] = [
  'clothing',
  'accessories',
  'fragrances',
];

export function isCatalogSortOption(value: string | null | undefined): value is CatalogSortOption {
  return Boolean(value && CATALOG_SORT_OPTIONS.includes(value as CatalogSortOption));
}

export function parsePriceParam(value: string | null | undefined): number | undefined {
  if (!value?.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function parseCsvParam(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function toCsvParam(values: string[]): string | undefined {
  return values.length > 0 ? values.join(',') : undefined;
}

export function isCatalogGenderFilter(value: string): value is CatalogGenderFilter {
  return CATALOG_GENDER_FILTERS.includes(value as CatalogGenderFilter);
}

export function isCatalogGroupFilter(value: string): value is CatalogGroupFilter {
  return CATALOG_GROUP_FILTERS.includes(value as CatalogGroupFilter);
}

export function parseGenderParams(value: string | null | undefined): CatalogGenderFilter[] {
  return parseCsvParam(value).filter(isCatalogGenderFilter);
}

export function parseGroupParams(value: string | null | undefined): CatalogGroupFilter[] {
  return parseCsvParam(value).filter(isCatalogGroupFilter);
}

/** A filter value is either the numeric id or the (case-insensitive) name of the option. */
function matchesOption(values: ReadonlySet<string>, id?: number, name?: string): boolean {
  return [...values].some(
    (value) =>
      (id != null && String(id) === value) ||
      (name != null && name.toLowerCase() === value.toLowerCase()),
  );
}

/**
 * Color and size must describe the same variant: "Black + XL" must not match a product that is
 * black only in S and has XL only in red. A product with no variants never matches an active one.
 */
export function matchesVariantFilters(
  options: CatalogVariantOption[] | undefined,
  colors: ReadonlySet<string>,
  sizes: ReadonlySet<string>,
): boolean {
  if (colors.size === 0 && sizes.size === 0) return true;

  return (options ?? []).some(
    (option) =>
      (colors.size === 0 || matchesOption(colors, option.colorId, option.colorName)) &&
      (sizes.size === 0 || matchesOption(sizes, option.sizeId, option.sizeName)),
  );
}
