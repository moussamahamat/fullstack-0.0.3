import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { updateAccessToken, logout } from './slices/authSlice';

// Get the current hostname and use appropriate backend URL
const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const currentUrl = new URL(window.location.href);
    
    // Check if we're running on Replit's external domain
    if (currentUrl.hostname.includes('.replit.dev')) {
      // For Replit external domain, use proxy through relative URL
      return '/api/';
    } else {
      // For local development without proxy, use direct backend port
      return `${currentUrl.protocol}//${currentUrl.hostname}:8000/api/`;
    }
  }
  return '/api/'; // fallback for SSR - use relative URL
};

// Centralized API base URL
export const API_BASE = getApiBaseUrl();

// Helpers to read tokens from storage fallbacks
const getStoredAuth = () => {
  try {
    const raw = localStorage.getItem('auth');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const getSessionAccess = () => {
  try {
    const b64 = sessionStorage.getItem('access_token');
    return b64 ? atob(b64) : null;
  } catch {
    return null;
  }
};

const getSessionRefresh = () => {
  try {
    const b64 = sessionStorage.getItem('refresh_token');
    return b64 ? atob(b64) : null;
  } catch {
    return null;
  }
};

// Factory to create a baseQuery that automatically attaches the JWT access token
export const makeAuthorizedBaseQuery = (baseUrl) =>
  fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = getState()?.auth?.accessToken;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  });

// Factory that adds automatic refresh on 401 and retries the original request
export const makeAuthorizedBaseQueryWithReauth = (baseUrl) => {
  const rawBaseQuery = fetchBaseQuery({
    baseUrl,
    credentials: 'include', // Include cookies for refresh tokens (same as authApi.js)
    prepareHeaders: (headers, { getState }) => {
      const stateToken = getState()?.auth?.accessToken;
      const stored = getStoredAuth();
      const fallbackToken = stored?.access || getSessionAccess();
      const token = stateToken || fallbackToken;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  });

  // Simple concurrency limiter (semaphore) to avoid burst requests
  const maxConcurrent = 2;
  let activeCount = 0;
  const queue = [];

  const schedule = (fn) =>
    new Promise((resolve, reject) => {
      const run = async () => {
        activeCount++;
        try {
          const res = await fn();
          resolve(res);
        } catch (e) {
          reject(e);
        } finally {
          activeCount--;
          // small delay to stagger subsequent dequeues
          setTimeout(() => {
            if (queue.length > 0 && activeCount < maxConcurrent) {
              const next = queue.shift();
              next();
            }
          }, 150);
        }
      };

      if (activeCount < maxConcurrent) {
        run();
      } else {
        queue.push(run);
      }
    });

  return async (args, api, extraOptions) => {
    // Since authentication is temporarily disabled, allow requests without tokens
    // but still try to include them if available
    try {
      const stateToken = api.getState()?.auth?.accessToken;
      const stored = getStoredAuth();
      const fallbackToken = stored?.access || getSessionAccess();
      // Don't block requests when auth is disabled
    } catch {}

    // Schedule execution to limit concurrency
    let result = await schedule(() => rawBaseQuery(args, api, extraOptions));

    // Retry once on generic network error (Safari quirk handling)
    if (result?.error && !result.error.status) {
      await new Promise((r) => setTimeout(r, 500));
      result = await schedule(() => rawBaseQuery(args, api, extraOptions));
    }

    // Simple backoff for rate limiting with Retry-After support
    if (result?.error?.status === 429) {
      const retryAfterHeader = result?.error?.meta?.response?.headers?.get?.('Retry-After');
      let delayMs = 1500;
      if (retryAfterHeader) {
        const retrySeconds = Number(retryAfterHeader);
        if (!Number.isNaN(retrySeconds) && retrySeconds > 0 && retrySeconds < 60) {
          delayMs = retrySeconds * 1000;
        }
      }
      await new Promise((r) => setTimeout(r, delayMs));
      result = await schedule(() => rawBaseQuery(args, api, extraOptions));
    }

    if (result?.error?.status === 401) {
      // Since authentication is temporarily disabled, don't try to refresh tokens
      // or logout - just return the error for certain endpoints
      const url = args.url || args;
      
      // For the /users/me/ endpoint specifically, this should be handled by backend now
      // For other endpoints, we can try refresh if tokens exist
      if (!url.includes('/users/me/')) {
        const stateRefresh = api.getState()?.auth?.refreshToken;
        const stored = getStoredAuth();
        const fallbackRefresh = stored?.refresh || getSessionRefresh();
        const refresh = stateRefresh || fallbackRefresh;
        if (refresh) {
          const refreshResult = await rawBaseQuery(
            {
              url: 'token/refresh/', // baseUrl already includes /api/
              method: 'POST',
              body: { refresh },
            },
            api,
            extraOptions
          );

          if (refreshResult?.data?.access) {
            api.dispatch(updateAccessToken(refreshResult.data.access));
            // sync localStorage 'auth' for future hydration
            try {
              const current = getStoredAuth() || {};
              localStorage.setItem(
                'auth',
                JSON.stringify({ ...current, access: refreshResult.data.access })
              );
            } catch {}
            // Retry the original query with new access token
            result = await schedule(() => rawBaseQuery(args, api, extraOptions));
          } else {
            api.dispatch(logout());
          }
        } else {
          api.dispatch(logout());
        }
      }
    }

    return result;
  };
};