import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const surgeriesApi = createApi({
  reducerPath: 'surgeriesApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Surgeries'],
  endpoints: (builder) => ({
    getSurgeries: builder.query({
      query: () => 'surgeries/',
      providesTags: (result, error, arg) => 
        result 
          ? [
              ...result.map(({ id }) => ({ type: 'Surgeries', id })),
              { type: 'Surgeries', id: 'LIST' }
            ]
          : [{ type: 'Surgeries', id: 'LIST' }],
      transformResponse: (response) => {
        // Handle paginated response - extract results array
        const surgeries = response?.results || response || [];
        // Ensure all surgery records have an items array
        return Array.isArray(surgeries) ? surgeries.map(surgery => ({
          ...surgery,
          items: surgery.items || []
        })) : [];
      },
    }),
    getSurgery: builder.query({
      query: (id) => `surgeries/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Surgeries', id }],
      transformResponse: (response) => ({
        ...response,
        items: response.items || []
      }),
    }),
    createSurgery: builder.mutation({
      query: (newSurgery) => ({
        url: 'surgeries/',
        method: 'POST',
        body: newSurgery,
      }),
      invalidatesTags: [{ type: 'Surgeries', id: 'LIST' }],
    }),
    updateSurgery: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `surgeries/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Surgeries', id },
        { type: 'Surgeries', id: 'LIST' }
      ],
    }),
    deleteSurgery: builder.mutation({
      query: (id) => ({
        url: `surgeries/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Surgeries', id },
        { type: 'Surgeries', id: 'LIST' }
      ],
    }),
  }),
});

export const {
  useGetSurgeriesQuery,
  useGetSurgeryQuery,
  useCreateSurgeryMutation,
  useUpdateSurgeryMutation,
  useDeleteSurgeryMutation,
} = surgeriesApi;
