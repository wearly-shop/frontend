'use client';

import Link from 'next/link';

import LandingProductCard from '@/features/landing/ui/sections/LandingProductCard/LandingProductCard';
import { catalogGrid } from '@/features/catalog/ui/catalogClasses';
import { useSaleProducts, type SaleProduct } from '@/features/sales/lib/useSaleProducts';
import { useTranslation } from '@/i18n/useTranslation';
import { useGetDiscountByIdQuery } from '@/store/endpoints/discountsEndpoints';

function SaleCard({ item, href }: { item: SaleProduct; href: string }) {
  const { t } = useTranslation();

  return (
    <LandingProductCard
      id={item.productId}
      href={href}
      image={item.image}
      title={item.title}
      price={item.price}
      compareAt={item.compareAt}
      badge={item.badge}
      ctaLabel={t.catalog.viewDetails}
      addToCartLine={item.cartLine}
    />
  );
}

export default function SalesPage() {
  const { t } = useTranslation();
  const { items, isLoading, isError } = useSaleProducts();

  return (
    <section className="py-10 pb-20">
      <h1 className="m-0 font-(family-name:--font-unbounded) text-[32px] font-semibold text-dark">
        {t.salesPage.title}
      </h1>

      {isLoading ? (
        <p className="mt-10 text-base text-dark/60">{t.common.loading}</p>
      ) : isError ? (
        <p className="mt-10 text-base text-dark/60">{t.salesPage.loadError}</p>
      ) : items.length === 0 ? (
        <p className="mt-10 text-base text-dark/60">{t.salesPage.empty}</p>
      ) : (
        <div className={`mt-10 ${catalogGrid.root}`}>
          {items.map((item) => (
            <SaleCard key={item.discount.id} item={item} href={item.href} />
          ))}
        </div>
      )}
    </section>
  );
}

export function SalesDiscountDetails({ id }: { id: string }) {
  const { t, locale } = useTranslation();
  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;
  const { resolve, isLoading, isError } = useSaleProducts();
  const discountQuery = useGetDiscountByIdQuery(numericId, { skip: !validId });

  if (!validId) {
    return <p className="py-10 text-base text-dark/60">{t.salesPage.notFound}</p>;
  }

  if (isLoading || discountQuery.isLoading) {
    return <p className="py-10 text-base text-dark/60">{t.common.loading}</p>;
  }

  if (isError || discountQuery.isError || !discountQuery.data) {
    return <p className="py-10 text-base text-dark/60">{t.salesPage.notFound}</p>;
  }

  const item = resolve(discountQuery.data);
  const end = new Date(discountQuery.data.end_at);
  const until = Number.isNaN(end.getTime())
    ? ''
    : new Intl.DateTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
        dateStyle: 'medium',
      }).format(end);

  return (
    <section className="py-10 pb-20">
      <Link
        href="/sales"
        className="mb-6 inline-block text-sm text-gray no-underline hover:text-dark hover:underline"
      >
        {t.salesPage.back}
      </Link>
      {item ? (
        <>
          <h1 className="m-0 font-(family-name:--font-unbounded) text-[32px] font-semibold text-dark">
            {item.title}
          </h1>
          {until ? (
            <p className="mt-3 text-base text-dark/70">
              {t.salesPage.until.replace('{date}', until)}
            </p>
          ) : null}
          <div className="mt-10 max-w-[360px]">
            <SaleCard item={item} href={item.productHref} />
          </div>
        </>
      ) : (
        <p className="text-base text-dark/60">{t.salesPage.notFound}</p>
      )}
    </section>
  );
}
