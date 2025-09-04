import { createSelector } from '@reduxjs/toolkit';

// Memoized selectors for better performance
export const selectAuth = (state) => state.auth;

export const selectCurrentUser = createSelector(
  [selectAuth],
  (auth) => auth.user
);

export const selectIsAuthenticated = createSelector(
  [selectAuth],
  (auth) => auth.isAuthenticated
);

export const selectCurrentUserPatientId = createSelector(
  [selectCurrentUser],
  (user) => user?.patient_id || user?.id
);

export const selectUserFullName = createSelector(
  [selectCurrentUser],
  (user) => {
    if (!user) return 'Guest';
    return `${user.first_name || ''} ${user.last_name || ''}`.trim();
  }
);

export const selectUserEmail = createSelector(
  [selectCurrentUser],
  (user) => user?.email || 'guest@example.com'
);

// Export alias for compatibility
export const selectUser = selectCurrentUser;