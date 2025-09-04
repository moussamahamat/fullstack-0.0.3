import React, { useState, useEffect, useRef } from 'react';
import { useLoginMutation } from '../store/slices/authApi';
import { useSelector, useDispatch } from 'react-redux'; // useDispatch is needed for setCredentials
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Shield, AlertTriangle, Mail, Lock } from 'lucide-react';
import { setCredentials } from '../store/slices/authSlice'; // Import setCredentials
import { toast } from 'react-toastify'; // Assuming you are using react-toastify for notifications

// Constants
const MAX_LOGIN_ATTEMPTS = 3;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
const HONEYPOT_FIELD_NAME = 'website';
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const MIN_SUBMISSION_TIME = 500; // 0.5 seconds
const MAX_SUBMISSION_TIME = 30 * 60 * 1000; // 30 minutes
const REQUEST_COOLDOWN = 1000; // 1 second between requests

// Security utilities
const generateCSRFToken = () => {
  return crypto.randomUUID?.() || Math.random().toString(36);
};

const detectBot = () => {
  // Heuristics: webdriver on, no plugins, or suspicious userAgent patterns
  const webdriver = Boolean(navigator.webdriver);
  const noPlugins = typeof navigator.plugins !== 'undefined' && navigator.plugins.length === 0;
  const ua = (navigator.userAgent || '').toLowerCase();
  const headless = ua.includes('headless') || ua.includes('puppeteer') || ua.includes('phantom');
  return webdriver || noPlugins || headless;
};

const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input.replace(/[<>]/g, '');
};

const logSecurityEvent = (event, details = {}) => {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    event,
    details: {
      ...details,
      sessionId: sessionStorage.getItem('sessionId') || 'unknown',
      requestId: crypto.randomUUID?.() || Math.random().toString(36),
    },
    userAgent: navigator.userAgent,
    url: window.location.href,
  };
  console.log('Security Event:', logData);
};

const SignIn = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch(); // Initialize useDispatch
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    [HONEYPOT_FIELD_NAME]: '', // Honeypot field
  });

  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [backendErrors, setBackendErrors] = useState({});
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [isHuman, setIsHuman] = useState(false);
  const [requestInProgress, setRequestInProgress] = useState(false);
  const [sessionActive, setSessionActive] = useState(true);

  const submitTimeRef = useRef(null);
  const formRef = useRef(null);
  const lastRequestTime = useRef(0);
  const sessionTimeoutRef = useRef(null);

  const [login, { isLoading }] = useLoginMutation();
  const user = useSelector((state) => state.auth.user);


  // Initialize security measures
  useEffect(() => {
    const sessionId = crypto.randomUUID?.() || Math.random().toString(36);
    sessionStorage.setItem('sessionId', sessionId);

    const token = generateCSRFToken();
    setCsrfToken(token);

    // Bot detection
    if (detectBot()) {
      logSecurityEvent('BOT_DETECTED', { userAgent: navigator.userAgent });
    }

    logSecurityEvent('SIGNIN_PAGE_LOADED', {
      sessionId,
      requestId: crypto.randomUUID?.() || Math.random().toString(36),
    });

    // Start session timeout
    resetSessionTimeout();

    // Human verification after a short delay
    const humanTimer = setTimeout(() => {
      setIsHuman(true);
    }, 2000);

    return () => {
      clearTimeout(humanTimer);
      if (sessionTimeoutRef.current) {
        clearTimeout(sessionTimeoutRef.current);
      }
    };
  }, []);

  // Sync with browser autofill (inputs may be filled without onChange firing)
  useEffect(() => {
    const syncAutofill = () => {
      if (!formRef.current) return;
      const emailEl = formRef.current.querySelector('input[name="email"]');
      const passEl = formRef.current.querySelector('input[name="password"]');
      const emailVal = emailEl?.value || '';
      const passVal = passEl?.value || '';
      if (emailVal || passVal) {
        setFormData((prev) => ({ ...prev, email: emailVal, password: passVal }));
      }
    };

    // Run immediately and after a short delay to catch late autofill
    syncAutofill();
    const t = setTimeout(syncAutofill, 300);
    return () => clearTimeout(t);
  }, []);

  // Reset session timeout
  const resetSessionTimeout = () => {
    if (sessionTimeoutRef.current) {
      clearTimeout(sessionTimeoutRef.current);
    }
    sessionTimeoutRef.current = setTimeout(() => {
      setSessionActive(false);
      logSecurityEvent('SESSION_TIMEOUT');
    }, SESSION_TIMEOUT);
  };

  // Handle user activity
  useEffect(() => {
    const handleActivity = () => {
      if (sessionActive) {
        resetSessionTimeout();
      }
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keypress', handleActivity);
    window.addEventListener('click', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keypress', handleActivity);
      window.removeEventListener('click', handleActivity);
    };
  }, [sessionActive]);

  // Check lockout status
  useEffect(() => {
    const storedAttempts = parseInt(localStorage.getItem('loginAttempts') || '0');
    const storedLockoutTime = localStorage.getItem('lockoutTime');

    setLoginAttempts(storedAttempts);

    if (storedLockoutTime) {
      const lockoutEndTime = new Date(storedLockoutTime);
      if (new Date() < lockoutEndTime) {
        setIsLocked(true);
        setLockoutTime(lockoutEndTime);
      } else {
        localStorage.removeItem('loginAttempts');
        localStorage.removeItem('lockoutTime');
      }
    }
  }, []);

  // Validate email format
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validate form fields
  const validateForm = () => {
    const errors = {};

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!formData.password.trim()) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long';
    }

    // Check honeypot
    if (formData[HONEYPOT_FIELD_NAME]) {
      errors.honeypot = 'Bot detected';
    }

    return errors;
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = sanitizeInput(value);

    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));

    // Clear validation errors on change
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Clear backend errors on change
    if (backendErrors[name]) {
      setBackendErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Record submission start time on first interaction
    if (!submitTimeRef.current) {
      submitTimeRef.current = Date.now();
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Security checks
    const currentTime = Date.now();

    // Check if request is too soon after last request
    if (currentTime - lastRequestTime.current < REQUEST_COOLDOWN) {
      logSecurityEvent('REQUEST_TOO_FREQUENT');
      return;
    }

    // Check submission timing
    if (submitTimeRef.current) {
      const submissionTime = currentTime - submitTimeRef.current;
      if (submissionTime < MIN_SUBMISSION_TIME || submissionTime > MAX_SUBMISSION_TIME) {
        logSecurityEvent('SUSPICIOUS_TIMING', { submissionTime });
        setBackendErrors({ general: 'Please try again.' });
        return;
      }
    }

    // Validate form
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      logSecurityEvent('FORM_VALIDATION_FAILED', { errors: Object.keys(errors) });
      return;
    }

    setRequestInProgress(true);
    lastRequestTime.current = currentTime;

    try {
      const credentials = {
        email: formData.email.toLowerCase().trim(),
        password: formData.password,
        csrfToken: csrfToken,
      };

      const response = await login(credentials); // Assuming login returns a promise that resolves with the response

      // Check if the login mutation was successful and get the data
      if (response?.data) {
        toast.success('Login successful!');

        // Update auth state and persist via authSlice (writes to localStorage 'auth' and sessionStorage)
        if (response.data.access && response.data.refresh) {
          dispatch(
            setCredentials({
              user: response.data.user,
              access: response.data.access,
              refresh: response.data.refresh,
            })
          );
        }

        // Navigate to dashboard (no role-based redirect)
        navigate('/dashboard', { replace: true });
        logSecurityEvent('LOGIN_SUCCESS', { email: credentials.email });

      } else if (response && response.error) {
        // Handle login failure
        const error = response.error;
        console.error('Login failed:', error);

        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);
        localStorage.setItem('loginAttempts', newAttempts.toString());

        if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
          const lockoutEndTime = new Date(Date.now() + LOCKOUT_DURATION);
          setIsLocked(true);
          setLockoutTime(lockoutEndTime);
          localStorage.setItem('lockoutTime', lockoutEndTime.toISOString());

          logSecurityEvent('ACCOUNT_LOCKED', {
            attempts: newAttempts,
            email: formData.email
          });
        }

        // Handle specific error types from RTK Query
        if (error?.data) {
          if (typeof error.data === 'string') {
            setBackendErrors({ general: error.data });
          } else if (error.data.detail) {
            setBackendErrors({ general: error.data.detail });
          } else if (error.data.non_field_errors) {
            setBackendErrors({ general: error.data.non_field_errors[0] });
          } else {
            setBackendErrors(error.data);
          }
        } else {
          setBackendErrors({ general: 'Login failed. Please try again.' });
        }

        logSecurityEvent('LOGIN_FAILED', {
          email: formData.email,
          attempts: newAttempts,
          error: error?.data || error?.message
        });
      }
    } catch (err) {
      // Catch any unexpected errors during the login process
      console.error('Unexpected error during login:', err);
      setBackendErrors({ general: 'An unexpected error occurred. Please try again later.' });
      logSecurityEvent('UNEXPECTED_LOGIN_ERROR', { error: err.message });
    } finally {
      setRequestInProgress(false);
    }
  };

  // Check if submit button should be disabled
  const isSubmitDisabled = () => {
    const hasValidationErrors = Object.keys(validationErrors).length > 0;
    const hasRequiredFields = Boolean(formData.email) && Boolean(formData.password);
    const disabled = (
      isLoading ||
      requestInProgress ||
      isLocked ||
      !sessionActive ||
      !isHuman ||
      hasValidationErrors ||
      !hasRequiredFields
    );
    return disabled;
  };

  // Debug the disabled state reactively
  useEffect(() => {
    const hasValidationErrors = Object.keys(validationErrors).length > 0;
    const hasRequiredFields = Boolean(formData.email) && Boolean(formData.password);
    const disabled = (
      isLoading ||
      requestInProgress ||
      isLocked ||
      !sessionActive ||
      !isHuman ||
      hasValidationErrors ||
      !hasRequiredFields
    );
    console.log('Button disabled check:', {
      isLoading,
      requestInProgress,
      isLocked,
      sessionActive,
      isHuman,
      hasValidationErrors,
      hasRequiredFields,
      emailLen: (formData.email || '').length,
      passwordLen: (formData.password || '').length,
      disabled,
    });
  }, [
    isLoading,
    requestInProgress,
    isLocked,
    sessionActive,
    isHuman,
    validationErrors,
    formData.email,
    formData.password,
  ]);

  if (!sessionActive) {
    return (
      <div className="relative min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center px-4 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 bg-emerald-200/50 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 bg-teal-200/40 rounded-full blur-3xl" />
        <div className="relative bg-white/80 backdrop-blur-xl p-8 rounded-2xl shadow-xl border border-white/60 max-w-md w-full text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Session Expired</h2>
          <p className="text-gray-600 mb-6 leading-relaxed">Your session has expired due to inactivity.</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-emerald w-full"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  if (isLocked && lockoutTime) {
    const timeRemaining = Math.ceil((lockoutTime - new Date()) / 1000 / 60);
    return (
      <div className="relative min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center px-4 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 bg-emerald-200/50 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 bg-teal-200/40 rounded-full blur-3xl" />
        <div className="relative bg-white/80 backdrop-blur-xl p-10 rounded-2xl shadow-xl border border-white/60 max-w-md w-full text-center">
          <Shield className="w-16 h-16 text-red-500 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Account Temporarily Locked</h2>
          <p className="text-gray-600 mb-6 leading-relaxed">
            Too many failed login attempts. Please try again in {timeRemaining} minutes.
          </p>
          <Link
            to="/"
            className="btn-emerald w-full"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center px-4 overflow-hidden">
      {/* Decorative Blur */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 bg-emerald-200/50 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 bg-teal-200/40 rounded-full blur-3xl" />
      <div className="relative bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/60 w-full max-w-lg">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-emerald-600/20">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-1">Welcome back</h1>
          <p className="text-gray-600">Sign in to your account</p>
        </div>

        {/* Error Messages */}
        {(backendErrors.general || backendErrors.non_field_errors) && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-sm text-red-600 font-medium">
              {backendErrors.general || backendErrors.non_field_errors}
            </p>
          </div>
        )}

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          {/* Hidden CSRF Token */}
          <input type="hidden" name="csrfToken" value={csrfToken} />

          {/* Honeypot Field */}
          <input
            type="text"
            name={HONEYPOT_FIELD_NAME}
            value={formData[HONEYPOT_FIELD_NAME]}
            onChange={handleInputChange}
            style={{ display: 'none' }}
            tabIndex="-1"
            autoComplete="off"
          />

          {/* Email Field */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-semibold text-gray-700">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                aria-invalid={Boolean(validationErrors.email || backendErrors.email)}
                aria-describedby={validationErrors.email || backendErrors.email ? 'email-error' : undefined}
                className={`w-full pl-10 pr-3.5 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition-all duration-200 text-gray-900 placeholder-gray-500 ${
                  validationErrors.email || backendErrors.email
                    ? 'border-red-300 bg-red-50'
                    : 'border-gray-300 bg-white hover:border-gray-400'
                }`}
                placeholder="Enter your email"
                maxLength="254"
              />
            </div>
            {(validationErrors.email || backendErrors.email) && (
              <p id="email-error" className="text-sm text-red-600 font-medium">
                {validationErrors.email || backendErrors.email}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-semibold text-gray-700">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={formData.password}
                onChange={handleInputChange}
                aria-invalid={Boolean(validationErrors.password || backendErrors.password)}
                aria-describedby={validationErrors.password || backendErrors.password ? 'password-error' : undefined}
                className={`w-full pl-10 pr-10 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition-all duration-200 text-gray-900 placeholder-gray-500 ${
                  validationErrors.password || backendErrors.password
                    ? 'border-red-300 bg-red-50'
                    : 'border-gray-300 bg-white hover:border-gray-400'
                }`}
                placeholder="Enter your password"
                maxLength="128"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {(validationErrors.password || backendErrors.password) && (
              <p id="password-error" className="text-sm text-red-600 font-medium">
                {validationErrors.password || backendErrors.password}
              </p>
            )}
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between pt-1.5">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-emerald-600 focus:outline-none focus:ring-emerald-600 border-gray-300 rounded"
              />
              <label htmlFor="remember-me" className="ml-3 block text-sm text-gray-700">
                Remember me
              </label>
            </div>
            <Link
              to="/forgot-password"
              className="text-sm text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-200"
            >
              Forgot password?
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitDisabled()}
            className="btn-emerald w-full"
          >
            {isLoading || requestInProgress ? (
              <div className="flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2.5"></div>
                Signing In...
              </div>
            ) : (
              'Sign In Securely'
            )}
          </button>

          {/* Security Notice */}
          <div className="text-center pt-2">
            <p className="text-xs text-gray-500">
              This connection is secured with enterprise-grade encryption
            </p>
          </div>
        </form>

        {/* Attempt Counter */}
        {loginAttempts > 0 && !isLocked && (
          <div className="mt-6 bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-sm text-green-800 font-medium">
              Failed attempts: {loginAttempts}/{MAX_LOGIN_ATTEMPTS}
            </p>
          </div>
        )}

        {/* Sign Up Link */}
        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Don't have an account?{' '}
            <Link
              to="/signup"
              className="text-emerald-600 hover:text-emerald-700 font-semibold transition-colors duration-200"
            >
              Sign up here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;