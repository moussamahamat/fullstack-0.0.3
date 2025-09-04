import React, { useState, useRef, useCallback, useEffect } from "react";
import { useUpdateUserMutation } from "../store/slices/userApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  CheckIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CalendarIcon,
  DocumentTextIcon,
  IdentificationIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  AcademicCapIcon,
  ClipboardDocumentCheckIcon,
  BuildingOfficeIcon,
  ClockIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";

// Security constants
const EMAIL_MAX_LENGTH = 254;
const NAME_MAX_LENGTH = 100;
const SPECIALIZATION_MAX_LENGTH = 100;
const LICENSE_MAX_LENGTH = 50;

// Sanitize error message to avoid rendering unsafe strings
const sanitizeErrorMessage = (msg) => {
  if (!msg || typeof msg !== 'string') return 'An unexpected error occurred.';
  return msg
    .normalize('NFKC')
    .replace(/[<>`]/g, '')
    .slice(0, 300);
};

// Utility function to parse and sanitize backend errors consistently
const parseBackendErrors = (error) => {
  try {
    const raw = error?.data;
    if (!raw) return { general: 'An unexpected error occurred.' };
    if (typeof raw === 'string') return { general: sanitizeErrorMessage(raw) };
    const { message, errors, non_field_errors } = raw;

    if (Array.isArray(non_field_errors) && non_field_errors.length) {
      return { general: sanitizeErrorMessage(non_field_errors[0]) };
    }
    if (errors && typeof errors === 'object') {
      const safe = {};
      for (const [k, v] of Object.entries(errors)) {
        if (Array.isArray(v)) safe[k] = sanitizeErrorMessage(v[0]);
        else safe[k] = sanitizeErrorMessage(String(v));
      }
      if (message && !safe.general) safe.general = sanitizeErrorMessage(message);
      return safe;
    }
    return { general: sanitizeErrorMessage(message || 'Failed to update nurse.') };
  } catch (e) {
    return { general: 'Failed to update nurse.' };
  }
};

const NurseUpdate = ({ isOpen, onClose, nurse }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, onClose);

  // Basic sanitization helpers
  const sanitizeText = useCallback((value, max = 500) => {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFKC')
      .replace(/[<>"'`\\\x00-\x1F\x7F]/g, '')
      .slice(0, max);
  }, []);

  const sanitizeInlineText = useCallback((value, max = 500) => {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFKC')
      .replace(/[<>"'`\\\x00-\x1F\x7F]/g, '')
      .slice(0, max);
  }, []);

  const sanitizeMultilineText = useCallback((value, max = 2000) => {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFKC')
      .replace(/[<>"'`\\]/g, '')
      .slice(0, max);
  }, []);

  const sanitizeInteger = useCallback((value, { min = 0, max = 80 } = {}) => {
    const n = parseInt(String(value).replace(/[^0-9]/g, ''), 10);
    if (isNaN(n)) return '';
    return Math.min(Math.max(n, min), max);
  }, []);

  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const { data: departmentsResponse = {}, isLoading: departmentsLoading, error: departmentError } = useGetDepartmentsQuery();

  // Safely extract departments array with multiple fallbacks
  const departments = React.useMemo(() => {
    if (Array.isArray(departmentsResponse)) {
      return departmentsResponse;
    }
    if (departmentsResponse?.results && Array.isArray(departmentsResponse.results)) {
      return departmentsResponse.results;
    }
    if (departmentsResponse?.data && Array.isArray(departmentsResponse.data)) {
      return departmentsResponse.data;
    }
    return [];
  }, [departmentsResponse]);

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    date_of_birth: "",
    gender: "",
    nursing_license_number: "",
    certification_level: "",
    specialization: "",
    department: "",
    shift_preference: "",
    years_of_experience: "",
    certification_expiry_date: "",
    qualifications: "",
    is_active: true,
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [backendErrors, setBackendErrors] = useState({});
  const [success, setSuccess] = useState(false);

  // Load nurse data when available
  useEffect(() => {
    if (nurse && isOpen) {
      console.log("Nurse data received:", nurse);

      // Normalize date_of_birth to YYYY-MM-DD format
      const rawDob = nurse.date_of_birth || '';
      let dob = '';
      if (rawDob) {
        try {
          const d = new Date(rawDob);
          if (!isNaN(d.getTime())) {
            dob = d.toISOString().slice(0, 10);
          }
        } catch {}
      }

      // Normalize certification_expiry_date
      const rawExpiryDate = nurse.certification_expiry_date || '';
      let expiryDate = '';
      if (rawExpiryDate) {
        try {
          const d = new Date(rawExpiryDate);
          if (!isNaN(d.getTime())) {
            expiryDate = d.toISOString().slice(0, 10);
          }
        } catch {}
      }

      // Normalize gender to match radio values
      const rawGender = (nurse.gender || '').toString().trim().toLowerCase();
      const cleanedGender = rawGender.replace(/[^a-z]/g, '');
      const genderMap = {
        male: 'Male', m: 'Male',
        female: 'Female', f: 'Female',
        other: 'Other', o: 'Other',
        nonbinary: 'Other'
      };
      const normalizedGender = genderMap[cleanedGender] || (rawGender ? rawGender.charAt(0).toUpperCase() + rawGender.slice(1) : '');

      const newFormData = {
        first_name: nurse.first_name || "",
        last_name: nurse.last_name || "",
        email: nurse.email || "",
        phone_number: nurse.phone_number || "",
        date_of_birth: dob,
        gender: normalizedGender,
        nursing_license_number: nurse.nursing_license_number || "",
        certification_level: nurse.certification_level || "",
        specialization: nurse.specialization || "",
        department: nurse.department?.id || nurse.department || "",
        shift_preference: nurse.shift_preference || "",
        years_of_experience: nurse.years_of_experience || "",
        certification_expiry_date: expiryDate,
        qualifications: nurse.qualifications || "",
        is_active: nurse.is_active !== undefined ? nurse.is_active : true,
      };

      console.log("Setting nurse form data:", newFormData);
      setFormData(newFormData);
      setErrors({});
      setBackendErrors({});
      setTouched({});
      setSuccess(false);
    }
  }, [nurse, isOpen]);

  // Scroll to first error when backend errors are received
  useEffect(() => {
    if (Object.keys(backendErrors).length > 0) {
      const firstErrorField = Object.keys(backendErrors)[0];
      if (firstErrorField && firstErrorField !== "general") {
        document.getElementsByName(firstErrorField)[0]?.focus();
      }
    }
  }, [backendErrors]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.first_name.trim()) {
      newErrors.first_name = "First name is required";
    } else if (formData.first_name.trim().length < 2) {
      newErrors.first_name = "First name must be at least 2 characters";
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = "Last name is required";
    } else if (formData.last_name.trim().length < 2) {
      newErrors.last_name = "Last name must be at least 2 characters";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    } else if (formData.email.length > EMAIL_MAX_LENGTH) {
      newErrors.email = `Email must be at most ${EMAIL_MAX_LENGTH} characters`;
    }

    // Phone validation (optional)
    if (formData.phone_number.trim()) {
      const phone = formData.phone_number.replace(/\s+/g, '');
      if (!/^\+[1-9]\d{1,14}$/.test(phone)) {
        newErrors.phone_number = "Please enter a valid international number in E.164 format (e.g., +14155552671)";
      }
    }

    if (formData.date_of_birth) {
      const birthDate = new Date(formData.date_of_birth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 18 || age > 120) {
        newErrors.date_of_birth = "Please enter a valid date of birth (must be at least 18 years old)";
      }
    }

    // Years of experience validation
    if (formData.years_of_experience !== '' && String(formData.years_of_experience).trim() !== '') {
      const val = Number(formData.years_of_experience);
      if (!Number.isInteger(val) || val < 0 || val > 80) {
        newErrors.years_of_experience = "Years of experience must be an integer between 0 and 80";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Combine client-side and backend errors for display
  const getInputClasses = (fieldName) => {
    const hasError = (errors[fieldName] && touched[fieldName]) || backendErrors[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'}
    `.trim();
  };

  const getErrorMessage = (fieldName) => {
    if (errors[fieldName] && touched[fieldName]) {
      return errors[fieldName];
    }
    return backendErrors[fieldName];
  };

  // Event handlers
  const handleInputChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => {
      if (type === 'checkbox') {
        return { ...prev, [name]: checked };
      }
      if (name === 'years_of_experience') {
        return { ...prev, [name]: sanitizeInteger(value, { min: 0, max: 80 }) };
      }
      if (name === 'qualifications') {
        return { ...prev, [name]: sanitizeMultilineText(value, 2000) };
      }
      if (name === 'first_name' || name === 'last_name' || name === 'specialization' || name === 'nursing_license_number') {
        return { ...prev, [name]: sanitizeInlineText(value, 100) };
      }
      return { ...prev, [name]: value };
    });

    if (errors[name] || backendErrors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
      setBackendErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors, backendErrors, sanitizeInteger, sanitizeInlineText, sanitizeMultilineText]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      first_name: true,
      last_name: true,
      email: true,
      phone_number: true,
      date_of_birth: true,
      gender: true,
      nursing_license_number: true,
      certification_level: true,
      specialization: true,
      department: true,
      shift_preference: true,
      years_of_experience: true,
      certification_expiry_date: true,
      qualifications: true,
      is_active: true,
    });

    if (!validateForm()) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        document.getElementsByName(firstErrorField)[0]?.focus();
      }
      return;
    }

    setBackendErrors({});

    const loadingToastId = showLoading("Updating nurse...");
    try {
      const payload = {
        id: nurse.id,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone_number: formData.phone_number.replace(/\s+/g, '').trim() || null,
        date_of_birth: formData.date_of_birth || null,
        gender: formData.gender || null,
        nursing_license_number: formData.nursing_license_number.trim() || null,
        certification_level: formData.certification_level || null,
        specialization: formData.specialization.trim() || null,
        department: formData.department || null,
        shift_preference: formData.shift_preference || null,
        years_of_experience: formData.years_of_experience === '' ? null : Number(formData.years_of_experience),
        certification_expiry_date: formData.certification_expiry_date || null,
        qualifications: sanitizeMultilineText(formData.qualifications, 2000).trim() || null,
        is_active: formData.is_active,
        role: "nurse", // Ensure role is always nurse
      };

      // Remove empty fields to avoid overwriting with null
      Object.keys(payload).forEach(key => {
        if (payload[key] === "" || payload[key] === null) {
          delete payload[key];
        }
      });

      await updateUser(payload).unwrap();
      toast.dismiss(loadingToastId);
      setSuccess(true);
      showSuccess("Nurse updated successfully!");
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);

      const parsedErrors = parseBackendErrors(error);
      setBackendErrors(parsedErrors);
      if (parsedErrors) {
        const { general, ...fieldErrors } = parsedErrors;
        if (general) {
          showError(general);
        } else {
          showError("Please correct the errors in the form.");
        }
        if (Object.keys(fieldErrors).length) {
          setErrors((prev) => ({ ...prev, ...fieldErrors }));
          setTouched((prev) => ({
            ...prev,
            ...Object.keys(fieldErrors).reduce((acc, k) => ({ ...acc, [k]: true }), {}),
          }));
        }
      } else {
        showError("Failed to update nurse.");
      }
    }
  };

  if (!isOpen || !nurse) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onKeyDown={handleKeyDown}
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-6 py-6 border-b border-emerald-200 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
                <UserIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 id="modal-title" className="text-2xl font-bold text-gray-900">Update Nurse</h3>
                <p className="text-emerald-600 font-medium">Modify nursing professional information</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-3 text-gray-500 hover:text-gray-700 hover:bg-white/80 rounded-xl transition-all duration-200 shadow-sm"
              disabled={isUpdating}
              aria-label="Close modal"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mx-6 mt-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                <CheckIcon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-green-900 font-semibold">Success!</p>
                <p className="text-green-700 text-sm">Nurse updated successfully!</p>
              </div>
            </div>
          </div>
        )}

        {/* General Error */}
        {backendErrors.general && (
          <div
            className="mx-6 mt-4 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-xl p-5 shadow-sm"
            role="alert"
            aria-live="assertive"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <ExclamationTriangleIcon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-red-900 font-semibold">Error</p>
                <p className="text-red-700 text-sm">{backendErrors.general}</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {departmentError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
                  <p className="text-sm text-red-800">Failed to load departments. Please try again.</p>
                </div>
              </div>
            )}

            {/* Personal Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Personal Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="first_name" className="block text-sm font-medium text-gray-700">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="first_name"
                      type="text"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter first name"
                      className={`${getInputClasses('first_name')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="given-name"
                      maxLength={NAME_MAX_LENGTH}
                      aria-invalid={!!getErrorMessage('first_name')}
                      aria-describedby={getErrorMessage('first_name') ? "first_name-error" : undefined}
                    />
                    <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('first_name') && (
                    <p id="first_name-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('first_name')}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="last_name" className="block text-sm font-medium text-gray-700">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="last_name"
                      type="text"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter last name"
                      className={`${getInputClasses('last_name')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="family-name"
                      maxLength={NAME_MAX_LENGTH}
                      aria-invalid={!!getErrorMessage('last_name')}
                      aria-describedby={getErrorMessage('last_name') ? "last_name-error" : undefined}
                    />
                    <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('last_name') && (
                    <p id="last_name-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('last_name')}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter email address"
                      className={`${getInputClasses('email')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="email"
                      maxLength={EMAIL_MAX_LENGTH}
                      aria-invalid={!!getErrorMessage('email')}
                      aria-describedby={getErrorMessage('email') ? "email-error" : undefined}
                    />
                    <EnvelopeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('email') && (
                    <p id="email-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('email')}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700">
                    Phone Number
                  </label>
                  <div className="relative">
                    <input
                      id="phone_number"
                      type="tel"
                      name="phone_number"
                      value={formData.phone_number}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., +14155552671"
                      className={`${getInputClasses('phone_number')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="tel"
                      aria-invalid={!!getErrorMessage('phone_number')}
                      aria-describedby={getErrorMessage('phone_number') ? "phone_number-error" : undefined}
                    />
                    <PhoneIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('phone_number') && (
                    <p id="phone_number-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('phone_number')}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700">
                    Date of Birth
                  </label>
                  <div className="relative">
                    <input
                      id="date_of_birth"
                      type="date"
                      name="date_of_birth"
                      value={formData.date_of_birth}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('date_of_birth')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="bday"
                      aria-invalid={!!getErrorMessage('date_of_birth')}
                      aria-describedby={getErrorMessage('date_of_birth') ? "date_of_birth-error" : undefined}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('date_of_birth') && (
                    <p id="date_of_birth-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('date_of_birth')}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Gender
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['Male','Female','Other'].map((g) => (
                      <label key={g} className={`flex items-center justify-between px-3 py-3 rounded-lg border cursor-pointer transition ${formData.gender === g ? 'border-emerald-500 bg-emerald-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                        <span className="text-sm text-gray-900 flex items-center gap-2">
                          <IdentificationIcon className="h-4 w-4 text-emerald-600" />
                          {g}
                        </span>
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={formData.gender === g}
                          onChange={handleInputChange}
                          onBlur={handleInputBlur}
                          className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                          disabled={isUpdating}
                          autoComplete="sex"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Professional Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <AcademicCapIcon className="h-4 w-4" />
                Professional Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="nursing_license_number" className="block text-sm font-medium text-gray-700">
                    Nursing License Number
                  </label>
                  <div className="relative">
                    <input
                      id="nursing_license_number"
                      type="text"
                      name="nursing_license_number"
                      value={formData.nursing_license_number}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., RN123456789"
                      className={`${getInputClasses('nursing_license_number')} pl-10`}
                      disabled={isUpdating}
                      maxLength={LICENSE_MAX_LENGTH}
                    />
                    <ClipboardDocumentCheckIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="certification_level" className="block text-sm font-medium text-gray-700">
                    Certification Level
                  </label>
                  <select
                    id="certification_level"
                    name="certification_level"
                    value={formData.certification_level}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('certification_level')}
                    disabled={isUpdating}
                  >
                    <option value="">Select Certification</option>
                    <option value="RN">Registered Nurse (RN)</option>
                    <option value="LPN">Licensed Practical Nurse (LPN)</option>
                    <option value="CNA">Certified Nursing Assistant (CNA)</option>
                    <option value="NP">Nurse Practitioner (NP)</option>
                    <option value="CNS">Clinical Nurse Specialist (CNS)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="specialization" className="block text-sm font-medium text-gray-700">
                    Specialization
                  </label>
                  <div className="relative">
                    <input
                      id="specialization"
                      type="text"
                      name="specialization"
                      value={formData.specialization}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., Pediatric, ICU, Emergency"
                      className={`${getInputClasses('specialization')} pl-10`}
                      disabled={isUpdating}
                      maxLength={SPECIALIZATION_MAX_LENGTH}
                    />
                    <AcademicCapIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="department" className="block text-sm font-medium text-gray-700">
                    Department
                  </label>
                  <div className="relative">
                    <select
                      id="department"
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('department')} pl-10`}
                      disabled={isUpdating || departmentsLoading}
                    >
                      <option value="">Select Department</option>
                      {departmentsLoading ? (
                        <option disabled>Loading departments...</option>
                      ) : (
                        Array.isArray(departments) && departments.length > 0 ? (
                          departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))
                        ) : (
                          <option disabled>No departments available</option>
                        )
                      )}
                    </select>
                    <BuildingOfficeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="shift_preference" className="block text-sm font-medium text-gray-700">
                    Shift Preference
                  </label>
                  <div className="relative">
                    <select
                      id="shift_preference"
                      name="shift_preference"
                      value={formData.shift_preference}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('shift_preference')} pl-10`}
                      disabled={isUpdating}
                    >
                      <option value="">Select Shift</option>
                      <option value="day">Day Shift</option>
                      <option value="night">Night Shift</option>
                      <option value="weekend">Weekend Shift</option>
                      <option value="rotating">Rotating Shift</option>
                    </select>
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="years_of_experience" className="block text-sm font-medium text-gray-700">
                    Years of Experience
                  </label>
                  <div className="relative">
                    <input
                      id="years_of_experience"
                      type="number"
                      name="years_of_experience"
                      value={formData.years_of_experience}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      min="0"
                      max="80"
                      placeholder="e.g., 5"
                      className={`${getInputClasses('years_of_experience')} pl-10`}
                      disabled={isUpdating}
                    />
                    <AcademicCapIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('years_of_experience') && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('years_of_experience')}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="certification_expiry_date" className="block text-sm font-medium text-gray-700">
                    Certification Expiry Date
                  </label>
                  <div className="relative">
                    <input
                      id="certification_expiry_date"
                      type="date"
                      name="certification_expiry_date"
                      value={formData.certification_expiry_date}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('certification_expiry_date')} pl-10`}
                      disabled={isUpdating}
                    />
                    <CalendarDaysIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={handleInputChange}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                      disabled={isUpdating}
                    />
                    <span className="ml-2 text-sm text-gray-700">Active Status</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Additional Qualifications */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Additional Qualifications
              </h4>
              <div className="space-y-2">
                <label htmlFor="qualifications" className="block text-sm font-medium text-gray-700">
                  Qualifications (optional)
                </label>
                <div className="relative">
                  <textarea
                    id="qualifications"
                    name="qualifications"
                    value={formData.qualifications}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    rows={4}
                    placeholder="Enter any additional qualifications, certifications, or notes..."
                    className={`${getInputClasses('qualifications')} pl-10 pt-3 resize-none`}
                    disabled={isUpdating}
                    maxLength={2000}
                  />
                  <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                </div>
                <div className="flex justify-between items-center">
                  {getErrorMessage('qualifications') && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('qualifications')}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 ml-auto">{formData.qualifications.length}/2000 characters</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Smart Nurse Update</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Secure data processing ✓ Comprehensive nurse profiles
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <CheckIcon className="h-4 w-4" />
                  Update Nurse
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NurseUpdate;