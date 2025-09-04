import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const billingItemApi = createApi({
  reducerPath: 'billingItemApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 300,
  tagTypes: ['BillingItem'],
  endpoints: (builder) => ({
    bulkCreateBillingItems: builder.mutation({
      query: ({ billing_id, items }) => ({
        url: 'billing-items/bulk_create/',
        method: 'POST',
        body: { billing_id, items },
      }),
      invalidatesTags: ['BillingItem'],
    }),
    createBillingItem: builder.mutation({
      query: (newItem) => ({
        url: 'billing-items/',
        method: 'POST',
        body: newItem,
      }),
      invalidatesTags: ['BillingItem'],
    }),
    updateBillingItem: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `billing-items/${id}/`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'BillingItem', id }],
    }),
    deleteBillingItem: builder.mutation({
      query: (id) => ({
        url: `billing-items/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'BillingItem', id }],
    }),
  }),
});

export const {
  useBulkCreateBillingItemsMutation,
  useCreateBillingItemMutation,
  useUpdateBillingItemMutation,
  useDeleteBillingItemMutation,
} = billingItemApi;
