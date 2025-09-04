import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const billingApi = createApi({
  reducerPath: 'billingApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 300,
  tagTypes: ['Billing', 'BillingItem'],
  endpoints: (builder) => ({
    getBillings: builder.query({
      query: () => 'billing/',
      providesTags: ['Billing'],
    }),
    getBilling: builder.query({
      query: (id) => `billing/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Billing', id }],
    }),
    createBilling: builder.mutation({
      query: (newBilling) => ({
        url: 'billing/',
        method: 'POST',
        body: newBilling,
      }),
      invalidatesTags: ['Billing'],
    }),
    updateBilling: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `billing/${id}/`,
        method: 'PATCH',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Billing', id },
        'Billing' // Invalidate list to refresh all views
      ],
    }),
    deleteBilling: builder.mutation({
      query: (id) => ({
        url: `billing/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Billing', id },
        'Billing' // Invalidate list to refresh all views
      ],
    }),
    // Billing items endpoints colocated for convenience
    bulkCreateBillingItems: builder.mutation({
      query: ({ billing_id, items }) => ({
        url: 'billing-items/bulk_create/',
        method: 'POST',
        body: { billing_id, items },
      }),
      invalidatesTags: (result, error, { billing_id }) => [
        { type: 'Billing', id: billing_id },
        'BillingItem',
      ],
    }),
    deleteBillingItem: builder.mutation({
      query: (id) => ({
        url: `billing-items/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'BillingItem', id },
        'BillingItem' // Invalidate list to refresh all views
      ],
    }),
    createBillingItem: builder.mutation({
      query: (newItem) => ({
        url: 'billing-items/',
        method: 'POST',
        body: newItem,
      }),
      invalidatesTags: ['BillingItem'],
    }),
  }),
});

export const {
  useGetBillingsQuery,
  useGetBillingQuery,
  useCreateBillingMutation,
  useUpdateBillingMutation,
  useDeleteBillingMutation,
  useBulkCreateBillingItemsMutation,
  useDeleteBillingItemMutation,
  useCreateBillingItemMutation,
} = billingApi;
