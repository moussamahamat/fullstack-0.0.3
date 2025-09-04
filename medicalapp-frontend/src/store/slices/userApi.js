
import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const userApi = createApi({
  reducerPath: 'userApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['User'],
  endpoints: (builder) => ({
    // Get current user
    getCurrentUser: builder.query({
      query: () => 'users/me/',
      providesTags: ['User'],
    }),

    // Get all users
    getUsers: builder.query({
      query: () => 'users/',
      providesTags: ['User'],
    }),

    // Get single user
    getUser: builder.query({
      query: (id) => `users/${id}/`,
      providesTags: (result, error, id) => [{ type: 'User', id }],
    }),

    // Create user
    createUser: builder.mutation({
      query: (newUser) => ({
        url: 'users/',
        method: 'POST',
        body: newUser,
      }),
      invalidatesTags: ['User'],
    }),

    // Update user
    updateUser: builder.mutation({
      query: ({ id, data }) => ({
        url: `users/${id}/`,
        method: 'PATCH',
        body: data,  // Send the actual form data, not nested under 'data'
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'User', id },
        'User' // Invalidate list to refresh all views
      ],
    }),

    // Delete user
    deleteUser: builder.mutation({
      query: (id) => ({
        url: `users/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'User', id },
        'User' // Invalidate list to refresh all views
      ],
    }),
  }),
});

export const {
  useGetCurrentUserQuery,
  useGetUsersQuery,
  useGetUserQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = userApi;
