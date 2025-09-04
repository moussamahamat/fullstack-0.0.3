import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const paymentApi = createApi({
  reducerPath: 'paymentApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 300,
  tagTypes: ['Payment'],
  endpoints: (builder) => ({
    getPayments: builder.query({
      query: () => 'payments/',
      providesTags: ['Payment'],
    }),
    getPayment: builder.query({
      query: (id) => `payments/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Payment', id }],
    }),
    createPayment: builder.mutation({
      query: (newPayment) => ({
        url: 'payments/',
        method: 'POST',
        body: newPayment,
      }),
      invalidatesTags: ['Payment'],
    }),
    updatePayment: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `payments/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Payment', id },
        'Payment' // Invalidate list to refresh all views
      ],
    }),
    deletePayment: builder.mutation({
      query: (id) => ({
        url: `payments/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Payment', id },
        'Payment' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetPaymentsQuery,
  useGetPaymentQuery,
  useCreatePaymentMutation,
  useUpdatePaymentMutation,
  useDeletePaymentMutation,
} = paymentApi;
