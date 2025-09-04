import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const patientApi = createApi({
  reducerPath: 'patientApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: false,
  keepUnusedDataFor: 300,
  tagTypes: ['Patient'],
  endpoints: (builder) => ({
    getPatients: builder.query({
      query: () => 'patients/',
      providesTags: ['Patient'],
    }),

    getPatient: builder.query({
      query: (id) => `patients/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Patient', id }],
    }),

    getPatientPrescriptions: builder.query({
      query: (patientId) => `patients/${patientId}/prescriptions/`,
      providesTags: ['Prescription'],
    }),

    getPatientLabResults: builder.query({
      query: (patientId) => `patients/${patientId}/lab_results/`,
      providesTags: ['LabResult'],
    }),

    createPatient: builder.mutation({
      query: (newPatient) => ({
        url: 'patients/',
        method: 'POST',
        body: newPatient,
      }),
      invalidatesTags: ['Patient'],
    }),

    updatePatient: builder.mutation({
      query: ({ id, data }) => ({
        url: `patients/${id}/`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Patient', id }],
    }),

    deletePatient: builder.mutation({
      query: (id) => ({
        url: `patients/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Patient', id }],
    }),
  }),
});

export const {
  useGetPatientsQuery,
  useGetPatientQuery,
  useGetPatientPrescriptionsQuery,
  useGetPatientLabResultsQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
} = patientApi;

// Export alias for compatibility - useGetPatientQuery takes an ID parameter
export const useGetPatientByIdQuery = useGetPatientQuery;