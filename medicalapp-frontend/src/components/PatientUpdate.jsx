
import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { useUpdatePatientMutation, useGetPatientByIdQuery } from "../store/slices/patientApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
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
  MagnifyingGlassIcon,
  ChevronUpIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";

const PatientUpdate = ({ closeModal, patientId }) => {
  const modalRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const doctorDropdownRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Get current user role
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  const isDoctor = userRole === 'doctor' || userRole === 'admin';
  const isPatient = userRole === 'patient';

  // Form state with all patient fields
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    address: "",
    password: "",
    confirm_password: "",
    role: "patient",
    gender: "",
    date_of_birth: "",
    social_security_number: "",
    emergency_contact: "",
    primary_care_physician: "",
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Doctor search state
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);

  const { data: patient, isLoading: isLoadingPatient } = useGetPatientByIdQuery(patientId, {
    skip: !patientId // Skip the query if patientId is undefined or falsy
  });
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();
  const { data: doctors = [], isLoading: isLoadingDoctors } = useGetDoctorsQuery();

  // Security constants
  const PASSWORD_MIN_LENGTH = 12;

  // Filtered doctors for search
  const filteredDoctors = useMemo(() => {
    // Handle paginated response - access results array
    const doctorsList = doctors?.results || doctors || [];
    if (!Array.isArray(doctorsList) || !doctorSearchTerm) return [];
    const term = doctorSearchTerm.toLowerCase();
    return doctorsList
      .filter((doctor) => {
        if (!doctor) return false;
        const fullName = `${doctor.first_name || ""} ${doctor.last_name || ""}`.toLowerCase();
        const email = (doctor.email || "").toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const aName = `${a.first_name || ""} ${a.last_name || ""}`;
        const bName = `${b.first_name || ""} ${b.last_name || ""}`;
        const aNameStarts = aName.toLowerCase().startsWith(term);
        const bNameStarts = bName.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return aName.localeCompare(bName);
      })
      .slice(0, 50);
  }, [doctorSearchTerm, doctors]);

  // Selected doctor
  const selectedDoctor = useMemo(() => {
    // Handle paginated response - access results array
    const doctorsList = doctors?.results || doctors || [];
    if (!Array.isArray(doctorsList)) return null;
    return doctorsList.find((doctor) => doctor?.id === formData.primary_care_physician);
  }, [doctors, formData.primary_care_physician]);

  // Load patient data when available
  useEffect(() => {
    if (patient && !isLoadingPatient) {
      console.log("Patient data received:", patient);
      
      // Handle different possible API response structures
      const userData = patient.user || patient;
      
      const newFormData = {
        first_name: patient.first_name || userData.first_name || "",
        last_name: patient.last_name || userData.last_name || "",
        email: patient.email || userData.email || "",
        phone_number: patient.phone_number || userData.phone_number || "",
        address: patient.address || userData.address || "",
        password: "",
        confirm_password: "",
        role: patient.role || userData.role || "patient",
        gender: patient.gender || userData.gender || "",
        date_of_birth: patient.date_of_birth || userData.date_of_birth || "",
        social_security_number: patient.social_security_number || "",
        emergency_contact: patient.emergency_contact || "",
        primary_care_physician: patient.primary_care_physician || "",
      };
      
      console.log("Setting form data:", newFormData);
      setFormData(newFormData);
    }
  }, [patient, isLoadingPatient]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    // First name validation
    if (!formData.first_name.trim()) {
      newErrors.first_name = "First name is required";
    } else if (formData.first_name.trim().length < 2) {
      newErrors.first_name = "First name must be at least 2 characters";
    }

    // Last name validation
    if (!formData.last_name.trim()) {
      newErrors.last_name = "Last name is required";
    } else if (formData.last_name.trim().length < 2) {
      newErrors.last_name = "Last name must be at least 2 characters";
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Phone validation
    const phone = formData.phone_number.replace(/\s+/g, '');
    if (!phone) {
      newErrors.phone_number = "Phone number is required";
    } else if (!/^\+[1-9]\d{1,14}$/.test(phone)) {
      newErrors.phone_number = "Please enter a valid international number in E.164 format (e.g., +14155552671)";
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (formData.address.trim().length < 10) {
      newErrors.address = "Please enter a complete address";
    }

    // Password validation (only if password is provided)
    if (formData.password.trim()) {
      const pwd = formData.password;
      const requirements = [
        { test: new RegExp(`.{${PASSWORD_MIN_LENGTH},}`).test(pwd), msg: `at least ${PASSWORD_MIN_LENGTH} characters` },
        { test: /[a-z]/.test(pwd), msg: "one lowercase letter" },
        { test: /[A-Z]/.test(pwd), msg: "one uppercase letter" },
        { test: /[0-9]/.test(pwd), msg: "one number" },
        { test: /[^A-Za-z0-9]/.test(pwd), msg: "one special character" },
      ];
      const missing = requirements.filter(r => !r.test).map(r => r.msg);
      if (missing.length) {
        newErrors.password = `Password must include ${missing.join(", ")}`;
      }

      // Confirm password validation
      if (formData.password !== formData.confirm_password) {
        newErrors.confirm_password = "Passwords do not match";
      }
    }

    // Gender validation
    if (!formData.gender) {
      newErrors.gender = "Gender is required";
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

    // Emergency contact validation (optional)
    const emergencyPhone = formData.emergency_contact.replace(/\s+/g, '');
    if (emergencyPhone && !/^\+[1-9]\d{1,14}$/.test(emergencyPhone)) {
      newErrors.emergency_contact = "Please enter a valid international number in E.164 format (e.g., +14155552671)";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Helper function to get input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'
      }
    `.trim();
  };

  // Sanitize server-provided messages to avoid rendering HTML in toasts
  const sanitizeErrorMessage = (msg) => {
    if (!msg) return "";
    return String(msg).replace(/<[^>]*>/g, "").slice(0, 200);
  };

  // Parse and sanitize backend errors into field errors + general message
  const parseBackendErrors = (error) => {
    try {
      const data = error?.data || {};
      const fieldErrors = {};
      if (data?.errors && typeof data.errors === 'object') {
        for (const [key, val] of Object.entries(data.errors)) {
          if (Array.isArray(val)) {
            fieldErrors[key] = sanitizeErrorMessage(val[0]);
          } else if (typeof val === 'string') {
            fieldErrors[key] = sanitizeErrorMessage(val);
          }
        }
      }
      const general = sanitizeErrorMessage(data?.message || error?.error || "");
      return { ...(general ? { general } : {}), ...fieldErrors };
    } catch (_) {
      return { general: "An unexpected error occurred. Please try again." };
    }
  };

  // Event handlers
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({
      ...prev,
      [name]: true,
    }));
  }, []);

  // Doctor search handlers
  const handleDoctorSearchChange = useCallback((e) => {
    setDoctorSearchTerm(e.target.value);
    setShowDoctorDropdown(e.target.value.length > 0);
    if (errors.primary_care_physician) {
      setErrors(prev => ({
        ...prev,
        primary_care_physician: undefined,
      }));
    }
  }, [errors.primary_care_physician]);

  const handleDoctorSelect = useCallback((doctor) => {
    setFormData(prev => ({
      ...prev,
      primary_care_physician: doctor.id,
    }));
    setDoctorSearchTerm(`Dr. ${doctor.first_name} ${doctor.last_name}`);
    setShowDoctorDropdown(false);
    if (errors.primary_care_physician) {
      setErrors(prev => ({
        ...prev,
        primary_care_physician: undefined,
      }));
    }
  }, [errors.primary_care_physician]);

  const handleDoctorClear = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      primary_care_physician: "",
    }));
    setDoctorSearchTerm("");
    doctorSearchRef.current?.focus();
  }, []);

  // Highlight matching text helper
  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <span key={index} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  // Click outside handler for doctor dropdown
  useEffect(() => {
    const handleDropdownClickOutside = (event) => {
      if (
        doctorDropdownRef.current &&
        !doctorDropdownRef.current.contains(event.target) &&
        doctorSearchRef.current &&
        !doctorSearchRef.current.contains(event.target)
      ) {
        setShowDoctorDropdown(false);
      }
    };

    if (showDoctorDropdown) {
      document.addEventListener('mousedown', handleDropdownClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleDropdownClickOutside);
      };
    }
  }, [showDoctorDropdown]);

  // Set doctor search term when selectedDoctor is available
  useEffect(() => {
    if (selectedDoctor && !doctorSearchTerm) {
      setDoctorSearchTerm(`Dr. ${selectedDoctor.first_name} ${selectedDoctor.last_name}`);
    }
  }, [selectedDoctor, doctorSearchTerm]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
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
      gender: true,
      date_of_birth: true,
      emergency_contact: true,
      primary_care_physician: true,
    });

    if (!validateForm()) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        document.getElementsByName(firstErrorField)[0]?.focus();
      }
      return;
    }

    const loadingToastId = showLoading("Updating patient...");
    try {
      const { confirm_password, ...submitData } = formData;
      
      // Remove password if empty
      if (!submitData.password.trim()) {
        delete submitData.password;
      }
      
      await updatePatient({
        id: patientId,
        data: {
          ...submitData,
          first_name: formData.first_name.trim(),
          last_name: formData.last_name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone_number: formData.phone_number.replace(/\s+/g, '').trim(),
          emergency_contact: formData.emergency_contact ? formData.emergency_contact.replace(/\s+/g, '').trim() : "",
          address: formData.address.trim(),
          social_security_number: formData.social_security_number.trim(),
          primary_care_physician: formData.primary_care_physician || null,
        }
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Patient updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
      const parsed = parseBackendErrors(error);
      if (parsed) {
        const { general, ...fieldErrors } = parsed;
        if (general) showError(general);
        if (Object.keys(fieldErrors).length) {
          setErrors(prev => ({ ...prev, ...fieldErrors }));
          setTouched(prev => ({
            ...prev,
            ...Object.keys(fieldErrors).reduce((acc, k) => ({ ...acc, [k]: true }), {})
          }));
        }
      } else {
        showError("Failed to update patient.");
      }
    }
  };

  // Early return if no patientId is provided
  if (!patientId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="text-red-600">Error: No patient ID provided</div>
            <button onClick={closeModal} className="ml-4 px-4 py-2 bg-gray-200 rounded">Close</button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoadingPatient) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-gray-900">Loading patient data...</span>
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
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <UserIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Patient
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

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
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
                      autoComplete="given-name"
                      maxLength={100}
                      disabled={isUpdating}
                    />
                    <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.first_name && touched.first_name && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.first_name}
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
                      autoComplete="family-name"
                      maxLength={100}
                      disabled={isUpdating}
                    />
                    <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.last_name && touched.last_name && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.last_name}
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
                      autoComplete="email"
                      maxLength={254}
                      disabled={isUpdating}
                      inputMode="email"
                      pattern="^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
                      aria-invalid={Boolean(errors.email && touched.email)}
                      aria-describedby={errors.email && touched.email ? 'email-error' : undefined}
                    />
                    <EnvelopeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.email && touched.email && (
                    <p id="email-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.email}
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
                      autoComplete="tel"
                      inputMode="tel"
                      maxLength={20}
                      pattern="^\+[1-9]\d{1,14}$"
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.phone_number && touched.phone_number)}
                      aria-describedby={errors.phone_number && touched.phone_number ? 'phone-error' : undefined}
                    />
                    <PhoneIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.phone_number && touched.phone_number && (
                    <p id="phone-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.phone_number}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Demographic Information */}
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
                      autoComplete="bday"
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.date_of_birth && touched.date_of_birth)}
                      aria-describedby={errors.date_of_birth && touched.date_of_birth ? 'dob-error' : undefined}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.date_of_birth && touched.date_of_birth && (
                    <p id="dob-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.date_of_birth}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('gender')} pl-10`}
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.gender && touched.gender)}
                      aria-describedby={errors.gender && touched.gender ? 'gender-error' : undefined}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    <IdentificationIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.gender && touched.gender && (
                    <p id="gender-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.gender}
                    </p>
                  )}
                </div>
                {isDoctor && (
                  <div className="relative space-y-2">
                    <label htmlFor="doctor-search" className="block text-sm font-medium text-gray-700">
                      Primary Care Physician
                    </label>
                    <div className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      ref={doctorSearchRef}
                      value={doctorSearchTerm}
                      onChange={handleDoctorSearchChange}
                      onBlur={handleInputBlur}
                      placeholder="Search doctor by name or email (optional)..."
                      className={`${getInputClasses('primary_care_physician')} pl-10 pr-10`}
                      name="primary_care_physician"
                      onFocus={() => {
                        if (doctorSearchTerm.length > 0) {
                          setShowDoctorDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.primary_care_physician && touched.primary_care_physician)}
                      aria-describedby={errors.primary_care_physician && touched.primary_care_physician ? 'pcp-error' : undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.primary_care_physician && !doctorSearchTerm && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDoctorClear();
                          }}
                          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                          title="Clear selection"
                        >
                          <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                      {errors.primary_care_physician && touched.primary_care_physician && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showDoctorDropdown && !isLoadingDoctors && (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      )}
                      {!showDoctorDropdown && !formData.primary_care_physician && (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                  {errors.primary_care_physician && touched.primary_care_physician && (
                    <p id="pcp-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.primary_care_physician}
                    </p>
                  )}
                  {showDoctorDropdown && doctorSearchTerm && (
                    <div
                      ref={doctorDropdownRef}
                      className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                    >
                      <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                        {filteredDoctors.length > 0 && (
                          <span>Found {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''}</span>
                        )}
                      </div>
                      <div className="overflow-y-auto max-h-56">
                        {isLoadingDoctors ? (
                          <div className="px-4 py-8 text-center">
                            <div className="flex flex-col items-center gap-3 text-gray-500">
                              <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                              <span className="text-sm">Loading doctors...</span>
                            </div>
                          </div>
                        ) : filteredDoctors.length === 0 ? (
                          <div className="px-4 py-8 text-center text-gray-500">
                            <div className="flex flex-col items-center gap-2">
                              <UserIcon className="h-8 w-8 text-gray-300" />
                              <span className="text-sm">No doctors found</span>
                              <span className="text-xs text-gray-400">Try adjusting your search term</span>
                            </div>
                          </div>
                        ) : (
                          filteredDoctors.map((doctor) => (
                            <button
                              key={doctor.id}
                              type="button"
                              onClick={() => handleDoctorSelect(doctor)}
                              className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-b-0"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                  <span className="text-green-600 text-sm font-medium">
                                    {doctor.first_name?.charAt(0)?.toUpperCase() || 'D'}
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium text-gray-900 truncate">
                                    {highlightMatch(`Dr. ${doctor.first_name} ${doctor.last_name}`, doctorSearchTerm)}
                                  </div>
                                  {doctor.email && (
                                    <div className="text-xs text-gray-500 truncate">
                                      {highlightMatch(doctor.email, doctorSearchTerm)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                  {formData.primary_care_physician && selectedDoctor && !showDoctorDropdown && (
                    <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                      <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                        <span className="text-green-600 text-xs font-medium">
                          {selectedDoctor.first_name?.charAt(0)?.toUpperCase() || 'D'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-green-800 truncate">
                          Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
                        </div>
                        {selectedDoctor.email && (
                          <div className="text-xs text-green-600 truncate">
                            {selectedDoctor.email}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDoctorClear();
                        }}
                        className="p-1 hover:bg-green-200 rounded-full transition-colors"
                        title="Change doctor"
                      >
                        <XMarkIcon className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  )}
                  </div>
                )}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value="patient"
                      checked={formData.role === "patient"}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                      disabled={isUpdating}
                    />
                    <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                      <UserGroupIcon className="h-4 w-4 text-emerald-600" />
                      Patient
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Information */}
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
                      placeholder={`At least ${PASSWORD_MIN_LENGTH} chars, upper, lower, number, special`}
                      className={`${getInputClasses('password')} pl-10`}
                      autoComplete="new-password"
                      pattern={`(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{${PASSWORD_MIN_LENGTH},}`}
                      title={`Password must be at least ${PASSWORD_MIN_LENGTH} characters and include upper, lower, number, and special character`}
                      maxLength={128}
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.password && touched.password)}
                      aria-describedby={errors.password && touched.password ? 'password-error' : undefined}
                    />
                    <LockClosedIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.password && touched.password && (
                    <p id="password-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.password}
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
                      autoComplete="new-password"
                      maxLength={128}
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.confirm_password && touched.confirm_password)}
                      aria-describedby={errors.confirm_password && touched.confirm_password ? 'confirm_password-error' : undefined}
                    />
                    <LockClosedIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.confirm_password && touched.confirm_password && (
                    <p id="confirm_password-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.confirm_password}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Additional Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="social_security_number" className="block text-sm font-medium text-gray-700">
                    Social Security Number
                  </label>
                  <div className="relative">
                    <input
                      id="social_security_number"
                      type="text"
                      name="social_security_number"
                      value={formData.social_security_number}
                      onChange={handleInputChange}
                      placeholder="Enter SSN (optional)"
                      className={`${getInputClasses('social_security_number')} pl-10`}
                      autoComplete="off"
                      inputMode="numeric"
                      maxLength={20}
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.social_security_number && touched.social_security_number)}
                      aria-describedby={errors.social_security_number && touched.social_security_number ? 'ssn-error' : undefined}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label htmlFor="emergency_contact" className="block text-sm font-medium text-gray-700">
                    Emergency Contact
                  </label>
                  <div className="relative">
                    <input
                      id="emergency_contact"
                      type="tel"
                      name="emergency_contact"
                      value={formData.emergency_contact}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Emergency contact (e.g., +14155552671)"
                      className={`${getInputClasses('emergency_contact')} pl-10`}
                      autoComplete="tel"
                      inputMode="tel"
                      maxLength={20}
                      pattern="^\+[1-9]\d{1,14}$"
                      disabled={isUpdating}
                      aria-invalid={Boolean(errors.emergency_contact && touched.emergency_contact)}
                      aria-describedby={errors.emergency_contact && touched.emergency_contact ? 'emergency-error' : undefined}
                    />
                    <PhoneIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.emergency_contact && touched.emergency_contact && (
                    <p id="emergency-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.emergency_contact}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Address */}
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
                    autoComplete="street-address"
                    disabled={isUpdating}
                    maxLength={500}
                    aria-invalid={Boolean(errors.address && touched.address)}
                    aria-describedby={errors.address && touched.address ? 'address-error' : undefined}
                  />
                  <MapPinIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                </div>
                <div className="flex justify-between items-center">
                  {errors.address && touched.address && (
                    <p id="address-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.address}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 ml-auto">
                    {formData.address.length}/500 characters
                  </p>
                </div>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Smart Patient Update
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Secure data processing ✓ Comprehensive patient profiles
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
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
              disabled={isUpdating || !formData.first_name.trim() || !formData.last_name.trim() || !formData.email.trim()}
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
                  Update Patient
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientUpdate;
