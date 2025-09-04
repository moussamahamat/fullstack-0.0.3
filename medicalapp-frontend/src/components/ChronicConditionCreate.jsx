import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import { useBulkCreateChronicConditionsMutation } from "../store/slices/chronicConditionApi";
import { useGetPatientsQuery } from "../store/slices/patientApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { sanitizeToNull, sanitizeString } from "../utils/sanitize";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  PlusCircleIcon,
  UserIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  CalendarIcon,
  TrashIcon,
  InformationCircleIcon,
  ClipboardDocumentIcon,
  ScaleIcon,
  ClockIcon,
  UserGroupIcon,
  HeartIcon,
} from "@heroicons/react/24/outline";

// Validation functions
const chronicConditionValidators = {
  validateChronicConditionData: (formData) => {
    return { errors: {}, isValid: true };
  },

  validateField: (fieldName, value, isItemField = false, itemIndex = null) => {
    if (!isItemField) {
      switch (fieldName) {
        case "patient":
        case "doctor":
          return {
            isValid: !!value,
            error: value ? "" : `${fieldName} is required`,
          };
        default:
          return { isValid: true, error: "" };
      }
    }

    switch (fieldName) {
      case "condition_name":
        if (!value) {
          return {
            isValid: false,
            error: "Condition name is required",
          };
        }
        if (value.length > 255) {
          return {
            isValid: false,
            error: "Condition name cannot exceed 255 characters",
          };
        }
        return { isValid: true, error: "" };
      case "diagnosis_date": {
        if (value) {
          const date = new Date(value);
          const today = new Date();
          if (isNaN(date.getTime())) {
            return { isValid: false, error: "Invalid date format" };
          }
          if (date > today) {
            return { isValid: false, error: "Diagnosis date cannot be in the future" };
          }
        }
        return { isValid: true, error: "" };
      }
      case "last_review_date": {
        if (value) {
          const date = new Date(value);
          if (isNaN(date.getTime())) {
            return { isValid: false, error: "Invalid date format" };
          }
        }
        return { isValid: true, error: "" };
      }
      case "next_review_date": {
        if (value) {
          const next = new Date(value);
          if (isNaN(next.getTime())) {
            return { isValid: false, error: "Invalid date format" };
          }
          // If last_review_date available for this item, enforce order
          if (itemIndex !== null) {
            const last = this?.formData?.items?.[itemIndex]?.last_review_date
              ? new Date(this.formData.items[itemIndex].last_review_date)
              : null;
            if (last && !isNaN(last.getTime()) && last >= next) {
              return { isValid: false, error: "Next review date must be after last review date" };
            }
          }
        }
        return { isValid: true, error: "" };
      }
      case "severity":
      case "status":
        return {
          isValid: !!value,
          error: value ? "" : `${fieldName} is required`,
        };
      case "managing_doctor":
        if (value?.length > 255) {
          return {
            isValid: false,
            error: "Managing doctor name cannot exceed 255 characters",
          };
        }
        return { isValid: true, error: "" };
      case "current_treatment":
      case "notes":
        if (value?.length > 1000) {
          return {
            isValid: false,
            error: `${fieldName} cannot exceed 1000 characters`,
          };
        }
        return { isValid: true, error: "" };
      default:
        return { isValid: true, error: "" };
    }
  },

  transformChronicConditionForSubmission: (formData) => ({
    patient: formData.patient,
    doctor: formData.doctor,
    items: formData.items.map((item) => ({
      condition_name: sanitizeString(item.condition_name, { max: 255 }) || "",
      diagnosis_date: item.diagnosis_date || null,
      severity: item.severity,
      status: item.status,
      current_treatment: sanitizeToNull(item.current_treatment, { max: 1000, allowNewlines: true }),
      managing_doctor: sanitizeToNull(item.managing_doctor, { max: 255 }),
      last_review_date: item.last_review_date || null,
      next_review_date: item.next_review_date || null,
      notes: sanitizeToNull(item.notes, { max: 1000, allowNewlines: true }),
    })),
  }),
};

// Error handling
const chronicConditionErrorHandlers = {
  handleApiError: (error) => {
    if (!error) return "An unexpected error occurred.";
    if (typeof error === "string") return error;
    if (error?.data) {
      if (typeof error.data === "string") return error.data;
      if (error.data.detail) return error.data.detail;
      if (error.data.message) return error.data.message;
      if (typeof error.data === "object") {
        const errorMessages = [];
        Object.entries(error.data).forEach(([key, value]) => {
          errorMessages.push(
            `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
          );
        });
        return errorMessages.join("; ");
      }
    }
    return error.message || "An unexpected error occurred while creating chronic condition.";
  },
};

// Custom hooks
const useFormValidation = (formData) => {
  // Removed validation states

  const validateForm = useCallback(() => {
    const validation = chronicConditionValidators.validateChronicConditionData(formData);
    // Removed validation logic
    return true;
  }, [formData]);

  const validateField = useCallback(
    (fieldName, value, isItemField = false, itemIndex = null) => {
      // Skip validation
      return true;
    },
    []
  );

  const markFieldTouched = useCallback((fieldName, isItemField = false, itemIndex = null) => {
    // Skip marking fields as touched
  }, []);

  const clearFieldError = useCallback((fieldName, isItemField = false, itemIndex = null) => {
    // Skip clearing field errors
  }, []);

  return {
    // Removed validation exports - all return empty functions
    validateForm,
    validateField,
    markFieldTouched,
    clearFieldError,
  };
};

const useFormData = (initialData) => {
  const [formData, setFormData] = useState({
    patient: initialData?.patient_id || "",
    doctor: initialData?.doctor_id || "",
    items: initialData?.items?.length
      ? initialData.items
      : [
          {
            condition_name: "",
            diagnosis_date: "",
            severity: "moderate",
            status: "active",
            current_treatment: "",
            managing_doctor: "",
            last_review_date: "",
            next_review_date: "",
            notes: "",
          },
        ],
  });

  const updateFormData = useCallback((updates) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);

  const updateItemData = useCallback((index, updates) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, ...updates } : item
      ),
    }));
  }, []);

  const addItem = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          condition_name: "",
          diagnosis_date: "",
          severity: "moderate",
          status: "active",
          current_treatment: "",
          managing_doctor: "",
          last_review_date: "",
          next_review_date: "",
          notes: "",
        },
      ],
    }));
  }, []);

  const removeItem = useCallback((index) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  }, []);

  return { formData, updateFormData, updateItemData, addItem, removeItem, setFormData };
};

const ChronicConditionCreate = ({ closeModal, initialData = null }) => {
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const patientContainerRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const doctorDropdownRef = useRef(null);
  const doctorContainerRef = useRef(null);

  const { formData, updateFormData, updateItemData, addItem, removeItem, setFormData } = useFormData(initialData);
  const {
    validateForm,
    validateField,
    markFieldTouched,
    clearFieldError,
  } = useFormValidation(formData);

  const [patientSearchTerm, setPatientSearchTerm] = useState(initialData?.patient_name || "");
  const [doctorSearchTerm, setDoctorSearchTerm] = useState(initialData?.doctor_name || "");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const submitButtonRef = useRef(null);
  const validationTimers = useRef({});

  // Sanitize any dynamic or backend messages before showing to users
  const sanitizeErrorMessage = (msg) => {
    if (!msg) return "";
    try {
      const str = String(msg);
      const withoutTags = str.replace(/<[^>]*>/g, "");
      return withoutTags.length > 500 ? `${withoutTags.slice(0, 500)}…` : withoutTags;
    } catch {
      return "An unexpected error occurred.";
    }
  };

  useClickOutside(modalRef, () => {
    setShowPatientDropdown(false);
    setShowDoctorDropdown(false);
    closeModal();
  }, [patientDropdownRef, doctorDropdownRef]);

  const { data: patientsResponse = {}, isLoading: loadingPatients, error: patientsError } =
    useGetPatientsQuery();
  const { data: doctorsResponse = {}, isLoading: loadingDoctors, error: doctorsError } =
    useGetDoctorsQuery();

  const patients = useMemo(() => {
    const data = patientsResponse?.results || patientsResponse?.data || patientsResponse;
    return Array.isArray(data) ? data.filter((p) => p && p.id) : [];
  }, [patientsResponse]);

  const doctors = useMemo(() => {
    const data = doctorsResponse?.results || doctorsResponse?.data || doctorsResponse;
    return Array.isArray(data) ? data.filter((d) => d && d.id && d.role === "doctor") : [];
  }, [doctorsResponse]);

  const filteredPatients = useMemo(() => {
    if (!patientSearchTerm || !patients.length) return [];
    const term = patientSearchTerm.toLowerCase();
    return patients
      .filter((patient) => {
        const fullName = `${patient.first_name || ""} ${patient.last_name || ""}`.toLowerCase();
        const email = (patient.email || "").toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const aName = `${a.first_name || ""} ${a.last_name || ""}`.toLowerCase();
        const bName = `${b.first_name || ""} ${b.last_name || ""}`.toLowerCase();
        const aNameStarts = aName.startsWith(term);
        const bNameStarts = bName.startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return aName.localeCompare(bName);
      })
      .slice(0, 50);
  }, [patientSearchTerm, patients]);

  const filteredDoctors = useMemo(() => {
    if (!doctorSearchTerm || !doctors.length) return [];
    const term = doctorSearchTerm.toLowerCase();
    return doctors
      .filter((doctor) => {
        const fullName = `${doctor.first_name || ""} ${doctor.last_name || ""}`.toLowerCase();
        const email = (doctor.email || "").toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const aName = `${a.first_name || ""} ${a.last_name || ""}`.toLowerCase();
        const bName = `${b.first_name || ""} ${b.last_name || ""}`.toLowerCase();
        const aNameStarts = aName.startsWith(term);
        const bNameStarts = bName.startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return aName.localeCompare(bName);
      })
      .slice(0, 50);
  }, [doctorSearchTerm, doctors]);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient?.id === formData.patient),
    [patients, formData.patient]
  );

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor?.id === formData.doctor),
    [doctors, formData.doctor]
  );

  const getInputClasses = (fieldName, isItemField = false, itemIndex = null) => {
    // Simplified without validation states
    return 'form-input-professional';
  };

  // Focus management: focus the first invalid input
  const focusFirstInvalid = (errs) => {
    if (!errs || Object.keys(errs).length === 0) return;
    if (errs.patient) {
      patientSearchRef.current?.focus();
      return;
    }
    if (errs.doctor) {
      doctorSearchRef.current?.focus();
      return;
    }
    for (let i = 0; i < formData.items.length; i++) {
      if (errs[`item_${i}`]?.condition_name) {
        document.getElementById(`item_${i}_condition_name`)?.focus();
        break;
      }
    }
  };

  const handleInputChange = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;
      if (index !== null) {
        if (validationTimers.current[`item_${index}_${name}`]) {
          clearTimeout(validationTimers.current[`item_${index}_${name}`]);
        }
        updateItemData(index, { [name]: value });
        clearFieldError(name, true, index);
        // Removed validation timing logic
      } else {
        if (validationTimers.current[name]) clearTimeout(validationTimers.current[name]);
        updateFormData({ [name]: value });
        clearFieldError(name);
        // Removed validation timing logic
      }
    },
    [updateFormData, updateItemData, clearFieldError, validateField]
  );

  const handleInputBlur = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;
      if (index !== null) {
        if (validationTimers.current[`item_${index}_${name}`]) {
          clearTimeout(validationTimers.current[`item_${index}_${name}`]);
        }
        markFieldTouched(name, true, index);
        validateField(name, value, true, index);
      } else {
        if (validationTimers.current[name]) {
          clearTimeout(validationTimers.current[name]);
        }
        markFieldTouched(name);
        validateField(name, value);
      }
    },
    [markFieldTouched, validateField]
  );

  const handlePatientSelect = useCallback(
    (patient) => {
      updateFormData({ patient: patient.id });
      setPatientSearchTerm(`${patient.first_name || ""} ${patient.last_name || ""}`.trim());
      setShowPatientDropdown(false);
      clearFieldError("patient");
      markFieldTouched("patient");
    },
    [updateFormData, clearFieldError, markFieldTouched]
  );

  const handleDoctorSelect = useCallback(
    (doctor) => {
      updateFormData({ doctor: doctor.id });
      setDoctorSearchTerm(`${doctor.first_name || ""} ${doctor.last_name || ""}`.trim());
      setShowDoctorDropdown(false);
      clearFieldError("doctor");
      markFieldTouched("doctor");
    },
    [updateFormData, clearFieldError, markFieldTouched]
  );

  const debouncedPatientSearch = useCallback(
    debounce((term) => {
      setPatientSearchTerm(term);
      setShowPatientDropdown(term.trim().length > 0);
    }, 300),
    []
  );

  const debouncedDoctorSearch = useCallback(
    debounce((term) => {
      setDoctorSearchTerm(term);
      setShowDoctorDropdown(term.trim().length > 0);
    }, 300),
    []
  );

  const handlePatientSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedPatientSearch(value);
      if (!value.trim()) {
        updateFormData({ patient: "" });
        setShowPatientDropdown(false);
      }
      clearFieldError("patient");
    },
    [debouncedPatientSearch, updateFormData, clearFieldError]
  );

  const handleDoctorSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedDoctorSearch(value);
      if (!value.trim()) {
        updateFormData({ doctor: "" });
        setShowDoctorDropdown(false);
      }
      clearFieldError("doctor");
    },
    [debouncedDoctorSearch, updateFormData, clearFieldError]
  );

  const highlightMatch = (text = "", searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    return text.split(regex).map((part, index) =>
      regex.test(part) ? (
        <span key={index} className="bg-green-100 text-green-800 font-medium">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const [bulkCreateChronicConditions, { isLoading: isCreating }] = useBulkCreateChronicConditionsMutation();

  const SEVERITY_CHOICES = [
    { value: "mild", label: "Mild" },
    { value: "moderate", label: "Moderate" },
    { value: "severe", label: "Severe" },
  ];

  const STATUS_CHOICES = [
    { value: "active", label: "Active" },
    { value: "managed", label: "Well Managed" },
    { value: "resolved", label: "Resolved" },
    { value: "inactive", label: "Inactive" },
  ];

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();

    // Prevent multiple submissions
    if (isCreating || isSubmitting || isSubmittingRef.current) return;
    
    // Set loading state
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    
    // Close modal immediately for better UX
    closeModal();

    // Removed touched state management

    // Removed validation check - submit directly

    // Transform data like allergies API expects
    const transformedData = {
      patient_id: parseInt(formData.patient),
      doctor_id: parseInt(formData.doctor),
      conditions: formData.items.map((item) => ({
        condition_name: item.condition_name.trim(),
        diagnosis_date: item.diagnosis_date || null,
        severity: item.severity,
        status: item.status,
        current_treatment: item.current_treatment?.trim() || null,
        managing_doctor: item.managing_doctor?.trim() || null,
        last_review_date: item.last_review_date || null,
        next_review_date: item.next_review_date || null,
        notes: item.notes?.trim() || null,
      })),
    };
    // Show loading toast after modal closes
    const loadingToastId = showLoading("Creating chronic condition record...");

    try {
      await bulkCreateChronicConditions(transformedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("✅ Chronic condition record created successfully!");
      // Reset form data for next use
      setFormData({
        patient: "",
        doctor: "",
        items: [
          {
            condition_name: "",
            diagnosis_date: "",
            severity: "moderate",
            status: "active",
            current_treatment: "",
            managing_doctor: "",
            last_review_date: "",
            next_review_date: "",
            notes: "",
          },
        ],
      });
      setPatientSearchTerm("");
      setDoctorSearchTerm("");
      // Modal already closed at beginning
    } catch (error) {
      toast.dismiss(loadingToastId);
      const backend = error?.data;
      const newErrors = {};

      if (backend && typeof backend === 'object') {
        if (backend.patient) newErrors.patient = sanitizeErrorMessage(Array.isArray(backend.patient) ? backend.patient[0] : backend.patient);
        if (backend.doctor) newErrors.doctor = sanitizeErrorMessage(Array.isArray(backend.doctor) ? backend.doctor[0] : backend.doctor);
        if (backend.items) {
          backend.items.forEach((itemErrors, index) => {
            newErrors[`item_${index}`] = Object.fromEntries(
              Object.entries(itemErrors).map(([k, v]) => [k, sanitizeErrorMessage(Array.isArray(v) ? v[0] : v)])
            );
          });
        }
      }

      if (Object.keys(newErrors).length > 0) {
        // Skip setting errors
        focusFirstInvalid(newErrors);
        const summary = [
          newErrors.patient ? `patient: ${newErrors.patient}` : null,
          newErrors.doctor ? `doctor: ${newErrors.doctor}` : null,
        ]
          .concat(
            Object.entries(newErrors)
              .filter(([key]) => key.startsWith('item_'))
              .flatMap(([key, itemErrors]) => {
                const index = key.replace('item_', '');
                return Object.entries(itemErrors || {}).map(([field, error]) => 
                  `condition ${parseInt(index) + 1} ${field}: ${sanitizeErrorMessage(error)}`
                );
              })
          )
          .filter(Boolean)
          .join('; ');
        showError(summary || 'Failed to create chronic condition.');
      } else {
        const errorMessage = error?.message || "Failed to create chronic condition. Please try again.";
        showError(errorMessage);
      }
      setIsSubmitting(false);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [isCreating, isSubmitting, formData, bulkCreateChronicConditions, closeModal]);

  useEffect(() => {
    if (patientsError) {
      showError("Failed to load patients. Please try again.");
    }
    if (doctorsError) {
      showError("Failed to load doctors. Please try again.");
    }
    return () => {
      Object.values(validationTimers.current).forEach((timer) => clearTimeout(timer));
      debouncedPatientSearch.cancel();
      debouncedDoctorSearch.cancel();
    };
  }, [patientsError, doctorsError, debouncedPatientSearch, debouncedDoctorSearch]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-8 pb-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Removed modal overlay loading - now handled by toast */}
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-300 border border-gray-100"
      >
        {/* Header */}
        <div className="relative bg-white text-gray-900 px-6 py-4 flex-shrink-0 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                <ClipboardDocumentListIcon className="h-5 w-5 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold">
                {initialData ? "Edit Chronic Condition" : "Create Chronic Condition"}
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-xl transition-all duration-200 border border-gray-200 hover:border-gray-300"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {false && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-red-900">
                      Please fix the following errors:
                    </h4>
                    <ul className="mt-2 text-sm text-red-700 list-disc list-inside space-y-1">
                      {Object.entries(errors).map(([key, value]) => {
                        if (key.startsWith("item_")) {
                          return Object.entries(value).map(([field, error]) => (
                            <li key={`${key}_${field}`}>
                              Condition {parseInt(key.replace("item_", "")) + 1} - {field}: {error}
                            </li>
                          ));
                        }
                        return <li key={key}>{`${key}: ${value}`}</li>;
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Patient and Doctor Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient and Doctor Selection
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="relative space-y-2">
                  <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                    Patient <span className="text-red-500">*</span>
                  </label>
                  <div ref={patientContainerRef} className="relative">
                    <input
                      id="patient-search"
                      type="text"
                      ref={patientSearchRef}
                      value={patientSearchTerm}
                      onChange={handlePatientSearchChange}
                      onBlur={handleInputBlur}
                      placeholder="Search patient by name or email..."
                      className={`${getInputClasses("patient")} pl-10 pr-10`}
                      name="patient"
                      onFocus={() => patientSearchTerm.trim() && setShowPatientDropdown(true)}
                      autoComplete="off"
                      aria-invalid={false}
                      aria-describedby={undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.patient && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      )}
                      {false && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showPatientDropdown ? (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>

                    {showPatientDropdown && patientSearchTerm.trim() && (
                      <div
                        ref={patientDropdownRef}
                        className="absolute z-30 mt-1 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                        style={{
                          width: patientContainerRef.current?.offsetWidth || "auto",
                        }}
                      >
                        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                          {filteredPatients.length > 0 ? (
                            <span>Found {filteredPatients.length} patient{filteredPatients.length !== 1 ? "s" : ""}</span>
                          ) : (
                            <span>No patients found</span>
                          )}
                        </div>
                        <div className="overflow-y-auto max-h-56">
                          {loadingPatients ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-gray-500">
                                <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-sm">Loading patients...</span>
                              </div>
                            </div>
                          ) : patientsError ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-red-500">
                                <ExclamationTriangleIcon className="h-10 w-10" />
                                <div>
                                  <span className="text-sm block">Failed to load patients</span>
                                  <span className="text-xs">Please try again later</span>
                                </div>
                              </div>
                            </div>
                          ) : filteredPatients.length === 0 ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-gray-500">
                                <UserIcon className="h-10 w-10 text-gray-300" />
                                <div>
                                  <span className="text-sm block">No patients found</span>
                                  <span className="text-xs text-gray-400">
                                    Try searching with different keywords
                                  </span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="py-1">
                              {filteredPatients.map((patient) => (
                                <div
                                  key={patient.id}
                                  className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                                  onClick={() => handlePatientSelect(patient)}
                                  onMouseDown={(e) => e.preventDefault()}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-emerald-100 rounded-lg">
                                      <UserIcon className="h-4 w-4 text-emerald-600" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium text-gray-900 text-sm truncate">
                                        {highlightMatch(
                                          `${patient.first_name || ""} ${patient.last_name || ""}`.trim(),
                                          patientSearchTerm
                                        )}
                                      </div>
                                      <div className="text-xs text-gray-500 truncate">
                                        {highlightMatch(patient.email || "", patientSearchTerm)}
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
                  {selectedPatient && !showPatientDropdown && formData.patient && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">Selected Patient</span>
                            <p className="text-sm text-green-800 font-medium">
                              {selectedPatient.first_name || ""} {selectedPatient.last_name || ""}
                            </p>
                            <p className="text-xs text-green-700">
                              {selectedPatient.email || "No email provided"}
                              {selectedPatient.age && ` • Age: ${selectedPatient.age}`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateFormData({ patient: "" });
                            setPatientSearchTerm("");
                            setShowPatientDropdown(false);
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

                <div className="relative space-y-2">
                  <label htmlFor="doctor-search" className="block text-sm font-medium text-gray-700">
                    Doctor <span className="text-red-500">*</span>
                  </label>
                  <div ref={doctorContainerRef} className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      ref={doctorSearchRef}
                      value={doctorSearchTerm}
                      onChange={handleDoctorSearchChange}
                      onBlur={handleInputBlur}
                      placeholder="Search doctor by name or email..."
                      className={`${getInputClasses("doctor")} pl-10 pr-10`}
                      name="doctor"
                      onFocus={() => doctorSearchTerm.trim() && setShowDoctorDropdown(true)}
                      autoComplete="off"
                      aria-invalid={false}
                      aria-describedby={undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.doctor && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      )}
                      {false && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showDoctorDropdown ? (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>

                    {showDoctorDropdown && doctorSearchTerm.trim() && (
                      <div
                        ref={doctorDropdownRef}
                        className="absolute z-30 mt-1 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                        style={{
                          width: doctorContainerRef.current?.offsetWidth || "auto",
                        }}
                      >
                        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                          {filteredDoctors.length > 0 ? (
                            <span>Found {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? "s" : ""}</span>
                          ) : (
                            <span>No doctors found</span>
                          )}
                        </div>
                        <div className="overflow-y-auto max-h-56">
                          {loadingDoctors ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-gray-500">
                                <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-sm">Loading doctors...</span>
                              </div>
                            </div>
                          ) : doctorsError ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-red-500">
                                <ExclamationTriangleIcon className="h-10 w-10" />
                                <div>
                                  <span className="text-sm block">Failed to load doctors</span>
                                  <span className="text-xs">Please try again later</span>
                                </div>
                              </div>
                            </div>
                          ) : filteredDoctors.length === 0 ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-gray-500">
                                <UserIcon className="h-10 w-10 text-gray-300" />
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
                                  className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                                  onClick={() => handleDoctorSelect(doctor)}
                                  onMouseDown={(e) => e.preventDefault()}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-emerald-100 rounded-lg">
                                      <UserIcon className="h-4 w-4 text-emerald-600" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium text-gray-900 text-sm truncate">
                                        {highlightMatch(
                                          `${doctor.first_name || ""} ${doctor.last_name || ""}`.trim(),
                                          doctorSearchTerm
                                        )}
                                      </div>
                                      <div className="text-xs text-gray-500 truncate">
                                        {highlightMatch(doctor.email || "", doctorSearchTerm)}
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
                  {selectedDoctor && !showDoctorDropdown && formData.doctor && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">Selected Doctor</span>
                            <p className="text-sm text-green-800 font-medium">
                              {selectedDoctor.first_name || ""} {selectedDoctor.last_name || ""}
                            </p>
                            <p className="text-xs text-green-700">
                              {selectedDoctor.email || "No email provided"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateFormData({ doctor: "" });
                            setDoctorSearchTerm("");
                            setShowDoctorDropdown(false);
                          }}
                          className="p-1 hover:bg-green-200 rounded-full transition-colors"
                          title="Change doctor"
                        >
                          <XMarkIcon className="h-4 w-4 text-green-600" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Section Header */}
            <h4 className="text-sm font-medium text-gray-900">Chronic Conditions</h4>

            {/* Conditions List */}
            {formData.items.map((item, index) => (
              <div key={index} className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <HeartIcon className="h-4 w-4" />
                    Condition {index + 1}: {item.condition_name || 'Untitled'}
                  </h4>
                  {formData.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="p-1 hover:bg-red-100 rounded-full transition-colors"
                      title="Remove condition"
                    >
                      <TrashIcon className="h-4 w-4 text-red-600" />
                    </button>
                  )}
                </div>

                <div className="space-y-6">
                  {/* Basic Information */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor={`item_${index}_condition_name`} className="block text-sm font-medium text-gray-700">
                        Condition Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`item_${index}_condition_name`}
                          name="condition_name"
                          value={item.condition_name}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="Enter condition name"
                          className={`${getInputClasses("condition_name", true, index)} pl-10`}
                          aria-invalid={false}
                        />
                        <ClipboardDocumentIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor={`item_${index}_diagnosis_date`} className="block text-sm font-medium text-gray-700">
                        Diagnosis Date
                      </label>
                      <div className="relative">
                        <input
                          id={`item_${index}_diagnosis_date`}
                          name="diagnosis_date"
                          type="date"
                          value={item.diagnosis_date}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClasses("diagnosis_date", true, index)} pl-10`}
                        />
                        <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Status and Dates - 3 column layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label htmlFor={`item_${index}_severity`} className="block text-sm font-medium text-gray-700">
                        Severity <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id={`item_${index}_severity`}
                          name="severity"
                          value={item.severity}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClasses("severity", true, index)} pl-10`}
                        >
                          <option value="">Select severity...</option>
                          {SEVERITY_CHOICES.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ScaleIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor={`item_${index}_next_review_date`} className="block text-sm font-medium text-gray-700">
                        Next Review Date
                      </label>
                      <div className="relative">
                        <input
                          id={`item_${index}_next_review_date`}
                          name="next_review_date"
                          type="date"
                          value={item.next_review_date}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClasses("next_review_date", true, index)} pl-10`}
                        />
                        <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor={`item_${index}_status`} className="block text-sm font-medium text-gray-700">
                        Status <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id={`item_${index}_status`}
                          name="status"
                          value={item.status}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClasses("status", true, index)} pl-10`}
                        >
                          <option value="">Select status...</option>
                          {STATUS_CHOICES.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Treatment and Doctor */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label htmlFor={`item_${index}_current_treatment`} className="block text-sm font-medium text-gray-700">
                        Current Treatment
                      </label>
                      <textarea
                        id={`item_${index}_current_treatment`}
                        name="current_treatment"
                        value={item.current_treatment || ""}
                        onChange={(e) => handleInputChange(e, index)}
                        onBlur={(e) => handleInputBlur(e, index)}
                        rows={3}
                        placeholder="Describe current treatment plan..."
                        className={`${getInputClasses("current_treatment", true, index)} resize-none`}
                        maxLength={1000}
                      />
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          Optional details about current treatment
                        </p>
                        <p className="text-xs text-gray-500">
                          {(item.current_treatment || "").length}/1000 characters
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor={`item_${index}_managing_doctor`} className="block text-sm font-medium text-gray-700">
                          Managing Doctor
                        </label>
                        <div className="relative">
                          <input
                            id={`item_${index}_managing_doctor`}
                            name="managing_doctor"
                            value={item.managing_doctor || ""}
                            onChange={(e) => handleInputChange(e, index)}
                            onBlur={(e) => handleInputBlur(e, index)}
                            placeholder="Search doctor by name or email..."
                            className={`${getInputClasses("managing_doctor", true, index)} pl-10`}
                          />
                          <UserGroupIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label htmlFor={`item_${index}_last_review_date`} className="block text-sm font-medium text-gray-700">
                          Last Review Date
                        </label>
                        <div className="relative">
                          <input
                            id={`item_${index}_last_review_date`}
                            name="last_review_date"
                            type="date"
                            value={item.last_review_date}
                            onChange={(e) => handleInputChange(e, index)}
                            onBlur={(e) => handleInputBlur(e, index)}
                            className={`${getInputClasses("last_review_date", true, index)} pl-10`}
                          />
                          <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-2">
                      <InformationCircleIcon className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-900">Additional Notes</span>
                    </div>
                    <textarea
                      id={`item_${index}_notes`}
                      name="notes"
                      value={item.notes || ""}
                      onChange={(e) => handleInputChange(e, index)}
                      onBlur={(e) => handleInputBlur(e, index)}
                      rows={3}
                      placeholder="Enter any additional notes about this condition..."
                      className={`${getInputClasses("notes", true, index)} resize-none`}
                      maxLength={1000}
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-xs text-gray-500">
                        Optional notes for additional context
                      </p>
                      <p className="text-xs text-gray-500">
                        {(item.notes || "").length}/1000 characters
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Add Condition Button */}
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700 font-medium hover:bg-emerald-50 px-3 py-2 rounded-lg transition-all duration-200"
            >
              <PlusCircleIcon className="h-5 w-5" />
              Add Condition
            </button>


            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Chronic Condition Guidelines</h4>
                  <p className="text-sm text-blue-800">
                    Accurate chronic condition records help in providing better care and treatment planning. Ensure all
                    details are up-to-date and reflect the patient's current health status.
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
              disabled={isCreating || isSubmitting}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isCreating ||
                isSubmitting ||
                !formData.patient ||
                !formData.doctor ||
                formData.items.length === 0 ||
                formData.items.some((item) => !item.condition_name?.trim())
              }
              ref={submitButtonRef}
              onClick={handleSubmit}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {(isCreating || isSubmitting) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <PlusCircleIcon className="h-4 w-4" />
                  {initialData ? "Update Chronic Condition" : "Create Chronic Condition"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChronicConditionCreate;