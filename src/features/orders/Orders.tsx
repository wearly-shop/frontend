'use client';

import Image from 'next/image';
import { HiOutlineShoppingBag } from 'react-icons/hi2';

import { pickMainImageUrl } from '@/features/catalog/lib/resolveVariantOffer';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { formatMessage, useTranslation } from '@/i18n/useTranslation';
import { useGetProductImagesQuery } from '@/store/endpoints/catalogMetaEndpoints';
import { useGetOrdersQuery } from '@/store/endpoints/ordersEndpoints';
import type { ApiOrder, ApiOrderItem, ProductImageRecord } from '@/store/types';

const statusClass: Record<string, string> = {
  CANCELLED: 'text-[#C0392B]',
  DELIVERED: 'text-[#1B8A3E]',
  SHIPPED: 'text-[#C4A000]',
  PROCESSING: 'text-[#C4A000]',
  PENDING: 'text-dark/70',
};

function formatOrderDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

function formatMoney(amount: string, currency: string) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return amount;
  const shown = Number.isInteger(value) ? String(value) : value.toFixed(2);
  if (currency === 'USD') return `$${shown}`;
  return `${shown} ${currency}`;
}

function itemImage(item: ApiOrderItem, images: ProductImageRecord[]) {
  if (item.product_variant == null) return undefined;
  const variantImages = images.filter(
    (image) => Number(image.product_variant) === Number(item.product_variant),
  );
  return pickMainImageUrl(variantImages);
}

function OrderProductRow({
  item,
  currency,
  images,
}: {
  item: ApiOrderItem;
  currency: string;
  images: ProductImageRecord[];
}) {
  const { t } = useTranslation();
  const src = itemImage(item, images);

  return (
    <div className="flex items-center gap-4 px-4 py-4 md:px-5">
      <div className="relative size-16 shrink-0 overflow-hidden bg-neutral-100">
        {src ? (
          <Image src={src} alt={item.product_name} fill sizes="64px" className="object-cover" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm font-semibold text-dark">{item.product_name}</p>
        <p className="m-0 text-xs text-dark/45">
          {formatMessage(t.orders.productCode, { code: item.sku })}
        </p>
        <p className="m-0 text-sm text-dark">{item.size}</p>
      </div>
      <p className="m-0 shrink-0 text-sm font-medium text-dark">
        {formatMoney(item.line_total, currency)}
      </p>
    </div>
  );
}

function OrderCard({ order, images }: { order: ApiOrder; images: ProductImageRecord[] }) {
  const { t } = useTranslation();
  const statusLabel: Record<string, string> = {
    CANCELLED: t.orders.canceled,
    DELIVERED: t.orders.delivered,
    SHIPPED: t.orders.shipped,
    PROCESSING: t.orders.processing,
    PENDING: t.orders.pending,
  };

  return (
    <article className="rounded-xl border border-neutral-200">
      <div className="flex flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:px-5">
        <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <div>
            <p className="m-0 text-xs text-dark/50">{t.orders.orderNumber}</p>
            <p className="m-0 mt-1 text-sm font-medium text-dark">{order.id}</p>
          </div>
          <div>
            <p className="m-0 text-xs text-dark/50">{t.orders.datePlaced}</p>
            <p className="m-0 mt-1 text-sm font-medium text-dark">
              {formatOrderDate(order.created_at)}
            </p>
          </div>
          <div>
            <p className="m-0 text-xs text-dark/50">{t.orders.totalAmount}</p>
            <p className="m-0 mt-1 text-sm font-medium text-dark">
              {formatMoney(order.total_amount, order.currency_code)}
            </p>
          </div>
          <div>
            <p className="m-0 text-xs text-dark/50">{t.orders.status}</p>
            <p
              className={`m-0 mt-1 text-sm font-medium ${statusClass[order.status] ?? 'text-dark'}`}
            >
              {statusLabel[order.status] ?? order.status}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="h-10 shrink-0 cursor-pointer rounded-lg border-none bg-black px-4 text-sm text-white"
        >
          {t.orders.viewOrder}
        </button>
      </div>
      <div className="divide-y divide-neutral-200 border-t border-neutral-200">
        {order.items.map((item) => (
          <OrderProductRow
            key={item.id}
            item={item}
            currency={order.currency_code}
            images={images}
          />
        ))}
      </div>
    </article>
  );
}

function EmptyOrders() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center gap-4 px-6 text-center">
      <HiOutlineShoppingBag className="size-16 text-neutral-300" aria-hidden />
      <p className="m-0 max-w-sm text-sm text-dark/70">{t.orders.empty}</p>
    </div>
  );
}

export default function Orders() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const ordersQuery = useGetOrdersQuery(undefined, { skip: !token });
  const orders = ordersQuery.data ?? [];
  const imagesQuery = useGetProductImagesQuery(undefined, { skip: orders.length === 0 });

  if (token && (ordersQuery.isLoading || ordersQuery.isUninitialized)) {
    return <p className="m-0 text-sm text-dark/70">{t.common.loading}</p>;
  }

  if (ordersQuery.isError) {
    return <p className="m-0 text-sm text-dark/70">{t.common.error}</p>;
  }

  if (orders.length === 0) {
    return <EmptyOrders />;
  }

  return (
    <div className="flex flex-col gap-4">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} images={imagesQuery.data ?? []} />
      ))}
    </div>
  );
}
