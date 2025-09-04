import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import { useUpdateAllergyMutation } from "../store/slices/allergiesApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  ExclamationTriangleIcon,
  UserIcon,
  CalendarIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardDocumentCheckIcon,
  InformationCircleIcon,
  PencilIcon,
  CheckCircleIcon,
  PlusCircleIcon,
  TrashIcon,
  BeakerIcon,
  GlobeAltIcon,
  CakeIcon,
  QuestionMarkCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
// using only package icons per request

// Removed validation utilities

const transformAllergyForSubmission = (formData) => {
  return {
    patient: formData.patient,
    doctor: formData.doctor,
    allergy_items: formData.items.map(item => ({
      id: item.id,
      allergy_name: item.allergy_name.trim(),
      allergy_type: item.allergy_type,
      severity: item.severity,
      reaction_description: item.reaction_description.trim(),
      date_discovered: item.date_discovered || null,
      is_active: item.is_active,
      notes: item.notes && item.notes.trim() !== "" ? item.notes.trim() : null,
    })),
  };
};

// Error handling utilities
const allergyErrorHandlers = {
  handleApiError: (error) => {
    const sanitize = (msg) => {
      if (!msg) return "";
      try {
        const str = String(msg);
        const withoutTags = str.replace(/<[^>]*>/g, "");
        return withoutTags.length > 500 ? `${withoutTags.slice(0, 500)}…` : withoutTags;
      } catch {
        return "An unexpected error occurred.";
      }
    };
    if (error?.status === 400) {
      return "Invalid data provided. Please check your input and try again.";
    } else if (error?.status === 401) {
      return "You are not authorized to perform this action.";
    } else if (error?.status === 403) {
      return "You don't have permission to update allergy records.";
    } else if (error?.status === 500) {
      return "Server error occurred. Please try again later.";
    } else if (error?.message) {
      return sanitize(error.message);
    } else {
      return "An unexpected error occurred. Please try again.";
    }
  },
};

// Removed validation hooks

// Custom hooks for form data
const useFormData = (allergy, initialUsers, initialDoctors) => {
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    items: [
      {
        id: null,
        allergy_name: "",
        allergy_type: "",
        severity: "",
        reaction_description: "",
        date_discovered: "",
        is_active: true,
        notes: "",
      },
    ],
  });

  useEffect(() => {
    if (allergy && initialUsers.length > 0 && initialDoctors.length > 0) {
      setFormData({
        patient: String(allergy.patient || ""),
        doctor: String(allergy.doctor || ""),
        items: allergy.allergy_items.map((item) => ({
          id: item.id || null,
          allergy_name: String(item.allergy_name || ""),
          allergy_type: String(item.allergy_type || ""),
          severity: String(item.severity || ""),
          reaction_description: String(item.reaction_description || ""),
          date_discovered: String(item.date_discovered || ""),
          is_active: item.is_active !== undefined ? item.is_active : true,
          notes: String(item.notes || ""),
        })),
      });
    }
  }, [allergy, initialUsers, initialDoctors]);

  const updateFormData = useCallback((updates) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);

  const updateItem = useCallback((index, updates) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, ...updates } : item)),
    }));
  }, []);

  const addItem = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: null,
          allergy_name: "",
          allergy_type: "",
          severity: "",
          reaction_description: "",
          date_discovered: "",
          is_active: true,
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

  return { formData, updateFormData, updateItem, addItem, removeItem };
};

const AllergyUpdate = ({ allergy, closeModal }) => {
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
        (u.role.toLowerCase() === "patient" || u.role.toLowerCase() === "patients") &&
        u.is_active !== false
    );
  }, [users]);

  // Custom hooks
  const { formData, updateFormData, updateItem, addItem, removeItem } = useFormData(allergy, users, doctors);
  // Remove validation state management
  const errors = {};
  const touched = {};
  const setErrors = () => {};
  const setTouched = () => {};
  const validateForm = () => ({ isValid: true, errors: {} });
  const validateField = () => {};
  const markFieldTouched = () => {};
  const clearFieldError = () => {};

  // Local state
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sanitize helper for backend messages
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "";
    try {
      const str = String(msg);
      const withoutTags = str.replace(/<[^>]*>/g, "");
      return withoutTags.length > 500 ? `${withoutTags.slice(0, 500)}…` : withoutTags;
    } catch {
      return "An unexpected error occurred.";
    }
  }, []);

  // Focus management: focus first invalid input
  const focusFirstInvalid = useCallback((errs) => {
    if (!errs || Object.keys(errs).length === 0) return;
    if (errs.patient) {
      patientSearchRef.current?.focus();
      return;
    }
    if (errs.doctor) {
      doctorSearchRef.current?.focus();
      return;
    }
    const firstItemKey = Object.keys(errs).find((k) => k.startsWith("item_"));
    if (firstItemKey) {
      const idx = parseInt(firstItemKey.split("_")[1]);
      const firstField = Object.keys(errs[firstItemKey])[0];
      const selectorMap = {
        allergy_name: `#allergy_name_${idx}`,
        date_discovered: `#date_discovered_${idx}`,
        allergy_type: `#allergy_type_${idx}`,
        severity: `#severity_${idx}`,
        reaction_description: `#reaction_description_${idx}`,
        notes: `#notes_${idx}`,
      };
      const el = document.querySelector(selectorMap[firstField] || selectorMap.allergy_name);
      if (el && typeof el.focus === 'function') {
        el.focus();
        if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }, []);

  // Validation timers
  const validationTimers = useRef({});

  // Allergy type and severity options
  const allergyTypeOptions = [
    { value: "food", label: "Food Allergy" },
    { value: "drug", label: "Drug Allergy" },
    { value: "environmental", label: "Environmental Allergy" },
    { value: "other", label: "Other" },
  ];

  const renderAllergyTypeIcon = (type, className = "h-5 w-5 text-gray-400") => {
    switch (type) {
      case "food":
        return <CakeIcon className={className} />;
      case "drug":
        return <BeakerIcon className={className} />;
      case "environmental":
        return <GlobeAltIcon className={className} />;
      case "other":
      default:
        return <QuestionMarkCircleIcon className={className} />;
    }
  };

  const severityOptions = [
    { value: "mild", label: "Mild", color: "text-green-600", bgColor: "bg-green-50", borderColor: "border-green-200" },
    {
      value: "moderate",
      label: "Moderate",
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
      borderColor: "border-yellow-200",
    },
    {
      value: "severe",
      label: "Severe",
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
    },
  ];

  // Initialize search terms
  useEffect(() => {
    if (allergy && users.length > 0 && doctors.length > 0) {
      const patientUser = users.find((u) => String(u.id) === String(allergy.patient));
      const doctorUser = doctors.find((d) => String(d.id) === String(allergy.doctor));
      setPatientSearchTerm(
        patientUser
          ? `${patientUser.first_name} ${patientUser.last_name}`
          : allergy.patient_name || ""
      );
      setDoctorSearchTerm(
        doctorUser
          ? `${doctorUser.first_name} ${doctorUser.last_name}`
          : allergy.doctor_name || ""
      );
    }
  }, [allergy, users, doctors]);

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

  // Form completion percentage
  const completionPercentage = useMemo(() => {
    let completed = 0;
    let total = 2 + formData.items.length * 3;
    if (formData.patient) completed++;
    if (formData.doctor) completed++;
    formData.items.forEach((item) => {
      if (item.allergy_name) completed++;
      if (item.allergy_type) completed++;
      if (item.severity) completed++;
    });
    return Math.round((completed / total) * 100);
  }, [formData]);

  // Utility functions
  const getInputClasses = (fieldName, index = null) => {
    const errorKey = index !== null ? `item_${index}` : fieldName;
    const fieldError = index !== null ? errors[errorKey]?.[fieldName] : errors[fieldName];
    const fieldTouched = index !== null ? touched[errorKey]?.[fieldName] : touched[fieldName];
    const hasError = fieldError && fieldTouched;
    const hasSuccess = fieldTouched && !fieldError;

    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${
        hasError
          ? "border-red-300 focus:ring-red-500 bg-red-50"
          : hasSuccess
          ? "border-green-300 focus:ring-green-500 bg-green-50"
          : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
      }
    `;
  };

  const getTextareaClasses = (fieldName, index = null) => {
    const errorKey = index !== null ? `item_${index}` : fieldName;
    const fieldError = index !== null ? errors[errorKey]?.[fieldName] : errors[fieldName];
    const fieldTouched = index !== null ? touched[errorKey]?.[fieldName] : touched[fieldName];
    const hasError = fieldError && fieldTouched;
    const hasSuccess = fieldTouched && !fieldError;

    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm resize-none
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${
        hasError
          ? "border-red-300 focus:ring-red-500 bg-red-50"
          : hasSuccess
          ? "border-green-300 focus:ring-green-500 bg-green-50"
          : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
      }
    `;
  };

  // Event handlers
  const handleInputChange = useCallback(
    (e, index = null) => {
      const { name, value, type, checked } = e.target;
      const fieldValue = type === "checkbox" ? checked : value;

      if (validationTimers.current[`${name}_${index || "global"}`]) {
        clearTimeout(validationTimers.current[`${name}_${index || "global"}`]);
      }

      if (index !== null) {
        updateItem(index, { [name]: fieldValue });
        clearFieldError(name, index);
      } else {
        updateFormData({ [name]: fieldValue });
        clearFieldError(name);
      }

      if (index !== null ? touched[`item_${index}`]?.[name] : touched[name]) {
        validationTimers.current[`${name}_${index || "global"}`] = setTimeout(() => {
          validateField(name, fieldValue, index);
        }, 800);
      }
    },
    [updateFormData, updateItem, clearFieldError, validateField, touched]
  );

  const handleInputBlur = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;
      if (validationTimers.current[`${name}_${index || "global"}`]) {
        clearTimeout(validationTimers.current[`${name}_${index || "global"}`]);
      }
      markFieldTouched(name, index);
      setTimeout(() => {
        validateField(name, value, index);
      }, 100);
    },
    [markFieldTouched, validateField]
  );

  const handlePatientSelect = useCallback(
    (patient) => {
      updateFormData({ patient: String(patient.id) });
      setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
      setShowPatientDropdown(false);
      clearFieldError("patient");
    },
    [updateFormData, clearFieldError]
  );

  const handleDoctorSelect = useCallback(
    (doctor) => {
      updateFormData({ doctor: String(doctor.id) });
      setDoctorSearchTerm(`${doctor.first_name} ${doctor.last_name}`);
      setShowDoctorDropdown(false);
      clearFieldError("doctor");
    },
    [updateFormData, clearFieldError]
  );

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
      clearFieldError("patient");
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
      clearFieldError("doctor");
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
  const [updateAllergy, { isLoading: isUpdating }] = useUpdateAllergyMutation();

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTouched({
      patient: true,
      doctor: true,
      ...formData.items.reduce(
        (acc, _, index) => ({
          ...acc,
          [`item_${index}`]: {
            allergy_name: true,
            allergy_type: true,
            severity: true,
            reaction_description: true,
            date_discovered: true,
            is_active: true,
            notes: true,
          },
        }),
        {}
      ),
    });

    // Skip validation and use formData directly
    const transformedData = formData;
    const loadingToastId = showLoading("Updating allergy record...");

    try {
      await updateAllergy({
        id: allergy.id,
        ...transformedData,
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Allergy record updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      const errorMessage = error?.message || "An error occurred while updating the allergy";
      const backend = error?.data;
      const apiErrors = {};
      if (backend && typeof backend === 'object') {
        if (backend.patient) apiErrors.patient = sanitizeErrorMessage(Array.isArray(backend.patient) ? backend.patient[0] : backend.patient);
        if (backend.doctor) apiErrors.doctor = sanitizeErrorMessage(Array.isArray(backend.doctor) ? backend.doctor[0] : backend.doctor);
        if (Array.isArray(backend.allergy_items)) {
          backend.allergy_items.forEach((err, idx) => {
            if (err && typeof err === 'object') {
              const itemErr = {};
              Object.keys(err).forEach((key) => {
                const field = key.includes('.') ? key.split('.')[1] : key;
                const val = err[key];
                itemErr[field] = sanitizeErrorMessage(Array.isArray(val) ? val[0] : val);
              });
              if (Object.keys(itemErr).length > 0) {
                apiErrors[`item_${idx}`] = itemErr;
              }
            }
          });
        }
      }
      if (Object.keys(apiErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiErrors }));
        setTouched((prev) => ({
          ...prev,
          patient: true,
          doctor: true,
          ...formData.items.reduce((acc, _, index) => ({
            ...acc,
            [`item_${index}`]: {
              allergy_name: true,
              allergy_type: true,
              severity: true,
              reaction_description: true,
              date_discovered: true,
              notes: true,
            },
          }), {}),
        }));
        focusFirstInvalid(apiErrors);
        const summary = [
          apiErrors.patient ? `patient: ${apiErrors.patient}` : null,
          apiErrors.doctor ? `doctor: ${apiErrors.doctor}` : null,
        ]
          .concat(
            Object.keys(apiErrors)
              .filter((k) => k.startsWith('item_'))
              .flatMap((k) => {
                const idx = parseInt(k.split('_')[1]);
                return Object.entries(apiErrors[k] || {}).map(([f, v]) => `item ${idx + 1} ${f}: ${v}`);
              })
          )
          .filter(Boolean)
          .join('; ');
        showError(summary || errorMessage);
      } else {
        showError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cleanup timers
  useEffect(() => {
    return () => {
      Object.values(validationTimers.current).forEach((timer) => {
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
                <BeakerIcon className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h3 id="modal-title" className="text-lg font-semibold">
                  Update Allergy Record
                </h3>
              </div>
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
                          {key.startsWith("item_")
                            ? Object.entries(error).map(([field, msg]) => (
                                <span key={`${key}_${field}`}>
                                  Item {parseInt(key.split("_")[1]) + 1} {field}: {msg}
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

            {/* Patient and Doctor Selection (aligned with AllergyCreate) */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient and Doctor Selection
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Patient */}
                <div className="relative space-y-2">
                  <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                    Patient <span className="text-green-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="patient-search"
                      type="text"
                      ref={patientSearchRef}
                      value={patientSearchTerm}
                      onChange={handlePatientSearchChange}
                      onBlur={(e) => handleInputBlur(e)}
                      placeholder="Search patient by name or email..."
                      className={`${getInputClasses('patient')} pl-10 pr-10`}
                      name="patient"
                      onFocus={() => {
                        if (patientSearchTerm.length > 0) {
                          setShowPatientDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      aria-invalid={Boolean(errors.patient && touched.patient)}
                      aria-describedby={errors.patient && touched.patient ? 'patient-error' : undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {touched.patient && !errors.patient && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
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
                  {showPatientDropdown && patientSearchTerm && (
                    <div
                      ref={patientDropdownRef}
                      className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                    >
                      <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                        {filteredPatients.length > 0 && (
                          <span>Found {filteredPatients.length} patient{filteredPatients.length !== 1 ? 's' : ''}</span>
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
                                {patientSearchTerm && (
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
                      {filteredPatients.length > 0 && (
                        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                          Click to select a patient
                        </div>
                      )}
                    </div>
                  )}
                  {formData.patient && !patientSearchTerm && selectedPatient && (
                    <div className="bg-gradient-to-r from-green-50 to-green-50 border border-green-200 rounded-xl p-4 mt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">Selected Patient</span>
                            <p className="text-sm text-green-800 font-medium">
                              {selectedPatient.first_name} {selectedPatient.last_name}
                            </p>
                            <p className="text-xs text-green-700">{selectedPatient.email}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateFormData({ patient: "" });
                            setPatientSearchTerm("");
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

                {/* Doctor */}
                <div className="relative space-y-2">
                  <label htmlFor="doctor-search" className="block text-sm font-medium text-gray-700">
                    Doctor <span className="text-green-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      ref={doctorSearchRef}
                      value={doctorSearchTerm}
                      onChange={handleDoctorSearchChange}
                      onBlur={(e) => handleInputBlur(e)}
                      placeholder="Search doctor by name or email..."
                      className={`${getInputClasses('doctor')} pl-10 pr-10`}
                      name="doctor"
                      onFocus={() => {
                        if (doctorSearchTerm.length > 0) {
                          setShowDoctorDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      aria-invalid={Boolean(errors.doctor && touched.doctor)}
                      aria-describedby={errors.doctor && touched.doctor ? 'doctor-error' : undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {touched.doctor && !errors.doctor && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      )}
                      {errors.doctor && touched.doctor && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showDoctorDropdown && !loadingDoctors && (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      )}
                      {!showDoctorDropdown && !formData.doctor && (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                  {errors.doctor && touched.doctor && (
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
                        {filteredDoctors.length > 0 && (
                          <span>Found {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''}</span>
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
                                {doctorSearchTerm && (
                                  <span className="text-xs text-gray-400">
                                    Try searching with different keywords
                                  </span>
                                )}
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
                      {filteredDoctors.length > 0 && (
                        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                          Click to select a doctor
                        </div>
                      )}
                    </div>
                  )}
                  {formData.doctor && !doctorSearchTerm && selectedDoctor && (
                    <div className="bg-gradient-to-r from-green-50 to-green-50 border border-green-200 rounded-xl p-4 mt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">Selected Doctor</span>
                            <p className="text-sm text-green-800 font-medium">
                              {selectedDoctor.first_name} {selectedDoctor.last_name}
                            </p>
                            <p className="text-xs text-green-700">{selectedDoctor.email}</p>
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
                </div>
              </div>
            </div>

            {/* Allergy Items */}
            <div className="space-y-6">
              {formData.items.map((item, index) => (
                <div
                  key={index}
                  className="space-y-4 border border-gray-200 rounded-xl p-6 bg-gray-50 relative"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                      <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
                      Allergy {index + 1}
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
                    {/* Allergy Name */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`allergy_name_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Allergy Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`allergy_name_${index}`}
                          name={`allergy_name_${index}`}
                          type="text"
                          value={item.allergy_name}
                          onChange={(e) =>
                            handleInputChange(
                              { target: { name: "allergy_name", value: e.target.value } },
                              index
                            )
                          }
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="e.g., Penicillin, Peanuts, Pollen"
                          className={`${getInputClasses("allergy_name", index)} pl-10`}
                          aria-invalid={Boolean(errors[`item_${index}`]?.allergy_name && touched[`item_${index}`]?.allergy_name)}
                          aria-describedby={errors[`item_${index}`]?.allergy_name && touched[`item_${index}`]?.allergy_name ? `allergy_name_${index}-error` : undefined}
                        />
                        <ShieldCheckIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {touched[`item_${index}`]?.allergy_name &&
                          !errors[`item_${index}`]?.allergy_name && (
                            <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                        {errors[`item_${index}`]?.allergy_name &&
                          touched[`item_${index}`]?.allergy_name && (
                            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                      </div>
                      {errors[`item_${index}`]?.allergy_name &&
                        touched[`item_${index}`]?.allergy_name && (
                          <p id={`allergy_name_${index}-error`} className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].allergy_name}
                          </p>
                        )}
                    </div>

                    {/* Date Discovered */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`date_discovered_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Date Discovered
                      </label>
                      <div className="relative">
                        <input
                          id={`date_discovered_${index}`}
                          name={`date_discovered_${index}`}
                          type="date"
                          value={item.date_discovered}
                          onChange={(e) =>
                            handleInputChange(
                              { target: { name: "date_discovered", value: e.target.value } },
                              index
                            )
                          }
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClasses("date_discovered", index)} pl-10`}
                          aria-invalid={Boolean(errors[`item_${index}`]?.date_discovered && touched[`item_${index}`]?.date_discovered)}
                          aria-describedby={errors[`item_${index}`]?.date_discovered && touched[`item_${index}`]?.date_discovered ? `date_discovered_${index}-error` : undefined}
                        />
                        <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {touched[`item_${index}`]?.date_discovered &&
                          !errors[`item_${index}`]?.date_discovered &&
                          item.date_discovered && (
                            <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                        {errors[`item_${index}`]?.date_discovered &&
                          touched[`item_${index}`]?.date_discovered && (
                            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                      </div>
                      {errors[`item_${index}`]?.date_discovered &&
                        touched[`item_${index}`]?.date_discovered && (
                          <p id={`date_discovered_${index}-error`} className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].date_discovered}
                          </p>
                        )}
                    </div>

                    {/* Allergy Type */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`allergy_type_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Allergy Type <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        {renderAllergyTypeIcon(item.allergy_type || "other", "h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none")}
                        <select
                          id={`allergy_type_${index}`}
                          name={`allergy_type_${index}`}
                          value={item.allergy_type}
                          onChange={(e) =>
                            handleInputChange(
                              { target: { name: "allergy_type", value: e.target.value } },
                              index
                            )
                          }
                          onBlur={(e) => handleInputBlur(e, index)}
                          className={`${getInputClasses("allergy_type", index)} pl-10`}
                          aria-invalid={Boolean(errors[`item_${index}`]?.allergy_type && touched[`item_${index}`]?.allergy_type)}
                          aria-describedby={errors[`item_${index}`]?.allergy_type && touched[`item_${index}`]?.allergy_type ? `allergy_type_${index}-error` : undefined}
                        >
                          <option value="">Select allergy type</option>
                          {allergyTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {errors[`item_${index}`]?.allergy_type &&
                        touched[`item_${index}`]?.allergy_type && (
                          <p id={`allergy_type_${index}-error`} className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].allergy_type}
                          </p>
                        )}
                    </div>

                    {/* Severity */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`severity_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Severity Level <span className="text-red-500">*</span>
                      </label>
                      <select
                        id={`severity_${index}`}
                        name={`severity_${index}`}
                        value={item.severity}
                        onChange={(e) =>
                          handleInputChange(
                            { target: { name: "severity", value: e.target.value } },
                            index
                          )
                        }
                        onBlur={(e) => handleInputBlur(e, index)}
                        className={getInputClasses("severity", index)}
                        aria-invalid={Boolean(errors[`item_${index}`]?.severity && touched[`item_${index}`]?.severity)}
                        aria-describedby={errors[`item_${index}`]?.severity && touched[`item_${index}`]?.severity ? `severity_${index}-error` : undefined}
                      >
                        <option value="">Select severity level</option>
                        {severityOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {errors[`item_${index}`]?.severity &&
                        touched[`item_${index}`]?.severity && (
                          <p id={`severity_${index}-error`} className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].severity}
                          </p>
                        )}
                    </div>
                  </div>

                  {/* Reaction Description and Notes */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label
                        htmlFor={`reaction_description_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Reaction Description <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id={`reaction_description_${index}`}
                        name={`reaction_description_${index}`}
                        value={item.reaction_description}
                        onChange={(e) =>
                          handleInputChange(
                            {
                              target: { name: "reaction_description", value: e.target.value },
                            },
                            index
                          )
                        }
                        onBlur={(e) => handleInputBlur(e, index)}
                        placeholder="Describe the allergic reaction symptoms (e.g., hives, swelling, difficulty breathing, nausea...)"
                        rows="4"
                        className={`${getTextareaClasses("reaction_description", index)}`}
                        maxLength={1000}
                        aria-invalid={Boolean(errors[`item_${index}`]?.reaction_description && touched[`item_${index}`]?.reaction_description)}
                        aria-describedby={errors[`item_${index}`]?.reaction_description && touched[`item_${index}`]?.reaction_description ? `reaction_description_${index}-error` : undefined}
                      />
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          Describe the allergic reaction symptoms
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.reaction_description.length}/1000 characters
                        </p>
                      </div>
                      {errors[`item_${index}`]?.reaction_description &&
                        touched[`item_${index}`]?.reaction_description && (
                          <p id={`reaction_description_${index}-error`} className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].reaction_description}
                          </p>
                        )}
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
                        onChange={(e) =>
                          handleInputChange(
                            { target: { name: "notes", value: e.target.value } },
                            index
                          )
                        }
                        onBlur={(e) => handleInputBlur(e, index)}
                        placeholder="Any additional information about the allergy (treatments, triggers, etc.)"
                        rows="3"
                        className={`${getTextareaClasses("notes", index)}`}
                        maxLength={1000}
                        aria-invalid={Boolean(errors[`item_${index}`]?.notes && touched[`item_${index}`]?.notes)}
                        aria-describedby={errors[`item_${index}`]?.notes && touched[`item_${index}`]?.notes ? `notes_${index}-error` : undefined}
                      />
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">Optional additional notes</p>
                        <p className="text-xs text-gray-500">
                          {item.notes.length}/1000 characters
                        </p>
                      </div>
                      {errors[`item_${index}`]?.notes &&
                        touched[`item_${index}`]?.notes && (
                          <p id={`notes_${index}-error`} className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}`].notes}
                          </p>
                        )}
                    </div>

                    <div className="flex items-center space-x-3">
                      <input
                        id={`is_active_${index}`}
                        name={`is_active_${index}`}
                        type="checkbox"
                        checked={item.is_active}
                        onChange={(e) =>
                          handleInputChange(
                            { target: { name: "is_active", value: e.target.checked } },
                            index
                          )
                        }
                        className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                      />
                      <label
                        htmlFor={`is_active_${index}`}
                        className="text-sm font-medium text-gray-700"
                      >
                        This allergy is currently active
                      </label>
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
                Add Another Allergy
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
                    Allergy Record Guidelines
                  </h4>
                  <ul className="text-sm text-emerald-800 space-y-1">
                    <li>• Ensure accurate patient and doctor selection</li>
                    <li>• Provide specific allergy name and type</li>
                    <li>• Indicate severity and detailed reaction description</li>
                    <li>• Include date discovered and notes if applicable</li>
                    <li>• Verify if the allergy is currently active</li>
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
              <span className="font-medium">Required fields:</span> Patient, Doctor, Allergy Name,
              Allergy Type, Severity, Reaction Description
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
                  formData.items.some(
                    (item) =>
                      !item.allergy_name ||
                      !item.allergy_type ||
                      !item.severity ||
                      !item.reaction_description
                  )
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
                    Update Allergy Record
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

export default AllergyUpdate;
