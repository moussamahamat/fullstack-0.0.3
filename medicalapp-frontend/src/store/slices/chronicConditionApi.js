import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const chronicConditionApi = createApi({
  reducerPath: 'chronicConditionApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 300,
  tagTypes: ['ChronicCondition'],
  endpoints: (builder) => ({
    getChronicConditions: builder.query({
      query: () => 'conditions/',
      providesTags: ['ChronicCondition'],
    }),
    getChronicCondition: builder.query({
      query: (id) => `conditions/${id}/`,
      providesTags: (result, error, id) => [{ type: 'ChronicCondition', id }],
    }),
    createChronicCondition: builder.mutation({
      query: (newChronicCondition) => ({
        url: 'conditions/',
        method: 'POST',
        body: newChronicCondition,
      }),
      invalidatesTags: ['ChronicCondition'],
    }),
    updateChronicCondition: builder.mutation({
      query: (data) => ({
        url: `conditions/${data.id}/`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, data) => [
        { type: 'ChronicCondition', id: data.id },
        'ChronicCondition' // Invalidate list to refresh all views
      ],
    }),
    deleteChronicCondition: builder.mutation({
      query: (id) => ({
        url: `conditions/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'ChronicCondition', id },
        'ChronicCondition' // Invalidate list to refresh all views
      ],
    }),
    
    // Add bulk creation like allergies API
    bulkCreateChronicConditions: builder.mutation({
      query: ({ patient_id, doctor_id, conditions }) => ({
        url: 'conditions/bulk_create/',
        method: 'POST',
        body: { patient_id, doctor_id, conditions },
      }),
      invalidatesTags: ['ChronicCondition'],
    }),
  }),
});

export const {
  useGetChronicConditionsQuery,
  useGetChronicConditionQuery,
  useCreateChronicConditionMutation,
  useUpdateChronicConditionMutation,
  useDeleteChronicConditionMutation,
  useBulkCreateChronicConditionsMutation,
} = chronicConditionApi;
