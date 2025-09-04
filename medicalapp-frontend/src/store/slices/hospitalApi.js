import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const hospitalApi = createApi({
  reducerPath: 'hospitalApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Hospital'],
  endpoints: (builder) => ({

    // Get all hospitals
    getHospitals: builder.query({
      query: () => 'hospitals/',
      providesTags: ['Hospital'],
    }),

    // Get a single hospital
    getHospital: builder.query({
      query: (id) => `hospitals/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Hospital', id }],
    }),

    // Create hospital
    createHospital: builder.mutation({
      query: (newHospital) => ({
        url: 'hospitals/',
        method: 'POST',
        body: newHospital,
      }),
      invalidatesTags: ['Hospital'],
    }),

    // Update hospital
    updateHospital: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `hospitals/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Hospital', id },
        'Hospital' // Invalidate the entire list to refresh all views
      ],
    }),

    // Delete hospital
    deleteHospital: builder.mutation({
      query: (id) => ({
        url: `hospitals/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Hospital', id },
        'Hospital' // Invalidate the entire list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetHospitalsQuery,
  useGetHospitalQuery,
  useCreateHospitalMutation,
  useUpdateHospitalMutation,
  useDeleteHospitalMutation,
} = hospitalApi;
