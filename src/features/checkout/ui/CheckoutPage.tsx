'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import OrderShippedDialog from '@/features/checkout/ui/OrderShippedDialog';
import SuggestField, { type SuggestOption } from '@/features/checkout/ui/SuggestField';
import { flagImageSrc, phoneCountries } from '@/features/checkout/lib/phoneCountries';
import {
  localizeArea,
  localizeNovaPoshta,
  localizeWarehouseKind,
} from '@/features/checkout/lib/novaPoshtaText';
import { formatMessage, useTranslation } from '@/i18n/useTranslation';
import type { RootState } from '@/store/store';
import { clearCart, removeFromCart, setCartItemQuantity } from '@/store/slices/cartSlice';
import type { CartItem } from '@/store/types';

type PaymentId = 'google' | 'visa' | 'mastercard';

type FieldErrors = Partial<
  Record<
    'firstName' | 'lastName' | 'phone' | 'email' | 'city' | 'warehouse' | 'payment' | 'terms',
    string
  >
>;

type SavedAddress = {
  firstName: string;
  lastName: string;
  phoneIso: string;
  phone: string;
  email: string;
  city: string;
  cityRef: string;
  warehouse: string;
  warehouseRef: string;
  notes: string;
};

const SAVED_ADDRESS_KEY = 'wearly.checkout.address';

const readOrderDetail = (payload: unknown) => {
  if (!payload || typeof payload !== 'object') return '';
  const record = payload as Record<string, unknown>;
  if (typeof record.detail === 'string' && record.detail.trim()) return record.detail.trim();
  for (const value of Object.values(record)) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim())
      return value[0].trim();
  }
  return '';
};

const readOrderError = (
  payload: unknown,
  messages: {
    fallback: string;
    notEnoughStock: string;
    outOfStock: string;
    itemUnavailable: string;
    noServerPrice: string;
    variantMissing: string;
    cartEmpty: string;
  },
) => {
  const detail = readOrderDetail(payload);
  if (!detail) return messages.fallback;

  const stock = detail.match(/^Not enough stock for (.+): requested (\d+), available (\d+)\.?$/);
  if (stock) {
    const available = Number(stock[3]);
    if (available <= 0) return formatMessage(messages.outOfStock, { sku: stock[1] });
    return formatMessage(messages.notEnoughStock, {
      sku: stock[1],
      requested: stock[2],
      available: stock[3],
    });
  }

  const unavailable = detail.match(/^(.+) is not available\.$/);
  if (unavailable) return formatMessage(messages.itemUnavailable, { sku: unavailable[1] });

  const missingPrice = detail.match(/^(.+) has no price in ([A-Z]{3})\.$/);
  if (missingPrice) {
    return formatMessage(messages.noServerPrice, {
      sku: missingPrice[1],
      currency: missingPrice[2],
    });
  }

  if (
    detail === 'Product variant is not available.' ||
    detail === 'Some items in the cart are no longer available.'
  ) {
    return messages.variantMissing;
  }

  if (detail === 'Cart is empty.') return messages.cartEmpty;

  return messages.fallback;
};

const formatPrice = (amount: number, currency: string) => {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return currency === 'USD' ? `$${formatted}` : `${formatted} ${currency}`;
};

const inputClass =
  'h-12 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-dark outline-none placeholder:text-dark/45 focus:border-black';

export default function CheckoutPage() {
  const { t, locale } = useTranslation();
  const dispatch = useDispatch();
  const items = useSelector((state: RootState) => state.cart.items);
  const phoneListId = useId();
  const phoneRootRef = useRef<HTMLDivElement>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneIso, setPhoneIso] = useState('UA');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [citySource, setCitySource] = useState('');
  const [cityRef, setCityRef] = useState('');
  const [cityOptions, setCityOptions] = useState<SuggestOption[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [warehouse, setWarehouse] = useState('');
  const [warehouseSource, setWarehouseSource] = useState('');
  const [warehouseRef, setWarehouseRef] = useState('');
  const [warehouseOptions, setWarehouseOptions] = useState<SuggestOption[]>([]);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
  const [notes, setNotes] = useState('');
  const [saveAddress, setSaveAddress] = useState(false);
  const [payment, setPayment] = useState<PaymentId | ''>('');
  const [agreed, setAgreed] = useState(false);
  const [promo, setPromo] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitNote, setSubmitNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [loadError, setLoadError] = useState('');

  const cartItems = items.filter(
    (item) => typeof item.price === 'number' && typeof item.title === 'string',
  );
  const currency = cartItems[0]?.currency ?? 'USD';
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = 0;
  const shippingFee = 0;
  const total = subtotal - discount + shippingFee;
  const selectedPhone = phoneCountries.find((item) => item.iso === phoneIso) ?? phoneCountries[0];

  useEffect(() => {
    const raw = window.localStorage.getItem(SAVED_ADDRESS_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as SavedAddress;
      setFirstName(saved.firstName || '');
      setLastName(saved.lastName || '');
      setPhoneIso(saved.phoneIso || 'UA');
      setPhone(saved.phone || '');
      setEmail(saved.email || '');
      setCitySource(saved.city || '');
      setCityRef(saved.cityRef || '');
      setWarehouseSource(saved.warehouse || '');
      setWarehouseRef(saved.warehouseRef || '');
      setNotes(saved.notes || '');
      setSaveAddress(true);
    } catch {
      window.localStorage.removeItem(SAVED_ADDRESS_KEY);
    }
  }, []);

  useEffect(() => {
    if (citySource) setCity(localizeNovaPoshta(citySource, locale));
    if (warehouseSource) setWarehouse(localizeNovaPoshta(warehouseSource, locale));
    setCityOptions((current) =>
      current.map((option) => ({
        ...option,
        label: localizeNovaPoshta(option.source || option.label, locale),
        hint: option.hintSource ? localizeArea(option.hintSource, locale) : option.hint,
      })),
    );
    setWarehouseOptions((current) =>
      current.map((option) => ({
        ...option,
        label: localizeNovaPoshta(option.source || option.label, locale),
        hint: option.hintSource ? localizeWarehouseKind(option.hintSource, locale) : option.hint,
      })),
    );
  }, [locale, citySource, warehouseSource]);

  useEffect(() => {
    if (!phoneOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (!phoneRootRef.current?.contains(event.target as Node)) setPhoneOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [phoneOpen]);

  const cityTimer = useRef<number | null>(null);
  const warehouseTimer = useRef<number | null>(null);

  const loadCities = async (query: string) => {
    setCitiesLoading(true);
    setLoadError('');
    try {
      const response = await fetch(`/api/nova-poshta?kind=cities&q=${encodeURIComponent(query)}`);
      const payload = (await response.json()) as {
        items?: { id: string; label: string; area?: string }[];
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error || 'failed');
      const queryLower = query.trim().toLowerCase();
      setCityOptions(
        (payload.items ?? [])
          .map((item) => ({
            id: item.id,
            source: item.label,
            label: localizeNovaPoshta(item.label, locale),
            hintSource: item.area,
            hint: item.area ? localizeArea(item.area, locale) : undefined,
          }))
          .filter(
            (item) =>
              !queryLower ||
              item.label.toLowerCase().includes(queryLower) ||
              (item.source || '').toLowerCase().includes(queryLower),
          ),
      );
    } catch {
      setCityOptions([]);
      setLoadError(t.checkout.loadError);
    } finally {
      setCitiesLoading(false);
    }
  };

  const loadWarehouses = async (query: string) => {
    if (!cityRef) {
      setWarehouseOptions([]);
      return;
    }
    setWarehousesLoading(true);
    setLoadError('');
    try {
      const response = await fetch(
        `/api/nova-poshta?kind=warehouses&cityRef=${encodeURIComponent(cityRef)}&q=${encodeURIComponent(query)}`,
      );
      const payload = (await response.json()) as {
        items?: { id: string; label: string; kind?: string }[];
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error || 'failed');
      const queryLower = query.trim().toLowerCase();
      setWarehouseOptions(
        (payload.items ?? [])
          .map((item) => ({
            id: item.id,
            source: item.label,
            label: localizeNovaPoshta(item.label, locale),
            hintSource: item.kind,
            hint: item.kind ? localizeWarehouseKind(item.kind, locale) : undefined,
          }))
          .filter(
            (item) =>
              !queryLower ||
              item.label.toLowerCase().includes(queryLower) ||
              (item.source || '').toLowerCase().includes(queryLower),
          ),
      );
    } catch {
      setWarehouseOptions([]);
      setLoadError(t.checkout.loadError);
    } finally {
      setWarehousesLoading(false);
    }
  };

  const changeQuantity = (item: CartItem, nextQuantity: number) => {
    dispatch(
      setCartItemQuantity({
        productId: item.productId,
        variantId: item.variantId,
        quantity: nextQuantity,
      }),
    );
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting || orderPlaced) return;

    const nextErrors: FieldErrors = {};
    if (!firstName.trim()) nextErrors.firstName = t.checkout.required;
    if (!lastName.trim()) nextErrors.lastName = t.checkout.required;
    if (!/^\d{7,12}$/.test(phone.replace(/\s/g, ''))) nextErrors.phone = t.checkout.invalidPhone;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      nextErrors.email = t.checkout.invalidEmail;
    if (!cityRef) nextErrors.city = t.checkout.selectCity;
    if (!warehouseRef) nextErrors.warehouse = t.checkout.selectWarehouse;
    if (!payment) nextErrors.payment = t.checkout.selectPayment;
    if (!agreed) nextErrors.terms = t.checkout.agreeRequired;
    if (cartItems.length === 0) nextErrors.payment = t.checkout.emptyText;
    if (cartItems.some((item) => item.variantId <= 0)) nextErrors.payment = t.checkout.orderFailed;

    setErrors(nextErrors);
    setSubmitNote('');
    if (Object.keys(nextErrors).length > 0) return;
    if (cartItems.some((item) => item.price <= 0)) {
      setSubmitNote(t.checkout.noPrice);
      return;
    }

    if (saveAddress) {
      const saved: SavedAddress = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneIso,
        phone: phone.trim(),
        email: email.trim(),
        city: citySource || city.trim(),
        cityRef,
        warehouse: warehouseSource || warehouse.trim(),
        warehouseRef,
        notes: notes.trim(),
      };
      window.localStorage.setItem(SAVED_ADDRESS_KEY, JSON.stringify(saved));
    } else {
      window.localStorage.removeItem(SAVED_ADDRESS_KEY);
    }

    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (!apiBase) {
      setSubmitNote(t.checkout.orderFailed);
      return;
    }

    const localPhone = phone.replace(/\D/g, '');
    const dial = selectedPhone.dial.replace(/\D/g, '');
    const shippingAddress = [
      citySource.trim() || city.trim(),
      warehouseSource.trim() || warehouse.trim(),
    ]
      .filter(Boolean)
      .join(', ')
      .slice(0, 500);

    setSubmitting(true);
    try {
      const token = window.localStorage.getItem('accessToken');
      const lines = cartItems.map((item) => ({
        product_variant_id: item.variantId,
        quantity: item.quantity,
      }));
      const orderBody = {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: `+${dial}${localPhone}`,
        email: email.trim(),
        shipping_address: shippingAddress,
        comment: notes.trim(),
        currency_code: currency,
        language: locale === 'en' ? 'en' : 'uk',
        payment_method: payment,
        items: lines,
        ...(lines.length === 1
          ? {
              product_variant_id: lines[0].product_variant_id,
              quantity: lines[0].quantity,
            }
          : {}),
      };
      const postOrder = (authorization?: string) =>
        fetch(`${apiBase.replace(/\/$/, '')}/api/orders/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(authorization ? { Authorization: authorization } : {}),
          },
          body: JSON.stringify(orderBody),
        });

      let response = await postOrder(token ? `Bearer ${token}` : undefined);
      if (response.status === 401 && token) {
        response = await postOrder();
      }
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) {
        setSubmitNote(
          response.status === 502
            ? t.checkout.emailFailed
            : readOrderError(payload, {
                fallback: t.checkout.orderFailed,
                notEnoughStock: t.checkout.notEnoughStock,
                outOfStock: t.checkout.outOfStock,
                itemUnavailable: t.checkout.itemUnavailable,
                noServerPrice: t.checkout.noServerPrice,
                variantMissing: t.checkout.variantMissing,
                cartEmpty: t.checkout.cartEmpty,
              }),
        );
        return;
      }
      dispatch(clearCart());
      setOrderPlaced(true);
    } catch {
      setSubmitNote(t.checkout.orderFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const payments: { id: PaymentId; src: string; alt: string }[] = [
    { id: 'google', src: '/images/catalog/google-pay-icon.png', alt: t.checkout.googlePay },
    { id: 'visa', src: '/images/catalog/visa-icon.svg', alt: t.checkout.visa },
    { id: 'mastercard', src: '/images/catalog/mastercard-icon.svg', alt: t.checkout.mastercard },
  ];

  return (
    <section className="layout-container bg-white py-8 text-dark md:py-12">
      <h1 className="m-0 text-[32px] leading-tight font-medium md:text-4xl">
        {t.checkout.metaTitle}
      </h1>

      <form
        className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,460px)]"
        onSubmit={onSubmit}
        noValidate
      >
        <div className="flex min-w-0 flex-col gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <h2 className="m-0 text-xl font-medium">{t.checkout.personalData}</h2>
              <Image src="/images/catalog/Edit.svg" alt="" width={20} height={20} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field error={errors.firstName}>
                <input
                  value={firstName}
                  placeholder={t.checkout.firstName}
                  autoComplete="given-name"
                  className={inputClass}
                  onChange={(event) => setFirstName(event.target.value)}
                />
              </Field>
              <Field error={errors.lastName}>
                <input
                  value={lastName}
                  placeholder={t.checkout.lastName}
                  autoComplete="family-name"
                  className={inputClass}
                  onChange={(event) => setLastName(event.target.value)}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div ref={phoneRootRef} className="relative flex flex-col gap-1.5">
                <span className="text-sm">{t.checkout.phone}</span>
                <div
                  className={`flex h-12 items-center gap-2 rounded-lg border bg-white px-3 ${errors.phone ? 'border-error' : 'border-neutral-300'}`}
                >
                  <button
                    type="button"
                    aria-label={t.checkout.phoneCode}
                    aria-expanded={phoneOpen}
                    aria-controls={phoneListId}
                    className="inline-flex shrink-0 items-center border-0 bg-transparent p-0"
                    onClick={() => setPhoneOpen((open) => !open)}
                  >
                    <Image
                      src={flagImageSrc(selectedPhone.iso)}
                      alt=""
                      width={28}
                      height={20}
                      className="h-5 w-7 rounded-xs object-cover"
                    />
                  </button>
                  <span className="text-sm text-dark/55">{selectedPhone.dial}</span>
                  <input
                    inputMode="numeric"
                    value={phone}
                    placeholder={t.checkout.phonePlaceholder}
                    autoComplete="tel-national"
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm text-dark outline-none placeholder:text-dark/45"
                    onChange={(event) => setPhone(event.target.value.replace(/[^\d\s]/g, ''))}
                  />
                </div>
                {phoneOpen ? (
                  <ul
                    id={phoneListId}
                    role="listbox"
                    className="absolute top-full z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg"
                  >
                    {phoneCountries.map((item) => (
                      <li key={item.iso}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={item.iso === phoneIso}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-black/5"
                          onClick={() => {
                            setPhoneIso(item.iso);
                            setPhoneOpen(false);
                          }}
                        >
                          <Image
                            src={flagImageSrc(item.iso)}
                            alt=""
                            width={28}
                            height={20}
                            className="h-5 w-7 rounded-xs object-cover"
                          />
                          <span className="text-sm">
                            {locale === 'uk' ? item.nameUk : item.nameEn}
                          </span>
                          <span className="ml-auto text-sm text-dark/55">{item.dial}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {errors.phone ? <span className="text-xs text-error">{errors.phone}</span> : null}
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm">{t.checkout.email}</span>
                <input
                  type="email"
                  value={email}
                  placeholder={t.checkout.emailPlaceholder}
                  autoComplete="email"
                  className={`${inputClass} ${errors.email ? 'border-error' : ''}`}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {errors.email ? <span className="text-xs text-error">{errors.email}</span> : null}
              </label>
            </div>

            <SuggestField
              value={city}
              placeholder={t.checkout.city}
              options={cityOptions}
              loading={citiesLoading}
              emptyText={t.checkout.noMatches}
              error={errors.city}
              onOpen={() => {
                void loadCities(city);
              }}
              onValueChange={(value) => {
                setCity(value);
                setCitySource('');
                setCityRef('');
                setWarehouse('');
                setWarehouseSource('');
                setWarehouseRef('');
                if (cityTimer.current) window.clearTimeout(cityTimer.current);
                cityTimer.current = window.setTimeout(() => {
                  void loadCities(value);
                }, 250);
              }}
              onSelect={(option) => {
                setCity(option.label);
                setCitySource(option.source || option.label);
                setCityRef(option.id);
                setWarehouse('');
                setWarehouseSource('');
                setWarehouseRef('');
              }}
            />

            <SuggestField
              value={warehouse}
              placeholder={t.checkout.warehouse}
              options={warehouseOptions}
              loading={warehousesLoading}
              emptyText={t.checkout.noMatches}
              error={errors.warehouse}
              disabled={!cityRef}
              onOpen={() => {
                void loadWarehouses(warehouse);
              }}
              onValueChange={(value) => {
                setWarehouse(value);
                setWarehouseSource('');
                setWarehouseRef('');
                if (warehouseTimer.current) window.clearTimeout(warehouseTimer.current);
                warehouseTimer.current = window.setTimeout(() => {
                  void loadWarehouses(value);
                }, 250);
              }}
              onSelect={(option) => {
                setWarehouse(option.label);
                setWarehouseSource(option.source || option.label);
                setWarehouseRef(option.id);
              }}
            />
            {loadError ? <p className="m-0 text-[12px] text-error">{loadError}</p> : null}

            <textarea
              value={notes}
              placeholder={t.checkout.notes}
              rows={4}
              className="min-h-28 w-full resize-y rounded-lg border border-neutral-300 px-3 py-3 text-sm text-dark outline-none placeholder:text-dark/45 focus:border-black"
              onChange={(event) => setNotes(event.target.value)}
            />

            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={saveAddress}
                className="mt-0.5 size-5 shrink-0 accent-black"
                onChange={(event) => setSaveAddress(event.target.checked)}
              />
              <span className="text-xs text-dark/55">{t.checkout.saveAddress}</span>
            </label>
          </div>

          <div className="flex flex-col gap-4">
            <h2 className="m-0 text-xl font-medium">{t.checkout.deliveryMethod}</h2>
            <Image
              src="/images/catalog/new-posta-icon.png"
              alt={t.checkout.novaPoshta}
              width={92}
              height={60}
              className="h-14 w-auto object-contain object-left"
            />
            <p className="m-0 text-sm">{t.checkout.paymentMethod}</p>
            <div
              className="flex flex-wrap gap-4"
              role="radiogroup"
              aria-label={t.checkout.paymentMethod}
            >
              {payments.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  role="radio"
                  aria-checked={payment === method.id}
                  aria-label={method.alt}
                  className={`inline-flex h-14 w-24 items-center justify-center rounded-lg border bg-white p-2 ${
                    payment === method.id ? 'border-black' : 'border-neutral-300'
                  }`}
                  onClick={() => setPayment(method.id)}
                >
                  <Image
                    src={method.src}
                    alt=""
                    width={72}
                    height={36}
                    className="h-8 w-auto object-contain"
                  />
                </button>
              ))}
            </div>
            {errors.payment ? <p className="m-0 text-xs text-error">{errors.payment}</p> : null}
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={agreed}
                className="mt-0.5 size-5 shrink-0 accent-black"
                onChange={(event) => setAgreed(event.target.checked)}
              />
              <span className="text-xs text-dark/55 underline">
                <Link href="/terms" className="text-inherit">
                  {t.checkout.terms}
                </Link>
                {' · '}
                <Link href="/privacy" className="text-inherit">
                  {t.checkout.privacy}
                </Link>
              </span>
            </label>
            {errors.terms ? <p className="m-0 text-xs text-error">{errors.terms}</p> : null}
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-5">
          <div>
            <div className="flex items-center justify-between pb-3">
              <h2 className="m-0 text-xl font-medium">{t.checkout.shoppingCard}</h2>
              <p className="m-0 text-lg">{t.checkout.price}</p>
            </div>
            <div className="h-px bg-black/20" />
            {cartItems.length === 0 ? (
              <div className="py-10 text-center">
                <p className="m-0 text-lg">{t.checkout.emptyTitle}</p>
                <p className="m-0 mt-2 text-sm text-dark/60">{t.checkout.emptyText}</p>
                <Link
                  href="/catalog"
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-black px-6 text-sm text-white no-underline"
                >
                  {t.checkout.toCatalog}
                </Link>
              </div>
            ) : (
              <ul className="m-0 list-none p-0">
                {cartItems.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantId}`}
                    className="border-b border-black/15 py-4"
                  >
                    <div className="flex gap-3">
                      <div className="relative h-28 w-24 shrink-0 bg-neutral-100">
                        {item.imageSrc ? (
                          <Image
                            src={item.imageSrc}
                            alt={item.imageAlt || item.title}
                            fill
                            sizes="96px"
                            className="object-contain"
                          />
                        ) : null}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="m-0 text-sm font-semibold">{item.brand}</p>
                            <p className="m-0 mt-1 text-sm">{item.title}</p>
                          </div>
                          <p className="m-0 shrink-0 text-sm">
                            {formatPrice(item.price * item.quantity, item.currency)}
                          </p>
                        </div>
                        <p className="m-0 mt-2 text-xs text-dark/60">
                          {t.checkout.sku}: {item.sku || '—'}
                          <br />
                          {t.checkout.color}: {item.color || '—'}
                          <br />
                          {t.checkout.size}: {item.size || '—'}
                        </p>
                        <div className="mt-3 flex items-center gap-4">
                          <div className="flex h-9 w-24 items-center justify-between rounded-lg border border-neutral-300 px-2">
                            <button
                              type="button"
                              aria-label={t.checkout.decrease}
                              disabled={item.quantity <= 1}
                              className="inline-flex size-6 items-center justify-center border-0 bg-transparent p-0 disabled:opacity-40"
                              onClick={() => changeQuantity(item, item.quantity - 1)}
                            >
                              <Image
                                src="/images/catalog/minus-icon.svg"
                                alt=""
                                width={16}
                                height={16}
                              />
                            </button>
                            <span className="text-sm">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label={t.checkout.increase}
                              className="inline-flex size-6 items-center justify-center border-0 bg-transparent p-0"
                              onClick={() => changeQuantity(item, item.quantity + 1)}
                            >
                              <Image
                                src="/images/catalog/plus-icon.svg"
                                alt=""
                                width={16}
                                height={16}
                              />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={t.checkout.remove}
                            className="inline-flex size-8 items-center justify-center border-0 bg-transparent p-0"
                            onClick={() =>
                              dispatch(
                                removeFromCart({
                                  productId: item.productId,
                                  variantId: item.variantId,
                                }),
                              )
                            }
                          >
                            <Image
                              src="/images/catalog/basket-delete-icon.svg"
                              alt=""
                              width={20}
                              height={20}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <h2 className="m-0 text-xl font-medium">{t.checkout.estimatedTotal}</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={promo}
              placeholder={t.checkout.promo}
              className={inputClass}
              onChange={(event) => setPromo(event.target.value)}
            />
            <button
              type="button"
              className="h-12 shrink-0 cursor-pointer rounded-lg border-none bg-black px-5 text-sm text-white"
              onClick={() => setPromoMessage(t.checkout.promoUnavailable)}
            >
              {t.checkout.apply}
            </button>
          </div>
          {promoMessage ? <p className="m-0 text-xs text-dark/60">{promoMessage}</p> : null}

          <dl className="m-0 flex flex-col gap-3 border-t border-black/15 pt-4">
            {[
              [t.checkout.subtotal, formatPrice(subtotal, currency)],
              [t.checkout.discount, formatPrice(discount, currency)],
              [t.checkout.shippingFee, formatPrice(shippingFee, currency)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4">
                <dt className="text-base">{label}</dt>
                <dd className="m-0 text-base">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between gap-4 border-t border-black/15 pt-4">
            <p className="m-0 text-2xl font-medium">{t.checkout.total}</p>
            <p className="m-0 text-xl font-medium">{formatPrice(total, currency)}</p>
          </div>
          <button
            type="submit"
            disabled={submitting || orderPlaced}
            className="h-12 w-full cursor-pointer rounded-lg border-none bg-black text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t.checkout.submitting : t.checkout.confirm}
          </button>
          {submitNote ? (
            <p role="status" className="m-0 text-sm text-dark/70">
              {submitNote}
            </p>
          ) : null}
        </aside>
      </form>

      <OrderShippedDialog
        open={orderPlaced}
        title={t.checkout.shippedTitle}
        sent={t.checkout.shippedSent}
        thanks={t.checkout.shippedThanks}
        homeLabel={t.checkout.home}
      />
    </section>
  );
}

function Field({ error, children }: { error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      {children}
      {error ? <span className="text-xs text-error">{error}</span> : null}
    </label>
  );
}
