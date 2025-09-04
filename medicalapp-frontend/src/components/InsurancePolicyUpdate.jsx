import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { useUpdateInsurancePolicyMutation } from "../store/slices/insurancePolicyApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import debounce from "lodash/debounce";
import {
  XMarkIcon,
  ShieldCheckIcon,
  UserIcon,
  BuildingOfficeIcon,
  DocumentTextIcon,
  CalendarIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardDocumentCheckIcon,
  InformationCircleIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";

const InsurancePolicyUpdate = ({ insurancePolicy, closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  const patientDropdownRef = useRef(null);

  // Only use useClickOutside for the main modal, not for dropdowns
  useClickOutside(modalRef, closeModal, [patientDropdownRef]);

  // Form state
  const [formData, setFormData] = useState({
    patient: "",
    insurance_company: "",
    policy_number: "",
    valid_from: "",
    valid_until: "",
  });

  // Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // API queries
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const [updateInsurancePolicy, { isLoading: isUpdating }] = useUpdateInsurancePolicyMutation();

  // Helpers: sanitize error messages and normalize values before submission
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  const normalizeString = useCallback((val, maxLen = 100, allowCharsRegex = /[\s\S]/g) => {
    if (val === null || val === undefined) return "";
    const trimmed = String(val).trim().replace(/[<>"'`]/g, "");
    const safe = (trimmed.match(allowCharsRegex) || []).join("");
    return safe.slice(0, maxLen);
  }, []);

  const normalizeFormData = useCallback((data) => {
    return {
      patient: data.patient ? parseInt(data.patient) : "",
      insurance_company: normalizeString(data.insurance_company, 100),
      policy_number: normalizeString(data.policy_number, 100),
      valid_from: normalizeString(data.valid_from, 30),
      valid_until: normalizeString(data.valid_until, 30),
    };
  }, [normalizeString]);

  // Initialize form data when insurancePolicy is available
  useEffect(() => {
    if (insurancePolicy && typeof insurancePolicy === 'object') {
      // Handle case where patient might be an ID or object
      const patientId = insurancePolicy.patient?.id ?? insurancePolicy.patient ?? "";

      setFormData({
        patient: patientId,
        insurance_company: insurancePolicy.insurance_company || "",
        policy_number: insurancePolicy.policy_number || "",
        valid_from: insurancePolicy.valid_from || "",
        valid_until: insurancePolicy.valid_until || "",
      });

      // Set searchTerm using patient_name or patient data
      let patientName = insurancePolicy.patient_name || "";
      if (insurancePolicy.patient && typeof insurancePolicy.patient === 'object') {
        patientName = `${insurancePolicy.patient.first_name || ''} ${insurancePolicy.patient.last_name || ''}`.trim();
      } else if (users.length > 0 && patientId) {
        const patient = users.find((u) => u.id === patientId);
        if (patient) {
          patientName = `${patient.first_name} ${patient.last_name}`.trim();
        }
      }
      setSearchTerm(patientName || "Unknown Patient");
    }
  }, [insurancePolicy, users]);

  // Handle dropdown clicks separately from modal clicks
  useEffect(() => {
    const handleDropdownClickOutside = (event) => {
      if (
        patientDropdownRef.current &&
        !patientDropdownRef.current.contains(event.target) &&
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowPatientDropdown(false);
      }
    };

    if (showPatientDropdown) {
      document.addEventListener('mousedown', handleDropdownClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleDropdownClickOutside);
      };
    }
  }, [showPatientDropdown]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.patient) {
      newErrors.patient = "Please select a patient";
    }

    if (!formData.insurance_company.trim()) {
      newErrors.insurance_company = "Insurance company is required";
    } else if (formData.insurance_company.trim().length < 2) {
      newErrors.insurance_company = "Insurance company must be at least 2 characters";
    }

    if (!formData.policy_number.trim()) {
      newErrors.policy_number = "Policy number is required";
    } else if (formData.policy_number.trim().length < 3) {
      newErrors.policy_number = "Policy number must be at least 3 characters";
    }

    if (formData.valid_from && formData.valid_until) {
      const fromDate = new Date(formData.valid_from);
      const untilDate = new Date(formData.valid_until);
      if (fromDate >= untilDate) {
        newErrors.valid_until = "Valid until date must be after valid from date";
      }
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

  // Highlight matching text
  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <span key={index} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : part
    );
  };

  // Memoized filtered patients
  const filteredPatients = useMemo(() => {
    if (!searchTerm) return [];
    // Handle paginated response - extract results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return [];
    
    return usersList
      .filter(user => user.role === "patient")
      .filter(user => {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        const email = user.email?.toLowerCase() || '';
        const term = searchTerm.toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const term = searchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      })
      .slice(0, 50);
  }, [searchTerm, users]);

  // Debounced search handler
  const debouncedPatientSearch = useCallback(
    debounce((term) => {
      setSearchTerm(term);
      setShowPatientDropdown(term.length > 0);
    }, 100),
    []
  );

  // Clean up debounce function
  useEffect(() => {
    return () => {
      debouncedPatientSearch.cancel();
    };
  }, [debouncedPatientSearch]);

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
        [name]: undefined
      }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      if (showPatientDropdown) {
        setShowPatientDropdown(false);
      } else {
        closeModal();
      }
    }
  }, [closeModal, showPatientDropdown]);

  const handlePatientSearchChange = (e) => {
    const value = e.target.value;
    debouncedPatientSearch(value);
    if (value === "") {
      setFormData(prev => ({ ...prev, patient: "" }));
      setShowPatientDropdown(false);
    }
    if (errors.patient) {
      setErrors(prev => ({ ...prev, patient: undefined }));
    }
  };

  const handlePatientSelect = useCallback((patient, event) => {
    event?.stopPropagation();
    setFormData(prev => ({ ...prev, patient: patient.id }));
    setSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setShowPatientDropdown(false);
    if (errors.patient) {
      setErrors(prev => ({ ...prev, patient: undefined }));
    }
  }, [errors.patient]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    setTouched({
      patient: true,
      insurance_company: true,
      policy_number: true,
      valid_from: true,
      valid_until: true
    });

    if (!validateForm()) {
      if (errors.patient) {
        searchRef.current?.focus();
      } else if (errors.insurance_company) {
        document.getElementsByName('insurance_company')[0]?.focus();
      } else if (errors.policy_number) {
        document.getElementsByName('policy_number')[0]?.focus();
      } else if (errors.valid_from) {
        document.getElementsByName('valid_from')[0]?.focus();
      } else if (errors.valid_until) {
        document.getElementsByName('valid_until')[0]?.focus();
      }
      return;
    }

    const loadingToastId = showLoading("Updating insurance policy...");
    try {
      const safe = normalizeFormData(formData);
      await updateInsurancePolicy({
        id: insurancePolicy.id,
        patient: safe.patient,
        insurance_company: safe.insurance_company,
        policy_number: safe.policy_number,
        valid_from: safe.valid_from,
        valid_until: safe.valid_until
      }).unwrap();

      toast.dismiss(loadingToastId);
      showSuccess("Insurance policy updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
      if (error?.data && typeof error.data === 'object') {
        if (error.data.non_field_errors) {
          showError(sanitizeErrorMessage(error.data.non_field_errors[0]));
        } else if (error.data.detail) {
          showError(sanitizeErrorMessage(error.data.detail));
        } else {
          const backendErrors = {};
          Object.keys(error.data).forEach(key => {
            const raw = Array.isArray(error.data[key]) ? error.data[key][0] : error.data[key];
            backendErrors[key] = sanitizeErrorMessage(raw);
          });
          setErrors(backendErrors);
          showError("Please check the form for errors");
        }
      } else {
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update insurance policy."));
      }
    }
  };

  // Render nothing if insurancePolicy is not available
  if (!insurancePolicy) {
    return null;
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
                <PencilIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Insurance Policy
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form className="space-y-6">
            {/* Patient Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient Selection
              </h4>

              <div className="relative space-y-2">
                <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                  Patient <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="patient-search"
                    type="text"
                    ref={searchRef}
                    value={searchTerm}
                    onChange={handlePatientSearchChange}
                    onBlur={handleInputBlur}
                    placeholder="Search patient by name or email..."
                    className={`${getInputClasses('patient')} pl-10 pr-10`}
                    name="patient"
                    onFocus={() => {
                      if (searchTerm.length > 0) {
                        setShowPatientDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                    aria-invalid={errors.patient && touched.patient ? "true" : "false"}
                    aria-describedby={errors.patient && touched.patient ? "patient-error" : undefined}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    {formData.patient && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({ ...prev, patient: "" }));
                          setSearchTerm("");
                          searchRef.current?.focus();
                        }}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        title="Clear selection"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                    {errors.patient && touched.patient && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                    )}
                    {showPatientDropdown && !loadingUsers && (
                      <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                    )}
                    {!showPatientDropdown && !formData.patient && (
                      <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                </div>

                {errors.patient && touched.patient && (
                  <p id="patient-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.patient}
                  </p>
                )}

                {/* Patient Dropdown */}
                {showPatientDropdown && searchTerm && (
                  <div
                    ref={patientDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    {searchTerm && (
                      <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                        {filteredPatients.length > 0 && (
                          <span>Found {filteredPatients.length} patient{filteredPatients.length !== 1 ? 's' : ''}</span>
                        )}
                      </div>
                    )}
                    <div className="overflow-y-auto max-h-56">
                      {loadingUsers ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading patients...</span>
                          </div>
                        </div>
                      ) : filteredPatients.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <UserIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No patients found</span>
                              {searchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredPatients.map((patient) => (
                            <div
                              key={patient.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                              onClick={(e) => handlePatientSelect(patient, e)}
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                  <UserIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    {highlightMatch(`${patient.first_name} ${patient.last_name}`, searchTerm)}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {highlightMatch(patient.email, searchTerm)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {filteredPatients.length > 0 && (
                      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                        Click to select a patient
                      </div>
                    )}
                  </div>
                )}

                {/* Selected Patient Display */}
                {formData.patient && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-900">
                            Selected Patient
                          </span>
                          <p className="text-sm text-green-800 font-medium">
                            {(() => {
                              if (insurancePolicy.patient && typeof insurancePolicy.patient === 'object') {
                                return `${insurancePolicy.patient.first_name || ''} ${insurancePolicy.patient.last_name || ''}`.trim();
                              }
                              // Handle paginated response - extract results array
                              const usersList = users?.results || users || [];
                              const patient = Array.isArray(usersList) ? usersList.find(user => user.id === formData.patient) : null;
                              return patient
                                ? `${patient.first_name} ${patient.last_name}`.trim()
                                : insurancePolicy.patient_name || 'Unknown Patient';
                            })()}
                          </p>
                          <p className="text-xs text-green-700">
                            {(() => {
                              if (insurancePolicy.patient && typeof insurancePolicy.patient === 'object') {
                                return insurancePolicy.patient.email || 'No email available';
                              }
                              // Handle paginated response - extract results array
                              const usersList = users?.results || users || [];
                              const patient = Array.isArray(usersList) ? usersList.find(user => user.id === formData.patient) : null;
                              return patient ? patient.email || 'No email available' : 'No email available';
                            })()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({ ...prev, patient: "" }));
                          setSearchTerm("");
                        }}
                        className="p-1 hover:bg-green-200 rounded-full transition-colors"
                        title="Change patient"
                      >
                        <XMarkIcon className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Insurance Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentCheckIcon className="h-4 w-4" />
                Insurance Information
              </h4>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Insurance Company */}
                <div className="space-y-2">
                  <label htmlFor="insurance_company" className="block text-sm font-medium text-gray-700">
                    Insurance Company <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="insurance_company"
                      type="text"
                      name="insurance_company"
                      value={formData.insurance_company}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter insurance company name"
                      className={`${getInputClasses('insurance_company')} pl-10`}
                      autoComplete="organization"
                      inputMode="text"
                      maxLength={100}
                      aria-invalid={errors.insurance_company && touched.insurance_company ? "true" : "false"}
                      aria-describedby={errors.insurance_company && touched.insurance_company ? "insurance_company-error" : undefined}
                    />
                    <BuildingOfficeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.insurance_company && touched.insurance_company && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.insurance_company && touched.insurance_company && (
                    <p id="insurance_company-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.insurance_company}
                    </p>
                  )}
                </div>

                {/* Policy Number */}
                <div className="space-y-2">
                  <label htmlFor="policy_number" className="block text-sm font-medium text-gray-700">
                    Policy Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="policy_number"
                      type="text"
                      name="policy_number"
                      value={formData.policy_number}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter policy number"
                      className={`${getInputClasses('policy_number')} pl-10`}
                      autoComplete="off"
                      inputMode="text"
                      maxLength={100}
                      aria-invalid={errors.policy_number && touched.policy_number ? "true" : "false"}
                      aria-describedby={errors.policy_number && touched.policy_number ? "policy_number-error" : undefined}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.policy_number && touched.policy_number && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.policy_number && touched.policy_number && (
                    <p id="policy_number-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.policy_number}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Policy Dates */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Policy Dates
              </h4>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Valid From */}
                <div className="space-y-2">
                  <label htmlFor="valid_from" className="block text-sm font-medium text-gray-700">
                    Valid From
                  </label>
                  <div className="relative">
                    <input
                      id="valid_from"
                      type="date"
                      name="valid_from"
                      value={formData.valid_from}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('valid_from')} pl-10`}
                      aria-invalid={errors.valid_from && touched.valid_from ? "true" : "false"}
                      aria-describedby={errors.valid_from && touched.valid_from ? "valid_from-error" : undefined}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.valid_from && touched.valid_from && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.valid_from && touched.valid_from && (
                    <p id="valid_from-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.valid_from}
                    </p>
                  )}
                </div>

                {/* Valid Until */}
                <div className="space-y-2">
                  <label htmlFor="valid_until" className="block text-sm font-medium text-gray-700">
                    Valid Until
                  </label>
                  <div className="relative">
                    <input
                      id="valid_until"
                      type="date"
                      name="valid_until"
                      value={formData.valid_until}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('valid_until')} pl-10`}
                      aria-invalid={errors.valid_until && touched.valid_until ? "true" : "false"}
                      aria-describedby={errors.valid_until && touched.valid_until ? "valid_until-error" : undefined}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.valid_until && touched.valid_until && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.valid_until && touched.valid_until && (
                    <p id="valid_until-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.valid_until}
                    </p>
                  )}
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
                    Insurance Policy Updates
                  </h4>
                  <p className="text-sm text-blue-800">
                    Changes to insurance policy information will affect billing and coverage for this patient. Ensure all details are accurate before updating.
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
              type="button"
              onClick={handleSubmit}
              disabled={isUpdating || !formData.patient || !formData.insurance_company || !formData.policy_number}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <PencilIcon className="h-4 w-4" />
                  Update Insurance Policy
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InsurancePolicyUpdate;
