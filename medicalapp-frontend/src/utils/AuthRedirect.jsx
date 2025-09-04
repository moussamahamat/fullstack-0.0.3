import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { selectUser } from "../store/selectors/authSelectors";
import { setCredentials } from "../store/slices/authSlice";
import { toast } from "react-hot-toast";
import {
  EyeIcon,
  EyeSlashIcon,
  UserIcon,
  LockClosedIcon,
  EnvelopeIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
  PhoneIcon,
  MapPinIcon,
  IdentificationIcon,
} from "@heroicons/react/24/outline";

// Toast utility functions
const showSuccess = (message) => {
  return toast.success(message, {
    duration: 4000,
    position: 'top-right',
    style: {
      background: '#10B981',
      color: '#ffffff',
    },
  });
};

const showError = (message) => {
  return toast.error(message, {
    duration: 6000,
    position: 'top-right',
    style: {
      background: '#EF4444',
      color: '#ffffff',
    },
  });
};

const showLoading = (message) => {
  return toast.loading(message, {
    position: 'top-right',
  });
};

const AuthRedirect = () => {
  const [isSignUp, setIsSignUp] = useState(window.location.pathname === '/signup');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirm_password: "",
    first_name: "",
    last_name: "",
    date_of_birth: "",
    gender: "",
    phone_number: "",
    address: "",
    role: "patient",
    // Doctor-specific fields
    specialization: "",
    license_number: "",
    years_of_experience: "",
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);

  // Extract access token for useEffect dependency
  const accessToken = localStorage.getItem('access_token');

  // If user is authenticated, redirect to dashboard
  useEffect(() => {
    if (accessToken && user) {
      console.log('User authenticated, redirecting to dashboard...', { user, hasToken: !!accessToken });
      // Only redirect if not already on a dashboard path
      const currentPath = window.location.pathname;
      const isDashboardPath = currentPath.startsWith('/dashboard') || currentPath.startsWith('/dashboard/patient');

      if (!isDashboardPath) {
        // Determine correct dashboard route based on role
        const userRole = user.role || 'patient';
        let dashboardPath = '/dashboard/';

        if (userRole === 'patient') {
          dashboardPath = '/dashboard/patient';
        }

        // Immediate redirect without delay
        navigate(dashboardPath, { replace: true });
      }
    }
  }, [accessToken, user, navigate]);

  // Handle bot detection (more lenient)
  useEffect(() => {
    const userAgent = navigator.userAgent.toLowerCase();
    const obviousBotPatterns = [
      'googlebot', 'bingbot', 'slurp', 'duckduckbot',
      'baiduspider', 'yandexbot', 'facebookexternalhit'
    ];

    const isObviousBot = obviousBotPatterns.some(pattern => userAgent.includes(pattern));

    if (isObviousBot) {
      console.log('Security Event:', {
        timestamp: new Date().toISOString(),
        event: 'BOT_DETECTED',
        details: { userAgent: navigator.userAgent },
        userAgent: navigator.userAgent,
        url: window.location.href
      });
    }
  }, []);

  // Form validation function
  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (isSignUp && formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    if (isSignUp) {
      // First name validation
      if (!formData.first_name.trim()) {
        newErrors.first_name = "First name is required";
      }

      // Last name validation
      if (!formData.last_name.trim()) {
        newErrors.last_name = "Last name is required";
      }

      // Date of birth validation
      if (!formData.date_of_birth) {
        newErrors.date_of_birth = "Date of birth is required";
      } else {
        const birthDate = new Date(formData.date_of_birth);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        if (age < 0 || age > 120) {
          newErrors.date_of_birth = "Please enter a valid date of birth";
        }
      }

      // Phone number validation
      if (!formData.phone_number.trim()) {
        newErrors.phone_number = "Phone number is required";
      } else {
        const phone = formData.phone_number.replace(/\s+/g, '');
        if (!/^((0033|0)[67]\d{8})$/.test(phone)) {
          newErrors.phone_number = "Please enter a valid French mobile number (e.g. 0033699466758 or 0699466758)";
        }
      }

      // Address validation
      if (!formData.address.trim()) {
        newErrors.address = "Address is required";
      } else if (formData.address.trim().length < 10) {
        newErrors.address = "Please enter a complete address";
      }

      // Gender validation
      if (!formData.gender) {
        newErrors.gender = "Gender is required";
      }

      // Confirm password validation
      if (!formData.confirm_password) {
        newErrors.confirm_password = "Please confirm your password";
      } else if (formData.password !== formData.confirm_password) {
        newErrors.confirm_password = "Passwords do not match";
      }

      // Role validation
      if (!formData.role) {
        newErrors.role = "Role is required";
      }

      // Doctor-specific validations
      if (formData.role === "doctor") {
        if (!formData.specialization.trim()) {
          newErrors.specialization = "Specialization is required for doctors";
        }
        if (!formData.license_number.trim()) {
          newErrors.license_number = "License number is required for doctors";
        }
        if (!formData.years_of_experience || formData.years_of_experience < 0) {
          newErrors.years_of_experience = "Years of experience is required for doctors";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleInputBlur = (e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200 ${
      hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white hover:border-gray-400'
    }`;
  };

  // Enhanced form submission with better error handling
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all relevant fields as touched for validation display
    const touchedFields = {
      email: true,
      password: true,
      ...(isSignUp && {
        confirm_password: true,
        first_name: true,
        last_name: true,
        date_of_birth: true,
        phone_number: true,
        address: true,
        gender: true,
        role: true,
        ...(formData.role === "doctor" && {
          specialization: true,
          license_number: true,
          years_of_experience: true,
        }),
      }),
    };
    setTouched(touchedFields);

    if (!validateForm()) {
      showError("Please fix the errors in the form");
      return;
    }

    setIsLoading(true);
    let loadingToastId;

    try {
      loadingToastId = showLoading(isSignUp ? "Creating account..." : "Signing in...");

      const submitData = { ...formData };
      // Remove confirm_password for login
      if (!isSignUp) {
        delete submitData.confirm_password;
      }

      // Ensure role is set for signup
      if (isSignUp && !submitData.role) {
        submitData.role = 'patient';
      }

      console.log('Submitting:', isSignUp ? 'Registration' : 'Login', submitData);

      const endpoint = isSignUp 
        ? 'https://d1fef9e2-eded-47e8-a27e-e842e5a2902f-00-200te8vp53g16.kirk.replit.dev:8000/api/auth/register/' 
        : 'https://d1fef9e2-eded-47e8-a27e-e842e5a2902f-00-200te8vp53g16.kirk.replit.dev:8000/api/auth/login/';

      // Build minimal payloads that match backend expectations
      const requestBody = isSignUp
        ? {
            // signup payload (keep fields user entered)
            ...submitData,
            email: (submitData.email || '').trim().toLowerCase(),
          }
        : {
            // login expects ONLY email and password
            email: (submitData.email || '').trim().toLowerCase(),
            password: submitData.password,
          };

      // Log the exact payload being sent (helps confirm only email+password on login)
      console.log('Request payload:', requestBody);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      // Handle different response types
      const contentType = response.headers.get('content-type');
      let responseData;

      if (contentType && contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        // Handle non-JSON responses (like HTML error pages)
        const textResponse = await response.text();
        console.error('Non-JSON response received:', textResponse);

        if (response.status === 404) {
          throw new Error('API endpoint not found. Please check your backend configuration.');
        } else if (response.status >= 500) {
          throw new Error('Server error. Please try again later.');
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText || 'Unknown error'}`);
        }
      }

      toast.dismiss(loadingToastId);

      if (response.ok) {
        console.log('Success response:', responseData);

        // Case 1: Direct token response (login)
        if (responseData.access && responseData.refresh) {
          let user = responseData.user;

          // Some backends return user fields at root level
          if (!user && responseData.id) {
            user = {
              id: responseData.id,
              email: responseData.email,
              first_name: responseData.first_name,
              last_name: responseData.last_name,
              role: responseData.role,
            };
          }

          if (user) {
            // Persist auth
            localStorage.setItem('access_token', responseData.access);
            localStorage.setItem('refresh_token', responseData.refresh);
            localStorage.setItem('user', JSON.stringify(user));
            console.log('Authentication successful, tokens stored');

            // Update Redux
            dispatch(setCredentials({
              user,
              token: responseData.access,
              refreshToken: responseData.refresh,
            }));

            // Redirect by role
            showSuccess(isSignUp ? 'Account created successfully! Welcome!' : 'Login successful!');
            const userRole = user?.role || 'patient';
            const nextPath = userRole === 'patient' ? '/dashboard/patient' : '/dashboard/';
            navigate(nextPath, { replace: true });
            return;
          }
        }

        // Case 2: Signup without tokens -> attempt auto-login
        if (isSignUp) {
          try {
            const loginResponse = await fetch('https://d1fef9e2-eded-47e8-a27e-e842e5a2902f-00-200te8vp53g16.kirk.replit.dev:8000/api/auth/login/', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: (responseData?.user?.email || formData.email || '').trim().toLowerCase(),
                password: formData.password,
              }),
            });

            if (loginResponse.ok) {
              const loginData = await loginResponse.json();
              if (loginData.access && loginData.refresh) {
                let loginUser = loginData.user;
                if (!loginUser && loginData.id) {
                  loginUser = {
                    id: loginData.id,
                    email: loginData.email,
                    first_name: loginData.first_name,
                    last_name: loginData.last_name,
                    role: loginData.role,
                  };
                }

                if (loginUser) {
                  localStorage.setItem('access_token', loginData.access);
                  localStorage.setItem('refresh_token', loginData.refresh);
                  localStorage.setItem('user', JSON.stringify(loginUser));

                  dispatch(setCredentials({
                    user: loginUser,
                    token: loginData.access,
                    refreshToken: loginData.refresh,
                  }));

                  showSuccess('Account created successfully! Welcome!');
                  const role = loginUser?.role || 'patient';
                  const path = role === 'patient' ? '/dashboard/patient' : '/dashboard/';
                  navigate(path, { replace: true });
                  return;
                }
              }
            }
          } catch (loginError) {
            console.error('Auto-login error:', loginError);
          }

          // Fallback if auto-login fails
          showSuccess('Account created successfully!');
          showError('Please sign in manually to continue.');
          setIsSignUp(false);
          return;
        }

        // Unexpected format
        console.error('Invalid response format:', responseData);
        throw new Error('Authentication failed: invalid response format');
      } else {
        // Handle API error responses
        // Surface the exact backend error JSON for debugging
        console.error('Login/Register error response JSON:', responseData);
        let errorMessage = 'An error occurred. Please try again.';

        if (responseData.error) {
          errorMessage = responseData.error;
        } else if (responseData.detail) {
          errorMessage = responseData.detail;
        } else if (responseData.message) {
          errorMessage = responseData.message;
        } else if (responseData.details) {
          errorMessage = responseData.details;
        } else if (responseData.non_field_errors) {
          errorMessage = Array.isArray(responseData.non_field_errors)
            ? responseData.non_field_errors.join(', ')
            : responseData.non_field_errors;
        } else {
          // Check for field-specific errors
          const fieldErrors = Object.entries(responseData)
            .filter(([key, value]) => Array.isArray(value) && key !== 'non_field_errors')
            .map(([key, errors]) => `${key.replace('_', ' ')}: ${errors.join(', ')}`)
            .join('; ');

          if (fieldErrors) {
            errorMessage = fieldErrors;
          }
        }

        showError(errorMessage);
      }
    } catch (error) {
      if (loadingToastId) {
        toast.dismiss(loadingToastId);
      }

      console.error('Auth error:', error);

      // Handle different types of errors
      let errorMessage;
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        errorMessage = 'Unable to connect to server. Please check your connection and try again.';
      } else if (error.message.includes('API endpoint not found')) {
        errorMessage = 'Authentication service is currently unavailable. Please contact support.';
      } else {
        errorMessage = error.message || (isSignUp ? "Failed to create account" : "Login failed");
      }

      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-6 text-center border-b border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900">
            {isSignUp ? "Create Account" : "Sign In"}
          </h2>
          <p className="text-gray-600 text-sm mt-1">
            {isSignUp ? "Join our medical platform" : "Welcome back!"}
          </p>
        </div>

        {/* Form */}
        <div className="px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                {/* Name Fields */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="first_name" className="block text-sm font-medium text-gray-700">
                      First Name *
                    </label>
                    <input
                      id="first_name"
                      type="text"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="First name"
                      className={getInputClasses('first_name')}
                      disabled={isLoading}
                    />
                    {errors.first_name && touched.first_name && (
                      <p className="text-xs text-red-600">{errors.first_name}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="last_name" className="block text-sm font-medium text-gray-700">
                      Last Name *
                    </label>
                    <input
                      id="last_name"
                      type="text"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Last name"
                      className={getInputClasses('last_name')}
                      disabled={isLoading}
                    />
                    {errors.last_name && touched.last_name && (
                      <p className="text-xs text-red-600">{errors.last_name}</p>
                    )}
                  </div>
                </div>

                {/* Date of Birth and Gender */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700">
                      Date of Birth *
                    </label>
                    <input
                      id="date_of_birth"
                      type="date"
                      name="date_of_birth"
                      value={formData.date_of_birth}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('date_of_birth')}
                      disabled={isLoading}
                    />
                    {errors.date_of_birth && touched.date_of_birth && (
                      <p className="text-xs text-red-600">{errors.date_of_birth}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
                      Gender *
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('gender')}
                      disabled={isLoading}
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.gender && touched.gender && (
                      <p className="text-xs text-red-600">{errors.gender}</p>
                    )}
                  </div>
                </div>

                {/* Phone Number */}
                <div className="space-y-1">
                  <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700">
                    Phone Number *
                  </label>
                  <input
                    id="phone_number"
                    type="tel"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    placeholder="0699466758 or 0033699466758"
                    className={getInputClasses('phone_number')}
                    disabled={isLoading}
                  />
                  {errors.phone_number && touched.phone_number && (
                    <p className="text-xs text-red-600">{errors.phone_number}</p>
                  )}
                </div>

                {/* Address */}
                <div className="space-y-1">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                    Address *
                  </label>
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    rows={2}
                    placeholder="Enter your full address"
                    className={`${getInputClasses('address')} resize-none`}
                    disabled={isLoading}
                  />
                  {errors.address && touched.address && (
                    <p className="text-xs text-red-600">{errors.address}</p>
                  )}
                </div>

                {/* Account Type Selection */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Account Type *</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={`flex items-center cursor-pointer border rounded-lg p-3 transition-colors ${
                      formData.role === "patient"
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-white border-gray-300 hover:bg-gray-50'
                    }`}>
                      <input
                        type="radio"
                        name="role"
                        value="patient"
                        checked={formData.role === "patient"}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                        disabled={isLoading}
                      />
                      <span className="ml-2 text-sm text-gray-900 font-medium">Patient</span>
                    </label>
                    <label className={`flex items-center cursor-pointer border rounded-lg p-3 transition-colors ${
                      formData.role === "doctor"
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-white border-gray-300 hover:bg-gray-50'
                    }`}>
                      <input
                        type="radio"
                        name="role"
                        value="doctor"
                        checked={formData.role === "doctor"}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                        disabled={isLoading}
                      />
                      <span className="ml-2 text-sm text-gray-900 font-medium">Doctor</span>
                    </label>
                  </div>
                  {errors.role && touched.role && (
                    <p className="text-xs text-red-600">{errors.role}</p>
                  )}
                </div>

                {/* Doctor-specific fields */}
                {formData.role === "doctor" && (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-900">Professional Information</h4>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label htmlFor="specialization" className="block text-sm font-medium text-gray-700">
                          Specialization *
                        </label>
                        <input
                          id="specialization"
                          type="text"
                          name="specialization"
                          value={formData.specialization}
                          onChange={handleInputChange}
                          onBlur={handleInputBlur}
                          placeholder="e.g., Cardiology, Neurology"
                          className={getInputClasses('specialization')}
                          disabled={isLoading}
                        />
                        {errors.specialization && touched.specialization && (
                          <p className="text-xs text-red-600">{errors.specialization}</p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="license_number" className="block text-sm font-medium text-gray-700">
                          License Number *
                        </label>
                        <input
                          id="license_number"
                          type="text"
                          name="license_number"
                          value={formData.license_number}
                          onChange={handleInputChange}
                          onBlur={handleInputBlur}
                          placeholder="Medical license number"
                          className={getInputClasses('license_number')}
                          disabled={isLoading}
                        />
                        {errors.license_number && touched.license_number && (
                          <p className="text-xs text-red-600">{errors.license_number}</p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="years_of_experience" className="block text-sm font-medium text-gray-700">
                          Years of Experience *
                        </label>
                        <input
                          id="years_of_experience"
                          type="number"
                          name="years_of_experience"
                          value={formData.years_of_experience}
                          onChange={handleInputChange}
                          onBlur={handleInputBlur}
                          placeholder="5"
                          min="0"
                          className={getInputClasses('years_of_experience')}
                          disabled={isLoading}
                        />
                        {errors.years_of_experience && touched.years_of_experience && (
                          <p className="text-xs text-red-600">{errors.years_of_experience}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Email */}
            <div className="space-y-1">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address *
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                placeholder="Enter your email address"
                className={getInputClasses('email')}
                disabled={isLoading}
              />
              {errors.email && touched.email && (
                <p className="text-xs text-red-600">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password *
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  placeholder="Enter your password"
                  className={`${getInputClasses('password')} pr-10`}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && touched.password && (
                <p className="text-xs text-red-600">{errors.password}</p>
              )}
            </div>

            {/* Confirm Password (only for signup) */}
            {isSignUp && (
              <div>
                <label htmlFor="confirm_password" className="block text-sm font-medium text-gray-700">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    id="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirm_password"
                    value={formData.confirm_password}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    placeholder="Confirm your password"
                    className={`${getInputClasses('confirm_password')} pr-10`}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    disabled={isLoading}
                  >
                    {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
                {errors.confirm_password && touched.confirm_password && (
                  <p className="text-xs text-red-600">{errors.confirm_password}</p>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6"
            >
              {isLoading && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              )}
              {isSignUp ? "Create Account" : "Sign In"}
            </button>
          </form>

          {/* Sign In/Sign Up Link */}
          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}
              {' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setFormData({ // Reset form data when switching modes
                    email: "",
                    password: "",
                    confirm_password: "",
                    first_name: "",
                    last_name: "",
                    date_of_birth: "",
                    gender: "",
                    phone_number: "",
                    address: "",
                    role: "patient",
                    specialization: "",
                    license_number: "",
                    years_of_experience: "",
                  });
                  setErrors({});
                  setTouched({});
                }}
                className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-200 underline bg-transparent border-none cursor-pointer"
              >
                {isSignUp ? "Sign in here" : "Sign up here"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthRedirect;