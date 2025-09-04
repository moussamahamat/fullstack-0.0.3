// src/components/AuthBootstrap.jsx
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setBootstrapped, setCredentials, updateAccessToken, logout } from '../store/slices/authSlice';
import { useCookieRefreshMutation, useLazyGetMeQuery } from '../store/slices/authApi';

export default function AuthBootstrap() {
  const dispatch = useDispatch();
  const bootstrapped = useSelector((s) => s.auth.bootstrapped);
  const accessToken = useSelector((s) => s.auth.accessToken);
  const startedRef = useRef(false);

  const [cookieRefresh, { isLoading: refreshing }] = useCookieRefreshMutation();
  const [triggerGetMe] = useLazyGetMeQuery();
  const lastFocusRefresh = useRef(0);

  useEffect(() => {
    if (bootstrapped) return;
    if (startedRef.current) return; // prevent StrictMode double-invoke
    startedRef.current = true;

    (async () => {
      try {
        // If there is no session hint (sessionStorage or localStorage), skip refresh and bootstrap immediately
        let hasHint = false;
        try {
          hasHint = !!(
            sessionStorage.getItem('session_hint') ||
            localStorage.getItem('session_hint')
          );
        } catch (_) { hasHint = false; }
        if (!hasHint) {
          dispatch(setBootstrapped(true));
          return;
        }
        // 1) Try to refresh access token from httpOnly cookie
        const refreshResp = await cookieRefresh().unwrap().catch(() => null);
        const newAccess = refreshResp?.access || null;
        if (newAccess) {
          dispatch(updateAccessToken(newAccess));
        }

        const token = newAccess || accessToken;
        if (token) {
          // 2) Fetch current user with the fresh token
          const meResp = await triggerGetMe().unwrap();
          if (meResp) {
            dispatch(setCredentials({ user: meResp, access: token }));
          }
        }
      } catch (_) {
        // swallow
      } finally {
        dispatch(setBootstrapped(true));
      }
    })();
  }, [bootstrapped, cookieRefresh, triggerGetMe, dispatch, accessToken]);

  // Cross-tab auth sync: listen for LOGOUT
  useEffect(() => {
    let ch;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('auth');
        ch.onmessage = (e) => {
          if (e?.data?.type === 'LOGOUT') {
            dispatch(logout());
          }
          if (e?.data?.type === 'LOGIN') {
            // Set a session hint in this tab and try to refresh/fetch profile
            try { sessionStorage.setItem('session_hint', '1'); } catch (_) {}
            (async () => {
              try {
                const r = await cookieRefresh().unwrap();
                if (r?.access) {
                  dispatch(updateAccessToken(r.access));
                  try {
                    const me = await triggerGetMe().unwrap();
                    if (me) dispatch(setCredentials({ user: me, access: r.access }));
                  } catch (_) { /* ignore */ }
                }
              } catch (_) { /* ignore */ } finally {
                dispatch(setBootstrapped(true));
              }
            })();
          }
        };
      }
    } catch (_) { /* noop */ }
    return () => {
      try { ch && ch.close(); } catch (_) { /* noop */ }
    };
  }, [dispatch]);

  // Refresh on window focus (throttled) to keep session fresh without storms
  useEffect(() => {
    const handler = async () => {
      // Only attempt focus-refresh if we have a session hint
      let hasHint = false;
      try {
        hasHint = !!(
          sessionStorage.getItem('session_hint') ||
          localStorage.getItem('session_hint')
        );
      } catch (_) { hasHint = false; }
      if (!hasHint) return;
      const now = Date.now();
      if (now - lastFocusRefresh.current < 30000) return; // 30s throttle
      lastFocusRefresh.current = now;
      try {
        const r = await cookieRefresh().unwrap();
        if (r?.access) {
          dispatch(updateAccessToken(r.access));
          try {
            const me = await triggerGetMe().unwrap();
            if (me) dispatch(setCredentials({ user: me, access: r.access }));
          } catch (_) { /* ignore */ }
        }
      } catch (_) { /* ignore */ }
    };
    window.addEventListener('focus', handler);
    return () => window.removeEventListener('focus', handler);
  }, [cookieRefresh, triggerGetMe, dispatch]);

  // Cross-tab login sync via storage events (fallback for browsers/extensions blocking BroadcastChannel)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'session_hint' && e.newValue) {
        try { sessionStorage.setItem('session_hint', '1'); } catch (_) {}
        (async () => {
          try {
            const r = await cookieRefresh().unwrap();
            if (r?.access) {
              dispatch(updateAccessToken(r.access));
              try {
                const me = await triggerGetMe().unwrap();
                if (me) dispatch(setCredentials({ user: me, access: r.access }));
              } catch (_) { /* ignore */ }
            }
          } catch (_) { /* ignore */ } finally {
            dispatch(setBootstrapped(true));
          }
        })();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [cookieRefresh, triggerGetMe, dispatch]);

  return null; // nothing to render
}
