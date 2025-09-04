import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const breakTimeApi = createApi({
  reducerPath: 'breakTimeApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['BreakTime'],
  endpoints: (builder) => ({

    getBreakTimes: builder.query({
      query: () => 'break-times/',
      providesTags: ['BreakTime'],
    }),

    getBreakTime: builder.query({
      query: (id) => `break-times/${id}/`,
      providesTags: (result, error, id) => [{ type: 'BreakTime', id }],
    }),

    createBreakTime: builder.mutation({
      query: (newBreakTime) => ({
        url: 'break-times/',
        method: 'POST',
        body: newBreakTime,
      }),
      invalidatesTags: ['BreakTime'],
    }),

    updateBreakTime: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `break-times/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'BreakTime', id },
        'BreakTime' // Invalidate list to refresh all views
      ],
    }),

    deleteBreakTime: builder.mutation({
      query: (id) => ({
        url: `break-times/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'BreakTime', id },
        'BreakTime' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetBreakTimesQuery,
  useGetBreakTimeQuery,
  useCreateBreakTimeMutation,
  useUpdateBreakTimeMutation,
  useDeleteBreakTimeMutation,
} = breakTimeApi;
