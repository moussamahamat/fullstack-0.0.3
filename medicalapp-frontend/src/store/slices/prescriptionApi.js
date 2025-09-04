import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

// Enhanced Prescription API with comprehensive endpoints
export const prescriptionApi = createApi({
  reducerPath: 'prescriptionApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: 300, // Cache for 5 minutes
  keepUnusedDataFor: 600, // Keep for 10 minutes
  tagTypes: ['Prescription', 'Medication', 'Patient', 'Doctor'],
  endpoints: (builder) => ({
    // POST create prescription with medications
    createPrescription: builder.mutation({
      query: (prescriptionData) => {
        console.log('Prescription data for API:', prescriptionData);
        return {
          url: 'prescriptions/',
          method: 'POST',
          body: prescriptionData,
        };
      },
      invalidatesTags: [
        { type: 'Prescription', id: 'LIST' },
        { type: 'Prescription', id: 'ACTIVE' },
        'Medication',
      ],
      transformErrorResponse: (response, meta, arg) => {
        console.error('API Error Response:', response);
        console.error('Response status:', response.status);
        console.error('Response data:', response.data);

        // Check if we got an HTML error page (Django error page)
        if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE html>')) {
          return {
            message: 'Server error occurred. Please check the server logs for details.',
            details: 'HTML_ERROR_PAGE',
            status: response.status
          };
        }

        // Enhanced error handling
        if (response.data) {
          const errors = response.data;
          let errorMessage = 'Failed to create prescription';

          if (typeof errors === 'object') {
            const errorMessages = [];

            // Handle field-specific errors
            Object.keys(errors).forEach(field => {
              if (Array.isArray(errors[field])) {
                errorMessages.push(`${field}: ${errors[field].join(', ')}`);
              } else if (typeof errors[field] === 'string') {
                errorMessages.push(`${field}: ${errors[field]}`);
              } else if (typeof errors[field] === 'object') {
                // Handle nested errors (like medications)
                Object.keys(errors[field]).forEach(subField => {
                  const subError = errors[field][subField];
                  if (Array.isArray(subError)) {
                    errorMessages.push(`${field}.${subField}: ${subError.join(', ')}`);
                  } else {
                    errorMessages.push(`${field}.${subField}: ${subError}`);
                  }
                });
              }
            });

            if (errorMessages.length > 0) {
              errorMessage = errorMessages.join('; ');
            }
          } else if (typeof errors === 'string') {
            errorMessage = errors;
          }

          return { message: errorMessage, details: errors };
        }

        return { message: 'Network error occurred', status: response.status };
      },
    }),

    // GET all prescriptions with filtering
    getPrescriptions: builder.query({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();

        // FIXED: Use correct parameter names that match backend filterset_fields
        if (params.patient) searchParams.append('patient', params.patient);
        if (params.doctor) searchParams.append('doctor', params.doctor);
        if (params.is_active !== undefined) searchParams.append('is_active', params.is_active);
        if (params.is_repeatable !== undefined) searchParams.append('is_repeatable', params.is_repeatable);
        if (params.search) searchParams.append('search', params.search);
        if (params.ordering) searchParams.append('ordering', params.ordering);
        if (params.page) searchParams.append('page', params.page);
        if (params.page_size) searchParams.append('page_size', params.page_size);

        const queryString = searchParams.toString();
        return `prescriptions/${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: (result) =>
        result?.results
          ? [
              ...result.results.map(({ id }) => ({ type: 'Prescription', id })),
              { type: 'Prescription', id: 'LIST' },
            ]
          : [{ type: 'Prescription', id: 'LIST' }],
    }),

    // GET active prescriptions
    getActivePrescriptions: builder.query({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        // FIXED: Use correct parameter names
        if (params.patient) searchParams.append('patient', params.patient);
        if (params.doctor) searchParams.append('doctor', params.doctor);

        const queryString = searchParams.toString();
        return `prescriptions/active_prescriptions/${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: [{ type: 'Prescription', id: 'ACTIVE' }],
    }),

    // GET single prescription
    getPrescription: builder.query({
      query: (id) => `prescriptions/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Prescription', id }],
    }),

    // PUT update prescription
    updatePrescription: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `prescriptions/${id}/`,
        method: 'PUT',
        body: {
          ...updatedData,
          medications: updatedData.medications?.map(med => ({
            ...med,
            medication: med.medication?.trim(),
            dosage: med.dosage?.trim(),
            frequency: med.frequency?.trim(),
            duration_days: parseInt(med.duration_days) || 1,
            instructions: med.instructions?.trim() || '',
          })) || [],
        },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Prescription', id },
        { type: 'Prescription', id: 'LIST' },
        { type: 'Prescription', id: 'ACTIVE' },
        'Medication',
      ],
    }),

    // PATCH prescription
    patchPrescription: builder.mutation({
      query: ({ id, ...patchData }) => ({
        url: `prescriptions/${id}/`,
        method: 'PATCH',
        body: patchData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Prescription', id },
        { type: 'Prescription', id: 'LIST' },
        { type: 'Prescription', id: 'ACTIVE' },
      ],
    }),

    // DELETE prescription
    deletePrescription: builder.mutation({
      query: (id) => ({
        url: `prescriptions/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Prescription', id },
        { type: 'Prescription', id: 'LIST' },
        { type: 'Prescription', id: 'ACTIVE' },
        'Medication',
      ],
    }),

    // POST repeat prescription
    repeatPrescription: builder.mutation({
      query: (id) => ({
        url: `prescriptions/${id}/repeat_prescription/`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: [
        { type: 'Prescription', id: 'LIST' },
        { type: 'Prescription', id: 'ACTIVE' },
        'Medication',
      ],
    }),

    // POST add medication to existing prescription
    addMedicationToPrescription: builder.mutation({
      query: ({ prescriptionId, medicationData }) => {
        // Validate medication data
        if (!medicationData.medication || !medicationData.medication.trim()) {
          throw new Error('Medication name is required');
        }
        if (!medicationData.dosage || !medicationData.dosage.trim()) {
          throw new Error('Dosage is required');
        }
        if (!medicationData.frequency || !medicationData.frequency.trim()) {
          throw new Error('Frequency is required');
        }
        if (!medicationData.duration_days || medicationData.duration_days <= 0) {
          throw new Error('Valid duration is required');
        }

        return {
          url: `prescriptions/${prescriptionId}/add_medication/`,
          method: 'POST',
          body: {
            medication: medicationData.medication.trim(),
            dosage: medicationData.dosage.trim(),
            frequency: medicationData.frequency.trim(),
            duration_days: parseInt(medicationData.duration_days),
            instructions: medicationData.instructions?.trim() || '',
            is_chronic: medicationData.is_chronic || false,
            start_date: medicationData.start_date || new Date().toISOString().split('T')[0],
          },
        };
      },
      invalidatesTags: (result, error, { prescriptionId }) => [
        { type: 'Prescription', id: prescriptionId },
        { type: 'Prescription', id: 'LIST' },
        { type: 'Prescription', id: 'ACTIVE' },
        'Medication',
      ],
    }),

    // GET prescriptions for specific patient - FIXED
    getPatientPrescriptions: builder.query({
      query: ({ patientId, ...params }) => {
        const searchParams = new URLSearchParams();
        // FIXED: Use 'patient' instead of 'patient_id' to match backend filterset
        searchParams.append('patient', patientId);

        if (params.is_active !== undefined) searchParams.append('is_active', params.is_active);
        if (params.ordering) searchParams.append('ordering', params.ordering);

        return `prescriptions/?${searchParams.toString()}`;
      },
      providesTags: (result, error, { patientId }) => [
        { type: 'Prescription', id: `PATIENT_${patientId}` },
      ],
    }),

    // GET prescriptions for specific doctor - FIXED
    getDoctorPrescriptions: builder.query({
      query: ({ doctorId, ...params }) => {
        const searchParams = new URLSearchParams();
        // FIXED: Use 'doctor' instead of 'doctor_id' to match backend filterset
        searchParams.append("doctor", doctorId);
        if (params.is_active !== undefined)
          searchParams.append("is_active", params.is_active);
        if (params.ordering) searchParams.append("ordering", params.ordering);
        return `prescriptions/?${searchParams.toString()}`;
      },
      providesTags: (result, error, { doctorId }) => [
        { type: "Prescription", id: `DOCTOR_${doctorId}` },
      ],
    }),

    // GET chronic medications for patient
    getPatientChronicMedications: builder.query({
      query: (patientId) => `patients/${patientId}/chronic_medications/`,
      providesTags: (result, error, patientId) => [
        { type: 'Medication', id: `CHRONIC_${patientId}` },
      ],
    }),

    // NEW: GET all prescriptions with medications for a specific patient
    getUserPrescriptionsWithMedications: builder.query({
      query: (patientId) => {
        if (!patientId) {
          throw new Error('patient_id is required');
        }
        return `prescriptions/user_prescriptions_with_medications/?patient_id=${patientId}`;
      },
      providesTags: (result, error, patientId) => [
        { type: 'Prescription', id: `PATIENT_${patientId}` },
        { type: 'Prescription', id: 'LIST' },
      ],
      transformResponse: (response) => {
        // Handle empty response case
        if (response.message) {
          return { prescriptions: [], message: response.message };
        }
        return { prescriptions: response };
      },
      transformErrorResponse: (response) => {
        console.error('API Error for user_prescriptions_with_medications:', response);
        return {
          message: response?.data?.error || 'Failed to fetch prescriptions',
          status: response.status,
        };
      },
    }),
  }),
});

// Export hooks with enhanced naming
export const {
  useGetPrescriptionsQuery,
  useGetActivePrescriptionsQuery,
  useGetPrescriptionQuery,
  useCreatePrescriptionMutation,
  useUpdatePrescriptionMutation,
  usePatchPrescriptionMutation,
  useDeletePrescriptionMutation,
  useRepeatPrescriptionMutation,
  useAddMedicationToPrescriptionMutation,
  useGetPatientPrescriptionsQuery,
  useGetDoctorPrescriptionsQuery,
  useGetPatientChronicMedicationsQuery,
  useGetUserPrescriptionsWithMedicationsQuery,
} = prescriptionApi;

// Helper functions for form validation and data transformation
export const prescriptionValidators = {
  validatePrescriptionData: (data) => {
    const errors = {};

    if (!data.patient) {
      errors.patient = 'Patient is required';
    }

    if (!data.doctor) {
      errors.doctor = 'Doctor is required';
    }

    if (!data.medications || data.medications.length === 0) {
      errors.medications = 'At least one medication is required';
    } else {
      data.medications.forEach((med, index) => {
        const medErrors = {};

        if (!med.medication || !med.medication.trim()) {
          medErrors.medication = 'Medication name is required';
        }

        if (!med.dosage || !med.dosage.trim()) {
          medErrors.dosage = 'Dosage is required';
        }

        if (!med.frequency || !med.frequency.trim()) {
          medErrors.frequency = 'Frequency is required';
        }

        if (!med.duration_days || isNaN(med.duration_days) || parseInt(med.duration_days) <= 0) {
          medErrors.duration_days = 'Duration must be a positive number';
        }

        if (Object.keys(medErrors).length > 0) {
          errors[`medication_${index}`] = medErrors;
        }
      });
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  transformPrescriptionForSubmission: (formData) => {
    console.log('Transforming form data:', formData);

    const transformed = {
      patient: parseInt(formData.patient),
      doctor: parseInt(formData.doctor),
      instructions: formData.instructions?.trim() || '',
      is_repeatable: formData.is_repeatable || false,
      max_repeats: formData.max_repeats || 0,
      medications: formData.medications.map(med => {
        const cleanMed = {
          medication: med.medication.trim(),
          dosage: med.dosage.trim(),
          frequency: med.frequency.trim(),
          duration_days: parseInt(med.duration_days),
          instructions: med.instructions?.trim() || '',
          is_chronic: med.is_chronic || false,
          start_date: med.start_date || new Date().toISOString().split('T')[0],
        };

        // Remove any unwanted fields that might cause backend issues
        delete cleanMed.prescription;
        delete cleanMed.id;
        delete cleanMed.prescription_number;
        delete cleanMed.patient_name;
        delete cleanMed.doctor_name;
        delete cleanMed.days_remaining;
        delete cleanMed.is_expired;

        return cleanMed;
      }),
    };

    // Only include optional fields if they have values
    if (formData.appointment && formData.appointment !== '' && formData.appointment !== null) {
      transformed.appointment = parseInt(formData.appointment);
    }

    console.log('Transformed data:', transformed);
    return transformed;
  },

  createEmptyMedication: () => ({
    medication: '',
    dosage: '',
    frequency: '',
    duration_days: '',
    instructions: '',
    is_chronic: false,
    start_date: new Date().toISOString().split('T')[0],
  }),
};

// Error handling utilities
export const prescriptionErrorHandlers = {
  handleApiError: (error) => {
    console.log('Handling API error:', error);

    if (error?.data?.message) {
      return error.data.message;
    }

    if (error?.data) {
      const errorData = error.data;
      const errorMessages = [];

      Object.keys(errorData).forEach(field => {
        if (Array.isArray(errorData[field])) {
          errorMessages.push(`${field}: ${errorData[field].join(', ')}`);
        } else if (typeof errorData[field] === 'string') {
          errorMessages.push(`${field}: ${errorData[field]}`);
        } else if (typeof errorData[field] === 'object') {
          // Handle nested objects (like medications errors)
          Object.keys(errorData[field]).forEach(subField => {
            const subError = errorData[field][subField];
            if (Array.isArray(subError)) {
              errorMessages.push(`${field}.${subField}: ${subError.join(', ')}`);
            } else {
              errorMessages.push(`${field}.${subField}: ${subError}`);
            }
          });
        }
      });

      return errorMessages.length > 0 ? errorMessages.join('; ') : 'An error occurred';
    }

    return error?.message || 'Network error occurred';
  },

  getFieldError: (error, fieldName) => {
    if (error?.data?.[fieldName]) {
      const fieldError = error.data[fieldName];
      return Array.isArray(fieldError) ? fieldError[0] : fieldError;
    }
    return null;
  },
};
