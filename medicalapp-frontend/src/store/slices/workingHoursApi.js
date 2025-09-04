import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const workingHoursApi = createApi({
  reducerPath: 'workingHoursApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['WorkingHours', 'WorkingHoursItems', 'WorkingHoursOverrides', 'Doctor', 'Availability'],
  refetchOnFocus: false, // Reduce unnecessary API calls
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: 300, // Refetch if data is older than 5 minutes
  keepUnusedDataFor: 600, // Keep data for 10 minutes
  endpoints: (builder) => ({
    // Working Hours endpoints
    getWorkingHours: builder.query({
      query: (params = {}) => ({
        url: 'working-hours/',
        params,
      }),
      providesTags: (result) => {
        // Handle paginated response - access results array
        const resultsList = result?.results || result || [];
        return Array.isArray(resultsList)
          ? [
              ...resultsList.map(({ id }) => ({ type: 'WorkingHours', id })),
              { type: 'WorkingHours', id: 'LIST' },
            ]
          : [{ type: 'WorkingHours', id: 'LIST' }];
      },
    }),

    getWorkingHour: builder.query({
      query: (id) => `working-hours/${id}/`,
      providesTags: (result, error, id) => [
        { type: 'WorkingHours', id },
        { type: 'WorkingHoursItems', id: `working-hours-${id}` },
      ],
    }),

    createWorkingHour: builder.mutation({
      query: (newRecord) => {
        console.log('Creating working hours with data:', JSON.stringify(newRecord, null, 2));
        return {
          url: 'working-hours/',
          method: 'POST',
          body: newRecord,
        };
      },
      invalidatesTags: [
        { type: 'WorkingHours', id: 'LIST' },
        'WorkingHours',
        'WorkingHoursItems',
        'Availability'
      ],
    }),

    updateWorkingHour: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `working-hours/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'WorkingHours', id },
        { type: 'WorkingHours', id: 'LIST' },
        { type: 'WorkingHoursItems', id: `working-hours-${id}` },
        'WorkingHoursItems',
        'Availability'
      ],
    }),

    deleteWorkingHour: builder.mutation({
      query: (id) => {
        // Ensure we have a valid ID
        const workingHoursId = typeof id === 'object' ? id.id : id;
        if (!workingHoursId) {
          throw new Error('No working hours ID provided for deletion');
        }
        return {
          url: `working-hours/${workingHoursId}/`,
          method: 'DELETE',
        };
      },
      invalidatesTags: [
        { type: 'WorkingHours', id: 'LIST' },
        'WorkingHours',
        'WorkingHoursItems',
        'Availability'
      ],
    }),

    // Working Hours Items endpoints
    getWorkingHoursItems: builder.query({
      query: (params = {}) => ({
        url: 'working-hours/items/',
        params,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'WorkingHoursItems', id })),
              { type: 'WorkingHoursItems', id: 'LIST' },
            ]
          : [{ type: 'WorkingHoursItems', id: 'LIST' }],
    }),

    getWorkingHourItem: builder.query({
      query: (id) => `working-hours/items/${id}/`,
      providesTags: (result, error, id) => [{ type: 'WorkingHoursItems', id }],
    }),

    createWorkingHourItem: builder.mutation({
      query: (newItem) => ({
        url: 'working-hours/items/',
        method: 'POST',
        body: newItem,
      }),
      invalidatesTags: (result) => [
        { type: 'WorkingHours', id: result?.working_hours },
        { type: 'WorkingHoursItems', id: 'LIST' },
      ],
    }),

    updateWorkingHourItem: builder.mutation({
      query: ({ id, ...updatedItem }) => ({
        url: `working-hours/items/${id}/`,
        method: 'PUT',
        body: updatedItem,
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'WorkingHoursItems', id },
        { type: 'WorkingHours', id: result?.working_hours },
      ],
    }),

    deleteWorkingHourItem: builder.mutation({
      query: (id) => ({
        url: `working-hours/items/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'WorkingHoursItems', id },
        { type: 'WorkingHours', id: result?.working_hours },
      ],
    }),

    // Bulk operations
    bulkUpdateWorkingHoursItems: builder.mutation({
      query: ({ workingHoursId, items }) => ({
        url: 'working-hours/bulk-update-items/',
        method: 'POST',
        body: { working_hours: workingHoursId, items },
      }),
      invalidatesTags: (result, error, { workingHoursId }) => [
        { type: 'WorkingHoursItems', id: `working-hours-${workingHoursId}` },
        { type: 'WorkingHours', id: workingHoursId },
      ],
    }),

    // Working Hours Overrides endpoints - for specific date modifications
    getWorkingHoursOverrides: builder.query({
      query: (params = {}) => ({
        url: 'working-hours-overrides/',
        params,
      }),
      providesTags: ['WorkingHoursOverrides'],
    }),

    getWorkingHoursOverride: builder.query({
      query: (id) => `working-hours-overrides/${id}/`,
      providesTags: (result, error, id) => [{ type: 'WorkingHoursOverrides', id }],
    }),

    createWorkingHoursOverride: builder.mutation({
      query: (newOverride) => {
        console.log('Creating working hours override with data:', JSON.stringify(newOverride, null, 2));
        return {
          url: 'working-hours-overrides/',
          method: 'POST',
          body: newOverride,
        };
      },
      invalidatesTags: (result, error, newOverride) => [
        'WorkingHoursOverrides',
        { type: 'Doctor', id: newOverride.doctor },
        { type: 'Availability', id: `${newOverride.doctor}-${newOverride.date}` },
        'Availability', // Invalidate all availability data
      ],
    }),

    updateWorkingHoursOverride: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `working-hours-overrides/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id, doctor, date }) => [
        { type: 'WorkingHoursOverrides', id },
        'WorkingHoursOverrides', // Invalidate all overrides list
        { type: 'Doctor', id: doctor || result?.doctor },
        { type: 'Availability', id: `${doctor || result?.doctor}-${date || result?.date}` },
        'Availability', // Invalidate all availability data for safety
      ],
    }),

    deleteWorkingHoursOverride: builder.mutation({
      query: (id) => ({
        url: `working-hours-overrides/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        'WorkingHoursOverrides',
        { type: 'WorkingHoursOverrides', id },
        'Availability', // Invalidate all availability since we don't know which doctor/date was affected
        'Doctor', // Invalidate all doctors to refresh their availability
      ],
    }),

    getDoctorOverrides: builder.query({
      query: ({ doctorId, startDate, endDate }) => ({
        url: 'working-hours-overrides/doctor_overrides/',
        params: {
          doctor_id: doctorId,
          start_date: startDate,
          end_date: endDate,
        },
      }),
      providesTags: ['WorkingHoursOverrides'],
    }),
  }),
  overrideExisting: false,
});

export const {
  // Working Hours
  useGetWorkingHoursQuery,
  useGetWorkingHourQuery,
  useCreateWorkingHourMutation,
  useUpdateWorkingHourMutation,
  useDeleteWorkingHourMutation,
  
  // Working Hours Items
  useGetWorkingHoursItemsQuery,
  useGetWorkingHourItemQuery,
  useCreateWorkingHourItemMutation,
  useUpdateWorkingHourItemMutation,
  useDeleteWorkingHourItemMutation,
  
  // Bulk operations
  useBulkUpdateWorkingHoursItemsMutation,

  // Working Hours Overrides
  useGetWorkingHoursOverridesQuery,
  useGetWorkingHoursOverrideQuery,
  useCreateWorkingHoursOverrideMutation,
  useUpdateWorkingHoursOverrideMutation,
  useDeleteWorkingHoursOverrideMutation,
  useGetDoctorOverridesQuery,
} = workingHoursApi;
