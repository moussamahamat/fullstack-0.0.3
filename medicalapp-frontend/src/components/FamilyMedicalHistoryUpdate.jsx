import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import {
  useUpdateFamilyHistoryMutation,
} from "../store/slices/familyHistoriesApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetPatientsQuery } from "../store/slices/patientApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { sanitizeErrorMessage } from "../utils/sanitize";
import {
  XMarkIcon,
  PlusCircleIcon,
  UserIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  TrashIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  UserGroupIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

// Validation utilities (updated to remove deceased dependency)
const familyHistoryValidators = {
  validateFamilyHistoryData: (formData) => {
    const errors = { items: [] };
    let isValid = true;

    // Required field validations
    if (!formData.patient || formData.patient === "") {
      errors.patient = "Please select a patient";
      isValid = false;
    }

    if (!formData.doctor || formData.doctor === "") {
      errors.doctor = "Please select a doctor";
      isValid = false;
    }

    // Validate each item
    formData.items.forEach((item, index) => {
      const itemErrors = {};
      if (!item.relationship || item.relationship.trim() === "") {
        itemErrors.relationship = "Please select a relationship";
        isValid = false;
      }
      if (!item.condition || item.condition.trim() === "") {
        itemErrors.condition = "Please enter a medical condition";
        isValid = false;
      } else if (item.condition.trim().length > 500) {
        itemErrors.condition = "Medical condition cannot exceed 500 characters";
        isValid = false;
      }
      if (item.age_of_onset && (isNaN(item.age_of_onset) || item.age_of_onset < 0 || item.age_of_onset > 120)) {
        itemErrors.age_of_onset = "Age of onset must be between 0 and 120 years (optional)";
        isValid = false;
      }
      if (item.cause_of_death && item.cause_of_death.trim().length > 1000) {
        itemErrors.cause_of_death = "Cause of death cannot exceed 1000 characters";
        isValid = false;
      }
      if (item.notes && item.notes.trim().length > 2000) {
        itemErrors.notes = "Notes cannot exceed 2000 characters";
        isValid = false;
      }
      errors.items[index] = itemErrors;
    });

    // Clean up empty item errors
    errors.items = errors.items.filter((item) => Object.keys(item).length > 0);
    if (errors.items.length === 0) delete errors.items;

    return { errors, isValid };
  },

  validateItemField: (fieldName, value) => {
    let error = null;
    let isValid = true;

    switch (fieldName) {
      case "relationship":
        if (!value || value.trim() === "") {
          error = "Please select a relationship";
          isValid = false;
        }
        break;
      case "condition":
        if (!value || value.trim() === "") {
          error = "Please enter a medical condition";
          isValid = false;
        } else if (value.trim().length > 500) {
          error = "Medical condition cannot exceed 500 characters";
          isValid = false;
        }
        break;
      case "age_of_onset":
        if (value && (isNaN(value) || value < 0 || value > 120)) {
          error = "Age of onset must be between 0 and 120 years (optional)";
          isValid = false;
        }
        break;
      case "cause_of_death":
        if (value && value.trim().length > 1000) {
          error = "Cause of death cannot exceed 1000 characters";
          isValid = false;
        }
        break;
      case "notes":
        if (value && value.trim().length > 2000) {
          error = "Notes cannot exceed 2000 characters";
          isValid = false;
        }
        break;
      default:
        break;
    }

    return { error, isValid };
  },

  transformFamilyHistoryForSubmission: (formData) => {
    const transformedData = {
      patient: formData.patient,
      doctor: formData.doctor,
      items: formData.items.map((item) => {
        const transformedItem = {
          relationship: item.relationship.trim(),
          condition: item.condition.trim(),
          is_deceased: item.is_deceased,
        };
        if (item.age_of_onset && item.age_of_onset !== "") {
          transformedItem.age_of_onset = parseInt(item.age_of_onset);
        }
        if (item.cause_of_death && item.cause_of_death.trim() !== "") {
          transformedItem.cause_of_death = item.cause_of_death.trim();
        }
        if (item.notes && item.notes.trim() !== "") {
          transformedItem.notes = item.notes.trim();
        }
        return transformedItem;
      }),
    };
    return transformedData;
  },
};

// Error handling utilities (reused from Create component)
const familyHistoryErrorHandlers = {
  handleApiError: (error) => {
    if (error?.status === 400) {
      return "Invalid data provided. Please check your input and try again.";
    } else if (error?.status === 401) {
      return "You are not authorized to perform this action.";
    } else if (error?.status === 403) {
      return "You don't have permission to update family histories.";
    } else if (error?.status === 500) {
      return "Server error occurred. Please try again later.";
    } else if (error?.message) {
      return error.message;
    } else {
      return "An unexpected error occurred. Please try again.";
    }
  },
};

// Custom hooks for form validation (reused from Create component)
const useFormValidation = (formData) => {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({ items: [] });

  const validateForm = useCallback(() => {
    const validation = familyHistoryValidators.validateFamilyHistoryData(formData);
    setErrors(validation.errors);
    return validation.isValid;
  }, [formData]);

  const validateItemField = useCallback((index, fieldName, value) => {
    const fieldValidation = familyHistoryValidators.validateItemField(fieldName, value);
    setErrors((prev) => {
      const newErrors = { ...prev, items: [...(prev.items || [])] };
      newErrors.items[index] = { ...newErrors.items[index], [fieldName]: fieldValidation.error };
      newErrors.items[index] = Object.keys(newErrors.items[index]).length > 0 ? newErrors.items[index] : undefined;
      newErrors.items = newErrors.items.filter((item) => item);
      return newErrors;
    });
    return fieldValidation.isValid;
  }, []);

  const markItemFieldTouched = useCallback((index, fieldName) => {
    setTouched((prev) => {
      const newTouched = { ...prev, items: [...(prev.items || [])] };
      newTouched.items[index] = { ...newTouched.items[index], [fieldName]: true };
      return newTouched;
    });
  }, []);

  const clearItemFieldError = useCallback((index, fieldName) => {
    setErrors((prev) => {
      const newErrors = { ...prev, items: [...(prev.items || [])] };
      if (newErrors.items[index]) {
        delete newErrors.items[index][fieldName];
        if (Object.keys(newErrors.items[index]).length === 0) {
          newErrors.items[index] = undefined;
        }
        newErrors.items = newErrors.items.filter((item) => item);
      }
      return newErrors;
    });
  }, []);

  const getErrorClasses = useCallback((fieldName, index = null) => {
    const isFieldTouched = index !== null ? touched.items?.[index]?.[fieldName] : touched[fieldName];
    const fieldError = index !== null ? errors.items?.[index]?.[fieldName] : errors[fieldName];

    if (isFieldTouched && fieldError) {
      return 'text-red-600';
    }
    return '';
  }, [errors, touched]);

  return {
    errors,
    touched,
    setErrors,
    setTouched,
    validateForm,
    validateItemField,
    markItemFieldTouched,
    clearItemFieldError,
    getErrorClasses,
  };
};

// Custom hooks for form data (updated for update mode)
const useFormData = (initialData) => {
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    items: [{
      relationship: "",
      condition: "",
      age_of_onset: "",
      is_deceased: false,
      cause_of_death: "",
      notes: "",
    }],
  });

  // Pre-fill form data when initialData is available
  useEffect(() => {
    if (initialData) {
      console.log("Pre-filling form with initial data:", initialData);
      const newFormData = {
        patient: initialData.patient || "",
        doctor: initialData.doctor || "",
        items: initialData.items && initialData.items.length > 0
          ? initialData.items.map(item => ({
              relationship: item.relationship || "",
              condition: item.condition || "",
              age_of_onset: item.age_of_onset || "",
              is_deceased: item.is_deceased || false,
              cause_of_death: item.cause_of_death || "",
              notes: item.notes || "",
            }))
          : [{
              relationship: "",
              condition: "",
              age_of_onset: "",
              is_deceased: false,
              cause_of_death: "",
              notes: "",
            }],
      };
      console.log("Setting form data:", newFormData);
      setFormData(newFormData);
    }
  }, [initialData]);

  const updateFormData = useCallback((updates) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);

  const updateItemData = useCallback((index, updates) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], ...updates };
      return { ...prev, items: newItems };
    });
  }, []);

  const addItem = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          relationship: "",
          condition: "",
          age_of_onset: "",
          is_deceased: false,
          cause_of_death: "",
          notes: "",
        },
      ],
    }));
    toast.success("Added new family history item");
  }, []);

  const removeItem = useCallback((index, setErrors, setTouched) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
    setErrors((prev) => {
      const newErrors = { ...prev, items: [...(prev.items || [])] };
      newErrors.items[index] = undefined;
      newErrors.items = newErrors.items.filter((item) => item);
      return newErrors;
    });
    setTouched((prev) => {
      const newTouched = { ...prev, items: [...(prev.items || [])] };
      newTouched.items[index] = undefined;
      newTouched.items = newTouched.items.filter((item) => item);
      return newTouched;
    });
    toast.success(`Removed family history item ${index + 1}`);
  }, []);

  return {
    formData,
    updateFormData,
    setFormData,
    updateItemData,
    addItem,
    removeItem,
  };
};

const FamilyMedicalHistoryUpdate = ({ closeModal, initialData = null }) => {
  // Auth state for submission guard
  const user = useSelector((state) => state.auth.user);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const role = user?.role?.toLowerCase?.();
  const canManageFamilyHistory = !!user && !!accessToken && role && role !== "patient";

  // Refs
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const doctorDropdownRef = useRef(null);

  // Custom hooks
  const { formData, updateFormData, setFormData, updateItemData, addItem, removeItem } = useFormData(initialData);
  const {
    errors,
    touched,
    setErrors,
    setTouched,
    validateForm,
    validateItemField,
    markItemFieldTouched,
    clearItemFieldError,
    getErrorClasses,
  } = useFormValidation(formData);

  // Local state
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation timers
  const validationTimers = useRef({});

  // Handle click outside to close modal
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target) &&
        (!patientDropdownRef.current || !patientDropdownRef.current.contains(event.target)) &&
        (!doctorDropdownRef.current || !doctorDropdownRef.current.contains(event.target))
      ) {
        closeModal();
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [closeModal]);

  // Handle dropdown close
  useEffect(() => {
    const handlePatientDropdownClose = (event) => {
      if (
        showPatientDropdown &&
        patientDropdownRef.current &&
        !patientDropdownRef.current.contains(event.target) &&
        patientSearchRef.current &&
        !patientSearchRef.current.contains(event.target)
      ) {
        setShowPatientDropdown(false);
      }
    };

    const handleDoctorDropdownClose = (event) => {
      if (
        showDoctorDropdown &&
        doctorDropdownRef.current &&
        !doctorDropdownRef.current.contains(event.target) &&
        doctorSearchRef.current &&
        !doctorSearchRef.current.contains(event.target)
      ) {
        setShowDoctorDropdown(false);
      }
    };

    document.addEventListener("mousedown", handlePatientDropdownClose);
    document.addEventListener("mousedown", handleDoctorDropdownClose);
    return () => {
      document.removeEventListener("mousedown", handlePatientDropdownClose);
      document.removeEventListener("mousedown", handleDoctorDropdownClose);
    };
  }, [showPatientDropdown, showDoctorDropdown]);

  // API hooks
  const {
    data: patientsResponse = {},
    isLoading: loadingPatients,
    error: patientsError,
  } = useGetPatientsQuery();
  const {
    data: doctorsResponse = {},
    isLoading: loadingDoctors,
    error: doctorsError,
  } = useGetDoctorsQuery();
  const { data: users = [], isLoading: isLoadingUsers } = useGetUsersQuery();

  // Process API data
  const patients = useMemo(() => {
    if (Array.isArray(patientsResponse)) return patientsResponse;
    if (patientsResponse?.results) return patientsResponse.results;
    if (patientsResponse?.data) return patientsResponse.data;
    return [];
  }, [patientsResponse]);

  const doctors = useMemo(() => {
    if (Array.isArray(doctorsResponse)) return doctorsResponse;
    if (doctorsResponse?.results) return doctorsResponse.results;
    if (doctorsResponse?.data) return doctorsResponse.data;
    return [];
  }, [doctorsResponse]);

  // Set search terms when data is loaded and form is pre-filled
  useEffect(() => {
    if (formData.patient && patients.length > 0) {
      const selectedPatient = patients.find(p => p.id === formData.patient);
      if (selectedPatient && !patientSearchTerm) {
        setPatientSearchTerm(`${selectedPatient.first_name} ${selectedPatient.last_name}`);
      }
    }
  }, [formData.patient, patients, patientSearchTerm]);

  useEffect(() => {
    if (formData.doctor && doctors.length > 0) {
      const selectedDoctor = doctors.find(d => d.id === formData.doctor);
      if (selectedDoctor && !doctorSearchTerm) {
        setDoctorSearchTerm(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`);
      }
    }
  }, [formData.doctor, doctors, doctorSearchTerm]);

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
    () => patients.find((patient) => patient?.id === formData.patient),
    [patients, formData.patient]
  );
  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor?.id === formData.doctor),
    [doctors, formData.doctor]
  );

  // Form completion percentage
  const completionPercentage = useMemo(() => {
    let completed = 0;
    let total = 2 + formData.items.length * 2; // patient, doctor, and 2 required fields per item
    if (formData.patient) completed++;
    if (formData.doctor) completed++;
    formData.items.forEach((item) => {
      if (item.relationship) completed++;
      if (item.condition) completed++;
    });
    return Math.round((completed / total) * 100);
  }, [formData]);

  // Utility functions
  const getInputClasses = (fieldName, index = null) => {
    const hasError = index !== null ? errors.items?.[index]?.[fieldName] && touched.items?.[index]?.[fieldName] : errors[fieldName] && touched[fieldName];
    const hasSuccess = index !== null ? touched.items?.[index]?.[fieldName] && !errors.items?.[index]?.[fieldName] : touched[fieldName] && !errors[fieldName];

    if (hasError) {
      return 'w-full px-4 py-3 border border-red-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-red-50';
    } else if (hasSuccess) {
      return 'w-full px-4 py-3 border border-emerald-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 bg-emerald-50';
    }
    return 'w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 bg-white';
  };

  // Event handlers (reused from Create component with minor adjustments)
  const handleInputChange = useCallback(
    (e, index = null) => {
      const { name, value, type, checked } = e.target;
      const finalValue = type === "checkbox" ? checked : value;

      if (index !== null) {
        updateItemData(index, { [name]: finalValue });
        clearItemFieldError(index, name);
        if (touched.items?.[index]?.[name]) {
          validationTimers.current[`${index}_${name}`] = setTimeout(() => {
            validateItemField(index, name, finalValue);
          }, 800);
        }
      } else {
        updateFormData({ [name]: finalValue });
        setErrors((prev) => ({ ...prev, [name]: undefined }));
        if (touched[name]) {
          validationTimers.current[name] = setTimeout(() => {
            const validationResult = familyHistoryValidators.validateItemField(name, finalValue);
            setErrors((prev) => ({ ...prev, [name]: validationResult.error }));
          }, 800);
        }
      }
    },
    [updateFormData, updateItemData, clearItemFieldError, validateItemField, touched, setErrors]
  );

  const handleInputBlur = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;

      if (index !== null) {
        markItemFieldTouched(index, name);
        if (validationTimers.current[`${index}_${name}`]) {
          clearTimeout(validationTimers.current[`${index}_${name}`]);
        }
        validateItemField(index, name, value);
      } else {
        setTouched((prev) => ({ ...prev, [name]: true }));
        if (validationTimers.current[name]) {
          clearTimeout(validationTimers.current[name]);
        }
        const validationResult = familyHistoryValidators.validateItemField(name, value);
        setErrors((prev) => ({ ...prev, [name]: validationResult.error }));
      }
    },
    [markItemFieldTouched, validateItemField, setErrors]
  );

  // Selection handlers
  const handlePatientSelect = useCallback(
    (patient) => {
      updateFormData({ patient: patient.id });
      setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
      setShowPatientDropdown(false);
      setErrors((prev) => ({ ...prev, patient: undefined }));
      setTouched((prev) => ({...prev, patient: true}));
    },
    [updateFormData, setErrors, setTouched]
  );

  const handleDoctorSelect = useCallback(
    (doctor) => {
      updateFormData({ doctor: doctor.id });
      setDoctorSearchTerm(`${doctor.first_name} ${doctor.last_name}`);
      setShowDoctorDropdown(false);
      setErrors((prev) => ({ ...prev, doctor: undefined }));
      setTouched((prev) => ({...prev, doctor: true}));
    },
    [updateFormData, setErrors, setTouched]
  );

  // Search handlers
  const debouncedPatientSearch = useCallback(debounce((term) => {
    setPatientSearchTerm(term);
    setShowPatientDropdown(term.length > 0);
  }, 100), []);

  const debouncedDoctorSearch = useCallback(debounce((term) => {
    setDoctorSearchTerm(term);
    setShowDoctorDropdown(term.length > 0);
  }, 100), []);

  const handlePatientSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedPatientSearch(value);
      if (value === "") {
        updateFormData({ patient: "" });
        setShowPatientDropdown(false);
      }
      setErrors((prev) => ({ ...prev, patient: undefined }));
      setTouched((prev) => ({...prev, patient: true}));
    },
    [debouncedPatientSearch, updateFormData, setErrors, setTouched]
  );

  const handleDoctorSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedDoctorSearch(value);
      if (value === "") {
        updateFormData({ doctor: "" });
        setShowDoctorDropdown(false);
      }
      setErrors((prev) => ({ ...prev, doctor: undefined }));
      setTouched((prev) => ({...prev, doctor: true}));
    },
    [debouncedDoctorSearch, updateFormData, setErrors, setTouched]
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

  // API mutation hook
  const [updateFamilyHistory, { isLoading: isUpdating, error: updateError }] =
    useUpdateFamilyHistoryMutation();

  // Form submission handler
  const handleSubmit = async () => {

    if (!canManageFamilyHistory) {
      showError(sanitizeErrorMessage("You are not authorized to perform this action."));
      return;
    }

    setIsSubmitting(true);

    // Mark all fields as touched for final validation
    const newTouched = {
      patient: true,
      doctor: true,
      items: formData.items.map(() => ({
        relationship: true,
        condition: true,
        age_of_onset: true,
        is_deceased: true,
        cause_of_death: true,
        notes: true,
      })),
    };
    setTouched(newTouched);

    // Validate form
    const isValid = validateForm();
    if (!isValid) {
      setIsSubmitting(false);
      toast.error("Please fix the validation errors before submitting");
      setTimeout(() => {
        if (errors.patient && patientSearchRef.current) {
          patientSearchRef.current.focus();
        } else if (errors.doctor && doctorSearchRef.current) {
          doctorSearchRef.current.focus();
        } else if (errors.items?.[0]?.relationship) {
          document.getElementById("relationship_0")?.focus();
        } else if (errors.items?.[0]?.condition) {
          document.getElementById("condition_0")?.focus();
        }
      }, 100);
      return;
    }

    // Transform data
    const transformedData = {
      patient: parseInt(formData.patient),
      doctor: parseInt(formData.doctor),
      items: formData.items.map((item) => ({
        relationship: item.relationship.trim(),
        condition: item.condition.trim(),
        is_deceased: item.is_deceased,
        age_of_onset: item.age_of_onset ? parseInt(item.age_of_onset) : null,
        cause_of_death: item.cause_of_death?.trim() || null,
        notes: item.notes?.trim() || null,
      })),
    };

    const loadingToastId = showLoading("Updating family history...");
    try {
      const result = await updateFamilyHistory({
        id: initialData.id,
        data: transformedData
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess(`Family medical history updated with ${formData.items.length} item${formData.items.length > 1 ? "s" : ""}!`);
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      const errorMessage = sanitizeErrorMessage(familyHistoryErrorHandlers.handleApiError(error));
      showError(errorMessage);
      if (error?.data && typeof error.data === "object") {
        const apiErrors = { items: [] };
        Object.keys(error.data).forEach((field) => {
          if (field === "items") {
            error.data[field].forEach((itemErrors, index) => {
              const cleanItemErrors = {};
              Object.keys(itemErrors || {}).forEach((k) => {
                const v = itemErrors[k];
                cleanItemErrors[k] = sanitizeErrorMessage(Array.isArray(v) ? v[0] : v);
              });
              apiErrors.items[index] = cleanItemErrors;
            });
          } else {
            apiErrors[field] = sanitizeErrorMessage(
              Array.isArray(error.data[field]) ? error.data[field][0] : error.data[field]
            );
          }
        });
        setErrors((prev) => ({ ...prev, ...apiErrors }));
        Object.keys(apiErrors).forEach(field => {
          if (field !== 'items') {
            setTouched(prev => ({...prev, [field]: true}));
          } else {
            apiErrors.items.forEach((itemErrors, index) => {
              Object.keys(itemErrors).forEach(itemField => {
                setTouched(prev => {
                  const newTouched = {...prev, items: [...(prev.items || [])]};
                  if (!newTouched.items[index]) newTouched.items[index] = {};
                  newTouched.items[index][itemField] = true;
                  return newTouched;
                });
              });
            });
          }
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      Object.values(validationTimers.current).forEach((timer) => {
        if (timer) clearTimeout(timer);
      });
      if (debouncedPatientSearch && debouncedPatientSearch.cancel) {
        debouncedPatientSearch.cancel();
      }
      if (debouncedDoctorSearch && debouncedDoctorSearch.cancel) {
        debouncedDoctorSearch.cancel();
      }
    };
  }, [debouncedPatientSearch, debouncedDoctorSearch]);

  // Relationship choices
  const RELATIONSHIP_CHOICES = [
    { value: "mother", label: "Mother" },
    { value: "father", label: "Father" },
    { value: "sister", label: "Sister" },
    { value: "brother", label: "Brother" },
    { value: "maternal_grandmother", label: "Maternal Grandmother" },
    { value: "maternal_grandfather", label: "Maternal Grandfather" },
    { value: "paternal_grandmother", label: "Paternal Grandmother" },
    { value: "paternal_grandfather", label: "Paternal Grandfather" },
    { value: "aunt", label: "Aunt" },
    { value: "uncle", label: "Uncle" },
    { value: "cousin", label: "Cousin" },
    { value: "other", label: "Other" },
  ];

  // Early return if no permission
  if (!canManageFamilyHistory) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl p-8 shadow-2xl max-w-md w-full">
          <div className="text-center">
            <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
            <p className="text-gray-600 mb-4">You don't have permission to update family medical history.</p>
            <button
              onClick={closeModal}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Early return if no initialData
  if (!initialData) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl p-8 shadow-2xl max-w-md w-full">
          <div className="text-center">
            <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">No family medical history data provided for update.</p>
            <button
              onClick={closeModal}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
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
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeModal();
        }
      }}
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
                <ClipboardDocumentListIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Family Medical History
              </h3>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                closeModal();
              }}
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
          <div className="space-y-6">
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
                      {Object.entries(errors).map(([key, error]) => {
                        if (key === "items") {
                          return error.map((itemErrors, index) =>
                            Object.entries(itemErrors).map(([field, message]) => (
                              <li key={`${index}_${field}`}>
                                Item {index + 1} {field.replace("_", " ")}: {message}
                              </li>
                            ))
                          );
                        }
                        return <li key={key}>{`${key}: ${error}`}</li>;
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Patient & Doctor Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserGroupIcon className="h-4 w-4" />
                Patient & Doctor Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Patient Selection */}
                <div className="space-y-2">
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
                      value={patientSearchTerm}
                      onChange={handlePatientSearchChange}
                      onBlur={(e) => handleInputBlur(e)}
                      placeholder="Search patient by name or email..."
                      className={`${getInputClasses("patient")} pl-10 pr-10`}
                      name="patient"
                      onFocus={() => {
                        if (patientSearchTerm.length > 0) {
                          setShowPatientDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      disabled={isUpdating}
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
                  </div>
                  {errors.patient && touched.patient && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.patient}
                    </p>
                  )}
                  {showPatientDropdown && patientSearchTerm && (
                    <div
                      ref={patientDropdownRef}
                      className="absolute z-30 mt-1 w-full max-w-[350px] bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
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
                        {loadingPatients ? (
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
                                        patientSearchTerm
                                      )}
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

                {/* Doctor Selection */}
                <div className="space-y-2">
                  <label
                    htmlFor="doctor-search"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Doctor <span className="text-red-500">*</span>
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
                      className={`${getInputClasses("doctor")} pl-10 pr-10`}
                      name="doctor"
                      onFocus={() => {
                        if (doctorSearchTerm.length > 0) {
                          setShowDoctorDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      disabled={isUpdating}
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
                  </div>
                  {errors.doctor && touched.doctor && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.doctor}
                    </p>
                  )}
                  {showDoctorDropdown && doctorSearchTerm && (
                    <div
                      ref={doctorDropdownRef}
                      className="absolute z-30 mt-1 w-full max-w-[350px] bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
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
                                    <UserIcon className="h-4 w-4 text-emerald-600" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 text-sm truncate">
                                      {highlightMatch(
                                        `${doctor.first_name} ${doctor.last_name}`,
                                        doctorSearchTerm
                                      )}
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
              </div>

              {/* Selected Confirmations */}
              {selectedPatient && !showPatientDropdown && formData.patient && (
                <div className="mt-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <UserIcon className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-green-900">
                          Selected Patient
                        </span>
                        <p className="text-sm text-green-800 font-medium">
                          {selectedPatient.first_name} {selectedPatient.last_name}
                        </p>
                        <p className="text-xs text-green-700">
                          {selectedPatient.email}
                          {selectedPatient.age && ` • Age: ${selectedPatient.age}`}
                        </p>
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

              {selectedDoctor && !showDoctorDropdown && formData.doctor && (
                <div className="mt-4 bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <UserIcon className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-blue-900">
                          Selected Doctor
                        </span>
                        <p className="text-sm text-blue-800 font-medium">
                          {selectedDoctor.first_name} {selectedDoctor.last_name}
                        </p>
                        <p className="text-xs text-blue-700">
                          {selectedDoctor.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateFormData({ doctor: "" });
                        setDoctorSearchTerm("");
                      }}
                      className="p-1 hover:bg-blue-200 rounded-full transition-colors"
                      title="Change doctor"
                    >
                      <XMarkIcon className="h-4 w-4 text-blue-600" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Family History Items */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentListIcon className="h-4 w-4" />
                Family Medical Records
              </h4>
              <div className="space-y-6">
                {formData.items.map((item, index) => (
                  <div key={index} className="bg-white border border-gray-200 rounded-xl p-4 relative">
                    <div className="flex items-center justify-between mb-4">
                      <h5 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                        <UserIcon className="h-4 w-4 text-emerald-600" />
                        Family Member {index + 1}
                      </h5>
                      {formData.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(index, setErrors, setTouched)}
                          className="p-1 hover:bg-red-100 rounded-full transition-colors"
                          title="Remove item"
                          disabled={isUpdating}
                        >
                          <TrashIcon className="h-4 w-4 text-red-600" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Relationship */}
                      <div className="space-y-2">
                        <label
                          htmlFor={`relationship_${index}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Relationship <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id={`relationship_${index}`}
                            name="relationship"
                            value={item.relationship}
                            onChange={(e) => handleInputChange(e, index)}
                            onBlur={(e) => handleInputBlur(e, index)}
                            className={`${getInputClasses("relationship", index)} pl-10`}
                            disabled={isUpdating}
                          >
                            <option value="" disabled>
                              Select relationship
                            </option>
                            {RELATIONSHIP_CHOICES.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <UserGroupIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                        {errors.items?.[index]?.relationship && touched.items?.[index]?.relationship && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors.items[index].relationship}
                          </p>
                        )}
                      </div>

                      {/* Condition */}
                      <div className="space-y-2">
                        <label
                          htmlFor={`condition_${index}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Medical Condition <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id={`condition_${index}`}
                            name="condition"
                            value={item.condition}
                            onChange={(e) => handleInputChange(e, index)}
                            onBlur={(e) => handleInputBlur(e, index)}
                            placeholder="e.g., Diabetes, Hypertension"
                            className={`${getInputClasses("condition", index)} pl-10`}
                            disabled={isUpdating}
                            maxLength={200}
                          />
                          <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                          {touched.items?.[index]?.condition && !errors.items?.[index]?.condition && item.condition && (
                            <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                          {errors.items?.[index]?.condition && touched.items?.[index]?.condition && (
                            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                        </div>
                        {errors.items?.[index]?.condition && touched.items?.[index]?.condition && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors.items[index].condition}
                          </p>
                        )}
                      </div>

                      {/* Age of Onset */}
                      <div className="space-y-2">
                        <label
                          htmlFor={`age_of_onset_${index}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Age of Onset
                        </label>
                        <div className="relative">
                          <input
                            id={`age_of_onset_${index}`}
                            name="age_of_onset"
                            type="number"
                            min="0"
                            max="120"
                            value={item.age_of_onset}
                            onChange={(e) => handleInputChange(e, index)}
                            onBlur={(e) => handleInputBlur(e, index)}
                            placeholder="e.g., 45"
                            className={`${getInputClasses("age_of_onset", index)} pl-10`}
                            disabled={isUpdating}
                          />
                          <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                          {touched.items?.[index]?.age_of_onset && !errors.items?.[index]?.age_of_onset && item.age_of_onset && (
                            <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                          {errors.items?.[index]?.age_of_onset && touched.items?.[index]?.age_of_onset && (
                            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                          )}
                        </div>
                        {errors.items?.[index]?.age_of_onset && touched.items?.[index]?.age_of_onset && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors.items[index].age_of_onset}
                          </p>
                        )}
                      </div>

                      {/* Cause of Death - Now always visible */}
                      <div className="space-y-2">
                        <label
                          htmlFor={`cause_of_death_${index}`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Cause of Death
                        </label>
                        <input
                          id={`cause_of_death_${index}`}
                          name="cause_of_death"
                          value={item.cause_of_death}
                          onChange={(e) => handleInputChange(e, index)}
                          onBlur={(e) => handleInputBlur(e, index)}
                          placeholder="e.g., Heart disease"
                          className={`${getInputClasses("cause_of_death", index)}`}
                          disabled={isUpdating}
                          maxLength={500}
                        />
                        {errors.items?.[index]?.cause_of_death && touched.items?.[index]?.cause_of_death && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors.items[index].cause_of_death}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Deceased Status */}
                    <div className="mt-4 space-y-2">
                      <label className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          name="is_deceased"
                          checked={item.is_deceased}
                          onChange={(e) => handleInputChange(e, index)}
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                          disabled={isUpdating}
                        />
                        <span className="text-sm font-medium text-gray-700">
                          Deceased
                        </span>
                      </label>
                    </div>

                    {/* Notes */}
                    <div className="mt-4 space-y-2">
                      <label
                        htmlFor={`notes_${index}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Additional Notes
                      </label>
                      <textarea
                        id={`notes_${index}`}
                        name="notes"
                        value={item.notes}
                        onChange={(e) => handleInputChange(e, index)}
                        onBlur={(e) => handleInputBlur(e, index)}
                        rows={3}
                        placeholder="Additional details about the condition..."
                        className={`${getInputClasses("notes", index)} resize-none`}
                        maxLength={1000}
                        disabled={isUpdating}
                      />
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-gray-500">
                          Optional notes about the family history
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.notes.length}/1000 characters
                        </p>
                      </div>
                      {errors.items?.[index]?.notes && touched.items?.[index]?.notes && (
                        <p className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors.items[index].notes}
                        </p>
                      )}
                    </div>

                    {/* Add button directly under the last item's inputs */}
                    {index === formData.items.length - 1 && (
                      <button
                        type="button"
                        onClick={addItem}
                        disabled={isUpdating}
                        className="mt-4 w-full px-5 py-2.5 text-sm bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg transition-all duration-200 font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <PlusCircleIcon className="h-4 w-4" />
                        Add Another Family Member
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Information Box */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-emerald-900 mb-1">
                    Family Medical History Update
                  </h4>
                  <ul className="text-xs text-emerald-800 space-y-1">
                    <li>• Form is pre-filled with existing data</li>
                    <li>• Update relationship and condition details</li>
                    <li>• Add or remove family members as needed</li>
                    <li>• Include age of onset for hereditary conditions</li>
                    <li>• Specify cause of death if known (regardless of current status)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                closeModal();
              }}
              disabled={isUpdating || isSubmitting}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={
                !formData.patient ||
                !formData.doctor ||
                formData.items.length === 0 ||
                formData.items.some((item) => !item.relationship || !item.condition) ||
                !canManageFamilyHistory ||
                isUpdating ||
                isSubmitting
              }
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating || isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {isSubmitting ? "Submitting..." : "Updating..."}
                </>
              ) : (
                <>
                  <PlusCircleIcon className="h-4 w-4" />
                  Update Family History ({formData.items.length} Item{formData.items.length > 1 ? "s" : ""})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FamilyMedicalHistoryUpdate;