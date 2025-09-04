import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const serviceTypesApi = createApi({
  reducerPath: 'serviceTypesApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['ServiceType'],
  endpoints: (builder) => ({
    getServiceTypes: builder.query({
      query: () => 'service-types/',
      providesTags: ['ServiceType'],
    }),
    getServiceType: builder.query({
      query: (id) => `service-types/${id}/`,
      providesTags: (result, error, id) => [{ type: 'ServiceType', id }],
    }),
    createServiceType: builder.mutation({
      query: (newServiceType) => ({
        url: 'service-types/',
        method: 'POST',
        body: newServiceType,
      }),
      invalidatesTags: ['ServiceType'],
    }),
    updateServiceType: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `service-types/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'ServiceType', id },
        'ServiceType' // Invalidate list to refresh all views
      ],
    }),
    deleteServiceType: builder.mutation({
      query: (id) => ({
        url: `service-types/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'ServiceType', id },
        'ServiceType' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetServiceTypesQuery,
  useGetServiceTypeQuery,
  useCreateServiceTypeMutation,
  useUpdateServiceTypeMutation,
  useDeleteServiceTypeMutation,
} = serviceTypesApi;
