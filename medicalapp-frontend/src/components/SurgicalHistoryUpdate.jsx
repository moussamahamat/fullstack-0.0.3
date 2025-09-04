import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import { useUpdateSurgeryMutation } from "../store/slices/surgeriesApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import { sanitizeToNull } from "../utils/sanitize";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  ScissorsIcon,
  UserIcon,
  BuildingOfficeIcon,
  UserCircleIcon,
  CalendarIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DocumentTextIcon,
  InformationCircleIcon,
  PencilIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  PlusCircleIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { getInputClasses, getTextareaClasses } from '../utils/formStyles';

// Validation utilities
const surgicalHistoryValidators = {
  validateHistoryData: (formData) => {
    const errors = {};
    let isValid = true;

    if (!formData.patient || formData.patient === "") {
      errors.patient = "Please select a patient";
      isValid = false;
    }

    if (!formData.doctor || formData.doctor === "") {
      errors.doctor = "Please select a doctor";
      isValid = false;
    }

    formData.items.forEach((item, index) => {
      const itemErrors = {};

      if (!item.procedure_date) {
        itemErrors.procedure_date = "Procedure date is required";
        isValid = false;
      } else {
        const procedureDate = new Date(item.procedure_date);
        if (isNaN(procedureDate.getTime())) {
          itemErrors.procedure_date = "Invalid date format";
          isValid = false;
        } else {
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          if (procedureDate > today) {
            itemErrors.procedure_date = "Procedure date cannot be in the future";
            isValid = false;
          }
          // Allow very old dates but warn if unreasonably old
          const hundredYearsAgo = new Date();
          hundredYearsAgo.setFullYear(hundredYearsAgo.getFullYear() - 100);
          if (procedureDate < hundredYearsAgo) {
            itemErrors.procedure_date = "Procedure date seems too old (more than 100 years ago)";
            isValid = false;
          }
        }
      }

      // Optional fields with reasonable limits (no minimum length required)
      if (item.hospital && item.hospital.trim().length > 500) {
        itemErrors.hospital = "Hospital name cannot exceed 500 characters";
        isValid = false;
      }

      if (item.surgeon && item.surgeon.trim().length > 500) {
        itemErrors.surgeon = "Surgeon name cannot exceed 500 characters";
        isValid = false;
      }

      if (item.indication && item.indication.trim().length > 2000) {
        itemErrors.indication = "Indication cannot exceed 2000 characters";
        isValid = false;
      }

      if (item.complications && item.complications.trim().length > 2000) {
        itemErrors.complications = "Complications cannot exceed 2000 characters";
        isValid = false;
      }

      if (item.outcome && item.outcome.trim().length > 2000) {
        itemErrors.outcome = "Outcome cannot exceed 2000 characters";
        isValid = false;
      }

      if (item.notes && item.notes.trim().length > 2000) {
        itemErrors.notes = "Notes cannot exceed 2000 characters";
        isValid = false;
      }

      if (Object.keys(itemErrors).length > 0) {
        errors[`item_${index}`] = itemErrors;
      }
    });

    return { errors, isValid };
  },

  validateField: (fieldName, value, index = null) => {
    let error = null;
    let isValid = true;

    switch (fieldName) {
      case "patient":
      case "doctor":
        if (!value || value === "") {
          error = `Please select a ${fieldName}`;
          isValid = false;
        }
        break;
      case "procedure_date":
        if (!value) {
          error = "Procedure date is required";
          isValid = false;
        } else {
          const procedureDate = new Date(value);
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          if (procedureDate > today) {
            error = "Procedure date cannot be in the future";
            isValid = false;
          }
        }
        break;
      case "hospital":
      case "surgeon":
        if (value && value.trim().length < 2) {
          error = `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} name must be at least 2 characters`;
          isValid = false;
        }
        break;
      case "indication":
      case "complications":
      case "outcome":
      case "notes":
        if (value && value.length > 1000) {
          error = `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be less than 1000 characters`;
          isValid = false;
        }
        break;
      default:
        break;
    }

    return { error, isValid };
  },

  transformHistoryForSubmission: (formData) => {
    return {
      patient: formData.patient,
      doctor: formData.doctor,
      items: formData.items.map(item => ({
        id: item.id,
        procedure_date: item.procedure_date,
        hospital: sanitizeToNull(item.hospital, { max: 255 }),
        surgeon: sanitizeToNull(item.surgeon, { max: 255 }),
        indication: sanitizeToNull(item.indication, { max: 1000, allowNewlines: true }),
        complications: sanitizeToNull(item.complications, { max: 1000, allowNewlines: true }),
        outcome: sanitizeToNull(item.outcome, { max: 1000, allowNewlines: true }),
        notes: sanitizeToNull(item.notes, { max: 1000, allowNewlines: true }),
      }))
    };
  }
};

// Error handling utilities
const surgicalHistoryErrorHandlers = {
  handleApiError: (error) => {
    if (error?.status === 400) {
      return "Invalid data provided. Please check your input and try again.";
    } else if (error?.status === 401) {
      return "You are not authorized to perform this action.";
    } else if (error?.status === 403) {
      return "You don't have permission to update surgical histories.";
    } else if (error?.status === 500) {
      return "Server error occurred. Please try again later.";
    } else if (error?.message) {
      return error.message;
    } else {
      return "An unexpected error occurred. Please try again.";
    }
  }
};

// Custom hooks for form validation
const useFormValidation = (formData) => {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateForm = useCallback(() => {
    const validation = surgicalHistoryValidators.validateHistoryData(formData);
    setErrors(validation.errors);
    return validation.isValid;
  }, [formData]);

  const validateField = useCallback((fieldName, value, index = null) => {
    const fieldValidation = surgicalHistoryValidators.validateField(fieldName, value);
    setErrors(prev => {
      const newErrors = { ...prev };
      if (index !== null) {
        const itemErrors = newErrors[`item_${index}`] || {};
        if (fieldValidation.error) {
          newErrors[`item_${index}`] = { ...itemErrors, [fieldName]: fieldValidation.error };
        } else {
          delete itemErrors[fieldName];
          if (Object.keys(itemErrors).length === 0) {
            delete newErrors[`item_${index}`];
          } else {
            newErrors[`item_${index}`] = itemErrors;
          }
        }
      } else {
        if (fieldValidation.error) {
          newErrors[fieldName] = fieldValidation.error;
        } else {
          delete newErrors[fieldName];
        }
      }
      return newErrors;
    });
    return fieldValidation.isValid;
  }, []);

  const markFieldTouched = useCallback((fieldName, index = null) => {
    setTouched(prev => {
      if (index !== null) {
        const itemTouched = prev[`item_${index}`] || {};
        return { ...prev, [`item_${index}`]: { ...itemTouched, [fieldName]: true } };
      }
      return { ...prev, [fieldName]: true };
    });
  }, []);

  const clearFieldError = useCallback((fieldName, index = null) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      if (index !== null) {
        const itemErrors = newErrors[`item_${index}`] || {};
        delete itemErrors[fieldName];
        if (Object.keys(itemErrors).length === 0) {
          delete newErrors[`item_${index}`];
        } else {
          newErrors[`item_${index}`] = itemErrors;
        }
      } else {
        delete newErrors[fieldName];
      }
      return newErrors;
    });
  }, []);

  return {
    errors,
    touched,
    setErrors,
    setTouched,
    validateForm,
    validateField,
    markFieldTouched,
    clearFieldError,
  };
};

// Custom hooks for form data
const useFormData = (surgicalHistory, initialUsers, initialDoctors) => {
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    items: [{
      id: null,
      procedure_date: "",
      hospital: "",
      surgeon: "",
      indication: "",
      complications: "",
      outcome: "",
      notes: "",
    }],
  });

  useEffect(() => {
    if (surgicalHistory && initialUsers.length > 0 && initialDoctors.length > 0) {
      setFormData({
        patient: String(surgicalHistory.patient || ""),
        doctor: String(surgicalHistory.doctor || ""),
        items: surgicalHistory.items.map(item => ({
          id: item.id || null,
          procedure_date: String(item.procedure_date || ""),
          hospital: String(item.hospital || ""),
          surgeon: String(item.surgeon || ""),
          indication: String(item.indication || ""),
          complications: String(item.complications || ""),
          outcome: String(item.outcome || ""),
          notes: String(item.notes || ""),
        })),
      });
    }
  }, [surgicalHistory, initialUsers, initialDoctors]);

  const updateFormData = useCallback((updates) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  const updateItem = useCallback((index, updates) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, ...updates } : item
      ),
    }));
  }, []);

  const addItem = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, {
        id: null,
        procedure_date: "",
        hospital: "",
        surgeon: "",
        indication: "",
        complications: "",
        outcome: "",
        notes: "",
      }],
    }));
  }, []);

  const removeItem = useCallback((index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  }, []);

  return { formData, updateFormData, updateItem, addItem, removeItem };
};

const SurgicalHistoryUpdate = ({ surgicalHistory, closeModal }) => {
  // Refs
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const doctorDropdownRef = useRef(null);

  // Use the custom click outside hook
  useClickOutside(modalRef, closeModal, [patientDropdownRef, doctorDropdownRef]);

  // API hooks
  const {
    data: usersResponse = {},
    isLoading: loadingUsers,
    error: usersError,
  } = useGetUsersQuery();
  const {
    data: doctorsResponse = {},
    isLoading: loadingDoctors,
    error: doctorsError,
  } = useGetDoctorsQuery();

  // Process API data
  const users = useMemo(() => {
    if (Array.isArray(usersResponse)) return usersResponse;
    if (usersResponse?.results) return usersResponse.results;
    if (usersResponse?.data) return usersResponse.data;
    return [];
  }, [usersResponse]);

  const doctors = useMemo(() => {
    if (Array.isArray(doctorsResponse)) return doctorsResponse;
    if (doctorsResponse?.results) return doctorsResponse.results;
    if (doctorsResponse?.data) return doctorsResponse.data;
    return [];
  }, [doctorsResponse]);

  const patients = useMemo(() => {
    if (!Array.isArray(users)) return [];
    return users.filter(
      (u) =>
        u &&
        u.role &&
        (u.role.toLowerCase() === "patient" ||
          u.role.toLowerCase() === "patients") &&
        u.is_active !== false
    );
  }, [users]);

  // Custom hooks
  const { formData, updateFormData, updateItem, addItem, removeItem } = useFormData(surgicalHistory, users, doctors);
  const {
    errors,
    touched,
    setErrors,
    setTouched,
    validateForm,
    validateField,
    markFieldTouched,
    clearFieldError,
  } = useFormValidation(formData);

  // Local state
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation timers
  const validationTimers = useRef({});

  // Initialize search terms
  useEffect(() => {
    if (surgicalHistory && users.length > 0 && doctors.length > 0) {
      const patientUser = users.find((u) => String(u.id) === String(surgicalHistory.patient));
      const doctorUser = doctors.find((d) => String(d.id) === String(surgicalHistory.doctor));
      setPatientSearchTerm(
        patientUser ? `${patientUser.first_name} ${patientUser.last_name}` :
        surgicalHistory.patient_name || ""
      );
      setDoctorSearchTerm(
        doctorUser ? `${doctorUser.first_name} ${doctorUser.last_name}` :
        surgicalHistory.doctor_name || ""
      );
    }
  }, [surgicalHistory, users, doctors]);

  // Filtered patients and doctors
  const filteredPatients = useMemo(() => {
    if (!Array.isArray(patients) || !patientSearchTerm) return [];
    const term = patientSearchTerm.toLowerCase();
    return patients
      .filter((patient) => {
        if (!patient) return false;
        const fullName = `${patient.first_name || ""} ${patient.last_name || ""}`.toLowerCase();
        const email = (patient.email || "").toLowerCase();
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
  }, [patientSearchTerm, patients]);

  const filteredDoctors = useMemo(() => {
    if (!Array.isArray(doctors) || !doctorSearchTerm) return [];
    const term = doctorSearchTerm.toLowerCase();
    return doctors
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

  // Selected patient and doctor
  const selectedPatient = useMemo(
    () => users.find((user) => String(user?.id) === String(formData.patient)),
    [users, formData.patient]
  );
  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => String(doctor?.id) === String(formData.doctor)),
    [doctors, formData.doctor]
  );

  // No role-based prefill/locking

  // Utility functions
  const getInputClassesForField = useCallback((fieldName, index = null) => {
    const errorKey = index !== null ? `item_${index}` : fieldName;
    const errorObj = index !== null
      ? { [`item_${index}`]: errors[`item_${index}`] }
      : { [fieldName]: errors[fieldName] };
    const touchedObj = index !== null
      ? { [`item_${index}`]: touched[`item_${index}`] }
      : { [fieldName]: touched[fieldName] };

    return index !== null
      ? getTextareaClasses(`item_${index}`, errorObj, touchedObj)
      : getInputClasses(fieldName, errorObj, touchedObj);
  }, [errors, touched]);


  // Event handlers
  const handleInputChange = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;
      if (validationTimers.current[`${name}_${index || 'global'}`]) {
        clearTimeout(validationTimers.current[`${name}_${index || 'global'}`]);
      }

      if (index !== null) {
        updateItem(index, { [name]: value });
        clearFieldError(name, index);
      } else {
        updateFormData({ [name]: value });
        clearFieldError(name);
      }

      if ((index !== null ? touched[`item_${index}`]?.[name] : touched[name])) {
        validationTimers.current[`${name}_${index || 'global'}`] = setTimeout(() => {
          validateField(name, value, index);
        }, 800);
      }
    },
    [updateFormData, updateItem, clearFieldError, validateField, touched]
  );

  const handleInputBlur = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;
      if (validationTimers.current[`${name}_${index || 'global'}`]) {
        clearTimeout(validationTimers.current[`${name}_${index || 'global'}`]);
      }
      markFieldTouched(name, index);
      setTimeout(() => {
        validateField(name, value, index);
      }, 100);
    },
    [markFieldTouched, validateField]
  );

  const handlePatientSelect = useCallback((patient) => {
    updateFormData({ patient: String(patient.id) });
    setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setShowPatientDropdown(false);
    clearFieldError('patient');
  }, [updateFormData, clearFieldError]);

  const handleDoctorSelect = useCallback((doctor) => {
    updateFormData({ doctor: String(doctor.id) });
    setDoctorSearchTerm(`${doctor.first_name} ${doctor.last_name}`);
    setShowDoctorDropdown(false);
    clearFieldError('doctor');
  }, [updateFormData, clearFieldError]);

  const debouncedPatientSearch = useCallback(
    debounce((term) => {
      setPatientSearchTerm(term);
      setShowPatientDropdown(term.length > 0);
    }, 300),
    []
  );

  const debouncedDoctorSearch = useCallback(
    debounce((term) => {
      setDoctorSearchTerm(term);
      setShowDoctorDropdown(term.length > 0);
    }, 300),
    []
  );

  const handlePatientSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedPatientSearch(value);
      if (value === "") {
        updateFormData({ patient: "" });
        setShowPatientDropdown(false);
      }
      clearFieldError('patient');
    },
    [debouncedPatientSearch, updateFormData, clearFieldError]
  );

  const handleDoctorSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedDoctorSearch(value);
      if (value === "") {
        updateFormData({ doctor: "" });
        setShowDoctorDropdown(false);
      }
      clearFieldError('doctor');
    },
    [debouncedDoctorSearch, updateFormData, clearFieldError]
  );

  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(
      `(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi"
    );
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

  // API mutation hooks
  const [updateSurgery, { isLoading: isUpdating }] = useUpdateSurgeryMutation();

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTouched({
      patient: true,
      doctor: true,
      ...formData.items.reduce((acc, _, index) => ({
        ...acc,
        [`item_${index}`]: {
          procedure_date: true,
          hospital: true,
          surgeon: true,
          indication: true,
          complications: true,
          outcome: true,
          notes: true,
        }
      }), {})
    });

    if (!validateForm()) {
      setIsSubmitting(false);
      toast.error("Please fix the validation errors before submitting");

      setTimeout(() => {
        if (errors.patient) {
          patientSearchRef.current?.focus();
        } else if (errors.doctor) {
          doctorSearchRef.current?.focus();
        } else {
          const firstErrorItemIndex = Object.keys(errors)
            .find(key => key.startsWith('item_'));
          if (firstErrorItemIndex) {
            const itemIndex = parseInt(firstErrorItemIndex.split('_')[1]);
            const firstErrorField = Object.keys(errors[firstErrorItemIndex])[0];
            document.querySelector(`[name="${firstErrorField}_${itemIndex}"]`)?.focus();
          }
        }
      }, 100);
      return;
    }

    const transformedData = surgicalHistoryValidators.transformHistoryForSubmission(formData);
    const loadingToastId = showLoading("Updating surgical history...");

    try {
      await updateSurgery({
        id: surgicalHistory.id,
        ...transformedData,
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Surgical history updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      const errorMessage = surgicalHistoryErrorHandlers.handleApiError(error);
      showError(errorMessage);

      if (error?.data && typeof error.data === "object") {
        const apiErrors = {};
        Object.keys(error.data).forEach((field) => {
          apiErrors[field] = Array.isArray(error.data[field])
            ? error.data[field][0]
            : error.data[field];
        });
        setErrors((prev) => ({ ...prev, ...apiErrors }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cleanup timers
  useEffect(() => {
    return () => {
      Object.values(validationTimers.current).forEach(timer => {
        if (timer) clearTimeout(timer);
      });
      debouncedPatientSearch.cancel();
      debouncedDoctorSearch.cancel();
    };
  }, [debouncedPatientSearch, debouncedDoctorSearch]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-8 pb-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-300 border border-gray-100"
      >
        {/* Header */}
        <div className="relative bg-white text-gray-900 px-6 py-4 flex-shrink-0 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                <ScissorsIcon className="h-5 w-5 text-emerald-700" />
              </div>
              <div>
                <h3 id="modal-title" className="text-lg font-semibold">
                  Update Surgical History
                </h3>
                {/* Completion UI removed as requested */}
              </div>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200 border border-gray-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto">
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Error Summary */}
            {Object.keys(errors).length > 0 && isSubmitting && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-red-900">
                      Please fix the following errors:
                    </h4>
                    <ul className="mt-2 text-sm text-red-700 list-disc list-inside space-y-1">
                      {Object.entries(errors).map(([key, error]) => (
                        <li key={key}>
                          {key.startsWith('item_')
                            ? Object.entries(error).map(([field, msg]) => (
                                <span key={`${key}_${field}`}>
                                  Item {parseInt(key.split('_')[1]) + 1} {field}: {msg}
                                </span>
                              ))
                            : `${key}: ${error}`}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Patient & Doctor Selection (Unified) */}
            <div className="border border-gray-200 rounded-xl p-4 bg-white">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <ClipboardDocumentListIcon className="h-4 w-4 text-emerald-700" />
                </div>
                <h4 className="text-sm font-medium text-gray-800">
                  Patient and Doctor <span className="text-emerald-600">*</span>
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Doctor Selection */}
                <div className="space-y-2 relative">
                  <label htmlFor="doctor-search" className="block text-sm font-medium text-gray-700">
                    Doctor <span className="text-emerald-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      ref={doctorSearchRef}
                      value={doctorSearchTerm}
                      onChange={handleDoctorSearchChange}
                      onBlur={(e) => handleInputBlur(e)}
                      placeholder="Search by name or email..."
                      className={`${getInputClassesForField("doctor")} pl-10 pr-10`}
                      name="doctor"
                      onFocus={() => {
                        if (doctorSearchTerm.length > 0) {
                          setShowDoctorDropdown(true);
                        }
                      }}
                      autoComplete="off"
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {touched.doctor && !errors.doctor && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      )}
                      {errors.doctor && touched.doctor && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showDoctorDropdown ? (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                    {showDoctorDropdown && doctorSearchTerm && (
                      <div
                        ref={doctorDropdownRef}
                        className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                      >
                        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                          {filteredDoctors.length > 0 ? (
                            <span>
                              Found {filteredDoctors.length} doctor
                              {filteredDoctors.length !== 1 ? "s" : ""}
                            </span>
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
                          ) : filteredDoctors.length === 0 ? (
                            <div className="px-4 py-8 text-center">
                              <div className="flex flex-col items-center gap-3 text-gray-500">
                                <UserIcon className="h-10 w-10 text-gray-300" />
                                <div>
                                  <span className="text-sm block">No doctors found</span>
                                  <span className="text-xs text-gray-400">Try searching with different keywords</span>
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
                                        {highlightMatch(`${doctor.first_name} ${doctor.last_name}`, doctorSearchTerm)}
                                      </div>
                                      <div className="text-xs text-gray-500 truncate">
                                        {highlightMatch(doctor.email, doctorSearchTerm)}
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
                  {errors.doctor && touched.doctor && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.doctor}
                    </p>
                  )}
                </div>

                {/* Patient Selection */}
                <div className="space-y-2 relative">
                  <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                    Patient <span className="text-emerald-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="patient-search"
                      type="text"
                      ref={patientSearchRef}
                      value={patientSearchTerm}
                      onChange={handlePatientSearchChange}
                      onBlur={(e) => handleInputBlur(e)}
                      placeholder="Search by name or email..."
                      className={`${getInputClassesForField("patient")} pl-10 pr-10`}
                      name="patient"
                      onFocus={() => {
                        if (patientSearchTerm.length > 0) {
                          setShowPatientDropdown(true);
                        }
                      }}
                      autoComplete="off"
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {touched.patient && !errors.patient && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      )}
                      {errors.patient && touched.patient && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showPatientDropdown ? (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                    {showPatientDropdown && patientSearchTerm && (
                      <div
                        ref={patientDropdownRef}
                        className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                      >
                        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                          {filteredPatients.length > 0 ? (
                            <span>
                              Found {filteredPatients.length} patient
                              {filteredPatients.length !== 1 ? "s" : ""}
                            </span>
                          ) : (
                            <span>No patients found</span>
                          )}
                        </div>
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
                                  <span className="text-xs text-gray-400">Try searching with different keywords</span>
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
                                        {highlightMatch(`${patient.first_name} ${patient.last_name}`, patientSearchTerm)}
                                      </div>
                                      <div className="text-xs text-gray-500 truncate">
                                        {highlightMatch(patient.email, patientSearchTerm)}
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
                  {errors.patient && touched.patient && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.patient}
                    </p>
                  )}
                </div>
              </div>

              {/* Selected Confirmations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {selectedDoctor && !showDoctorDropdown && formData.doctor && (
                  <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <span className="text-xs font-medium text-green-900">Selected Doctor</span>
                          <p className="text-xs text-green-800 font-medium">{selectedDoctor.first_name} {selectedDoctor.last_name}</p>
                          <p className="text-xs text-green-700">{selectedDoctor.email}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { updateFormData({ doctor: "" }); setDoctorSearchTerm(""); }}
                        className="p-1 hover:bg-green-200 rounded-full transition-colors"
                        title="Change doctor"
                      >
                        <XMarkIcon className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  </div>
                )}
                {selectedPatient && !showPatientDropdown && formData.patient && (
                  <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <span className="text-xs font-medium text-green-900">Selected Patient</span>
                          <p className="text-xs text-green-800 font-medium">{selectedPatient.first_name} {selectedPatient.last_name}</p>
                          <p className="text-xs text-green-700">{selectedPatient.email}{selectedPatient.age && ` • Age: ${selectedPatient.age}`}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { updateFormData({ patient: "" }); setPatientSearchTerm(""); }}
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

            {/* Surgical History Items */}
            <div className="space-y-6">
              {formData.items.map((item, index) => (
                <div key={index} className="space-y-4 border border-gray-200 rounded-xl p-6 bg-gray-50 relative">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                      <ScissorsIcon className="h-4 w-4 text-emerald-600" />
                      Surgical Procedure {index + 1}
                    </h4>
                    {formData.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="p-1 hover:bg-red-100 rounded-full transition-colors"
                        title="Remove item"
                      >
                        <TrashIcon className="h-4 w-4 text-red-600" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Procedure Date */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`procedure_date_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Procedure Date <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`procedure_date_${index}`}
                          name={`procedure_date_${index}`}
                          type="date"
                          value={item.procedure_date}
                          onChange={(e) => handleInputChange({
                            target: { name: 'procedure_date', value: e.target.value }
                          }, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClassesForField("procedure_date", index)} pl-10`}
                        />
                        <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {touched[`item_${index}`]?.procedure_date && !errors[`item_${index}`]?.procedure_date && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {errors[`item_${index}`]?.procedure_date && touched[`item_${index}`]?.procedure_date && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {errors[`item_${index}`]?.procedure_date && touched[`item_${index}`]?.procedure_date && (
                        <p className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`item_${index}`].procedure_date}
                        </p>
                      )}
                    </div>

                    {/* Hospital */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`hospital_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Hospital/Facility
                      </label>
                      <div className="relative">
                        <input
                          id={`hospital_${index}`}
                          name={`hospital_${index}`}
                          type="text"
                          value={item.hospital}
                          onChange={(e) => handleInputChange({
                            target: { name: 'hospital', value: e.target.value }
                          }, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="Enter hospital or facility name"
                          className={`${getInputClassesForField("hospital", index)} pl-10`}
                        />
                        <BuildingOfficeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {touched[`item_${index}`]?.hospital && !errors[`item_${index}`]?.hospital && item.hospital && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {errors[`item_${index}`]?.hospital && touched[`item_${index}`]?.hospital && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {errors[`item_${index}`]?.hospital && touched[`item_${index}`]?.hospital && (
                        <p className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`item_${index}`].hospital}
                        </p>
                      )}
                    </div>

                    {/* Surgeon */}
                    <div className="space-y-2 md:col-span-2">
                      <label
                        htmlFor={`surgeon_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Surgeon Name
                      </label>
                      <div className="relative">
                        <input
                          id={`surgeon_${index}`}
                          name={`surgeon_${index}`}
                          type="text"
                          value={item.surgeon}
                          onChange={(e) => handleInputChange({
                            target: { name: 'surgeon', value: e.target.value }
                          }, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="Enter surgeon's name"
                          className={`${getInputClassesForField("surgeon", index)} pl-10`}
                        />
                        <UserCircleIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {touched[`item_${index}`]?.surgeon && !errors[`item_${index}`]?.surgeon && item.surgeon && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {errors[`item_${index}`]?.surgeon && touched[`item_${index}`]?.surgeon && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {errors[`item_${index}`]?.surgeon && touched[`item_${index}`]?.surgeon && (
                        <p className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`item_${index}`].surgeon}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Clinical Details */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label
                        htmlFor={`indication_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Indication for Surgery
                      </label>
                      <textarea
                        id={`indication_${index}`}
                        name={`indication_${index}`}
                        value={item.indication}
                        onChange={(e) => handleInputChange({
                          target: { name: 'indication', value: e.target.value }
                        }, index)}
                        onBlur={(e) => handleInputBlur(e, index)}
                        placeholder="Enter the reason/indication for the surgical procedure..."
                        rows="3"
                        className={`${getInputClassesForField("indication", index)}`}
                        maxLength={1000}
                      />
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          Describe the reason for the surgery
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.indication.length}/1000 characters
                        </p>
                      </div>
                      {errors[`item_${index}`]?.indication && touched[`item_${index}`]?.indication && (
                        <p className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`item_${index}`].indication}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label
                          htmlFor={`complications_${index}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Complications
                        </label>
                        <textarea
                          id={`complications_${index}`}
                          name={`complications_${index}`}
                          value={item.complications}
                          onChange={(e) => handleInputChange({
                            target: { name: 'complications', value: e.target.value }
                          }, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="Record any complications that occurred..."
                          rows="3"
                          className={`${getInputClassesForField("complications", index)}`}
                          maxLength={1000}
                        />
                        <div className="flex justify-between items-center">
                          <p className="text-xs text-gray-500">
                            Optional complications details
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.complications.length}/1000 characters
                          </p>
                        </div>
                        {errors[`item_${index}`]?.complications && touched[`item_${index}`]?.complications && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].complications}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor={`outcome_${index}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Outcome
                        </label>
                        <textarea
                          id={`outcome_${index}`}
                          name={`outcome_${index}`}
                          value={item.outcome}
                          onChange={(e) => handleInputChange({
                            target: { name: 'outcome', value: e.target.value }
                          }, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="Describe the surgical outcome..."
                          rows="3"
                          className={`${getInputClassesForField("outcome", index)}`}
                          maxLength={1000}
                        />
                        <div className="flex justify-between items-center">
                          <p className="text-xs text-gray-500">
                            Optional outcome details
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.outcome.length}/1000 characters
                          </p>
                        </div>
                        {errors[`item_${index}`]?.outcome && touched[`item_${index}`]?.outcome && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].outcome}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor={`notes_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Additional Notes
                      </label>
                      <textarea
                        id={`notes_${index}`}
                        name={`notes_${index}`}
                        value={item.notes}
                        onChange={(e) => handleInputChange({
                          target: { name: 'notes', value: e.target.value }
                        }, index)}
                        onBlur={(e) => handleInputBlur(e, index)}
                        placeholder="Add any additional notes or observations..."
                        rows="3"
                        className={`${getInputClassesForField("notes", index)}`}
                        maxLength={1000}
                      />
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          Optional additional notes
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.notes.length}/1000 characters
                        </p>
                      </div>
                      {errors[`item_${index}`]?.notes && touched[`item_${index}`]?.notes && (
                        <p className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`item_${index}`].notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addItem}
                className="w-full px-5 py-2.5 text-sm bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg transition-all duration-200 font-medium flex items-center justify-center gap-2"
              >
                <PlusCircleIcon className="h-4 w-4" />
                Add Another Procedure
              </button>
            </div>

            {/* Information Box */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-emerald-900 mb-1">
                    Surgical History Guidelines
                  </h4>
                  <ul className="text-sm text-emerald-800 space-y-1">
                    <li>• Ensure accurate procedure date and patient selection</li>
                    <li>• Include hospital and surgeon details if known</li>
                    <li>• Provide indication, complications, and outcome where applicable</li>
                    <li>• Add relevant notes for clinical context</li>
                  </ul>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Required fields:</span> Patient, Doctor, Procedure Date
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={isUpdating || isSubmitting}
                className="w-full sm:w-auto px-5 py-2.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={
                  isUpdating ||
                  isSubmitting ||
                  !formData.patient ||
                  !formData.doctor ||
                  formData.items.some(item => !item.procedure_date)
                }
                className="w-full sm:w-auto px-5 py-2.5 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isUpdating || isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <PencilIcon className="h-4 w-4" />
                    Update Surgical History
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SurgicalHistoryUpdate;