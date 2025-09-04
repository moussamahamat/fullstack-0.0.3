
import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const medicalRecordApi = createApi({
  reducerPath: 'medicalRecordApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth('/api/'),
  tagTypes: ['MedicalRecord'],
  endpoints: (builder) => ({
    // Get all medical records
    getMedicalRecords: builder.query({
      query: () => 'medical-records/',
      providesTags: ['MedicalRecord'],
    }),

    // Get medical record by patient ID
    getMedicalRecord: builder.query({
      query: (patientId) => `medical-records/${patientId}/`,
      providesTags: (result, error, patientId) => [
        { type: 'MedicalRecord', id: patientId }
      ],
    }),

    // Get medical records for patients treated by a specific doctor
    getDoctorMedicalRecords: builder.query({
      query: (doctorId) => `medical-records/by_doctor/?doctor_id=${doctorId}`,
      providesTags: ['MedicalRecord'],
    }),

    // Get medical record summary
    getMedicalRecordSummary: builder.query({
      query: (patientId) => `medical-records/${patientId}/summary/`,
      providesTags: (result, error, patientId) => [
        { type: 'MedicalRecord', id: `${patientId}-summary` }
      ],
    }),

    // Legacy endpoints for backward compatibility
    getAppointmentMedicalRecord: builder.query({
      query: (appointmentId) => `appointments/${appointmentId}/medical-record/`,
      providesTags: ['MedicalRecord'],
    }),

    // Create medical record for appointment
    createAppointmentMedicalRecord: builder.mutation({
      query: ({ appointmentId, data }) => ({
        url: `appointments/${appointmentId}/create-medical-record/`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['MedicalRecord'],
    }),

    // Patient-scoped: create a medical record for a patient
    createPatientMedicalRecord: builder.mutation({
      query: ({ patientId, data }) => ({
        url: `patients/${patientId}/create-medical-record/`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['MedicalRecord'],
    }),
  }),
});

export const {
  useGetMedicalRecordsQuery,
  useGetMedicalRecordQuery,
  useGetDoctorMedicalRecordsQuery,
  useGetMedicalRecordSummaryQuery,
  useGetAppointmentMedicalRecordQuery,
  useCreateAppointmentMedicalRecordMutation,
  useCreatePatientMedicalRecordMutation,
} = medicalRecordApi;
