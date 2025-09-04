import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useCreateUserMutation } from "../store/slices/userApi";
import { useCreateDoctorMutation } from "../store/slices/doctorApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  XMarkIcon,
  PlusCircleIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import {
  ROLE_CONFIG,
  COMMON_FIELDS,
  getFieldsForRole,
  getValidationForRole,
  getSectionsForRole,
  getRoleConfig,
  SECTION_CONFIG,
} from "../config/roleConfig";

// Security constants
const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;
const NAME_MAX_LENGTH = 100;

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
    const { message, errors } = raw;
    if (errors && typeof errors === 'object') {
      const safe = {};
      for (const [k, v] of Object.entries(errors)) {
        if (Array.isArray(v)) safe[k] = sanitizeErrorMessage(v[0]);
        else safe[k] = sanitizeErrorMessage(String(v));
      }
      if (message && !safe.general) safe.general = sanitizeErrorMessage(message);
      return safe;
    }
    return { general: sanitizeErrorMessage(message || 'Failed to create user.') };
  } catch (e) {
    return { general: 'Failed to create user.' };
  }
};

const GenericUserCreate = ({ closeModal, initialRole = null }) => {
  const modalRef = useRef(null);
  const backdropRef = useRef(null);
  const navigate = useNavigate();
  
  // Check if component is used as modal or standalone page
  const isModal = typeof closeModal === 'function';

  // API hooks
  const [createUser] = useCreateUserMutation();
  const [createDoctor] = useCreateDoctorMutation();
  const { data: departments = [], isLoading: isDepartmentsLoading } = useGetDepartmentsQuery();
  const { data: doctorsData = {}, isLoading: isDoctorsLoading } = useGetDoctorsQuery();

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

  // Initialize form data with default values
  const initializeFormData = useCallback((role) => {
    const baseData = {
      first_name: "",
      last_name: "",
      email: "",
      phone_number: "",
      address: "",
      password: "",
      confirm_password: "",
      role: role || "admin",
      gender: "",
      date_of_birth: "",
    };

    // Add role-specific fields
    const roleConfig = getRoleConfig(role || "admin");
    const roleFields = roleConfig.fields || {};
    
    Object.keys(roleFields).forEach(fieldName => {
      const fieldConfig = roleFields[fieldName];
      if (fieldConfig.type === 'number') {
        baseData[fieldName] = '';
      } else {
        baseData[fieldName] = '';
      }
    });

    return baseData;
  }, []);

  // Form state
  const [formData, setFormData] = useState(() => initializeFormData(initialRole));
  const [selectedRole, setSelectedRole] = useState(initialRole || "admin");
  
  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [backendErrors, setBackendErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Doctor search state
  const [pcpSearchTerm, setPcpSearchTerm] = useState('');
  const [showPcpDropdown, setShowPcpDropdown] = useState(false);
  const pcpSearchRef = useRef(null);
  const pcpDropdownRef = useRef(null);

  // Update form data when role changes
  useEffect(() => {
    if (selectedRole !== formData.role) {
      setFormData(prevData => ({
        ...initializeFormData(selectedRole),
        // Preserve common fields
        first_name: prevData.first_name,
        last_name: prevData.last_name,
        email: prevData.email,
        phone_number: prevData.phone_number,
        address: prevData.address,
        password: prevData.password,
        confirm_password: prevData.confirm_password,
        gender: prevData.gender,
        date_of_birth: prevData.date_of_birth,
      }));
      // Clear errors when role changes
      setErrors({});
      setBackendErrors({});
      setTouched({});
    }
  }, [selectedRole, formData.role, initializeFormData]);

  // Process doctors data
  const doctors = useMemo(() => {
    if (Array.isArray(doctorsData)) return doctorsData;
    if (doctorsData?.results) return doctorsData.results;
    if (doctorsData?.data) return doctorsData.data;
    return [];
  }, [doctorsData]);

  // Filtered doctors for PCP search
  const filteredDoctors = useMemo(() => {
    if (!Array.isArray(doctors) || !pcpSearchTerm) return [];
    const term = pcpSearchTerm.toLowerCase();
    return doctors
      .filter((doctor) => {
        if (!doctor) return false;
        const fullName = `${doctor.first_name || ""} ${doctor.last_name || ""}`.toLowerCase();
        const email = (doctor.email || "").toLowerCase();
        const specialization = (doctor.specialization || "").toLowerCase();
        return (
          fullName.includes(term) ||
          email.includes(term) ||
          specialization.includes(term)
        );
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
  }, [pcpSearchTerm, doctors]);

  // Get selected doctor for PCP
  const selectedPcpDoctor = useMemo(
    () => doctors.find((doctor) => doctor?.id === formData.primary_care_physician),
    [doctors, formData.primary_care_physician]
  );

  // Handle click outside and keyboard events
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) {
        e.preventDefault();
        if (isModal && closeModal) {
          closeModal();
        } else {
          navigate('/user');
        }
      }
    };

    const handleClickOutside = (e) => {
      if (!isModal || isSubmitting) return;
      
      if (backdropRef.current && e.target === backdropRef.current && closeModal) {
        closeModal();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    if (isModal) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (isModal) {
        document.removeEventListener("mousedown", handleClickOutside);
      }
    };
  }, [closeModal, isSubmitting, isModal, navigate]);

  // Validation logic
  const validateForm = useCallback(() => {
    const newErrors = {};
    const validationRules = getValidationForRole(selectedRole);
    
    Object.keys(validationRules).forEach(fieldName => {
      const rule = validationRules[fieldName];
      const value = formData[fieldName];
      
      let error = null;
      if (fieldName === 'confirm_password') {
        error = rule(value, formData);
      } else {
        error = rule(value);
      }
      
      if (error) {
        newErrors[fieldName] = error;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, selectedRole]);

  // Get role-specific styling
  const getRoleTheme = useCallback(() => {
    const config = getRoleConfig(selectedRole);
    return config.theme;
  }, [selectedRole]);

  // Combine client-side and backend errors for display
  const getInputClasses = useCallback((fieldName) => {
    const hasError = (errors[fieldName] && touched[fieldName]) || backendErrors[fieldName];
    const theme = getRoleTheme();
    
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : `border-gray-300 focus:ring-${theme.primary} focus:border-${theme.primary} bg-white`}
    `.trim();
  }, [errors, touched, backendErrors, getRoleTheme]);

  const getErrorMessage = useCallback((fieldName) => {
    if (errors[fieldName] && touched[fieldName]) {
      return errors[fieldName];
    }
    return backendErrors[fieldName];
  }, [errors, touched, backendErrors]);

  // Event handlers
  const handleRoleChange = useCallback((newRole) => {
    setSelectedRole(newRole);
    setFormData(prev => ({ ...prev, role: newRole }));
  }, []);

  const handleInputChange = useCallback((e) => {
    const { name, value, type } = e.target;
    
    setFormData((prev) => {
      let sanitizedValue = value;
      
      if (type === 'text' && (name === 'first_name' || name === 'last_name')) {
        sanitizedValue = sanitizeInlineText(value, 100);
      } else if (type === 'text' && name === 'address') {
        sanitizedValue = sanitizeText(value, 500);
      } else if (type === 'textarea') {
        sanitizedValue = sanitizeText(value, 2000);
      }
      
      return { ...prev, [name]: sanitizedValue };
    });
    
    // Clear errors when user types
    if (errors[name] || backendErrors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
      setBackendErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }, [errors, backendErrors, sanitizeText, sanitizeInlineText]);

  // PCP Search handlers
  const handlePcpSearchChange = useCallback((e) => {
    const value = e.target.value;
    setPcpSearchTerm(value);
    if (value.length > 0) {
      setShowPcpDropdown(true);
    } else {
      setShowPcpDropdown(false);
    }
    // Clear current selection when typing
    if (formData.primary_care_physician && value !== selectedPcpDoctor?.first_name + ' ' + selectedPcpDoctor?.last_name) {
      setFormData(prev => ({ ...prev, primary_care_physician: '' }));
    }
  }, [formData.primary_care_physician, selectedPcpDoctor]);

  const handlePcpSelect = useCallback((doctor) => {
    setFormData(prev => ({ ...prev, primary_care_physician: doctor.id }));
    setPcpSearchTerm(`Dr. ${doctor.first_name} ${doctor.last_name}`);
    setShowPcpDropdown(false);
    // Clear any errors for this field
    setErrors(prev => ({ ...prev, primary_care_physician: undefined }));
    setBackendErrors(prev => ({ ...prev, primary_care_physician: undefined }));
  }, []);

  const handlePcpClear = useCallback(() => {
    setFormData(prev => ({ ...prev, primary_care_physician: '' }));
    setPcpSearchTerm('');
    setShowPcpDropdown(false);
  }, []);

  // Initialize PCP search term when doctor is selected
  useEffect(() => {
    if (selectedPcpDoctor && !pcpSearchTerm) {
      setPcpSearchTerm(`Dr. ${selectedPcpDoctor.first_name} ${selectedPcpDoctor.last_name}`);
    }
  }, [selectedPcpDoctor, pcpSearchTerm]);

  // Handle dropdown click outside for PCP
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        pcpDropdownRef.current &&
        !pcpDropdownRef.current.contains(event.target) &&
        pcpSearchRef.current &&
        !pcpSearchRef.current.contains(event.target)
      ) {
        setShowPcpDropdown(false);
      }
    };

    if (showPcpDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showPcpDropdown]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Mark all fields as touched for validation display
    const allFields = Object.keys(getFieldsForRole(selectedRole));
    const touchedState = {};
    allFields.forEach(field => { touchedState[field] = true; });
    setTouched(touchedState);

    if (!validateForm()) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const element = document.getElementsByName(firstErrorField)[0];
        element?.focus();
      }
      return;
    }

    setBackendErrors({});
    setIsSubmitting(true);

    const loadingToastId = showLoading(`Creating ${getRoleConfig(selectedRole).label.toLowerCase()}...`);
    
    try {
      const { confirm_password, ...submitData } = formData;
      const payload = {
        ...submitData,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone_number: formData.phone_number.replace(/\s+/g, '').trim(),
        address: formData.address.trim(),
        password: formData.password.trim(),
      };

      // Use appropriate API based on role
      if (selectedRole === 'doctor') {
        await createDoctor(payload).unwrap();
      } else {
        await createUser(payload).unwrap();
      }
      
      toast.dismiss(loadingToastId);
      showSuccess(`${getRoleConfig(selectedRole).label} created successfully!`);
      
      if (isModal && closeModal) {
        closeModal();
      } else {
        navigate('/user');
      }
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);

      const parsedErrors = parseBackendErrors(error);
      setBackendErrors(parsedErrors);
      
      if (parsedErrors.general) {
        showError(parsedErrors.general);
      } else {
        showError("Please correct the errors below.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle close modal with checks
  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      if (isModal && closeModal) {
        closeModal();
      } else {
        navigate('/user');
      }
    }
  }, [closeModal, isSubmitting, isModal, navigate]);

  // Render field based on its configuration
  const renderField = useCallback((fieldName, fieldConfig) => {
    const theme = getRoleTheme();
    const IconComponent = fieldConfig.icon;
    const value = formData[fieldName] || '';
    const errorMessage = getErrorMessage(fieldName);

    if (fieldConfig.type === 'radio') {
      return (
        <div className="space-y-2" key={fieldName}>
          <label className="block text-sm font-medium text-gray-700">
            {fieldConfig.label} {fieldConfig.required && <span className="text-red-500">*</span>}
          </label>
          <div className="grid grid-cols-3 gap-3">
            {fieldConfig.options.map((option) => (
              <label 
                key={option.value}
                className={`flex items-center justify-between px-3 py-3 rounded-lg border cursor-pointer transition ${
                  value === option.value 
                    ? `border-${theme.primary} bg-${theme.secondary}` 
                    : 'border-gray-300 bg-white hover:bg-gray-50'
                }`}
              >
                <span className="text-sm text-gray-900 flex items-center gap-2">
                  <IconComponent className={`h-4 w-4 text-${theme.primary}`} />
                  {option.label}
                </span>
                <input
                  type="radio"
                  name={fieldName}
                  value={option.value}
                  checked={value === option.value}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  className={`w-4 h-4 text-${theme.primary} border-gray-300 focus:ring-${theme.primary}`}
                  disabled={isSubmitting}
                />
              </label>
            ))}
          </div>
          {errorMessage && (
            <p className="flex items-center gap-2 text-sm text-red-600">
              <ExclamationTriangleIcon className="h-4 w-4" />
              {errorMessage}
            </p>
          )}
        </div>
      );
    }

    if (fieldConfig.type === 'searchable_doctor') {
      return (
        <div className="space-y-2" key={fieldName}>
          <label htmlFor={fieldName} className="block text-sm font-medium text-gray-700">
            {fieldConfig.label} {fieldConfig.required && <span className="text-red-500">*</span>}
          </label>
          <div className="relative">
            <input
              id={fieldName}
              type="text"
              ref={pcpSearchRef}
              value={pcpSearchTerm}
              onChange={handlePcpSearchChange}
              placeholder={fieldConfig.placeholder}
              className={`w-full px-4 py-3 pl-10 pr-10 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-${theme.primary} focus:border-${theme.primary} transition-colors duration-200 ${
                errorMessage ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''
              }`}
              onFocus={() => {
                if (pcpSearchTerm.length > 0) {
                  setShowPcpDropdown(true);
                }
              }}
              autoComplete="off"
              disabled={isSubmitting}
            />
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
              {formData.primary_care_physician && !showPcpDropdown && (
                <button
                  type="button"
                  onClick={handlePcpClear}
                  className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                  title="Clear selection"
                >
                  <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
              {errorMessage && (
                <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
              )}
              {showPcpDropdown ? (
                <ChevronUpIcon className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronDownIcon className="h-4 w-4 text-gray-400" />
              )}
            </div>
          </div>
          {errorMessage && (
            <p className="flex items-center gap-2 text-sm text-red-600">
              <ExclamationTriangleIcon className="h-4 w-4" />
              {errorMessage}
            </p>
          )}
          {showPcpDropdown && pcpSearchTerm && (
            <div
              ref={pcpDropdownRef}
              className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
            >
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                {filteredDoctors.length > 0 ? (
                  <span>
                    Found {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <span>No doctors found</span>
                )}
              </div>
              <div className="overflow-y-auto max-h-56">
                {isDoctorsLoading ? (
                  <div className="px-4 py-8 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-500">
                      <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm">Loading doctors...</span>
                    </div>
                  </div>
                ) : filteredDoctors.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-500">
                      <UserGroupIcon className="h-10 w-10 text-gray-300" />
                      <div>
                        <span className="text-sm block">No doctors found</span>
                        <span className="text-xs text-gray-400">
                          Try searching with different keywords
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-1">
                    {filteredDoctors.map((doctor) => (
                      <div
                        key={doctor.id}
                        className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-green-50 cursor-pointer"
                        onClick={() => handlePcpSelect(doctor)}
                        onMouseDown={(e) => e.preventDefault()}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserGroupIcon className="h-4 w-4 text-green-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-sm truncate">
                              Dr. {doctor.first_name} {doctor.last_name}
                            </div>
                            <div className="text-xs text-gray-500 truncate">
                              {doctor.specialization && (
                                <span className="font-medium">{doctor.specialization}</span>
                              )}
                              {doctor.specialization && doctor.email && " • "}
                              {doctor.email}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (fieldConfig.type === 'select') {
      let options = [];
      if (fieldConfig.options) {
        options = fieldConfig.options;
      } else if (fieldConfig.apiEndpoint === '/api/departments/') {
        // Ensure departments is an array before mapping
        options = Array.isArray(departments) ? departments.map(dept => ({ 
          value: dept.id, 
          label: dept.name 
        })) : [];
      }

      return (
        <div className="space-y-2" key={fieldName}>
          <label htmlFor={fieldName} className="block text-sm font-medium text-gray-700">
            {fieldConfig.label} {fieldConfig.required && <span className="text-red-500">*</span>}
          </label>
          <div className="relative">
            <select
              id={fieldName}
              name={fieldName}
              value={value}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              className={`${getInputClasses(fieldName)} pl-10 pr-10`}
              disabled={isSubmitting || (fieldConfig.apiEndpoint === '/api/departments/' && isDepartmentsLoading)}
            >
              <option value="">
                {fieldConfig.apiEndpoint === '/api/departments/' && isDepartmentsLoading 
                  ? 'Loading departments...' 
                  : fieldConfig.placeholder || `Select ${fieldConfig.label.toLowerCase()}`}
              </option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <IconComponent className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
            <ChevronDownIcon className="h-5 w-5 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
          </div>
          {errorMessage && (
            <p className="flex items-center gap-2 text-sm text-red-600">
              <ExclamationTriangleIcon className="h-4 w-4" />
              {errorMessage}
            </p>
          )}
        </div>
      );
    }

    if (fieldConfig.type === 'textarea') {
      return (
        <div className="space-y-2" key={fieldName}>
          <label htmlFor={fieldName} className="block text-sm font-medium text-gray-700">
            {fieldConfig.label} {fieldConfig.required && <span className="text-red-500">*</span>}
          </label>
          <div className="relative">
            <textarea
              id={fieldName}
              name={fieldName}
              value={value}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              placeholder={fieldConfig.placeholder}
              rows={fieldConfig.rows || 3}
              maxLength={fieldConfig.maxLength}
              className={`${getInputClasses(fieldName)} pl-10 pt-3 resize-none`}
              disabled={isSubmitting}
            />
            <IconComponent className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
          </div>
          {errorMessage && (
            <p className="flex items-center gap-2 text-sm text-red-600">
              <ExclamationTriangleIcon className="h-4 w-4" />
              {errorMessage}
            </p>
          )}
        </div>
      );
    }

    // Default input field
    return (
      <div className="space-y-2" key={fieldName}>
        <label htmlFor={fieldName} className="block text-sm font-medium text-gray-700">
          {fieldConfig.label} {fieldConfig.required && <span className="text-red-500">*</span>}
        </label>
        <div className="relative">
          <input
            id={fieldName}
            type={fieldConfig.type}
            name={fieldName}
            value={value}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            placeholder={fieldConfig.placeholder}
            className={`${getInputClasses(fieldName)} pl-10`}
            disabled={isSubmitting}
            autoComplete={fieldConfig.autoComplete}
            min={fieldConfig.min}
            max={fieldConfig.max}
            step={fieldConfig.step}
            minLength={fieldConfig.minLength}
            maxLength={fieldConfig.maxLength}
          />
          <IconComponent className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
        </div>
        {errorMessage && (
          <p className="flex items-center gap-2 text-sm text-red-600">
            <ExclamationTriangleIcon className="h-4 w-4" />
            {errorMessage}
          </p>
        )}
      </div>
    );
  }, [formData, getInputClasses, getErrorMessage, handleInputChange, handleInputBlur, isSubmitting, departments, getRoleTheme]);

  // Get current role configuration
  const roleConfig = getRoleConfig(selectedRole);
  const theme = getRoleTheme();
  const fields = getFieldsForRole(selectedRole);
  const sections = getSectionsForRole(selectedRole);

  // Group fields by section
  const fieldsBySection = {};
  Object.keys(fields).forEach(fieldName => {
    const fieldConfig = fields[fieldName];
    const section = fieldConfig.section || 'personal';
    if (!fieldsBySection[section]) {
      fieldsBySection[section] = [];
    }
    fieldsBySection[section].push({ name: fieldName, config: fieldConfig });
  });

  const formJSX = (
    <form onSubmit={handleSubmit} className="space-y-6">
      {backendErrors.general && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4" role="alert">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
            <p className="text-sm text-red-800">{backendErrors.general}</p>
          </div>
        </div>
      )}

      {/* Role Selection */}
      {!initialRole && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
          <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
            <roleConfig.icon className="h-4 w-4" />
            Select Role
          </h4>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {Object.entries(ROLE_CONFIG).map(([role, config]) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleChange(role)}
                className={`flex flex-col items-center p-4 rounded-lg border-2 transition-all duration-200 ${
                  selectedRole === role
                    ? `border-${config.theme.primary} bg-${config.theme.secondary}`
                    : 'border-gray-300 bg-white hover:bg-gray-50'
                }`}
                disabled={isSubmitting}
              >
                <config.icon className={`h-6 w-6 mb-2 ${
                  selectedRole === role ? `text-${config.theme.primary}` : 'text-gray-400'
                }`} />
                <span className={`text-xs font-medium ${
                  selectedRole === role ? 'text-gray-900' : 'text-gray-600'
                }`}>
                  {config.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Sections */}
      {sections.map(sectionName => {
        const sectionConfig = SECTION_CONFIG[sectionName];
        const sectionFields = fieldsBySection[sectionName] || [];
        
        if (sectionFields.length === 0) return null;

        return (
          <div key={sectionName} className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
              <sectionConfig.icon className="h-4 w-4" />
              {sectionConfig.title}
            </h4>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {sectionFields.map(({ name, config }) => {
                // Handle special layouts - make specific fields full-width
                const isFullWidth = config.type === 'textarea' || 
                                  name === 'address' || 
                                  name === 'email' ||
                                  name === 'phone_number' ||
                                  name === 'social_security_number' ||
                                  name === 'consultation_fee' ||
                                  name === 'primary_care_physician' ||
                                  name === 'date_of_birth' ||
                                  (sectionName === 'demographic' && name === 'gender');
                
                return (
                  <div
                    key={name}
                    className={isFullWidth ? "lg:col-span-2" : ""}
                  >
                    {renderField(name, config)}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Action Buttons */}
      <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          className={`px-6 py-3 text-sm font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${theme.primary} transition-colors duration-200 ${
            isSubmitting
              ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
              : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`px-6 py-3 text-sm font-medium text-white bg-${theme.primary} hover:bg-${theme.primary.replace('600', '700')} rounded-lg shadow-sm hover:shadow focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${theme.primary} transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center`}
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Creating {roleConfig.label}...
            </>
          ) : (
            <>
              <PlusCircleIcon className="w-4 h-4 mr-2" />
              Create {roleConfig.label}
            </>
          )}
        </button>
      </div>
    </form>
  );

  // Render as modal or standalone page
  if (isModal) {
    return (
      <div
        ref={backdropRef}
        className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          ref={modalRef}
          className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 bg-${theme.secondary} rounded-xl border border-${theme.border}`}>
                  <roleConfig.icon className={`h-4 w-4 text-${theme.primary}`} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Create {roleConfig.label}
                </h3>
              </div>
              <button
                onClick={handleClose}
                className={`p-2.5 rounded-xl transition-all duration-200 ${
                  isSubmitting
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                }`}
                disabled={isSubmitting}
                type="button"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            {formJSX}
          </div>
        </div>
      </div>
    );
  }

  // Render as standalone page
  return (
    <div className="p-6 min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 bg-${theme.secondary} rounded-xl border border-${theme.border}`}>
                  <roleConfig.icon className={`h-4 w-4 text-${theme.primary}`} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Create {roleConfig.label}
                </h3>
              </div>
              <button
                onClick={handleClose}
                className={`p-2.5 rounded-xl transition-all duration-200 ${
                  isSubmitting
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                }`}
                disabled={isSubmitting}
                type="button"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="px-6 py-6">
            {formJSX}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GenericUserCreate;