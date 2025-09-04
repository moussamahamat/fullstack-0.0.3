import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const familyHistoriesApi = createApi({
  reducerPath: 'familyHistoriesApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 300,
  tagTypes: ['FamilyHistory'],
  endpoints: (builder) => ({
    getFamilyHistories: builder.query({
      query: () => 'family-histories/',
      providesTags: ['FamilyHistory'],
    }),
    getFamilyHistory: builder.query({
      query: (id) => `family-histories/${id}/`,
      providesTags: (result, error, id) => [{ type: 'FamilyHistory', id }],
    }),
    createFamilyHistory: builder.mutation({
      query: (newFamilyHistory) => ({
        url: 'family-histories/',
        method: 'POST',
        body: newFamilyHistory,
      }),
      invalidatesTags: ['FamilyHistory'],
    }),
    updateFamilyHistory: builder.mutation({
      query: ({ id, data }) => ({
        url: `family-histories/${id}/`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'FamilyHistory', id },
        'FamilyHistory' // Invalidate list to refresh all views
      ],
    }),
    deleteFamilyHistory: builder.mutation({
      query: (id) => ({
        url: `family-histories/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'FamilyHistory', id },
        'FamilyHistory' // Invalidate list to refresh all views
      ],
    }),

    // Add bulk creation like allergies API
    bulkCreateFamilyHistories: builder.mutation({
      query: ({ patient_id, doctor_id, items }) => ({
        url: 'family-histories/bulk_create/',
        method: 'POST',
        body: { patient_id, doctor_id, items },
      }),
      invalidatesTags: ['FamilyHistory'],
    }),
  }),
});

export const {
  useGetFamilyHistoriesQuery,
  useGetFamilyHistoryQuery,
  useCreateFamilyHistoryMutation,
  useUpdateFamilyHistoryMutation,
  useDeleteFamilyHistoryMutation,
  useBulkCreateFamilyHistoriesMutation,
} = familyHistoriesApi;