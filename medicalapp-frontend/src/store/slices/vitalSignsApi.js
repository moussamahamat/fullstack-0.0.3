import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const vitalSignsApi = createApi({
  reducerPath: 'vitalSignsApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['VitalSigns'],
  endpoints: (builder) => ({
    getVitalSigns: builder.query({
      query: () => 'vital-signs/',
      providesTags: ['VitalSigns'],
    }),
    getVitalSign: builder.query({
      query: (id) => `vital-signs/${id}/`,
      providesTags: (result, error, id) => [{ type: 'VitalSigns', id }],
    }),
    createVitalSign: builder.mutation({
      query: (newVitalSign) => ({
        url: 'vital-signs/',
        method: 'POST',
        body: newVitalSign,
      }),
      invalidatesTags: ['VitalSigns'],
    }),
    updateVitalSign: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `vital-signs/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'VitalSigns', id }],
    }),
    deleteVitalSign: builder.mutation({
      query: (id) => ({
        url: `vital-signs/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['VitalSigns'],
    }),
  }),
});

export const {
  useGetVitalSignsQuery,
  useGetVitalSignQuery,
  useCreateVitalSignMutation,
  useUpdateVitalSignMutation,
  useDeleteVitalSignMutation,
} = vitalSignsApi;