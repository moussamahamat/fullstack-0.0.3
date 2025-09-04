import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const appointmentStatusApi = createApi({
  reducerPath: 'appointmentStatusApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['AppointmentStatus'],
  endpoints: (builder) => ({

    getAppointmentStatuses: builder.query({
      query: () => 'appointment-statuses/',
      providesTags: ['AppointmentStatus'],
    }),

    getAppointmentStatus: builder.query({
      query: (id) => `appointment-statuses/${id}/`,
      providesTags: (result, error, id) => [{ type: 'AppointmentStatus', id }],
    }),

    createAppointmentStatus: builder.mutation({
      query: (newStatus) => ({
        url: 'appointment-statuses/',
        method: 'POST',
        body: newStatus,
      }),
      invalidatesTags: ['AppointmentStatus'],
    }),

    updateAppointmentStatus: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `appointment-statuses/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'AppointmentStatus', id },
        'AppointmentStatus' // Invalidate list to refresh all views
      ],
    }),

    deleteAppointmentStatus: builder.mutation({
      query: (id) => ({
        url: `appointment-statuses/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'AppointmentStatus', id },
        'AppointmentStatus' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetAppointmentStatusesQuery,
  useGetAppointmentStatusQuery,
  useCreateAppointmentStatusMutation,
  useUpdateAppointmentStatusMutation,
  useDeleteAppointmentStatusMutation,
} = appointmentStatusApi;
