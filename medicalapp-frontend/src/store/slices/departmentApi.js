import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const departmentApi = createApi({
  reducerPath: 'departmentApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  // Reduce backend pressure and unnecessary refetches
  refetchOnFocus: false,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: 600, // Cache for 10 minutes
  keepUnusedDataFor: 900, // Keep for 15 minutes
  tagTypes: ['Department'],
  endpoints: (builder) => ({

    getDepartments: builder.query({
      query: () => 'departments/',
      providesTags: ['Department'],
    }),

    getDepartment: builder.query({
      query: (id) => `departments/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Department', id }],
    }),

    createDepartment: builder.mutation({
      query: (newDepartment) => ({
        url: 'departments/',
        method: 'POST',
        body: newDepartment,
      }),
      invalidatesTags: ['Department'],
    }),

    updateDepartment: builder.mutation({
      query: ({ id, data }) => ({
        url: `departments/${id}/`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Department', id },
        'Department' // Invalidate list to refresh all views
      ],
    }),

    deleteDepartment: builder.mutation({
      query: (id) => ({
        url: `departments/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Department', id },
        'Department' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetDepartmentsQuery,
  useGetDepartmentQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useDeleteDepartmentMutation,
} = departmentApi;
