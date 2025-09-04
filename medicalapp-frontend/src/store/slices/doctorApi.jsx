import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const doctorApi = createApi({
  reducerPath: 'doctorApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Doctor', 'Availability', 'WorkingHoursOverrides'],
  endpoints: (builder) => ({
    getDoctors: builder.query({
      query: () => 'doctors/',
      providesTags: ['Doctor'],
    }),

    getDoctor: builder.query({
      query: (id) => `doctors/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Doctor', id }],
    }),

    getDoctorAppointments: builder.query({
      query: (doctorId) => `${doctorId}/appointments/`,
      providesTags: ['Appointment'],
    }),

    createDoctor: builder.mutation({
      query: (newDoctor) => ({
        url: 'doctors/',
        method: 'POST',
        body: newDoctor,
      }),
      invalidatesTags: ['Doctor'],
    }),

    updateDoctor: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `doctors/${id}/`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Doctor', id },
        'Doctor' // Invalidate list to refresh all views
      ],
    }),

    deleteDoctor: builder.mutation({
      query: (id) => ({
        url: `${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Doctor', id },
        'Doctor' // Invalidate list to refresh all views
      ],
    }),

    // Doctor Availability Endpoint
    getDoctorAvailability: builder.query({
      query: ({ doctorId, date, serviceId }) => {
        let url = `doctors/${doctorId}/availability/?date=${date}`;
        if (serviceId) {
          url += `&service_id=${serviceId}`;
        }
        return url;
      },
      providesTags: (result, error, { doctorId, date }) => [
        { type: 'Doctor', id: doctorId },
        { type: 'Availability', id: `${doctorId}-${date}` },
        { type: 'Availability', id: doctorId }, // Also tag by doctor for broader invalidation
        'Availability', // General availability tag
        'WorkingHoursOverrides', // Depend on overrides data
      ],
    }),
  }),
});

export const {
  useGetDoctorsQuery,
  useGetDoctorQuery,
  useCreateDoctorMutation,
  useUpdateDoctorMutation,
  useDeleteDoctorMutation,
  useGetDoctorAvailabilityQuery,
  useGetDoctorAppointmentsQuery,
} = doctorApi;

// Export alias for compatibility
export const useGetDoctorByIdQuery = useGetDoctorQuery;