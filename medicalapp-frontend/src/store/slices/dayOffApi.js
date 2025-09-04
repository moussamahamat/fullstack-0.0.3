import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const dayOffApi = createApi({
  reducerPath: 'dayOffApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['DayOff'],
  endpoints: (builder) => ({

    getDayOffs: builder.query({
      query: () => 'day-offs/',
      providesTags: ['DayOff'],
    }),

    getDayOff: builder.query({
      query: (id) => `day-offs/${id}/`,
      providesTags: (result, error, id) => [{ type: 'DayOff', id }],
    }),

    createDayOff: builder.mutation({
      query: (newRecord) => ({
        url: 'day-offs/',
        method: 'POST',
        body: newRecord,
      }),
      invalidatesTags: ['DayOff'],
    }),

    updateDayOff: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `day-offs/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'DayOff', id },
        'DayOff' // Invalidate list to refresh all views
      ],
    }),

    deleteDayOff: builder.mutation({
      query: (id) => ({
        url: `day-offs/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'DayOff', id },
        'DayOff' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetDayOffsQuery,
  useGetDayOffQuery,
  useCreateDayOffMutation,
  useUpdateDayOffMutation,
  useDeleteDayOffMutation,
} = dayOffApi;
