import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import {
  useCreateVitalSignMutation,
} from "../store/slices/vitalSignsApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetAppointmentsQuery } from "../store/slices/appointmentApi";

import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  PlusCircleIcon,
  UserIcon,
  UserGroupIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";
import { sanitizeString, sanitizeToNull, sanitizeErrorMessage, extractAndSanitizeApiErrors } from "../utils/sanitize";
import { getInputClasses } from '../utils/formStyles';


// Custom hooks for form validation
const useFormValidation = (formData) => {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = useCallback((fieldName, value) => {
    let error = "";
    switch (fieldName) {
      case "patient":
        error = value ? "" : "Patient is required";
        break;
      case "recorded_by":
        // Optional field - no validation required
        break;
      case "measurement_date":
        error = value ? "" : "Measurement date is required";
        break;
      case "temperature":
        if (value) {
          const temp = parseFloat(value);
          if (isNaN(temp) || temp < 32.0 || temp > 44.0) {
            error = "Temperature must be between 32.0°C and 44.0°C";
          } else if (temp < 35.0 || temp > 40.0) {
            error = "Warning: Temperature outside normal range (35.0-40.0°C)";
          }
        }
        break;
      case "blood_pressure_systolic":
        if (value) {
          const sys = parseInt(value);
          if (isNaN(sys) || sys < 50 || sys > 300) {
            error = "Systolic blood pressure must be between 50 and 300 mmHg";
          } else if (sys < 90 || sys > 180) {
            error = "Warning: Systolic BP outside normal range (90-180 mmHg)";
          }
        }
        break;
      case "blood_pressure_diastolic":
        if (value) {
          const dia = parseInt(value);
          if (isNaN(dia) || dia < 30 || dia > 200) {
            error = "Diastolic blood pressure must be between 30 and 200 mmHg";
          } else if (dia < 60 || dia > 120) {
            error = "Warning: Diastolic BP outside normal range (60-120 mmHg)";
          }
        }
        break;
      case "heart_rate":
        if (value) {
          const hr = parseInt(value);
          if (isNaN(hr) || hr < 20 || hr > 300) {
            error = "Heart rate must be between 20 and 300 bpm";
          } else if (hr < 60 || hr > 100) {
            error = "Warning: Heart rate outside normal range (60-100 bpm)";
          }
        }
        break;
      case "respiratory_rate":
        if (value) {
          const rr = parseInt(value);
          if (isNaN(rr) || rr < 6 || rr > 60) {
            error = "Respiratory rate must be between 6 and 60 breaths/min";
          } else if (rr < 12 || rr > 20) {
            error = "Warning: Respiratory rate outside normal range (12-20 breaths/min)";
          }
        }
        break;
      case "oxygen_saturation":
        if (value) {
          const spo2 = parseFloat(value);
          if (isNaN(spo2) || spo2 < 70.0 || spo2 > 100.0) {
            error = "Oxygen saturation must be between 70.0% and 100.0%";
          } else if (spo2 < 95.0) {
            error = "Warning: Oxygen saturation below normal (95-100%)";
          }
        }
        break;
      case "weight":
        if (value) {
          const weight = parseFloat(value);
          if (isNaN(weight) || weight < 0.1 || weight > 600) {
            error = "Weight must be between 0.1 and 600 kg";
          }
        }
        break;
      case "height":
        if (value) {
          const height = parseFloat(value);
          if (isNaN(height) || height < 20 || height > 300) {
            error = "Height must be between 20 and 300 cm";
          }
        }
        break;
      case "notes":
        if (value && value.length > 1000) {
          error = "Notes cannot exceed 1000 characters";
        }
        break;
      default:
        break;
    }
    setErrors(prev => {
      const newErrors = { ...prev };
      if (error) {
        newErrors[fieldName] = error;
      } else {
        delete newErrors[fieldName];
      }
      return newErrors;
    });
    return !error;
  }, []);

  // Helper function to get field error without setting state
  const getFieldError = useCallback((fieldName, value) => {
    switch (fieldName) {
      case "patient":
        return value ? "" : "Patient is required";
      case "recorded_by":
        // Optional field - no validation required
        return "";
      case "measurement_date":
        return value ? "" : "Measurement date is required";
      case "temperature":
        if (value) {
          const temp = parseFloat(value);
          if (isNaN(temp) || temp < 32.0 || temp > 44.0) {
            return "Temperature must be between 32.0°C and 44.0°C";
          } else if (temp < 35.0 || temp > 40.0) {
            return "Warning: Temperature outside normal range (35.0-40.0°C)";
          }
        }
        break;
      case "blood_pressure_systolic":
        if (value) {
          const sys = parseInt(value);
          if (isNaN(sys) || sys < 50 || sys > 300) {
            return "Systolic blood pressure must be between 50 and 300 mmHg";
          } else if (sys < 90 || sys > 180) {
            return "Warning: Systolic BP outside normal range (90-180 mmHg)";
          }
        }
        break;
      case "blood_pressure_diastolic":
        if (value) {
          const dia = parseInt(value);
          if (isNaN(dia) || dia < 30 || dia > 200) {
            return "Diastolic blood pressure must be between 30 and 200 mmHg";
          } else if (dia < 60 || dia > 120) {
            return "Warning: Diastolic BP outside normal range (60-120 mmHg)";
          }
        }
        break;
      case "heart_rate":
        if (value) {
          const hr = parseInt(value);
          if (isNaN(hr) || hr < 20 || hr > 300) {
            return "Heart rate must be between 20 and 300 bpm";
          } else if (hr < 60 || hr > 100) {
            return "Warning: Heart rate outside normal range (60-100 bpm)";
          }
        }
        break;
      case "respiratory_rate":
        if (value) {
          const rr = parseInt(value);
          if (isNaN(rr) || rr < 6 || rr > 60) {
            return "Respiratory rate must be between 6 and 60 breaths/min";
          } else if (rr < 12 || rr > 20) {
            return "Warning: Respiratory rate outside normal range (12-20 breaths/min)";
          }
        }
        break;
      case "oxygen_saturation":
        if (value) {
          const spo2 = parseFloat(value);
          if (isNaN(spo2) || spo2 < 70.0 || spo2 > 100.0) {
            return "Oxygen saturation must be between 70.0% and 100.0%";
          } else if (spo2 < 95.0) {
            return "Warning: Oxygen saturation below normal (95-100%)";
          }
        }
        break;
      case "weight":
        if (value) {
          const weight = parseFloat(value);
          if (isNaN(weight) || weight < 0.1 || weight > 600) {
            return "Weight must be between 0.1 and 600 kg";
          }
        }
        break;
      case "height":
        if (value) {
          const height = parseFloat(value);
          if (isNaN(height) || height < 20 || height > 300) {
            return "Height must be between 20 and 300 cm";
          }
        }
        break;
      case "notes":
        if (value && value.length > 1000) {
          return "Notes cannot exceed 1000 characters";
        }
        break;
      default:
        break;
    }
    return "";
  }, []);

  const validateForm = useCallback(() => {
    const newErrors = {};
    let isValid = true;

    // Required fields validation
    const requiredFields = ["patient", "measurement_date"];

    requiredFields.forEach(field => {
      if (!formData[field]) {
        newErrors[field] = `${field.replace('_', ' ')} is required`;
        isValid = false;
      }
    });

    // Optional fields validation - only validate if they have values
    const optionalFields = [
      "temperature",
      "blood_pressure_systolic",
      "blood_pressure_diastolic",
      "heart_rate",
      "respiratory_rate",
      "oxygen_saturation",
      "weight",
      "height",
      "notes",
    ];

    optionalFields.forEach(field => {
      if (formData[field] && formData[field] !== "") {
        const validation = validateField(field, formData[field]);
        if (!validation) {
          isValid = false;
          const errorMessage = getFieldError(field, formData[field]);
          if (errorMessage) {
            newErrors[field] = errorMessage;
          }
        }
      }
    });

    // Check if at least one vital sign measurement is provided
    const vitalSigns = [
      "temperature",
      "blood_pressure_systolic",
      "blood_pressure_diastolic",
      "heart_rate",
      "respiratory_rate",
      "oxygen_saturation",
      "weight",
      "height",
    ];
    const hasAtLeastOneVitalSign = vitalSigns.some(field => formData[field] !== "" && formData[field] !== null);
    if (!hasAtLeastOneVitalSign) {
      isValid = false;
      newErrors.vitalSigns = "At least one vital sign measurement is required";
    }

    setErrors(newErrors);
    return isValid;
  }, [formData, validateField, getFieldError]);

  const markFieldTouched = useCallback((fieldName) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
  }, []);

  const clearFieldError = useCallback((fieldName) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[fieldName];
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
    getFieldError,
    markFieldTouched,
    clearFieldError,
  };
};

// Custom hooks for form data
const useFormData = (initialData) => {
  const [formData, setFormData] = useState({
    patient: initialData?.patient_id || "",
    recorded_by: initialData?.recorded_by_id || "",
    appointment: initialData?.appointment_id || "",
    measurement_date: new Date().toISOString(),
    temperature: "",
    blood_pressure_systolic: "",
    blood_pressure_diastolic: "",
    heart_rate: "",
    weight: "",
    height: "",
    respiratory_rate: "",
    oxygen_saturation: "",
    notes: "",
    is_abnormal: false,
  });

  const updateFormData = useCallback((updates) => {
    setFormData(prev => {
      const newData = { ...prev, ...updates };

      // Auto-update abnormal status only if it's not being manually set
      if (!updates.hasOwnProperty('is_abnormal')) {
        // Calculate abnormal status - convert strings to numbers for comparison
        const autoAbnormal = (
          (newData.temperature && newData.temperature !== "" &&
           (parseFloat(newData.temperature) < 35.0 || parseFloat(newData.temperature) > 42.0)) ||
          (newData.blood_pressure_systolic && newData.blood_pressure_systolic !== "" &&
           (parseInt(newData.blood_pressure_systolic) < 80 || parseInt(newData.blood_pressure_systolic) > 200)) ||
          (newData.blood_pressure_diastolic && newData.blood_pressure_diastolic !== "" &&
           (parseInt(newData.blood_pressure_diastolic) < 50 || parseInt(newData.blood_pressure_diastolic) > 120)) ||
          (newData.heart_rate && newData.heart_rate !== "" &&
           (parseInt(newData.heart_rate) < 30 || parseInt(newData.heart_rate) > 200)) ||
          (newData.respiratory_rate && newData.respiratory_rate !== "" &&
           (parseInt(newData.respiratory_rate) < 10 || parseInt(newData.respiratory_rate) > 40)) ||
          (newData.oxygen_saturation && newData.oxygen_saturation !== "" &&
           (parseFloat(newData.oxygen_saturation) < 80.0 || parseFloat(newData.oxygen_saturation) > 100.0))
        );

        newData.is_abnormal = autoAbnormal;
      }

      return newData;
    });
  }, []);

  return { formData, updateFormData, setFormData };
};

const VitalSignCreate = ({ closeModal, initialData = null }) => {
  // Refs
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const recordedBySearchRef = useRef(null);
  const recordedByDropdownRef = useRef(null);

  // Custom hooks
  const { formData, updateFormData, setFormData } = useFormData(initialData);
  const {
    errors,
    touched,
    setErrors,
    setTouched,
    validateForm,
    validateField,
    getFieldError,
    markFieldTouched,
    clearFieldError,
  } = useFormValidation(formData);

  // Search states
  const [search, setSearch] = useState({
    patient: initialData?.patient_name || "",
    recorded_by: initialData?.recorded_by_name || "",
  });

  const [showDropdown, setShowDropdown] = useState({
    patient: false,
    recorded_by: false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validation timers
  const validationTimers = useRef({});

  useClickOutside(modalRef, closeModal, [patientDropdownRef, recordedByDropdownRef]);

  // API hooks
  const {
    data: usersResponse = {},
    isLoading: loadingUsers,
    error: usersError,
  } = useGetUsersQuery();

  const {
    data: appointmentsResponse = {},
    isLoading: loadingAppointments
  } = useGetAppointmentsQuery(formData.patient, {
    skip: !formData.patient
  });
  const appointments = appointmentsResponse.results || [];

  // Process API data
  const users = useMemo(() => {
    if (Array.isArray(usersResponse)) return usersResponse;
    if (usersResponse?.results) return usersResponse.results;
    if (usersResponse?.data) return usersResponse.data;
    return [];
  }, [usersResponse]);

  const patients = useMemo(() => {
    if (!Array.isArray(users)) return [];
    return users.filter(
      (u) =>
        u &&
        u.role &&
        u.role.toLowerCase() === "patient" &&
        u.is_active !== false
    );
  }, [users]);

  const recorders = useMemo(() => {
    if (!Array.isArray(users)) return [];
    return users.filter(
      (u) =>
        u &&
        u.role &&
        (u.role.toLowerCase() === "doctor" || u.role.toLowerCase() === "employee") &&
        u.is_active !== false
    );
  }, [users]);

  // Debounced search
  const debouncedSearch = useMemo(() => ({
    patient: debounce((value) => setSearch(prev => ({ ...prev, patient: value })), 60),
    recorded_by: debounce((value) => setSearch(prev => ({ ...prev, recorded_by: value })), 60),
  }), []);

  // Filtered data
  const filteredPatients = useMemo(() => {
    if (!Array.isArray(patients) || !search.patient) return [];
    const term = search.patient.toLowerCase();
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
  }, [search.patient, patients]);

  const filteredRecorders = useMemo(() => {
    if (!Array.isArray(recorders) || !search.recorded_by) return [];
    const term = search.recorded_by.toLowerCase();
    return recorders
      .filter((recorder) => {
        if (!recorder) return false;
        const fullName = `${recorder.first_name || ""} ${recorder.last_name || ""}`.toLowerCase();
        const email = (recorder.email || "").toLowerCase();
        const role = (recorder.role || "").toLowerCase();
        return fullName.includes(term) || email.includes(term) || role.includes(term);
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
  }, [search.recorded_by, recorders]);

  // Selected entities
  const selectedPatient = useMemo(
    () => users.find((user) => user?.id === formData.patient),
    [users, formData.patient]
  );

  const selectedRecorder = useMemo(
    () => users.find((user) => user?.id === formData.recorded_by),
    [users, formData.recorded_by]
  );

  const selectedAppointment = useMemo(
    () => appointments.find((appointment) => appointment?.id === formData.appointment),
    [appointments, formData.appointment]
  );

  // Check if at least one vital sign measurement is provided
  const hasAtLeastOneVitalSign = useMemo(() => {
    const vitalSigns = [
      "temperature",
      "blood_pressure_systolic",
      "blood_pressure_diastolic",
      "heart_rate",
      "respiratory_rate",
      "oxygen_saturation",
      "weight",
      "height",
    ];
    return vitalSigns.some(field => formData[field] !== "" && formData[field] !== null);
  }, [formData]);

  // Form completion percentage
  const completionPercentage = useMemo(() => {
    let completed = 0;
    let total = 4; // Adjusted for removed medical_record
    if (formData.patient) completed++;
    if (formData.recorded_by) completed++;
    if (formData.measurement_date) completed++;
    if (hasAtLeastOneVitalSign) completed++;
    return Math.round((completed / total) * 100);
  }, [formData, hasAtLeastOneVitalSign]);

  // Utility functions
  const getInputClassesForField = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    const hasSuccess = touched[fieldName] && !errors[fieldName];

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

  // Highlight matching text in search results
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

  // Event handlers
  const handleInputChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      const finalValue = type === "checkbox" ? checked : value;

      if (validationTimers.current[name]) {
        clearTimeout(validationTimers.current[name]);
      }

      updateFormData({ [name]: finalValue });
      clearFieldError(name);

      if (touched[name]) {
        validationTimers.current[name] = setTimeout(() => {
          validateField(name, finalValue);
        }, 800);
      }
    },
    [updateFormData, clearFieldError, validateField, touched]
  );

  const handleInputBlur = useCallback(
    (e) => {
      const { name, value } = e.target;
      if (validationTimers.current[name]) {
        clearTimeout(validationTimers.current[name]);
      }
      markFieldTouched(name);
      setTimeout(() => {
        validateField(name, value);
      }, 100);
    },
    [markFieldTouched, validateField]
  );

  // Handle checkbox change specifically
  const handleCheckboxChange = useCallback((e) => {
    const { name, checked } = e.target;
    updateFormData({ [name]: checked });
    clearFieldError(name);
    markFieldTouched(name);
  }, [updateFormData, clearFieldError, markFieldTouched]);

  const handlePatientSelect = useCallback((patient) => {
    // Auto-link appointment when patient is selected
    const patientAppointments = appointments.filter(a => a.patient.toString() === patient.id.toString());

    // Find the most recent appointment
    const recentAppointment = patientAppointments.sort((a, b) =>
      new Date(b.date) - new Date(a.date)
    )[0];

    updateFormData({
      patient: patient.id,
      appointment: recentAppointment?.id || "",
      recorded_by: recentAppointment?.doctor || formData.recorded_by,
    });

    setSearch(prev => ({
      ...prev,
      patient: `${patient.first_name} ${patient.last_name}`,
      recorded_by: recentAppointment?.doctor_name || prev.recorded_by,
    }));

    setShowDropdown(prev => ({ ...prev, patient: false }));
    clearFieldError('patient');
  }, [updateFormData, clearFieldError, appointments, formData.recorded_by]);

  const handleRecorderSelect = useCallback((recorder) => {
    updateFormData({ recorded_by: recorder.id });
    setSearch(prev => ({ ...prev, recorded_by: `${recorder.first_name} ${recorder.last_name}` }));
    setShowDropdown(prev => ({ ...prev, recorded_by: false }));
    clearFieldError('recorded_by');
  }, [updateFormData, clearFieldError]);

  const handleSearchChange = useCallback((field) => (e) => {
    const value = e.target.value;
    debouncedSearch[field](value);
    setShowDropdown(prev => ({ ...prev, [field]: value.length > 0 }));

    if (value === "") {
      if (field === 'patient') {
        updateFormData({ patient: "", appointment: "" });
        setShowDropdown(prev => ({ ...prev, patient: false }));
      } else {
        updateFormData({ [field]: "" });
        setShowDropdown(prev => ({ ...prev, [field]: false }));
      }
    }
    clearFieldError(field);
  }, [debouncedSearch, updateFormData, clearFieldError]);

  const handleClearSelection = (field) => {
    if (field === 'patient') {
      // Clear all dependent fields when patient is cleared
      updateFormData({ patient: "", appointment: "" });
      setSearch(prev => ({ ...prev, patient: "" }));
    } else {
      updateFormData({ [field]: "" });
      setSearch(prev => ({ ...prev, [field]: "" }));
    }

    const ref = field === 'patient' ? patientSearchRef : recordedBySearchRef;
    ref.current?.focus();
  };

  // API mutation hook
  const [createVitalSign, { isLoading: isCreating, error: createError }] =
    useCreateVitalSignMutation();

  // Form submission handler
  const handleSubmit = async () => {
    setIsSubmitting(true);

    // Removed validation check - submit directly

    // Transform + sanitize form data for submission
    const transformedData = {
      ...formData,
    };

    // Normalize and sanitize date string
    if (transformedData.measurement_date) {
      try {
        const safeDate = sanitizeString(transformedData.measurement_date, { max: 64 });
        // Ensure valid date format; keep as provided if already ISO-like
        const d = new Date(safeDate);
        if (!isNaN(d.getTime())) {
          transformedData.measurement_date = safeDate;
        }
      } catch {}
    }

    // Add appointment mapping if present
    if (transformedData.appointment) {
      transformedData.appointment_id = transformedData.appointment;
    }

    if (transformedData.temperature)
      transformedData.temperature = parseFloat(transformedData.temperature).toFixed(1);
    if (transformedData.blood_pressure_systolic)
      transformedData.blood_pressure_systolic = parseInt(transformedData.blood_pressure_systolic);
    if (transformedData.blood_pressure_diastolic)
      transformedData.blood_pressure_diastolic = parseInt(transformedData.blood_pressure_diastolic);
    if (transformedData.heart_rate)
      transformedData.heart_rate = parseInt(transformedData.heart_rate);
    if (transformedData.respiratory_rate)
      transformedData.respiratory_rate = parseInt(transformedData.respiratory_rate);
    if (transformedData.oxygen_saturation)
      transformedData.oxygen_saturation = parseFloat(transformedData.oxygen_saturation).toFixed(1);
    if (transformedData.weight)
      transformedData.weight = parseFloat(transformedData.weight).toFixed(2);
    if (transformedData.height)
      transformedData.height = parseFloat(transformedData.height).toFixed(2);

    // Sanitize free-text field(s)
    transformedData.notes = sanitizeToNull(formData.notes, { max: 1000, allowNewlines: true });

    const optionalFields = [
      "temperature",
      "blood_pressure_systolic",
      "blood_pressure_diastolic",
      "heart_rate",
      "respiratory_rate",
      "oxygen_saturation",
      "weight",
      "height",
      "notes",
      "recorded_by",
      "appointment",
    ];
    optionalFields.forEach((field) => {
      if (transformedData[field] === "" || transformedData[field] === null) {
        transformedData[field] = null;
      }
    });

    const loadingToastId = showLoading("Creating vital signs...");

    try {
      const result = await createVitalSign(transformedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Vital signs recorded successfully!");
      setFormData({
        patient: "",
        recorded_by: "",
        appointment: "",
        measurement_date: new Date().toISOString(),
        temperature: "",
        blood_pressure_systolic: "",
        blood_pressure_diastolic: "",
        heart_rate: "",
        weight: "",
        height: "",
        respiratory_rate: "",
        oxygen_saturation: "",
        notes: "",
        is_abnormal: false,
      });
      setSearch({ patient: "", recorded_by: "" });
      setTouched({});
      setErrors({});
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Vital signs creation error:", error);
      const { general, fieldErrors } = extractAndSanitizeApiErrors(error);
      showError(general || sanitizeErrorMessage("Failed to create vital signs."));
      if (fieldErrors && Object.keys(fieldErrors).length) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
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
      Object.values(debouncedSearch).forEach(fn => fn.cancel());
    };
  }, [debouncedSearch]);

  // Dropdown component
  const Dropdown = ({
    field,
    items,
    isLoading,
    icon: Icon,
    searchTerm,
    onSelect,
    displayField,
    dropdownRef
  }) => (
    <div
      ref={dropdownRef}
      className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden left-0"
    >
      {searchTerm && (
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
          {items.length > 0
            ? `Found ${items.length} ${field.replace('_', ' ')}s`
            : "No results found"}
        </div>
      )}
      <div className="overflow-y-auto max-h-56">
        {isLoading ? (
          <div className="px-4 py-8 text-center">
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Loading {field.replace('_', ' ')}s...</span>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <Icon className="h-10 w-10 text-gray-300" />
              <div>
                <span className="text-sm block">No {field.replace('_', ' ')}s found</span>
                {searchTerm && (
                  <span className="text-xs text-gray-400">
                    Try different search terms
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                onClick={() => onSelect(item)}
                onMouseDown={(e) => e.preventDefault()}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <Icon className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 text-sm truncate">
                      {displayField === 'name' && highlightMatch(`${item.first_name} ${item.last_name}`, searchTerm)}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {displayField === 'name' && highlightMatch(item.email, searchTerm)}
                      {field === 'recorded_by' && item.role && ` • ${item.role}`}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {items.length > 0 && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
          Click to select a {field.replace('_', ' ')}
        </div>
      )}
    </div>
  );

  // Selected item display component
  const SelectedItem = ({
    item,
    type,
    icon: Icon,
    onClear,
    displayText
  }) => (
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">
            <Icon className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <span className="text-sm font-medium text-green-900">
              Selected {type}
            </span>
            <p className="text-sm text-green-800 font-medium">
              {displayText}
            </p>
            {item.email && (
              <p className="text-xs text-green-700">
                {item.email}
                {item.role && ` • ${item.role}`}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="p-1 hover:bg-green-200 rounded-full transition-colors"
          title={`Change ${type.toLowerCase()}`}
        >
          <XMarkIcon className="h-4 w-4 text-green-600" />
        </button>
      </div>
    </div>
  );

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
        <div className="relative bg-white text-gray-900 px-6 py-4 flex-shrink-0 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                <ClipboardDocumentListIcon className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h3 id="modal-title" className="text-lg font-semibold">
                  Record New Vital Signs
                </h3>
              </div>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200 border border-gray-200 hover:border-gray-300"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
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
                          <strong>{key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}:</strong> {error}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Auto-linking Indicators - Only show for appointment */}
            {formData.appointment && (
              <div className="bg-blue-50 rounded-xl p-4">
                <div className="grid grid-cols-1 gap-4">
                  {/* Appointment Indicator */}
                  <div className="flex items-center gap-3 bg-white p-3 rounded-lg border border-gray-200">
                    <CalendarIcon className="h-5 w-5 text-gray-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">
                        Appointment #{formData.appointment}
                      </p>
                      {selectedAppointment?.date && (
                        <p className="text-xs text-gray-500 truncate">
                          {new Date(selectedAppointment.date).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                    value={search.patient}
                    onChange={handleSearchChange('patient')}
                    onBlur={handleInputBlur}
                    placeholder="Search patient by name or email..."
                    className={`${getInputClassesForField("patient")} pl-10 pr-10`}
                    name="patient"
                    onFocus={() => {
                      if (search.patient.length > 0) {
                        setShowDropdown(prev => ({ ...prev, patient: true }));
                      }
                    }}
                    autoComplete="off"
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    {formData.patient && !search.patient && (
                      <button
                        type="button"
                        onClick={() => handleClearSelection('patient')}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        title="Clear selection"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                    {touched.patient && !errors.patient && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500" />
                    )}
                    {errors.patient && touched.patient && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                    )}
                    {showDropdown.patient ? (
                      <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  {showDropdown.patient && search.patient && (
                    <div className="relative">
                      <Dropdown
                        field="patient"
                        items={filteredPatients}
                        isLoading={loadingUsers}
                        icon={UserIcon}
                        searchTerm={search.patient}
                        onSelect={handlePatientSelect}
                        displayField="name"
                        dropdownRef={patientDropdownRef}
                      />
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

              {/* Recorded By Selection */}
              <div className="space-y-2">
                <label
                  htmlFor="recorded-by-search"
                  className="block text-sm font-medium text-gray-700"
                >
                  Recorded By
                </label>
                <div className="relative">
                  <input
                    id="recorded-by-search"
                    type="text"
                    ref={recordedBySearchRef}
                    value={search.recorded_by}
                    onChange={handleSearchChange('recorded_by')}
                    onBlur={handleInputBlur}
                    placeholder="Search doctor or employee by name or email..."
                    className={`${getInputClassesForField("recorded_by")} pl-10 pr-10`}
                    name="recorded_by"
                    onFocus={() => {
                      if (search.recorded_by.length > 0) {
                        setShowDropdown(prev => ({ ...prev, recorded_by: true }));
                      }
                    }}
                    autoComplete="off"
                  />
                  <UserGroupIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    {formData.recorded_by && !search.recorded_by && (
                      <button
                        type="button"
                        onClick={() => handleClearSelection('recorded_by')}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        title="Clear selection"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                    {touched.recorded_by && !errors.recorded_by && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500" />
                    )}
                    {errors.recorded_by && touched.recorded_by && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                    )}
                    {showDropdown.recorded_by ? (
                      <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  {showDropdown.recorded_by && search.recorded_by && (
                    <div className="relative">
                      <Dropdown
                        field="recorded_by"
                        items={filteredRecorders}
                        isLoading={loadingUsers}
                        icon={UserGroupIcon}
                        searchTerm={search.recorded_by}
                        onSelect={handleRecorderSelect}
                        displayField="name"
                        dropdownRef={recordedByDropdownRef}
                      />
                    </div>
                  )}
                </div>
                {errors.recorded_by && touched.recorded_by && (
                  <p className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.recorded_by}
                  </p>
                )}
              </div>
            </div>

            {/* Selected Patient */}
            {selectedPatient && !showDropdown.patient && formData.patient && (
              <SelectedItem
                item={selectedPatient}
                type="Patient"
                icon={UserIcon}
                onClear={() => handleClearSelection('patient')}
                displayText={`${selectedPatient.first_name} ${selectedPatient.last_name}`}
              />
            )}

            {/* Selected Recorder */}
            {selectedRecorder && !showDropdown.recorded_by && formData.recorded_by && (
              <SelectedItem
                item={selectedRecorder}
                type="Recorder"
                icon={UserGroupIcon}
                onClear={() => handleClearSelection('recorded_by')}
                displayText={`${selectedRecorder.first_name} ${selectedRecorder.last_name}`}
              />
            )}

            {/* Vital Signs Details */}
            <div className="space-y-4 border border-gray-200 rounded-xl p-6 bg-gray-50">
              <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                <ClipboardDocumentListIcon className="h-4 w-4 text-emerald-600" />
                Vital Signs Details
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Measurement Date */}
                <div className="space-y-2">
                  <label
                    htmlFor="measurement_date"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Measurement Date <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="measurement_date"
                      name="measurement_date"
                      type="datetime-local"
                      value={formData.measurement_date.slice(0, 16)}
                      onChange={(e) => handleInputChange({
                        target: {
                          name: "measurement_date",
                          value: new Date(e.target.value).toISOString()
                        }
                      })}
                      onBlur={handleInputBlur}
                      className={`${getInputClassesForField("measurement_date")} pl-10`}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.measurement_date && !errors.measurement_date && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.measurement_date && touched.measurement_date && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.measurement_date && touched.measurement_date && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.measurement_date}
                    </p>
                  )}
                </div>

                {/* Temperature */}
                <div className="space-y-2">
                  <label
                    htmlFor="temperature"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Temperature (°C)
                  </label>
                  <div className="relative">
                    <input
                      id="temperature"
                      name="temperature"
                      type="number"
                      step="0.1"
                      min="35.0"
                      max="42.0"
                      value={formData.temperature}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., 36.6"
                      className={`${getInputClassesForField("temperature")} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.temperature && !errors.temperature && formData.temperature && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.temperature && touched.temperature && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.temperature && touched.temperature && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.temperature}
                    </p>
                  )}
                </div>

                {/* Blood Pressure */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Blood Pressure (mmHg)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        id="blood_pressure_systolic"
                        name="blood_pressure_systolic"
                        type="number"
                        min="80"
                        max="200"
                        value={formData.blood_pressure_systolic}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="Systolic"
                        className={`${getInputClassesForField("blood_pressure_systolic")}`}
                      />
                      {touched.blood_pressure_systolic && !errors.blood_pressure_systolic && formData.blood_pressure_systolic && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                      {errors.blood_pressure_systolic && touched.blood_pressure_systolic && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="blood_pressure_diastolic"
                        name="blood_pressure_diastolic"
                        type="number"
                        min="50"
                        max="120"
                        value={formData.blood_pressure_diastolic}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="Diastolic"
                        className={`${getInputClassesForField("blood_pressure_diastolic")}`}
                      />
                      {touched.blood_pressure_diastolic && !errors.blood_pressure_diastolic && formData.blood_pressure_diastolic && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                      {errors.blood_pressure_diastolic && touched.blood_pressure_diastolic && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                    </div>
                  </div>
                  {(errors.blood_pressure_systolic || errors.blood_pressure_diastolic) && (touched.blood_pressure_systolic || touched.blood_pressure_diastolic) && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.blood_pressure_systolic || errors.blood_pressure_diastolic}
                    </p>
                  )}
                </div>

                {/* Heart Rate */}
                <div className="space-y-2">
                  <label
                    htmlFor="heart_rate"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Heart Rate (bpm)
                  </label>
                  <div className="relative">
                    <input
                      id="heart_rate"
                      name="heart_rate"
                      type="number"
                      min="30"
                      max="200"
                      value={formData.heart_rate}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., 72"
                      className={`${getInputClassesForField("heart_rate")} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.heart_rate && !errors.heart_rate && formData.heart_rate && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.heart_rate && touched.heart_rate && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.heart_rate && touched.heart_rate && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.heart_rate}
                    </p>
                  )}
                </div>

                {/* Weight */}
                <div className="space-y-2">
                  <label
                    htmlFor="weight"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Weight (kg)
                  </label>
                  <div className="relative">
                    <input
                      id="weight"
                      name="weight"
                      type="number"
                      step="0.01"
                      min="0"
                      max="300"
                      value={formData.weight}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., 70.5"
                      className={`${getInputClassesForField("weight")} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.weight && !errors.weight && formData.weight && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.weight && touched.weight && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.weight && touched.weight && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.weight}
                    </p>
                  )}
                </div>

                {/* Height */}
                <div className="space-y-2">
                  <label
                    htmlFor="height"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Height (cm)
                  </label>
                  <div className="relative">
                    <input
                      id="height"
                      name="height"
                      type="number"
                      step="0.01"
                      min="0"
                      max="250"
                      value={formData.height}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., 170.5"
                      className={`${getInputClassesForField("height")} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.height && !errors.height && formData.height && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.height && touched.height && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.height && touched.height && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.height}
                    </p>
                  )}
                </div>

                {/* Respiratory Rate */}
                <div className="space-y-2">
                  <label
                    htmlFor="respiratory_rate"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Respiratory Rate (breaths/min)
                  </label>
                  <div className="relative">
                    <input
                      id="respiratory_rate"
                      name="respiratory_rate"
                      type="number"
                      min="10"
                      max="40"
                      value={formData.respiratory_rate}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., 16"
                      className={`${getInputClassesForField("respiratory_rate")} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.respiratory_rate && !errors.respiratory_rate && formData.respiratory_rate && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.respiratory_rate && touched.respiratory_rate && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.respiratory_rate && touched.respiratory_rate && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.respiratory_rate}
                    </p>
                  )}
                </div>

                {/* Oxygen Saturation */}
                <div className="space-y-2">
                  <label
                    htmlFor="oxygen_saturation"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Oxygen Saturation (%)
                  </label>
                  <div className="relative">
                    <input
                      id="oxygen_saturation"
                      name="oxygen_saturation"
                      type="number"
                      step="0.1"
                      min="80.0"
                      max="100.0"
                      value={formData.oxygen_saturation}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., 98.0"
                      className={`${getInputClassesForField("oxygen_saturation")} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {touched.oxygen_saturation && !errors.oxygen_saturation && formData.oxygen_saturation && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.oxygen_saturation && touched.oxygen_saturation && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.oxygen_saturation && touched.oxygen_saturation && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.oxygen_saturation}
                    </p>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <label
                  htmlFor="notes"
                  className="block text-sm font-medium text-gray-700"
                >
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  rows={3}
                  placeholder="Additional notes about the vital signs..."
                  className={`${getInputClassesForField("notes")} resize-none`}
                  maxLength={1000}
                />
                <div className="flex justify-between items-center">
                  <p className="text-xs text-gray-500">
                    Optional notes about the vital signs
                  </p>
                  <p className="text-xs text-gray-500">
                    {formData.notes.length}/1000 characters
                  </p>
                </div>
              </div>

              {/* Abnormal Reading - Now clickable with auto-detection */}
              <div className="space-y-2">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_abnormal"
                    checked={formData.is_abnormal}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded cursor-pointer"
                  />
                  <span className={`text-sm font-medium ${formData.is_abnormal ? 'text-red-700' : 'text-gray-700'}`}>
                    {formData.is_abnormal ? 'Abnormal Reading' : 'Normal Reading'}
                  </span>
                </label>
                <div className="ml-7 space-y-1">
                  <p className="text-xs text-gray-500">
                    Check this box if the vital signs reading is abnormal for this patient
                  </p>
                  {(() => {
                    // Calculate auto-detected abnormal status for display
                    const autoAbnormal = (
                      (formData.temperature && formData.temperature !== "" &&
                       (parseFloat(formData.temperature) < 35.0 || parseFloat(formData.temperature) > 42.0)) ||
                      (formData.blood_pressure_systolic && formData.blood_pressure_systolic !== "" &&
                       (parseInt(formData.blood_pressure_systolic) < 80 || parseInt(formData.blood_pressure_systolic) > 200)) ||
                      (formData.blood_pressure_diastolic && formData.blood_pressure_diastolic !== "" &&
                       (parseInt(formData.blood_pressure_diastolic) < 50 || parseInt(formData.blood_pressure_diastolic) > 120)) ||
                      (formData.heart_rate && formData.heart_rate !== "" &&
                       (parseInt(formData.heart_rate) < 30 || parseInt(formData.heart_rate) > 200)) ||
                      (formData.respiratory_rate && formData.respiratory_rate !== "" &&
                       (parseInt(formData.respiratory_rate) < 10 || parseInt(formData.respiratory_rate) > 40)) ||
                      (formData.oxygen_saturation && formData.oxygen_saturation !== "" &&
                       (parseFloat(formData.oxygen_saturation) < 80.0 || parseFloat(formData.oxygen_saturation) > 100.0))
                    );

                    return autoAbnormal ? (
                      <p className="text-xs text-amber-600">
                        ⚠️ Auto-detection suggests this reading may be abnormal based on clinical ranges
                      </p>
                    ) : (
                      <p className="text-xs text-green-600">
                        ✓ Auto-detection suggests this reading appears normal based on clinical ranges
                      </p>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Information Box */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                  <ClipboardDocumentListIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-emerald-900 mb-1">
                    Vital Signs Recording Guidelines
                  </h4>
                  <ul className="text-sm text-emerald-800 space-y-1">
                    <li>• Ensure accurate measurement values within valid ranges</li>
                    <li>• Verify patient and recorder information</li>
                    <li>• Appointment is automatically linked to the most recent appointment for the selected patient</li>
                    <li>• At least one vital sign measurement is required</li>
                    <li>• Include relevant notes for abnormal readings</li>
                    <li>• Abnormal reading checkbox can be manually set or will auto-update based on clinical ranges</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Required fields:</span> Patient, Measurement Date, At least one vital sign
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={closeModal}
                disabled={isCreating || isSubmitting}
                className="w-full sm:w-auto px-5 py-2.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  isCreating ||
                  isSubmitting ||
                  !formData.patient ||
                  !formData.measurement_date ||
                  !hasAtLeastOneVitalSign
                }
                className="w-full sm:w-auto px-5 py-2.5 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isCreating || isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Recording...
                  </>
                ) : (
                  <>
                    <PlusCircleIcon className="h-4 w-4" />
                    Record Vital Signs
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

export default VitalSignCreate;