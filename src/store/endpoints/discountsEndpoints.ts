import { api } from '../api';
import { unwrapList } from '../api/unwrapList';
import type { Discount } from '../types';

export const discountsEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    getDiscounts: builder.query<Discount[], void>({
      query: () => '/api/discounts/',
      transformResponse: (response: unknown) => unwrapList<Discount>(response),
      providesTags: ['Discount'],
    }),
    getDiscountById: builder.query<Discount, number>({
      query: (id) => `/api/discounts/${id}/`,
      providesTags: (_result, _error, id) => [{ type: 'Discount', id }],
    }),
  }),
  overrideExisting: process.env.NODE_ENV !== 'production',
});

export const { useGetDiscountsQuery, useGetDiscountByIdQuery } = discountsEndpoints;
