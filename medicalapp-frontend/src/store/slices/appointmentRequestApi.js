import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const appointmentRequestApi = createApi({
  reducerPath: 'appointmentRequestApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['AppointmentRequest'],
  endpoints: (builder) => ({

    getAppointmentRequests: builder.query({
      query: () => 'appointmentrequest/',
      providesTags: ['AppointmentRequest'],
    }),

    getAppointmentRequest: builder.query({
      query: (id) => `appointmentrequest/${id}/`,
      providesTags: (result, error, id) => [{ type: 'AppointmentRequest', id }],
    }),

    createAppointmentRequest: builder.mutation({
      query: (newRequest) => ({
        url: 'appointmentrequest/',
        method: 'POST',
        body: newRequest,
      }),
      invalidatesTags: ['AppointmentRequest'],
    }),

    updateAppointmentRequest: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `appointmentrequest/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'AppointmentRequest', id }],
    }),

    deleteAppointmentRequest: builder.mutation({
      query: (id) => ({
        url: `appointmentrequest/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'AppointmentRequest', id }],
    }),
  }),
});

export const {
  useGetAppointmentRequestsQuery,
  useGetAppointmentRequestQuery,
  useCreateAppointmentRequestMutation,
  useUpdateAppointmentRequestMutation,
  useDeleteAppointmentRequestMutation,
} = appointmentRequestApi;
