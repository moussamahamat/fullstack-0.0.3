import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const configApi = createApi({
  reducerPath: 'configApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Config'],
  endpoints: (builder) => ({

    getConfigs: builder.query({
      query: () => 'config/',
      providesTags: ['Config'],
    }),

    getConfig: builder.query({
      query: (id) => `config/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Config', id }],
    }),

    createConfig: builder.mutation({
      query: (newConfig) => ({
        url: 'config/',
        method: 'POST',
        body: newConfig,
      }),
      invalidatesTags: ['Config'],
    }),

    updateConfig: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `config/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Config', id },
        'Config' // Invalidate list to refresh all views
      ],
    }),

    deleteConfig: builder.mutation({
      query: (id) => ({
        url: `config/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Config', id },
        'Config' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetConfigsQuery,
  useGetConfigQuery,
  useCreateConfigMutation,
  useUpdateConfigMutation,
  useDeleteConfigMutation,
} = configApi;
