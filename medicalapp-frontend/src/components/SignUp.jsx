import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useRegisterMutation } from '../store/slices/authApi';
import { setCredentials } from '../store/slices/authSlice';
import { EyeIcon, EyeSlashIcon, ShieldCheckIcon, LockClosedIcon, UserIcon, EnvelopeIcon, ExclamationTriangleIcon, CheckCircleIcon, UserPlusIcon, ChevronDownIcon, PhoneIcon, MapPinIcon, CalendarIcon, IdentificationIcon } from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import { User, Stethoscope } from 'lucide-react'; // Assuming these icons are available

const SignUp = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [register, { isLoading }] = useRegisterMutation();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    first_name: '',
    last_name: '',
    phone_number: '',
    address: '',
    gender: '',
    date_of_birth: '',
    role: 'patient',
    specialization: '',
    license_number: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({}); // To track touched fields for error display
  const [requestInProgress, setRequestInProgress] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordCriteria, setPasswordCriteria] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  // Rate limiting
  const [signupAttempts, setSignupAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState(null);
  const MAX_SIGNUP_ATTEMPTS = 5;
  const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

  useEffect(() => {
    // Check if user is locked out
    const storedLockout = localStorage.getItem('signupLockout');
    const storedAttempts = localStorage.getItem('signupAttempts');

    if (storedLockout) {
      const lockoutExpiry = new Date(storedLockout);
      if (new Date() < lockoutExpiry) {
        setIsLocked(true);
        setLockoutTime(lockoutExpiry);
        const timer = setTimeout(() => {
          setIsLocked(false);
          setLockoutTime(null);
          localStorage.removeItem('signupLockout');
          localStorage.removeItem('signupAttempts');
          setSignupAttempts(0);
        }, lockoutExpiry - new Date());
        return () => clearTimeout(timer);
      } else {
        localStorage.removeItem('signupLockout');
        localStorage.removeItem('signupAttempts');
      }
    }

    if (storedAttempts) {
      setSignupAttempts(parseInt(storedAttempts));
    }
  }, []);

  // Helper function to get input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `w-full px-4 py-3 pl-10 border rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200 ${
      hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-gray-500 focus:border-gray-500 bg-white hover:border-gray-400'
    }`;
  };

  const validatePassword = (password) => {
    const criteria = {
      length: password.length >= 12,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[^A-Za-z0-9]/.test(password)
    };

    setPasswordCriteria(criteria);

    const strength = Object.values(criteria).filter(Boolean).length;
    setPasswordStrength(strength);

    return criteria;
  };

  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Name validation
    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }
    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }

    // Phone validation - International format
    if (!formData.phone_number.trim()) {
      newErrors.phone_number = 'Phone number is required';
    } else {
      // Remove all spaces, hyphens, and parentheses for validation
      const cleanPhone = formData.phone_number.replace(/[\s\-\(\)\.]/g, '');
      
      // International phone validation: optional +, country code (1-4 digits), and number (4-15 digits)
      // Supports formats like: +1234567890, +33123456789, +86123456789, etc.
      if (!/^\+?[1-9]\d{1,14}$/.test(cleanPhone)) {
        newErrors.phone_number = 'Please enter a valid international phone number (e.g., +1234567890, +33123456789)';
      } else if (cleanPhone.length < 7 || cleanPhone.length > 15) {
        newErrors.phone_number = 'Phone number must be between 7 and 15 digits';
      }
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = 'Address is required';
    } else if (formData.address.trim().length < 10) {
      newErrors.address = 'Address is too short';
    }

    // Gender validation
    if (!formData.gender) {
      newErrors.gender = 'Gender is required';
    }

    // Date of birth validation
    if (!formData.date_of_birth) {
      newErrors.date_of_birth = 'Date of birth is required';
    } else {
      const birthDate = new Date(formData.date_of_birth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      
      if (age < 0 || age > 120) {
        newErrors.date_of_birth = 'Please enter a valid date of birth';
      } else if (age < 18) {
        newErrors.date_of_birth = 'You must be at least 18 years old to register';
      }
    }

    // Password validation
    const passwordCriteria = validatePassword(formData.password);
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      const failedCriteria = [];
      if (!passwordCriteria.length) failedCriteria.push('at least 12 characters');
      if (!passwordCriteria.uppercase) failedCriteria.push('one uppercase letter');
      if (!passwordCriteria.lowercase) failedCriteria.push('one lowercase letter');
      if (!passwordCriteria.number) failedCriteria.push('one number');
      if (!passwordCriteria.special) failedCriteria.push('one special character');
      
      if (failedCriteria.length > 0) {
        newErrors.password = `Password must contain ${failedCriteria.join(', ')}`;
      }
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Doctor-specific validation
    if (formData.role === 'doctor') {
      if (!formData.specialization.trim()) {
        newErrors.specialization = 'Specialization is required for doctors';
      }
      if (!formData.license_number.trim()) {
        newErrors.license_number = 'License number is required for doctors';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Sanitize input
    const sanitizedValue = value.replace(/[<>]/g, '');

    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));

    // Mark field as touched and clear error
    setTouched(prev => ({ ...prev, [name]: true }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Validate password strength on the fly
    if (name === 'password') {
      validatePassword(sanitizedValue);
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    validateForm(); // Re-validate on blur to show errors if needed
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (requestInProgress || isLocked) return;

    // Client-side validation
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    setRequestInProgress(true);

    try {
      // Prepare registration data based on role
      const registrationData = {
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role
      };

      // Add additional fields
      registrationData.phone_number = formData.phone_number;
      registrationData.address = formData.address;
      registrationData.gender = formData.gender;
      registrationData.date_of_birth = formData.date_of_birth;
      
      // Only add doctor-specific fields if role is doctor
      if (formData.role === 'doctor') {
        registrationData.specialization = formData.specialization;
        registrationData.license_number = formData.license_number;
      }

      const result = await register(registrationData).unwrap();

      // Clear attempts on success
      localStorage.removeItem('signupAttempts');
      localStorage.removeItem('signupLockout');
      setSignupAttempts(0);

      dispatch(setCredentials({
        user: result.user,
        token: result.access,
        refreshToken: result.refresh
      }));

      toast.success('Account created successfully! Welcome to MediCore.');

      // Navigate to role-specific dashboard
      const newUserRole = (result?.user?.role || 'patient').toLowerCase();
      const nextPath = newUserRole === 'patient' ? '/dashboard/patient' : '/dashboard/';
      navigate(nextPath, { replace: true });

    } catch (error) {
      console.error('Registration error:', error);

      // Increment failed attempts
      const newAttempts = signupAttempts + 1;
      setSignupAttempts(newAttempts);
      localStorage.setItem('signupAttempts', newAttempts.toString());

      // Check if should lock
      if (newAttempts >= MAX_SIGNUP_ATTEMPTS) {
        const lockoutExpiry = new Date(Date.now() + LOCKOUT_DURATION);
        setIsLocked(true);
        setLockoutTime(lockoutExpiry);
        localStorage.setItem('signupLockout', lockoutExpiry.toISOString());
        toast.error(`Too many failed attempts. Account creation locked for ${LOCKOUT_DURATION / (60 * 1000)} minutes.`);
      } else {
        const errorMessage = error?.data?.error ||
                           error?.data?.email?.[0] ||
                           error?.data?.non_field_errors?.[0] ||
                           error?.message ||
                           'Registration failed. Please try again.';
        toast.error(errorMessage);
      }
    } finally {
      setRequestInProgress(false);
    }
  };

  const isSubmitDisabled = () => {
    return isLoading || requestInProgress || isLocked || passwordStrength < 5;
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength < 2) return 'bg-red-500';
    if (passwordStrength < 4) return 'bg-yellow-500';
    return 'bg-gray-500';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength < 2) return 'Weak';
    if (passwordStrength < 4) return 'Medium';
    return 'Strong';
  };

  if (isLocked && lockoutTime) {
    const timeRemaining = Math.ceil((lockoutTime - new Date()) / 1000 / 60);
    return (
      <div className="relative min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 bg-emerald-200/50 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 bg-teal-200/40 rounded-full blur-3xl" />
        <div className="relative bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl p-10 w-full max-w-md text-center border border-white/60">
          <div className="w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <LockClosedIcon className="h-10 w-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Account Creation Locked</h2>
          <p className="text-gray-600 mb-6 leading-relaxed">
            Too many failed registration attempts. Please try again in <span className="font-semibold text-red-600">{timeRemaining} minutes</span>.
          </p>
          <button
            onClick={() => navigate('/signin')}
            className="btn-emerald w-full"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen  bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center px-4 py-4">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-white/60 overflow-hidden">

        {/* Header */}
        <div className="px-6 pt-4 text-center">
          <div className="w-10 h-10 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-2.5 shadow-lg shadow-emerald-600/20">
            <UserPlusIcon className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-lg font-bold text-gray-800 mb-1">Join MediCore</h1>
          <p className="text-gray-600 text-sm">Create your account for better healthcare management</p>
        </div>

        <form onSubmit={handleSubmit} onBlur={handleBlur} className="p-8 space-y-2">
          {/* Personal Information Section */}
          <div className="bg-white rounded-2xl p-5  border border-gray-100">
            <h3 className="text-base font-semibold text-gray-700 mb-4 flex items-center gap-3">
              <UserIcon className="h-4 w-4 text-gray-600" />
              Personal Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* First Name */}
              <div className="space-y-1.5">
                <label htmlFor="first_name" className="block text-sm font-medium text-gray-700">
                  First Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    name="first_name"
                    id="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    className={getInputClasses('first_name')}
                    placeholder="Enter first name"
                    maxLength={50}
                    autoComplete="given-name"
                  />
                </div>
                {errors.first_name && touched.first_name && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.first_name}
                  </p>
                )}
              </div>

              {/* Last Name */}
              <div className="space-y-1.5">
                <label htmlFor="last_name" className="block text-sm font-medium text-gray-700">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    name="last_name"
                    id="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    className={getInputClasses('last_name')}
                    placeholder="Enter last name"
                    maxLength={50}
                    autoComplete="family-name"
                  />
                </div>
                {errors.last_name && touched.last_name && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.last_name}
                  </p>
                )}
              </div>

              {/* Phone Number */}
              <div className="space-y-1.5">
                <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <PhoneIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="tel"
                    name="phone_number"
                    id="phone_number"
                    value={formData.phone_number}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={getInputClasses('phone_number')}
                    placeholder="Enter international phone number (e.g., +1234567890)"
                    maxLength={25}
                    autoComplete="tel"
                  />
                </div>
                {errors.phone_number && touched.phone_number && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.phone_number}
                  </p>
                )}
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">
                  Gender <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-4">
                  {['Male', 'Female', 'Other'].map((gender) => (
                    <label 
                      key={gender}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="gender"
                        value={gender}
                        checked={formData.gender === gender}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500 focus:ring-2"
                      />
                      <span className="text-sm font-medium text-gray-700">{gender}</span>
                    </label>
                  ))}
                </div>
                {errors.gender && touched.gender && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2 mt-1">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.gender}
                  </p>
                )}
              </div>

              {/* Date of Birth - Full Width */}
              <div className="space-y-1.5 md:col-span-2">
                <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700">
                  Date of Birth <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <CalendarIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="date"
                    name="date_of_birth"
                    id="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`${getInputClasses('date_of_birth')} w-full`}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
                {errors.date_of_birth && touched.date_of_birth && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.date_of_birth}
                  </p>
                )}
              </div>

              {/* Address */}
              <div className="space-y-1.5 md:col-span-2">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPinIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <textarea
                    name="address"
                    id="address"
                    value={formData.address}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`${getInputClasses('address')} pl-10 min-h-[80px]`}
                    placeholder="Enter your full address"
                    rows={3}
                    maxLength={200}
                  />
                </div>
                <div className="flex justify-between items-center">
                  {errors.address && touched.address && (
                    <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                      <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                      {errors.address}
                    </p>
                  )}
                  <span className="text-xs text-gray-500 ml-auto">
                    {formData.address ? formData.address.length : 0}/200 characters
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Account Details Section */}
          <div className="bg-white rounded-2xl p-5  border border-gray-100">
            <h3 className="text-base font-semibold text-gray-700 mb-4 flex items-center gap-3">
              <EnvelopeIcon className="h-4 w-4 text-gray-600" />
              Account Details
            </h3>

            {/* Email */}
            <div className="space-y-1.5 mb-5">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <EnvelopeIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  id="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={getInputClasses('email')}
                  placeholder="Enter your email address"
                  maxLength={254}
                  autoComplete="email"
                />
              </div>
              {errors.email && touched.email && (
                <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                  <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                  {errors.email}
                </p>
              )}
            </div>

            {/* Role Selection */}
            <div className="space-y-1.5">
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                Account Type <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                <select
                  name="role"
                  id="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="appearance-none w-full px-4 py-3 pl-10 pr-10 border rounded-xl text-gray-900 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200 border-gray-300 focus:ring-gray-500 focus:border-gray-500 bg-white hover:border-gray-400"
                >
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                  <option value="employee">Employee</option>
                  <option value="secretary">Secretary</option>
                  <option value="admin">Admin</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center">
                  <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Doctor-specific fields */}
          {formData.role === 'doctor' && (
            <div className="bg-white rounded-2xl p-5  border border-gray-100">
              <h3 className="text-base font-semibold text-gray-700 mb-4 flex items-center gap-3">
                <UserIcon className="h-4 w-4 text-gray-600" />
                Professional Information
              </h3>

              {/* Specialization */}
              <div className="space-y-1.5 mb-5">
                <label htmlFor="specialization" className="block text-sm font-medium text-gray-700">
                  Specialization <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    name="specialization"
                    id="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    className={`${getInputClasses('specialization')} pl-10`}
                    placeholder="e.g., Cardiology, Neurology, Pediatrics"
                    maxLength={100}
                  />
                </div>
                {errors.specialization && touched.specialization && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.specialization}
                  </p>
                )}
              </div>

              {/* License Number */}
              <div className="space-y-2">
                <label htmlFor="license_number" className="block text-sm font-medium text-gray-700">
                  License Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <IdentificationIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    name="license_number"
                    id="license_number"
                    value={formData.license_number}
                    onChange={handleChange}
                    className={`${getInputClasses('license_number')} pl-10`}
                    placeholder="e.g., MD123456"
                    maxLength={50}
                  />
                </div>
                {errors.license_number && touched.license_number && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                    <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                    {errors.license_number}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Security Section */}
          <div className="bg-white rounded-2xl p-5  border border-gray-100">
            <h3 className="text-base font-semibold text-gray-700 mb-4 flex items-center gap-3">
              <LockClosedIcon className="h-4 w-4 text-gray-600" />
              Security Settings
            </h3>

            {/* Password */}
            <div className="space-y-1.5 mb-5">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <LockClosedIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  id="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={getInputClasses('password')}
                  placeholder="Create a strong password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {formData.password && (
                <div className="space-y-3 mt-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ease-out ${getPasswordStrengthColor()}`}
                        style={{ width: `${(passwordStrength / 5) * 100}%` }}
                      />
                    </div>
                    <span className={`text-xs font-semibold ${
                      passwordStrength < 2 ? 'text-red-600' :
                      passwordStrength < 4 ? 'text-yellow-600' : 'text-gray-600'
                    }`}>
                      {getPasswordStrengthText()}
                    </span>
                  </div>

                  {/* Password Criteria */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {[
                      { key: 'length', text: 'At least 12 characters' },
                      { key: 'uppercase', text: 'One uppercase letter' },
                      { key: 'lowercase', text: 'One lowercase letter' },
                      { key: 'number', text: 'One number' },
                      { key: 'special', text: 'One special character' }
                    ].map((criterion) => (
                      <div key={criterion.key} className="flex items-center gap-2">
                        <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                          passwordCriteria[criterion.key] ? 'bg-gray-100' : 'bg-gray-100'
                        }`}>
                          {passwordCriteria[criterion.key] ? (
                            <CheckCircleIcon className="w-2.5 h-2.5 text-gray-600" />
                          ) : (
                            <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                          )}
                        </div>
                        <span className={`text-[11px] ${
                          passwordCriteria[criterion.key] ? 'text-gray-700 font-medium' : 'text-gray-500'
                        }`}>
                          {criterion.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {errors.password && touched.password && (
                <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                  <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <LockClosedIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={getInputClasses('confirmPassword')}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  {showConfirmPassword ? (
                    <EyeSlashIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && touched.confirmPassword && (
                <p className="text-red-600 text-sm font-medium flex items-center gap-2">
                  <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0" />
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          {/* Security Notice */}
          <div className="bg-white  border border-gray-100 rounded-2xl p-3.5">
            <div className="flex items-start gap-3">
              <ShieldCheckIcon className="h-5 w-5 text-gray-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-gray-800">
                <p className="font-semibold mb-1 text-xs">Enterprise Security</p>
                <p className="leading-relaxed text-xs">Your personal data is protected with bank-level encryption and stored securely in compliance with healthcare privacy regulations.</p>
              </div>
            </div>
          </div>
          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitDisabled()}
            className="btn-emerald w-full"
          >
            {isLoading || requestInProgress ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Creating Your Account...
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <UserPlusIcon className="h-4 w-4" />
                Create Secure Account
              </div>
            )}
          </button>

          {/* Sign In Link */}
          <div className="text-center pt-3.5">
            <p className="text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => navigate('/signin')}
                className="text-green-600 hover:text-green-700 transition-colors duration-200"
              >
                Sign in here
              </button>
            </p>
          </div>
        </form>

        {/* Attempt Counter */}
        {signupAttempts > 0 && !isLocked && (
          <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />
              <p className="text-sm text-yellow-800 font-medium">
                Failed attempts: {signupAttempts}/{MAX_SIGNUP_ATTEMPTS}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SignUp;