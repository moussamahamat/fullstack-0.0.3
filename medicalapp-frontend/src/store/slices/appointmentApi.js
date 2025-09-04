// In your appointmentApi.js
import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const appointmentApi = createApi({
  reducerPath: 'appointmentApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Appointment'],
  endpoints: (builder) => ({
    getAppointments: builder.query({
      query: () => 'appointments/',
      providesTags: ['Appointment'],
    }),
    getAppointment: builder.query({
      query: (id) => `appointments/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Appointment', id }],
    }),
    getPatientAppointments: builder.query({
      query: (patientId) => `patients/${patientId}/appointments/`,
      providesTags: ['Appointment'],
    }),
    createAppointment: builder.mutation({
      query: (appointment) => ({
        url: 'appointments/',
        method: 'POST',
        body: appointment,
      }),
      invalidatesTags: ['Appointment'],
    }),
    updateAppointment: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `appointments/${id}/`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Appointment', id },
        'Appointment' // Invalidate list to refresh all views
      ],
    }),
    deleteAppointment: builder.mutation({
      query: (id) => ({
        url: `appointments/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Appointment'],
    }),
    cancelAppointment: builder.mutation({
      query: ({ id, reason }) => ({
        url: `appointments/${id}/cancel/`,
        method: 'PATCH',
        body: { reason },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Appointment', id },
        'Appointment' // Invalidate list to refresh all views
      ],
    }),
    rescheduleAppointment: builder.mutation({
      query: ({ id, date, start_time, end_time }) => ({
        url: `appointments/${id}/reschedule/`,
        method: 'PATCH',
        body: { date, start_time, end_time },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Appointment', id },
        'Appointment' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetAppointmentsQuery,
  useGetAppointmentQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
  useCancelAppointmentMutation,
  useRescheduleAppointmentMutation,
  useGetPatientAppointmentsQuery,
} = appointmentApi;
