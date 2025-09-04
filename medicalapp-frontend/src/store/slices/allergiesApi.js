import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const allergiesApi = createApi({
  reducerPath: 'allergiesApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Allergies'],
  endpoints: (builder) => ({
    getAllergies: builder.query({
      query: () => 'allergies/',
      providesTags: ['Allergies'],
    }),
    getAllergy: builder.query({
      query: (id) => `allergies/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Allergies', id }],
    }),
    createAllergy: builder.mutation({
      query: (newAllergy) => ({
        url: 'allergies/',
        method: 'POST',
        body: newAllergy,
      }),
      invalidatesTags: ['Allergies'],
    }),
    bulkCreateAllergies: builder.mutation({
      query: ({ patient_id, allergies }) => ({
        url: 'allergies/bulk_create/',
        method: 'POST',
        body: { patient_id, allergies },
      }),
      invalidatesTags: ['Allergies'],
    }),
    updateAllergy: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `allergies/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Allergies', id },
        'Allergies' // Invalidate list to refresh all views
      ],
    }),
    deleteAllergy: builder.mutation({
      query: (id) => ({
        url: `allergies/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Allergies', id },
        'Allergies' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetAllergiesQuery,
  useGetAllergyQuery,
  useCreateAllergyMutation,
  useBulkCreateAllergiesMutation,
  useUpdateAllergyMutation,
  useDeleteAllergyMutation,
} = allergiesApi;