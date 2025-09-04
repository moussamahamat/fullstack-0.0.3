import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import {
  useUpdatePrescriptionMutation,
  usePatchPrescriptionMutation,
  prescriptionValidators,
  prescriptionErrorHandlers,
} from "../store/slices/prescriptionApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  PlusCircleIcon,
  DocumentDuplicateIcon,
  UserIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CubeIcon,
  ClipboardDocumentListIcon,
  TrashIcon,
  CheckCircleIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";

// Custom hooks for better organization (same as create component)
const useFormValidation = (formData) => {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateForm = useCallback(() => {
    const validation = prescriptionValidators.validatePrescriptionData(formData);
    setErrors(validation.errors);
    return validation.isValid;
  }, [formData]);

  const validateField = useCallback((fieldPath, value) => {
    const pathParts = fieldPath.split('.');
    const fieldName = pathParts[pathParts.length - 1];

    const fieldValidation = prescriptionValidators.validateField(fieldName, value);

    setErrors(prev => {
      const newErrors = { ...prev };
      if (pathParts.length > 1) {
        const [category, index] = pathParts;
        if (!newErrors[`${category}_${index}`]) {
          newErrors[`${category}_${index}`] = {};
        }
        if (fieldValidation.error) {
          newErrors[`${category}_${index}`][fieldName] = fieldValidation.error;
        } else {
          delete newErrors[`${category}_${index}`][fieldName];
          if (Object.keys(newErrors[`${category}_${index}`]).length === 0) {
            delete newErrors[`${category}_${index}`];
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

  const markFieldTouched = useCallback((fieldPath) => {
    setTouched(prev => {
      const pathParts = fieldPath.split('.');
      if (pathParts.length > 1) {
        const [category, index] = pathParts;
        const fieldName = pathParts[pathParts.length - 1];
        return {
          ...prev,
          [`${category}_${index}`]: {
            ...prev[`${category}_${index}`],
            [fieldName]: true,
          },
        };
      } else {
        return { ...prev, [fieldPath]: true };
      }
    });
  }, []);

  const clearFieldError = useCallback((fieldPath) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      const pathParts = fieldPath.split('.');

      if (pathParts.length > 1) {
        const [category, index] = pathParts;
        const fieldName = pathParts[pathParts.length - 1];
        if (newErrors[`${category}_${index}`]) {
          delete newErrors[`${category}_${index}`][fieldName];
          if (Object.keys(newErrors[`${category}_${index}`]).length === 0) {
            delete newErrors[`${category}_${index}`];
          }
        }
      } else {
        delete newErrors[fieldPath];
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

const useFormData = (prescription, initialUsers, initialDoctors) => {
  const [formData, setFormData] = useState({
    doctor: "",
    patient: "",
    appointment: null,
    instructions: "",
    is_repeatable: false,
    max_repeats: 0,
    is_active: true,
    medications: [prescriptionValidators.createEmptyMedication()],
  });

  // Initialize form data when prescription data is available
  useEffect(() => {
    if (prescription && initialUsers && initialDoctors) {
      setFormData({
        doctor: prescription.doctor || "",
        patient: prescription.patient || "",
        appointment: prescription.appointment || null,
        instructions: prescription.instructions || "",
        is_repeatable: prescription.is_repeatable || false,
        max_repeats: prescription.max_repeats || 0,
        is_active: prescription.is_active !== undefined ? prescription.is_active : true,
        medications: prescription.medications?.length > 0
          ? prescription.medications.map(med => ({
              id: med.id,
              medication: med.medication || "",
              dosage: med.dosage || "",
              frequency: med.frequency || "",
              duration_days: med.duration_days || "",
              instructions: med.instructions || "",
              start_date: med.start_date || "",
              is_chronic: med.is_chronic || false,
            }))
          : [prescriptionValidators.createEmptyMedication()],
      });
    }
  }, [prescription, initialUsers, initialDoctors]);

  const updateFormData = useCallback((updates) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  const updateMedication = useCallback((index, updates) => {
    setFormData(prev => ({
      ...prev,
      medications: prev.medications.map((med, i) =>
        i === index ? { ...med, ...updates } : med
      ),
    }));
  }, []);

  const addMedication = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      medications: [
        ...prev.medications,
        prescriptionValidators.createEmptyMedication(),
      ],
    }));
  }, []);

  const removeMedication = useCallback((index) => {
    setFormData(prev => ({
      ...prev,
      medications: prev.medications.filter((_, i) => i !== index),
    }));
  }, []);

  const duplicateMedication = useCallback((index) => {
    setFormData(prev => {
      const medicationToDuplicate = { ...prev.medications[index] };
      return {
        ...prev,
        medications: [
          ...prev.medications.slice(0, index + 1),
          {
            ...medicationToDuplicate,
            medication: `${medicationToDuplicate.medication} (Copy)`,
            id: undefined, // Remove ID for new medication
          },
          ...prev.medications.slice(index + 1),
        ],
      };
    });
  }, []);

  return {
    formData,
    updateFormData,
    updateMedication,
    addMedication,
    removeMedication,
    duplicateMedication,
    setFormData,
  };
};

const PrescriptionUpdate = ({ prescription, closeModal }) => {
  // Refs
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const doctorDropdownRef = useRef(null);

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
  const {
    formData,
    updateFormData,
    updateMedication,
    addMedication,
    removeMedication,
    duplicateMedication,
    setFormData,
  } = useFormData(prescription, users, doctors);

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
  const [searchTerm, setSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation timers for debounced validation
  const validationTimers = useRef({});

  useClickOutside(modalRef, closeModal, [patientDropdownRef, doctorDropdownRef]);

  // Helpers: sanitize error messages and normalize values before submission
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  const normalizeString = useCallback((val, maxLen = 200, allowCharsRegex = /[\s\S]/g) => {
    if (val === null || val === undefined) return "";
    const trimmed = String(val).trim().replace(/[<>"'`]/g, "");
    const safe = (trimmed.match(allowCharsRegex) || []).join("");
    return safe.slice(0, maxLen);
  }, []);

  const normalizeFormData = useCallback((data) => {
    return {
      ...data,
      instructions: normalizeString(data.instructions, 1000),
      max_repeats: Number.isFinite(Number(data.max_repeats)) ? Number(data.max_repeats) : 0,
      medications: (data.medications || []).map((m) => ({
        ...m,
        medication: normalizeString(m.medication, 100, /[\w\s.,()\-\/+]/g),
        dosage: normalizeString(m.dosage, 50, /[\w\s./\-]/g),
        frequency: normalizeString(m.frequency, 100, /[\w\s.,()\-\/+]/g),
        duration_days: Number.isFinite(Number(m.duration_days)) ? Number(m.duration_days) : "",
        instructions: normalizeString(m.instructions, 500),
      })),
    };
  }, [normalizeString]);

  // Initialize search terms when data is available
  useEffect(() => {
    if (prescription && users.length > 0) {
      const patientUser = users.find((u) => u.id === prescription.patient);
      setSearchTerm(
        patientUser ? `${patientUser.first_name} ${patientUser.last_name}` : ""
      );
    }
  }, [prescription, users]);

  useEffect(() => {
    if (prescription && doctors.length > 0) {
      const doctorUser = doctors.find((u) => u.id === prescription.doctor);
      setDoctorSearchTerm(
        doctorUser ? `Dr. ${doctorUser.first_name} ${doctorUser.last_name}` : ""
      );
    }
  }, [prescription, doctors]);

  // Filtered data for dropdowns
  const filteredDoctors = useMemo(() => {
    if (!Array.isArray(doctors) || !doctorSearchTerm) return [];
    const term = doctorSearchTerm.toLowerCase();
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
  }, [doctorSearchTerm, doctors]);

  const filteredPatients = useMemo(() => {
    if (!Array.isArray(patients) || !searchTerm) return [];
    const term = searchTerm.toLowerCase();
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
  }, [searchTerm, patients]);

  // Selected entities
  const selectedPatient = useMemo(
    () => users.find((user) => user?.id === formData.patient),
    [users, formData.patient]
  );

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor?.id === formData.doctor),
    [doctors, formData.doctor]
  );



  // Utility functions
  const getFieldPath = (fieldName, medIndex = null) => {
    return medIndex !== null ? `medication.${medIndex}.${fieldName}` : fieldName;
  };

  const getErrorKey = (fieldName, medIndex = null) => {
    return medIndex !== null ? `medication_${medIndex}` : fieldName;
  };

  const hasFieldError = (fieldName, medIndex = null) => {
    const errorKey = getErrorKey(fieldName, medIndex);
    if (medIndex !== null) {
      return errors[errorKey]?.[fieldName] && touched[errorKey]?.[fieldName];
    }
    return errors[errorKey] && touched[errorKey];
  };

  const hasFieldSuccess = (fieldName, medIndex = null) => {
    const errorKey = getErrorKey(fieldName, medIndex);
    if (medIndex !== null) {
      return touched[errorKey]?.[fieldName] && !errors[errorKey]?.[fieldName];
    }
    return touched[errorKey] && !errors[errorKey];
  };

  const getInputClasses = (fieldName, medIndex = null) => {
    const hasError = hasFieldError(fieldName, medIndex);
    const hasSuccess = hasFieldSuccess(fieldName, medIndex);

    if (hasError) {
      return 'form-input-professional form-input-error';
    } else if (hasSuccess) {
      return 'form-input-professional form-input-success';
    }
    return 'form-input-professional';
  };

  // Event handlers with improved validation timing
  const handleInputChange = useCallback(
    (e, medIndex = null) => {
      const { name, value, type, checked } = e.target;
      const finalValue = type === "checkbox" ? checked : value;
      const fieldPath = getFieldPath(name, medIndex);

      // Clear any existing validation timer for this field
      if (validationTimers.current[fieldPath]) {
        clearTimeout(validationTimers.current[fieldPath]);
      }

      // Update form data immediately
      if (medIndex !== null) {
        updateMedication(medIndex, { [name]: finalValue });
      } else {
        updateFormData({ [name]: finalValue });
      }

      // Clear error immediately when user starts typing (for better UX)
      clearFieldError(fieldPath);

      // Only validate after user stops typing for 800ms and field is already touched
      const errorKey = getErrorKey(name, medIndex);
      const isFieldTouched = medIndex !== null
        ? touched[errorKey]?.[name]
        : touched[errorKey];

      if (isFieldTouched) {
        validationTimers.current[fieldPath] = setTimeout(() => {
          validateField(fieldPath, finalValue);
        }, 800);
      }
    },
    [updateFormData, updateMedication, clearFieldError, validateField, touched]
  );

  const handleInputBlur = useCallback(
    (e, medIndex = null) => {
      const { name, value } = e.target;
      const fieldPath = getFieldPath(name, medIndex);

      // Clear any pending validation timer
      if (validationTimers.current[fieldPath]) {
        clearTimeout(validationTimers.current[fieldPath]);
      }

      // Mark field as touched
      markFieldTouched(fieldPath);

      // Validate immediately on blur
      setTimeout(() => {
        validateField(fieldPath, value);
      }, 100);
    },
    [markFieldTouched, validateField]
  );

  // Selection handlers
  const handlePatientSelect = useCallback((patient) => {
    updateFormData({ patient: patient.id });
    setSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setShowPatientDropdown(false);
    clearFieldError('patient');
  }, [updateFormData, clearFieldError]);

  const handleDoctorSelect = useCallback((doctor) => {
    updateFormData({ doctor: doctor.id });
    setDoctorSearchTerm(`Dr. ${doctor.first_name} ${doctor.last_name}`);
    setShowDoctorDropdown(false);
    clearFieldError('doctor');
  }, [updateFormData, clearFieldError]);

  const handleRemoveMedication = useCallback(
    (index) => {
      if (formData.medications.length === 1) {
        toast.error("At least one medication is required");
        return;
      }
      removeMedication(index);

      // Clean up errors and touched state
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[`medication_${index}`];
        return newErrors;
      });

      setTouched((prev) => {
        const newTouched = { ...prev };
        delete newTouched[`medication_${index}`];
        return newTouched;
      });
    },
    [formData.medications.length, removeMedication, setErrors, setTouched]
  );

  // Search handlers
  const debouncedPatientSearch = useCallback(
    debounce((term) => {
      setSearchTerm(term);
      setShowPatientDropdown(term.length > 0);
    }, 100),
    []
  );

  const debouncedDoctorSearch = useCallback(
    debounce((term) => {
      setDoctorSearchTerm(term);
      setShowDoctorDropdown(term.length > 0);
    }, 100),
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

  // Highlight search matches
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
  const [updatePrescription, { isLoading: isUpdating }] = useUpdatePrescriptionMutation();
  const [patchPrescription, { isLoading: isPatching }] = usePatchPrescriptionMutation();

  // Form submission handler - SIMPLIFIED VERSION
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Mark all fields as touched for validation
    const newTouched = {
      patient: true,
      doctor: true,
      instructions: true,
    };
    formData.medications.forEach((_, index) => {
      newTouched[`medication_${index}`] = {
        medication: true,
        dosage: true,
        frequency: true,
        duration_days: true,
        instructions: true,
      };
    });
    setTouched(newTouched);

    // Validate form
    if (!validateForm()) {
      setIsSubmitting(false);
      toast.error("Please fix the validation errors before submitting");

      // Focus on first error field
      setTimeout(() => {
        if (errors.patient) {
          patientSearchRef.current?.focus();
        } else if (errors.doctor) {
          doctorSearchRef.current?.focus();
        } else {
          const firstErrorMedIndex = Object.keys(errors).find((key) =>
            key.startsWith("medication_")
          );
          if (firstErrorMedIndex) {
            const index = parseInt(firstErrorMedIndex.split("_")[1]);
            const firstErrorField = Object.keys(errors[firstErrorMedIndex])[0];
            const errorElement = document.querySelector(
              `[name="${firstErrorField}"][data-med-index="${index}"]`
            );
            errorElement?.focus();
          }
        }
      }, 100);
      return;
    }

    // Create simplified payload like other medical records
    const prescriptionData = {
      patient: formData.patient,
      doctor: formData.doctor,
      appointment: formData.appointment || null,
      instructions: formData.instructions.trim() || '',
      is_repeatable: formData.is_repeatable || false,
      max_repeats: formData.max_repeats || 0,
      is_active: formData.is_active !== undefined ? formData.is_active : true,
      medications: formData.medications.map(med => ({
        id: med.id, // Include ID for updates
        medication: med.medication.trim(),
        dosage: med.dosage.trim(),
        frequency: med.frequency.trim(),
        duration_days: parseInt(med.duration_days) || 1,
        instructions: med.instructions?.trim() || '',
        is_chronic: med.is_chronic || false,
        start_date: med.start_date || new Date().toISOString().split('T')[0],
      }))
    };

    const loadingToastId = showLoading("Updating prescription...");
    try {
      const result = await patchPrescription({
        id: prescription.id,
        ...prescriptionData
      }).unwrap();
      
      // Dismiss loading toast
      toast.dismiss(loadingToastId);
      
      // Show success message
      showSuccess("Prescription updated successfully!");
      
      // Close modal
      if (typeof closeModal === 'function') {
        closeModal();
      }
      
    } catch (error) {
      toast.dismiss(loadingToastId);
      const errorMessage = sanitizeErrorMessage(
        prescriptionErrorHandlers.handleApiError(error)
      );
      showError(errorMessage);

      // Handle field-specific errors from API and sanitize
      if (error?.data && typeof error.data === "object") {
        const apiErrors = {};
        Object.keys(error.data).forEach((field) => {
          const raw = Array.isArray(error.data[field])
            ? error.data[field][0]
            : error.data[field];
          const safeMsg = sanitizeErrorMessage(raw);
          if (field.startsWith("medications[")) {
            const match = field.match(/medications\[(\d+)\]\.(.+)/);
            if (match) {
              const [, index, fieldName] = match;
              if (!apiErrors[`medication_${index}`]) {
                apiErrors[`medication_${index}`] = {};
              }
              apiErrors[`medication_${index}`][fieldName] = safeMsg;
            }
          } else {
            apiErrors[field] = safeMsg;
          }
        });
        setErrors((prev) => ({ ...prev, ...apiErrors }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cleanup timers on unmount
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
        {/* Header - Updated to match PrescriptionCreate design */}
        <div className="relative bg-white text-gray-900 px-6 py-4 flex-shrink-0 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl">
                <DocumentDuplicateIcon className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h3 id="modal-title" className="text-lg font-semibold">
                  Update Prescription
                </h3>
              </div>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200"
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
                          {key.startsWith("medication_")
                            ? `Medication ${
                                parseInt(key.split("_")[1]) + 1
                              }: ${typeof error === 'object' ? Object.values(error).join(", ") : error}`
                            : `${key}: ${error}`}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Doctor Selection */}
              <div className="relative space-y-2">
                <label
                  htmlFor="doctor-search"
                  className="block text-sm font-medium text-gray-700"
                >
                  Prescribing Doctor <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="doctor-search"
                    type="text"
                    ref={doctorSearchRef}
                    value={doctorSearchTerm}
                    onChange={handleDoctorSearchChange}
                    onBlur={handleInputBlur}
                    placeholder="Search doctor by name or specialization..."
                    className={`${getInputClasses("doctor")} pl-10 pr-10`}
                    name="doctor"
                    onFocus={() => {
                      if (doctorSearchTerm.length > 0) {
                        setShowDoctorDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                    aria-invalid={hasFieldError("doctor") ? "true" : "false"}
                    aria-describedby={hasFieldError("doctor") ? "doctor-error" : undefined}
                  />
                  <UserGroupIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    {hasFieldSuccess("doctor") && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500" />
                    )}
                    {hasFieldError("doctor") && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                    )}
                    {showDoctorDropdown ? (
                      <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                </div>
                {hasFieldError("doctor") && (
                  <p id="doctor-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.doctor}
                  </p>
                )}
                {showDoctorDropdown && doctorSearchTerm && (
                  <div
                    ref={doctorDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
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
                            <UserGroupIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">
                                No doctors found
                              </span>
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
                                  <UserGroupIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    Dr.{" "}
                                    {highlightMatch(
                                      `${doctor.first_name} ${doctor.last_name}`,
                                      doctorSearchTerm
                                    )}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {doctor.specialization && (
                                      <span className="font-medium">
                                        {highlightMatch(
                                          doctor.specialization,
                                          doctorSearchTerm
                                        )}
                                      </span>
                                    )}
                                    {doctor.specialization && doctor.email && " • "}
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

              {/* Patient Selection */}
              <div className="relative space-y-2">
                <label
                  htmlFor="patient-search"
                  className="block text-sm font-medium text-gray-700"
                >
                  Patient <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="patient-search"
                    type="text"
                    ref={patientSearchRef}
                    value={searchTerm}
                    onChange={handlePatientSearchChange}
                    onBlur={handleInputBlur}
                    placeholder="Search patient by name or email..."
                    className={`${getInputClasses("patient")} pl-10 pr-10`}
                    name="patient"
                    onFocus={() => {
                      if (searchTerm.length > 0) {
                        setShowPatientDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                    aria-invalid={hasFieldError("patient") ? "true" : "false"}
                    aria-describedby={hasFieldError("patient") ? "patient-error" : undefined}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    {hasFieldSuccess("patient") && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500" />
                    )}
                    {hasFieldError("patient") && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                    )}
                    {showPatientDropdown ? (
                      <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                </div>
                {hasFieldError("patient") && (
                  <p id="patient-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.patient}
                  </p>
                )}
                {showPatientDropdown && searchTerm && (
                  <div
                    ref={patientDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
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
                              <span className="text-sm block">
                                No patients found
                              </span>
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
                                      `${patient.first_name} ${patient.last_name}`,
                                      searchTerm
                                    )}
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
                  </div>
                )}
              </div>
            </div>

            {/* Selected User Confirmations */}
            {selectedDoctor && !showDoctorDropdown && formData.doctor && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <UserGroupIcon className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <span className="text-xs font-medium text-green-900">
                        Selected Doctor
                      </span>
                      <p className="text-xs text-green-800 font-medium">
                        Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
                      </p>
                      <p className="text-xs text-green-700">
                        {selectedDoctor.specialization} • {selectedDoctor.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateFormData({ doctor: "" });
                      setDoctorSearchTerm("");
                    }}
                    className="p-1 hover:bg-green-200 rounded-full transition-colors"
                    title="Change doctor"
                  >
                    <XMarkIcon className="h-4 w-4 text-green-600" />
                  </button>
                </div>
              </div>
            )}

            {selectedPatient && !showPatientDropdown && formData.patient && (
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <UserIcon className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <span className="text-xs font-medium text-blue-900">
                        Selected Patient
                      </span>
                      <p className="text-xs text-blue-800 font-medium">
                        {selectedPatient.first_name} {selectedPatient.last_name}
                      </p>
                      <p className="text-xs text-blue-700">
                        {selectedPatient.email}
                        {selectedPatient.age && ` • Age: ${selectedPatient.age}`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateFormData({ patient: "" });
                      setSearchTerm("");
                    }}
                    className="p-1 hover:bg-blue-200 rounded-full transition-colors"
                    title="Change patient"
                  >
                    <XMarkIcon className="h-4 w-4 text-blue-600" />
                  </button>
                </div>
              </div>
            )}

            {/* Prescription Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    name="is_repeatable"
                    checked={formData.is_repeatable}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Repeatable Prescription
                  </span>
                </label>
                {formData.is_repeatable && (
                  <div className="ml-7 space-y-2">
                    <label
                      htmlFor="max_repeats"
                      className="block text-sm text-gray-600"
                    >
                      Maximum Repeats
                    </label>
                    <input
                      id="max_repeats"
                      name="max_repeats"
                      type="number"
                      min="0"
                      max="12"
                      value={formData.max_repeats}
                      onChange={handleInputChange}
                      className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Active Prescription
                  </span>
                </label>
              </div>
            </div>

            {/* Instructions */}
            <div className="space-y-2">
              <label
                htmlFor="instructions"
                className="block text-sm font-medium text-gray-700"
              >
                General Instructions
              </label>
              <textarea
                id="instructions"
                name="instructions"
                value={formData.instructions}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                rows={3}
                placeholder="General instructions for the prescription..."
                className={`${getInputClasses("instructions")} resize-none`}
                maxLength={1000}
                autoComplete="off"
                inputMode="text"
                aria-invalid={hasFieldError("instructions") ? "true" : "false"}
                aria-describedby={hasFieldError("instructions") ? "instructions-error" : undefined}
              />
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-500">
                  Optional general instructions for the entire prescription
                </p>
                <p className="text-xs text-gray-500">
                  {formData.instructions.length}/1000 characters
                </p>
              </div>
              {hasFieldError("instructions") && (
                <p id="instructions-error" className="flex items-center gap-2 text-sm text-red-600">
                  <ExclamationTriangleIcon className="h-4 w-4" />
                  {errors.instructions}
                </p>
              )}
            </div>

            {/* Medications Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  Medications <span className="text-red-500">*</span>
                </label>
              </div>

              {errors.medications && (
                <p className="flex items-center gap-2 text-sm text-red-600">
                  <ExclamationTriangleIcon className="h-4 w-4" />
                  {errors.medications}
                </p>
              )}

              {formData.medications.map((med, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-xl p-6 bg-gray-50 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                      <CubeIcon className="h-4 w-4 text-emerald-600" />
                      Medication {index + 1}
                    </h4>
                    <div className="flex items-center gap-2">
                      {formData.medications.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => duplicateMedication(index)}
                            className="p-1.5 hover:bg-blue-100 rounded-lg transition-colors"
                            title="Duplicate medication"
                          >
                            <DocumentDuplicateIcon className="h-4 w-4 text-blue-600" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveMedication(index)}
                            className="p-1.5 hover:bg-red-100 rounded-lg transition-colors"
                            title="Remove medication"
                          >
                            <TrashIcon className="h-4 w-4 text-red-600" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Medication Name */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`medication_${index}_medication`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Medication Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`medication_${index}_medication`}
                          name="medication"
                          data-med-index={index}
                          value={med.medication}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="e.g., Amoxicillin, Ibuprofen"
                          className={`${getInputClasses("medication", index)} pl-10`}
                          autoComplete="off"
                          inputMode="text"
                          maxLength={100}
                          pattern="[A-Za-z0-9\s.,()\-\/+]+"
                          title="Allowed: letters, numbers, spaces, and . , ( ) - / +"
                          aria-invalid={hasFieldError("medication", index) ? "true" : "false"}
                          aria-describedby={hasFieldError("medication", index) ? `medication_${index}_medication_error` : undefined}
                        />
                        <CubeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {hasFieldSuccess("medication", index) && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {hasFieldError("medication", index) && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {hasFieldError("medication", index) && (
                        <p id={`medication_${index}_medication_error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`medication_${index}`].medication}
                        </p>
                      )}
                    </div>

                    {/* Dosage */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`medication_${index}_dosage`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Dosage <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`medication_${index}_dosage`}
                          name="dosage"
                          data-med-index={index}
                          value={med.dosage}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="e.g., 500mg, 10ml, 1 tablet"
                          className={`${getInputClasses("dosage", index)} pl-10`}
                          autoComplete="off"
                          inputMode="text"
                          maxLength={50}
                          pattern="[A-Za-z0-9\s./\-]+"
                          title="Allowed: letters, numbers, spaces, and . / -"
                          aria-invalid={hasFieldError("dosage", index) ? "true" : "false"}
                          aria-describedby={hasFieldError("dosage", index) ? `medication_${index}_dosage_error` : undefined}
                        />
                        <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {hasFieldSuccess("dosage", index) && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {hasFieldError("dosage", index) && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {hasFieldError("dosage", index) && (
                        <p id={`medication_${index}_dosage_error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`medication_${index}`].dosage}
                        </p>
                      )}
                    </div>

                    {/* Frequency */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`medication_${index}_frequency`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Frequency <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`medication_${index}_frequency`}
                          name="frequency"
                          data-med-index={index}
                          value={med.frequency}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="e.g., Once daily, Twice daily, Every 8 hours"
                          className={`${getInputClasses("frequency", index)} pl-10`}
                          autoComplete="off"
                          inputMode="text"
                          maxLength={100}
                          pattern="[A-Za-z0-9\s.,()\-\/+]+"
                          title="Allowed: letters, numbers, spaces, and . , ( ) - / +"
                          aria-invalid={hasFieldError("frequency", index) ? "true" : "false"}
                          aria-describedby={hasFieldError("frequency", index) ? `medication_${index}_frequency_error` : undefined}
                        />
                        <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {hasFieldSuccess("frequency", index) && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {hasFieldError("frequency", index) && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {hasFieldError("frequency", index) && (
                        <p id={`medication_${index}_frequency_error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`medication_${index}`].frequency}
                        </p>
                      )}
                    </div>

                    {/* Duration */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`medication_${index}_duration_days`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Duration (days) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`medication_${index}_duration_days`}
                          name="duration_days"
                          type="number"
                          min="1"
                          max="365"
                          data-med-index={index}
                          value={med.duration_days}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="e.g., 7, 14, 30"
                          className={`${getInputClasses("duration_days", index)} pl-10`}
                          inputMode="numeric"
                          step="1"
                          aria-invalid={hasFieldError("duration_days", index) ? "true" : "false"}
                          aria-describedby={hasFieldError("duration_days", index) ? `medication_${index}_duration_error` : undefined}
                        />
                        <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {hasFieldSuccess("duration_days", index) && (
                          <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                        {hasFieldError("duration_days", index) && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {hasFieldError("duration_days", index) && (
                        <p id={`medication_${index}_duration_error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`medication_${index}`].duration_days}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Additional Options */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor={`medication_${index}_start_date`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Start Date
                      </label>
                      <input
                        id={`medication_${index}_start_date`}
                        name="start_date"
                        type="date"
                        data-med-index={index}
                        value={med.start_date}
                        onChange={(e) => handleInputChange(e, index)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Options
                      </label>
                      <div className="flex items-center space-x-3">
                        <label className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            name="is_chronic"
                            data-med-index={index}
                            checked={med.is_chronic}
                            onChange={(e) => handleInputChange(e, index)}
                            className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                          />
                          <span className="text-sm text-gray-700">
                            Chronic medication
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="space-y-2">
                    <label
                      htmlFor={`medication_${index}_instructions`}
                      className="block text-sm font-medium text-gray-700"
                    >
                      Specific Instructions
                    </label>
                    <textarea
                      id={`medication_${index}_instructions`}
                      name="instructions"
                      data-med-index={index}
                      value={med.instructions}
                      onChange={(e) => handleInputChange(e, index)}
                      rows={2}
                      placeholder="e.g., Take with food, Take on empty stomach, Take before bedtime"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                      maxLength={500}
                      autoComplete="off"
                      inputMode="text"
                      aria-invalid={hasFieldError("instructions", index) ? "true" : "false"}
                      aria-describedby={hasFieldError("instructions", index) ? `medication_${index}_instructions_error` : undefined}
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-xs text-gray-500">
                        Specific instructions for this medication
                      </p>
                      <p className="text-xs text-gray-500">
                        {med.instructions.length}/500 characters
                      </p>
                    </div>
                    {hasFieldError("instructions", index) && (
                      <p id={`medication_${index}_instructions_error`} className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors[`medication_${index}`].instructions}
                      </p>
                    )}
                  </div>

                  {/* Add Medication Button - Moved here to match create component */}
                  {index === formData.medications.length - 1 && (
                    <button
                      type="button"
                      onClick={addMedication}
                      className="flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-800 transition-colors px-3 py-1.5 rounded-lg hover:bg-emerald-50 border border-emerald-200 w-full justify-center"
                    >
                      <PlusCircleIcon className="h-5 w-5" />
                      Add Another Medication
                    </button>
                  )}
                </div>
              ))}

              {/* Initial Add Medication button */}
              {formData.medications.length === 0 && (
                <button
                  type="button"
                  onClick={addMedication}
                  className="flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-800 transition-colors px-3 py-1.5 rounded-lg hover:bg-emerald-50 border border-emerald-200 w-full justify-center"
                >
                  <PlusCircleIcon className="h-5 w-5" />
                  Add First Medication
                </button>
              )}
            </div>

            {/* Information Box */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                  <DocumentDuplicateIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-emerald-900 mb-1">
                    Prescription Update Guidelines
                  </h4>
                  <ul className="text-sm text-emerald-800 space-y-1">
                    <li>
                      • Ensure all medication details are accurate and complete
                    </li>
                    <li>• Review dosages and frequencies before updating</li>
                    <li>• Include specific instructions for patient safety</li>
                    <li>
                      • Mark chronic medications appropriately for long-term
                      treatment
                    </li>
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
              <span className="font-medium">Required fields:</span> Doctor,
              Patient, and at least one complete medication
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={isUpdating || isPatching || isSubmitting}
                className="w-full sm:w-auto px-5 py-2.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <div className="flex gap-2">
                <button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={
                    isUpdating ||
                    isPatching ||
                    isSubmitting ||
                    !formData.patient ||
                    !formData.doctor ||
                    formData.medications.length === 0 ||
                    formData.medications.some(
                      (med) =>
                        !med.medication ||
                        !med.dosage ||
                        !med.frequency ||
                        !med.duration_days
                    )
                  }
                  className="w-full sm:w-auto px-5 py-2.5 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUpdating || isPatching || isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      {isSubmitting ? "Updating..." : "Updating..."}
                    </>
                  ) : (
                    <>
                      <PlusCircleIcon className="h-4 w-4" />
                      Update Prescription
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrescriptionUpdate;