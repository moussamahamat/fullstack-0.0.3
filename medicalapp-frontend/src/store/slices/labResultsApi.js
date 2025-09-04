import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const labResultsApi = createApi({
  reducerPath: 'labResultsApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['LabResult'],
  endpoints: (builder) => ({
    // Get all lab results
    getLabResults: builder.query({
      query: () => 'lab-results/',
      providesTags: ['LabResult'],
    }),

    // Get a single lab result
    getLabResult: builder.query({
      query: (id) => `lab-results/${id}/`,
      providesTags: (result, error, id) => [{ type: 'LabResult', id }],
    }),

    // Create lab result
    createLabResult: builder.mutation({
      query: (newLabResult) => ({
        url: 'lab-results/',
        method: 'POST',
        body: newLabResult,
      }),
      invalidatesTags: ['LabResult'],
    }),

    // PUT (full update) lab result
    updateLabResult: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `lab-results/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'LabResult', id },
        'LabResult' // Invalidate list to refresh all views
      ],
    }),

    // PATCH (partial update) lab result
    patchLabResult: builder.mutation({
      query: ({ id, data }) => ({
        url: `lab-results/${id}/`,
        method: 'PATCH',
        body: data, // Supports FormData for file uploads
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'LabResult', id },
        'LabResult' // Invalidate list to refresh all views
      ],
    }),

    // Delete lab result
    deleteLabResult: builder.mutation({
      query: (id) => ({
        url: `lab-results/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'LabResult', id },
        'LabResult' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetLabResultsQuery,
  useGetLabResultQuery,
  useCreateLabResultMutation,
  useUpdateLabResultMutation,
  usePatchLabResultMutation,
  useDeleteLabResultMutation,
} = labResultsApi;