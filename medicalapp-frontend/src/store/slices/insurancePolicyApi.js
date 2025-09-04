import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const insurancePolicyApi = createApi({
  reducerPath: 'insurancePolicyApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['InsurancePolicy'],
  endpoints: (builder) => ({
    getInsurancePolicies: builder.query({
      query: () => 'insurance-providers/',
      providesTags: ['InsurancePolicy'],
    }),
    getInsurancePolicy: builder.query({
      query: (id) => `insurance-providers/${id}/`,
      providesTags: (result, error, id) => [{ type: 'InsurancePolicy', id }],
    }),
    createInsurancePolicy: builder.mutation({
      query: (newPolicy) => ({
        url: 'insurance-providers/',
        method: 'POST',
        body: newPolicy,
      }),
      invalidatesTags: ['InsurancePolicy'],
    }),
    updateInsurancePolicy: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `insurance-providers/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'InsurancePolicy', id },
        'InsurancePolicy' // Invalidate list to refresh all views
      ],
    }),
    deleteInsurancePolicy: builder.mutation({
      query: (id) => ({
        url: `insurance-providers/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'InsurancePolicy', id },
        'InsurancePolicy' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetInsurancePoliciesQuery,
  useGetInsurancePolicyQuery,
  useCreateInsurancePolicyMutation,
  useUpdateInsurancePolicyMutation,
  useDeleteInsurancePolicyMutation,
} = insurancePolicyApi;
