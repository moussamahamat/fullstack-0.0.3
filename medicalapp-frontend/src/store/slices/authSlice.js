// src/slices/authSlice.js
import { createSlice } from '@reduxjs/toolkit';

// Do not persist tokens in web storage. Keep access token in memory only.
// However, it is safe and useful to persist a minimal, non-sensitive user profile
// (id, email, role, first_name, last_name) to avoid UI flicker and allow
// role-gated components (e.g., Sidebar) to render correctly before bootstrap.
function readStoredProfile() {
  try {
    const raw = sessionStorage.getItem('user_profile') || localStorage.getItem('user_profile');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Whitelist expected fields only
    if (!parsed || typeof parsed !== 'object') return null;
    const profile = {
      id: parsed.id ?? null,
      email: parsed.email ?? null,
      role: parsed.role ?? null,
      first_name: parsed.first_name ?? null,
      last_name: parsed.last_name ?? null,
    };
    return profile;
  } catch (_) {
    return null;
  }
}

function writeStoredProfile(user) {
  try {
    if (!user) {
      sessionStorage.removeItem('user_profile');
      localStorage.removeItem('user_profile');
      return;
    }
    const safe = {
      id: user.id ?? null,
      email: user.email ?? null,
      role: user.role ?? null,
      first_name: user.first_name ?? null,
      last_name: user.last_name ?? null,
    };
    sessionStorage.setItem('user_profile', JSON.stringify(safe));
    // Mirror to localStorage as a fallback for cross-tab sync
    localStorage.setItem('user_profile', JSON.stringify(safe));
  } catch (_) {
    // noop
  }
}

const initialState = {
  user: readStoredProfile(),
  accessToken: null,
  bootstrapped: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, access, token } = action.payload;
      state.user = user || null;
      // Persist minimal, non-sensitive profile to improve UX and role-gated UI
      writeStoredProfile(state.user);
      state.accessToken = access || token || null;
    },
    updateAccessToken: (state, action) => {
      state.accessToken = action.payload || null;
    },
    setBootstrapped: (state, action) => {
      state.bootstrapped = Boolean(action.payload ?? true);
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.bootstrapped = true; // avoid redirect flicker after explicit logout
      // Clear auth state only - comprehensive cache cleanup is handled elsewhere
      try {
        sessionStorage.removeItem('user_profile');
        localStorage.removeItem('user_profile');
      } catch {}
    },
  },
});

export const { setCredentials, updateAccessToken, setBootstrapped, logout } = authSlice.actions;
export default authSlice.reducer;

// Centralized selectors
export const selectUser = (state) => state.auth.user;
export const selectEffectiveRole = (state) => {
  const u = state.auth.user;
  const role = ((u?.role || u?.user_type || '') + '').toLowerCase();
  return role;
};