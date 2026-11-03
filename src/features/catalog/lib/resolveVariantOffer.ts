import type { Locale } from '@/i18n/config';
import { toImageUrl } from '@/store/api/mappers/products.mapper';
import type { CurrencyAmount, ProductImageRecord, ProductVariant } from '@/store/types';

export function normalizeCurrencyCode(code: string | null | undefined): string {
  const raw = (code ?? '').trim();
  if (!raw || raw === '$' || raw.toUpperCase() === 'USD') return 'USD';
  if (raw === '₴' || raw.toUpperCase() === 'UAH') return 'UAH';
  return raw.toUpperCase();
}

export function parseMoneyAmount(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const amount = Number(value);
    if (Number.isFinite(amount)) return amount;
  }
  return undefined;
}

function offerForVariant(
  variant: ProductVariant,
  currencies: CurrencyAmount[] | undefined,
): { amount: number; currency: string } | undefined {
  const rows = (currencies ?? []).filter(
    (item) =>
      Number(item.product_variant) === Number(variant.id) && parseMoneyAmount(item.amount) != null,
  );
  const fromCurrency =
    rows.find((item) => (item.currency_code || 'USD') === 'USD') ??
    rows.sort(
      (a, b) => (parseMoneyAmount(a.amount) ?? 0) - (parseMoneyAmount(b.amount) ?? 0),
    )[0];
  if (fromCurrency) {
    return {
      amount: parseMoneyAmount(fromCurrency.amount) as number,
      currency: fromCurrency.currency_code || 'USD',
    };
  }

  const amount = parseMoneyAmount(variant.price);
  if (amount == null) return undefined;
  return { amount, currency: 'USD' };
}

export function resolvePurchasableVariant(args: {
  variants: ProductVariant[];
  currencies?: CurrencyAmount[];
  preferredVariantId?: number;
  colorsById: Map<number, { name: string }>;
  sizesById: Map<number, { name: string }>;
}): {
  variantId: number;
  price: number;
  currency: string;
  sku: string;
  color: string;
  size: string;
} | undefined {
  const inStock = args.variants.filter((variant) => variant.stock > 0);
  if (inStock.length === 0) return undefined;

  const preferred =
    args.preferredVariantId == null
      ? undefined
      : inStock.find((variant) => Number(variant.id) === Number(args.preferredVariantId));

  const priced = inStock
    .map((variant) => ({ variant, offer: offerForVariant(variant, args.currencies) }))
    .filter(
      (item): item is { variant: ProductVariant; offer: { amount: number; currency: string } } =>
        item.offer != null,
    )
    .sort((a, b) => a.offer.amount - b.offer.amount);

  const preferredOffer = preferred ? offerForVariant(preferred, args.currencies) : undefined;
  const chosen =
    preferred && preferredOffer ? { variant: preferred, offer: preferredOffer } : priced[0];

  if (!chosen?.offer) return undefined;

  return {
    variantId: Number(chosen.variant.id),
    price: chosen.offer.amount,
    currency: chosen.offer.currency,
    sku: chosen.variant.sku,
    color: args.colorsById.get(Number(chosen.variant.color))?.name ?? '',
    size: args.sizesById.get(Number(chosen.variant.size))?.name ?? '',
  };
}

export function resolveVariantPrice(args: {
  variants: ProductVariant[];
  currencies?: CurrencyAmount[];
}): { amount: number; currency: string } | undefined {
  const variantIds = new Set(args.variants.map((variant) => Number(variant.id)));

  const fromCurrencies = (args.currencies ?? [])
    .filter((item) => variantIds.has(Number(item.product_variant)))
    .map((item) => ({
      amount: parseMoneyAmount(item.amount),
      currency: normalizeCurrencyCode(item.currency_code || 'USD'),
    }))
    .filter((item): item is { amount: number; currency: string } => item.amount != null)
    .sort((a, b) => a.amount - b.amount);

  if (fromCurrencies[0]) return fromCurrencies[0];

  const fromVariants = args.variants
    .map((variant) => parseMoneyAmount(variant.price))
    .filter((amount): amount is number => amount != null)
    .sort((a, b) => a - b);

  if (fromVariants[0] != null) {
    return { amount: fromVariants[0], currency: 'USD' };
  }

  return undefined;
}

export function formatCatalogPrice(amount: number, currency: string, locale: Locale): string {
  const formatted = new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(amount);
  const symbol = currency === 'USD' ? '$' : currency;
  return `${formatted} ${symbol}`;
}

export function pickMainImageUrl(images: ProductImageRecord[]): string | undefined {
  const sorted = [...images].sort(
    (a, b) => Number(b.is_main) - Number(a.is_main) || a.sort_order - b.sort_order,
  );
  const src = sorted[0]?.image;
  return src ? toImageUrl(src) : undefined;
}
