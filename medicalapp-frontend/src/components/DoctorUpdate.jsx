
import React, { useState, useRef, useCallback, useEffect } from "react";
import { useUpdateDoctorMutation, useGetDoctorByIdQuery } from "../store/slices/doctorApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  PlusCircleIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  LockClosedIcon,
  CalendarIcon,
  DocumentTextIcon,
  IdentificationIcon,
  UserGroupIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  AcademicCapIcon,
  ClipboardDocumentCheckIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/outline";

// Security constants
const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;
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
    // DRF commonly returns non_field_errors as a list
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
    return { general: sanitizeErrorMessage(message || 'Failed to update doctor.') };
  } catch (e) {
    return { general: 'Failed to update doctor.' };
  }
};

const DoctorUpdate = ({ closeModal, doctorId }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Basic sanitization helpers
  const sanitizeText = useCallback((value, max = 500) => {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFKC')
      .replace(/[<>"'`\\\x00-\x1F\x7F]/g, '')
      .slice(0, max);
  }, []);

  // Inline sanitizer that preserves leading/trailing spaces while typing
  const sanitizeInlineText = useCallback((value, max = 500) => {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFKC')
      .replace(/[<>"'`\\\x00-\x1F\x7F]/g, '')
      .slice(0, max);
  }, []);

  // Preserve spaces and newlines for multiline fields like qualifications
  const sanitizeMultilineText = useCallback((value, max = 2000) => {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFKC')
      // keep spaces/newlines; strip only dangerous symbols
      .replace(/[<>"'`\\]/g, '')
      .slice(0, max);
  }, []);

  const sanitizeInteger = useCallback((value, { min = 0, max = 80 } = {}) => {
    const n = parseInt(String(value).replace(/[^0-9]/g, ''), 10);
    if (isNaN(n)) return '';
    return Math.min(Math.max(n, min), max);
  }, []);

  // Form state
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    address: "",
    password: "",
    confirm_password: "",
    role: "doctor",
    gender: "",
    date_of_birth: "",
    specialization: "",
    license_number: "",
    department: "",
    years_of_experience: '',
    qualifications: "",
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [backendErrors, setBackendErrors] = useState({});

  const { data: doctor, isLoading: isLoadingDoctor } = useGetDoctorByIdQuery(doctorId, {
    skip: !doctorId // Skip the query if doctorId is undefined or falsy
  });
  const [updateDoctor, { isLoading: isUpdating }] = useUpdateDoctorMutation();
  const { data: departments, isLoading: isLoadingDepartments, error: departmentError } = useGetDepartmentsQuery();

  // Load doctor data when available
  useEffect(() => {
    if (doctor && !isLoadingDoctor) {
      console.log("Doctor data received:", doctor);
      
      // Handle different possible API response structures
      const userData = doctor.user || doctor;
      // Normalize date_of_birth to YYYY-MM-DD (HTML date input format)
      const rawDob = doctor.date_of_birth || userData.date_of_birth || '';
      let dob = '';
      if (rawDob) {
        try {
          const d = new Date(rawDob);
          if (!isNaN(d.getTime())) {
            dob = d.toISOString().slice(0, 10);
          }
        } catch {}
      }

      // Normalize gender to match radio values exactly: 'Male' | 'Female' | 'Other'
      const rawGender = (doctor.gender || userData.gender || '').toString().trim().toLowerCase();
      const cleanedGender = rawGender.replace(/[^a-z]/g, ''); // remove non-letters like spaces, hyphens, underscores
      const genderMap = {
        male: 'Male', m: 'Male',
        female: 'Female', f: 'Female',
        other: 'Other', o: 'Other',
        nonbinary: 'Other'
      };
      const normalizedGender = genderMap[cleanedGender] || (rawGender ? rawGender.charAt(0).toUpperCase() + rawGender.slice(1) : '');

      const newFormData = {
        first_name: doctor.first_name || userData.first_name || "",
        last_name: doctor.last_name || userData.last_name || "",
        email: doctor.email || userData.email || "",
        phone_number: doctor.phone_number || userData.phone_number || "",
        address: doctor.address || userData.address || "",
        password: "",
        confirm_password: "",
        role: doctor.role || userData.role || "doctor",
        gender: normalizedGender,
        date_of_birth: dob,
        specialization: doctor.specialization || "",
        license_number: doctor.license_number || "",
        department: doctor.department?.id || doctor.department || "",
        years_of_experience: doctor.years_of_experience || '',
        qualifications: doctor.qualifications || "",
      };
      
      console.log("Setting form data:", newFormData);
      setFormData(newFormData);
    }
  }, [doctor, isLoadingDoctor]);

  // Scroll to first error when backend errors are received
  useEffect(() => {
    if (Object.keys(backendErrors).length > 0) {
      const firstErrorField = Object.keys(backendErrors)[0];
      if (firstErrorField && firstErrorField !== "general") {
        document.getElementsByName(firstErrorField)[0]?.focus();
      }
    }
  }, [backendErrors]);

  // Validation function (client-side)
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

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (formData.address.trim().length < 10) {
      newErrors.address = "Please enter a complete address";
    }

    const phone = formData.phone_number.replace(/\s+/g, '');
    if (!phone) {
      newErrors.phone_number = "Phone number is required";
    } else if (!/^\+[1-9]\d{1,14}$/.test(phone)) {
      newErrors.phone_number = "Please enter a valid international number in E.164 format (e.g., +14155552671)";
    }

    // Password validation (only if password is provided)
    if (formData.password.trim()) {
      if (formData.password.length < PASSWORD_MIN_LENGTH || formData.password.length > PASSWORD_MAX_LENGTH) {
        newErrors.password = `Password must be between ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} characters`;
      } else if (!/[A-Z]/.test(formData.password)) {
        newErrors.password = "Password must include at least one uppercase letter";
      } else if (!/[a-z]/.test(formData.password)) {
        newErrors.password = "Password must include at least one lowercase letter";
      } else if (!/[0-9]/.test(formData.password)) {
        newErrors.password = "Password must include at least one number";
      } else if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(formData.password)) {
        newErrors.password = "Password must include at least one special character";
      }

      // Confirm password validation
      if (formData.password !== formData.confirm_password) {
        newErrors.confirm_password = "Passwords do not match";
      }
    }

    if (!formData.role) {
      newErrors.role = "Role is required";
    }

    if (!formData.gender) {
      newErrors.gender = "Gender is required";
    }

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

    if (!formData.specialization.trim()) {
      newErrors.specialization = "Specialization is required";
    }

    if (!formData.license_number.trim()) {
      newErrors.license_number = "License number is required";
    }

    if (!formData.department) {
      newErrors.department = "Department is required";
    }

    // Years of experience (optional but must be a valid integer if provided)
    if (formData.years_of_experience !== '' && String(formData.years_of_experience).trim() !== '') {
      const val = Number(formData.years_of_experience);
      if (!Number.isInteger(val) || val < 0 || val > 80) {
        newErrors.years_of_experience = "Years of experience must be an integer between 0 and 80";
      }
    }

    // Qualifications (optional, sanitized, length limit)
    if (formData.qualifications && sanitizeMultilineText(formData.qualifications, 2000) !== formData.qualifications) {
      // If sanitation would change input, flag it to the user
      newErrors.qualifications = "Qualifications contain invalid characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, sanitizeMultilineText]);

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
    const { name, value } = e.target;
    setFormData((prev) => {
      if (name === 'years_of_experience') {
        return { ...prev, [name]: sanitizeInteger(value, { min: 0, max: 80 }) };
      }
      if (name === 'qualifications') {
        return { ...prev, [name]: sanitizeMultilineText(value, 2000) };
      }
      if (name === 'first_name' || name === 'last_name' || name === 'specialization' || name === 'license_number') {
        return { ...prev, [name]: sanitizeInlineText(value, 100) };
      }
      if (name === 'address') {
        return { ...prev, [name]: sanitizeMultilineText(value, 500) };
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
  }, [errors, backendErrors, sanitizeInteger, sanitizeText, sanitizeInlineText, sanitizeMultilineText]);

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
        closeModal();
      }
    },
    [closeModal]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      first_name: true,
      last_name: true,
      email: true,
      phone_number: true,
      address: true,
      role: true,
      gender: true,
      date_of_birth: true,
      specialization: true,
      license_number: true,
      department: true,
      years_of_experience: true,
      qualifications: true,
    });

    if (!validateForm()) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        document.getElementsByName(firstErrorField)[0]?.focus();
      }
      return;
    }

    setBackendErrors({});

    const loadingToastId = showLoading("Updating doctor...");
    try {
      const { confirm_password, ...submitData } = formData;
      
      // Remove password if empty
      if (!submitData.password.trim()) {
        delete submitData.password;
      }
      
      const payload = {
        ...submitData,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone_number: formData.phone_number.replace(/\s+/g, '').trim(),
        address: formData.address.trim(),
        specialization: formData.specialization.trim(),
        license_number: formData.license_number.trim(),
        department: formData.department || null,
        years_of_experience: formData.years_of_experience === '' ? 0 : Number(formData.years_of_experience),
        qualifications: sanitizeMultilineText(formData.qualifications, 2000).trim() || null,
      };
      
      if (payload.password) {
        payload.password = formData.password.trim();
        payload.confirm_password = formData.confirm_password.trim();
      }
      
      await updateDoctor({ id: doctorId, ...payload }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Doctor updated successfully!");
      closeModal();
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
        showError("Failed to update doctor.");
      }
    }
  };

  const roleOptions = [
    { value: "admin", label: "Admin" },
    { value: "doctor", label: "Doctor" },
    { value: "patient", label: "Patient" },
    { value: "employee", label: "Employee" },
  ];

  // Early return if no doctorId is provided
  if (!doctorId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="text-red-600">Error: No doctor ID provided</div>
            <button onClick={closeModal} className="ml-4 px-4 py-2 bg-gray-200 rounded">Close</button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoadingDoctor) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-gray-900">Loading doctor data...</span>
          </div>
        </div>
      </div>
    );
  }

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
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <AcademicCapIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Doctor
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
              disabled={isUpdating}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {backendErrors.general && (
              <div
                className="bg-red-50 border border-red-200 rounded-xl p-4"
                role="alert"
                aria-live="assertive"
              >
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
                  <p className="text-sm text-red-800">{backendErrors.general}</p>
                </div>
              </div>
            )}

            {isLoadingDepartments && (
              <div className="text-sm text-gray-600">Loading departments...</div>
            )}
            {departmentError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
                  <p className="text-sm text-red-800">Failed to load departments. Please try again.</p>
                </div>
              </div>
            )}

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
                      inputMode="text"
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
                      inputMode="text"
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
                <div className="lg:col-span-2">
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_auto] gap-4">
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
                          inputMode="email"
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
                        Phone Number <span className="text-red-500">*</span>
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
                          inputMode="tel"
                          pattern="^\+[1-9]\d{1,14}$"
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

                    <div className="space-y-2 lg:max-w-[200px]">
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
                          placeholder="e.g. 10"
                          min={0}
                          max={80}
                          inputMode="numeric"
                          className={`${getInputClasses('years_of_experience')} pl-10`}
                          disabled={isUpdating}
                          autoComplete="off"
                          aria-invalid={!!getErrorMessage('years_of_experience')}
                          aria-describedby={getErrorMessage('years_of_experience') ? 'years_of_experience-error' : undefined}
                        />
                        <AcademicCapIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      </div>
                      {getErrorMessage('years_of_experience') && (
                        <p id="years_of_experience-error" className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {getErrorMessage('years_of_experience')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <IdentificationIcon className="h-4 w-4" />
                Demographic Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700">
                    Date of Birth <span className="text-red-500">*</span>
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
                    Gender <span className="text-red-500">*</span>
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
                          aria-invalid={!!getErrorMessage('gender')}
                          aria-describedby={getErrorMessage('gender') ? 'gender-error' : undefined}
                        />
                      </label>
                    ))}
                  </div>
                  {getErrorMessage('gender') && (
                    <p id="gender-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('gender')}
                    </p>
                  )}
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {roleOptions.map((option) => (
                      <div key={option.value} className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          id={`role-${option.value}`}
                          name="role"
                          value={option.value}
                          checked={formData.role === option.value}
                          onChange={handleInputChange}
                          onBlur={handleInputBlur}
                          className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                          disabled={isUpdating}
                          autoComplete="off"
                          aria-invalid={!!getErrorMessage('role')}
                          aria-describedby={getErrorMessage('role') ? "role-error" : undefined}
                        />
                        <label
                          htmlFor={`role-${option.value}`}
                          className="ml-2 text-sm text-gray-900 flex items-center gap-2"
                        >
                          <UserGroupIcon className="h-4 w-4 text-emerald-600" />
                          {option.label}
                        </label>
                      </div>
                    ))}
                  </div>
                  {getErrorMessage('role') && (
                    <p id="role-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('role')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <AcademicCapIcon className="h-4 w-4" />
                Professional Information
              </h4>
              <div className="space-y-4">
                {/* Specialization and License Number - More space */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="specialization" className="block text-sm font-medium text-gray-700">
                      Specialization <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="specialization"
                        type="text"
                        name="specialization"
                        value={formData.specialization}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="e.g. Cardiology, Neurology, Pediatrics"
                        className={`${getInputClasses('specialization')} pl-10`}
                        disabled={isUpdating}
                        inputMode="text"
                        autoComplete="off"
                        maxLength={SPECIALIZATION_MAX_LENGTH}
                        aria-invalid={!!getErrorMessage('specialization')}
                        aria-describedby={getErrorMessage('specialization') ? "specialization-error" : undefined}
                      />
                      <AcademicCapIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    </div>
                    {getErrorMessage('specialization') && (
                      <p id="specialization-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {getErrorMessage('specialization')}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="license_number" className="block text-sm font-medium text-gray-700">
                      License Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="license_number"
                        type="text"
                        name="license_number"
                        value={formData.license_number}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="e.g. D123456789, MD-2024-001"
                        className={`${getInputClasses('license_number')} pl-10`}
                        disabled={isUpdating}
                        inputMode="text"
                        autoComplete="off"
                        maxLength={LICENSE_MAX_LENGTH}
                        aria-invalid={!!getErrorMessage('license_number')}
                        aria-describedby={getErrorMessage('license_number') ? "license_number-error" : undefined}
                      />
                      <ClipboardDocumentCheckIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    </div>
                    {getErrorMessage('license_number') && (
                      <p id="license_number-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {getErrorMessage('license_number')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Department - Full width */}
                <div className="space-y-2">
                  <label htmlFor="department" className="block text-sm font-medium text-gray-700">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="department"
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('department')} pl-10`}
                      disabled={isUpdating || isLoadingDepartments}
                      aria-invalid={!!getErrorMessage('department')}
                      aria-describedby={getErrorMessage('department') ? "department-error" : undefined}
                    >
                      <option value="">Select department</option>
                      {(departments?.results || departments || []).map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                    <BuildingOfficeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('department') && (
                    <p id="department-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('department')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <LockClosedIcon className="h-4 w-4" />
                Security Information (Optional)
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                    New Password (leave blank to keep current)
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder={`Enter strong password (${PASSWORD_MIN_LENGTH}+ chars)`}
                      className={`${getInputClasses('password')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="new-password"
                      minLength={PASSWORD_MIN_LENGTH}
                      maxLength={PASSWORD_MAX_LENGTH}
                      pattern={"^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*()_+\-=[\\]{};':\"\\|,.<>/?]).{" + PASSWORD_MIN_LENGTH + "," + PASSWORD_MAX_LENGTH + "}$"}
                      title={`Password must be ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} chars and include upper, lower, number, and special character.`}
                      aria-invalid={!!getErrorMessage('password')}
                      aria-describedby={getErrorMessage('password') ? "password-error" : undefined}
                    />
                    <LockClosedIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('password') && (
                    <p id="password-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('password')}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="confirm_password" className="block text-sm font-medium text-gray-700">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="confirm_password"
                      type="password"
                      name="confirm_password"
                      value={formData.confirm_password}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Confirm your password"
                      className={`${getInputClasses('confirm_password')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="new-password"
                      maxLength={PASSWORD_MAX_LENGTH}
                      aria-invalid={!!getErrorMessage('confirm_password')}
                      aria-describedby={getErrorMessage('confirm_password') ? "confirm_password-error" : undefined}
                    />
                    <LockClosedIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {getErrorMessage('confirm_password') && (
                    <p id="confirm_password-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('confirm_password')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <MapPinIcon className="h-4 w-4" />
                Address
              </h4>
              <div className="space-y-2">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    rows={3}
                    placeholder="Enter full address"
                    className={`${getInputClasses('address')} pl-10 pt-3 resize-none`}
                    disabled={isUpdating}
                    maxLength={500}
                    autoComplete="street-address"
                    aria-invalid={!!getErrorMessage('address')}
                    aria-describedby={getErrorMessage('address') ? "address-error" : undefined}
                  />
                  <MapPinIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                </div>
                <div className="flex justify-between items-center">
                  {getErrorMessage('address') && (
                    <p id="address-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {getErrorMessage('address')}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 ml-auto">{formData.address.length}/500 characters</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Qualifications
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
                    placeholder="e.g. MBBS, MD (Cardiology), FRCP; Harvard Medical School; Board Certified"
                    className={`${getInputClasses('qualifications')} pl-10 pt-3 resize-none`}
                    disabled={isUpdating}
                    maxLength={2000}
                    autoComplete="off"
                    aria-invalid={!!getErrorMessage('qualifications')}
                    aria-describedby={getErrorMessage('qualifications') ? 'qualifications-error' : undefined}
                  />
                  <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                </div>
                <div className="flex justify-between items-center">
                  {getErrorMessage('qualifications') && (
                    <p id="qualifications-error" className="flex items-center gap-2 text-sm text-red-600">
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Smart Doctor Update</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Secure data processing ✓ Comprehensive doctor profiles
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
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
                  <PlusCircleIcon className="h-4 w-4" />
                  Update Doctor
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorUpdate;
