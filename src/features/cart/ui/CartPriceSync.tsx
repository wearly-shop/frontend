'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { normalizeCurrencyCode, parseMoneyAmount } from '@/features/catalog/lib/resolveVariantOffer';
import { useGetCurrenciesQuery } from '@/store/endpoints/catalogMetaEndpoints';
import { syncCartPrices } from '@/store/slices/cartSlice';
import type { RootState } from '@/store/store';

export default function CartPriceSync() {
  const dispatch = useDispatch();
  const items = useSelector((state: RootState) => state.cart.items);
  const { data: currencies = [] } = useGetCurrenciesQuery();

  useEffect(() => {
    if (!currencies.length || !items.length) return;

    const updates = items.flatMap((item) => {
      const row = currencies.find((currency) => Number(currency.product_variant) === item.variantId);
      const amount = parseMoneyAmount(row?.amount);
      if (!row || amount == null) return [];
      const currency = normalizeCurrencyCode(row.currency_code);
      if (item.price === amount && item.currency === currency) return [];
      return [
        {
          productId: item.productId,
          variantId: item.variantId,
          price: amount,
          currency,
        },
      ];
    });

    if (updates.length > 0) dispatch(syncCartPrices(updates));
  }, [currencies, dispatch, items]);

  return null;
}
