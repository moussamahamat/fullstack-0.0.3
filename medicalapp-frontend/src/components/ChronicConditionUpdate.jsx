import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import { useUpdateChronicConditionMutation } from "../store/slices/chronicConditionApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { sanitizeToNull, sanitizeString } from "../utils/sanitize";
import { selectCurrentUser, selectCurrentUserPatientId } from "../store/selectors/authSelectors";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import debounce from "lodash/debounce";
import {
  XMarkIcon,
  UserIcon,
  CalendarIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  InformationCircleIcon,
  PencilIcon,
  HeartIcon,
  ClipboardDocumentIcon,
  ScaleIcon,
  ClockIcon,
  UserGroupIcon,
  PlusCircleIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

// Utility function to parse and format dates
const formatDateToISO = (dateStr) => {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    return date.toISOString().split("T")[0];
  } catch (error) {
    console.warn(`Invalid date format: ${dateStr}`);
    return "";
  }
};

// Generic Dropdown Component
const SearchableDropdown = ({
  id,
  value,
  searchValue,
  onSearchChange,
  onSelect,
  onClear,
  placeholder,
  options = [],
  isLoading = false,
  error,
  touched,
  renderOption,
  getOptionLabel,
  getOptionValue,
  icon: Icon,
  label,
  required = false,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Handle click outside
  useClickOutside(dropdownRef, () => setIsOpen(false));

  const filteredOptions = useMemo(() => {
    // Handle paginated response - extract results array
    const optionsList = options?.results || options || [];
    if (!searchValue || !Array.isArray(optionsList) || optionsList.length === 0) return [];
    const term = searchValue.toLowerCase();
    return optionsList
      .filter((option) => {
        const label = getOptionLabel(option).toLowerCase();
        const searchText = option.email?.toLowerCase() || "";
        return label.includes(term) || searchText.includes(term);
      })
      .sort((a, b) => {
        const aLabel = getOptionLabel(a).toLowerCase();
        const bLabel = getOptionLabel(b).toLowerCase();
        const aStarts = aLabel.startsWith(term);
        const bStarts = bLabel.startsWith(term);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return aLabel.localeCompare(bLabel);
      })
      .slice(0, 50);
  }, [searchValue, options, getOptionLabel]);

  const hasError = error && touched;
  // Handle paginated response - extract results array
  const optionsList = options?.results || options || [];
  const selectedOption = Array.isArray(optionsList) ? optionsList.find(option => getOptionValue(option) === value) : null;

  const handleInputChange = (e) => {
    const inputValue = e.target.value;
    onSearchChange(inputValue);
    setIsOpen(inputValue.length > 0);
    if (inputValue === "") {
      onClear();
    }
  };

  const handleOptionSelect = (option, event) => {
    event?.stopPropagation();
    onSelect(option);
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    if (searchValue.length > 0) {
      setIsOpen(true);
    }
  };

  const inputClasses = `
    w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
    focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
    ${hasError ? "border-red-300 focus:ring-red-500 bg-red-50" : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white"}
    pl-10 pr-10 ${className}
  `.trim();

  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm})`, "gi");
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

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative" ref={dropdownRef}>
        <input
          id={id}
          type="text"
          ref={inputRef}
          value={searchValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          className={inputClasses}
          autoComplete="off"
        />
        <Icon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
                inputRef.current?.focus();
              }}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              title="Clear selection"
            >
              <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          )}
          {hasError && <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />}
          {isOpen && !isLoading ? (
            <ChevronUpIcon className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDownIcon className="h-4 w-4 text-gray-400" />
          )}
        </div>
      </div>

      {hasError && (
        <p className="flex items-center gap-2 text-sm text-red-600">
          <ExclamationTriangleIcon className="h-4 w-4" />
          {error}
        </p>
      )}

      {isOpen && searchValue && (
        <div className="absolute z-30 max-w-[400px] mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden">
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
            {filteredOptions.length > 0 && (
              <span>
                Found {filteredOptions.length} result{filteredOptions.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <div className="overflow-y-auto max-h-56">
            {isLoading ? (
              <div className="px-4 py-8 text-center">
                <div className="flex flex-col items-center gap-3 text-gray-500">
                  <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm">Loading...</span>
                </div>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <div className="flex flex-col items-center gap-3 text-gray-500">
                  <Icon className="h-10 w-10 text-gray-300" />
                  <div>
                    <span className="text-sm block">No results found</span>
                    {searchValue && (
                      <span className="text-xs text-gray-400">
                        Try searching with different keywords
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-1">
                {filteredOptions.map((option) => renderOption ? renderOption(option, searchValue, handleOptionSelect) : (
                  <div
                    key={getOptionValue(option)}
                    className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                    onClick={(e) => handleOptionSelect(option, e)}
                    onMouseDown={(e) => e.preventDefault()}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <Icon className="h-4 w-4 text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 text-sm truncate">
                          {highlightMatch(getOptionLabel(option), searchValue)}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {highlightMatch(option.email || "", searchValue)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {filteredOptions.length > 0 && (
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
              Click to select
            </div>
          )}
        </div>
      )}

      {selectedOption && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Icon className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <span className="text-sm font-medium text-green-900">Selected {label}</span>
                <p className="text-sm text-green-800 font-medium">
                  {getOptionLabel(selectedOption)}
                </p>
                <p className="text-xs text-green-700">
                  {selectedOption.email || "No email available"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="p-1 hover:bg-green-200 rounded-full transition-colors"
              title={`Change ${label.toLowerCase()}`}
            >
              <XMarkIcon className="h-4 w-4 text-green-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Form field configuration
const getFieldConfig = (index = null) => ({
  condition_name: {
    label: "Condition Name",
    required: true,
    type: "text",
    icon: ClipboardDocumentIcon,
    placeholder: "Enter condition name",
    validate: (value) => {
      if (!value?.trim()) return "Condition name is required";
      if (value.trim().length < 2) return "Condition name must be at least 2 characters";
      if (value.trim().length > 500) return "Condition name cannot exceed 500 characters";
      return null;
    }
  },
  diagnosis_date: {
    label: "Diagnosis Date",
    type: "date",
    icon: CalendarIcon,
    validate: (value) => {
      if (!value) return null;
      const date = new Date(value);
      const today = new Date();
      if (isNaN(date.getTime())) return "Invalid diagnosis date format";
      if (date > today) return "Diagnosis date cannot be in the future";
      return null;
    }
  },
  severity: {
    label: "Severity",
    type: "select",
    icon: ScaleIcon,
    options: [
      { value: "mild", label: "Mild" },
      { value: "moderate", label: "Moderate" },
      { value: "severe", label: "Severe" }
    ]
  },
  status: {
    label: "Status",
    type: "select",
    icon: ClockIcon,
    options: [
      { value: "active", label: "Active" },
      { value: "managed", label: "Well Managed" },
      { value: "resolved", label: "Resolved" },
      { value: "inactive", label: "Inactive" }
    ]
  },
  current_treatment: {
    label: "Current Treatment",
    type: "textarea",
    placeholder: "Describe current treatment plan...",
    rows: 3,
    validate: (value) => {
      if (value && value.trim().length > 2000) {
        return "Current treatment cannot exceed 2000 characters";
      }
      return null;
    }
  },
  managing_doctor: {
    label: "Managing Doctor",
    type: "searchable",
    icon: UserGroupIcon,
    placeholder: "Search doctor by name or email..."
  },
  last_review_date: {
    label: "Last Review Date",
    type: "date",
    icon: CalendarIcon
  },
  next_review_date: {
    label: "Next Review Date",
    type: "date",
    icon: CalendarIcon,
    validate: (value, allValues, index) => {
      if (!value || !allValues?.last_review_date) return null;
      const lastReview = new Date(allValues.last_review_date);
      const nextReview = new Date(value);
      if (isNaN(lastReview.getTime()) || isNaN(nextReview.getTime())) {
        return "Invalid review date format";
      }
      if (lastReview >= nextReview) {
        return "Next review date must be after last review date";
      }
      return null;
    }
  },
  notes: {
    label: "Additional Notes",
    type: "textarea",
    placeholder: "Enter any additional notes about this condition...",
    rows: 3,
    validate: (value) => {
      if (value && value.trim().length > 2000) {
        return "Notes cannot exceed 2000 characters";
      }
      return null;
    }
  }
});

const ChronicConditionUpdate = ({ condition, closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Auth context
  const currentUser = useSelector(selectCurrentUser);
  const currentPatientId = useSelector(selectCurrentUserPatientId);
  const userRole = currentUser?.role;

  // Consolidated form state
  const [formData, setFormData] = useState({
    id: "",
    patient: "",
    doctor: "",
    items: [],
  });

  // Search states for dropdowns
  const [searchStates, setSearchStates] = useState({
    patient: "",
    doctor: "",
    managingDoctors: [] // Array for each condition item
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Add/Remove condition items (component scope)
  const addItem = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `new_${Date.now()}`,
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
    setSearchStates((prev) => ({
      ...prev,
      managingDoctors: [...prev.managingDoctors, ""],
    }));
  }, []);

  const removeItem = useCallback((index) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.endsWith(`_${index}`)) delete next[k];
      });
      return next;
    });
    setTouched((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.endsWith(`_${index}`)) delete next[k];
      });
      return next;
    });
    setSearchStates((prev) => ({
      ...prev,
      managingDoctors: prev.managingDoctors.filter((_, i) => i !== index),
    }));
  }, []);

  // API queries
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const [updateChronicCondition, { isLoading: isUpdating }] = useUpdateChronicConditionMutation();

  // Debounced search handlers
  const debouncedPatientSearch = useMemo(() => debounce((term) => {
    setSearchStates(prev => ({ ...prev, patient: term }));
  }, 100), []);

  const debouncedDoctorSearch = useMemo(() => debounce((term) => {
    setSearchStates(prev => ({ ...prev, doctor: term }));
  }, 100), []);

  // Map used in JSX for clarity
  const debouncedSearch = useMemo(() => ({
    patient: debouncedPatientSearch,
    doctor: debouncedDoctorSearch,
  }), [debouncedPatientSearch, debouncedDoctorSearch]);

  // Store debounced functions for managing doctors
  const debouncedManagingDoctorSearches = useRef([]);

  const getDebouncedManagingDoctorSearch = useCallback((index) => {
    if (!debouncedManagingDoctorSearches.current[index]) {
      debouncedManagingDoctorSearches.current[index] = debounce((term) => {
        setSearchStates(prev => ({
          ...prev,
          managingDoctors: prev.managingDoctors.map((t, i) => i === index ? term : t)
        }));
      }, 100);
    }
    return debouncedManagingDoctorSearches.current[index];
  }, []);

  // Initialize form data
  useEffect(() => {
    if (condition && typeof condition === "object" && Array.isArray(condition.items)) {
      const patientId = condition.patient?.id ?? condition.patient ?? "";
      const doctorId = condition.doctor?.id ?? condition.doctor ?? "";

      setFormData({
        id: condition.id,
        patient: userRole === 'patient' && currentPatientId ? currentPatientId : patientId,
        doctor: doctorId,
        items: condition.items.map((item) => ({
          id: item.id,
          condition_name: item.condition_name || "",
          diagnosis_date: formatDateToISO(item.diagnosis_date),
          severity: item.severity || "moderate",
          status: item.status || "active",
          current_treatment: item.current_treatment || "",
          managing_doctor: item.managing_doctor || "",
          last_review_date: formatDateToISO(item.last_review_date),
          next_review_date: formatDateToISO(item.next_review_date),
          notes: item.notes || "",
        })),
      });

      // Initialize search states
      const patientName = getDisplayName(
        userRole === 'patient' && currentUser ? currentUser : condition.patient,
        users,
        condition.patient_name
      );
      const doctorName = getDisplayName(condition.doctor, doctors, condition.doctor_name);

      setSearchStates({
        patient: patientName,
        doctor: doctorName,
        managingDoctors: condition.items.map(item => item.managing_doctor || "")
      });
    }
  }, [condition?.id, userRole, currentPatientId]); // Only depend on stable values

  // Helper function to get display name
  const getDisplayName = (entity, list, fallbackName) => {
    if (entity && typeof entity === "object") {
      return `${entity.first_name || ""} ${entity.last_name || ""}`.trim();
    }
    if (entity && list.length > 0) {
      const found = list.find(item => item.id === entity);
      if (found) return `${found.first_name} ${found.last_name}`.trim();
    }
    return fallbackName || "";
  };

  // Generic validation function
  const validateField = useCallback((fieldName, value, itemIndex = null) => {
    // Extract the actual field name if this includes an index
    let actualFieldName = fieldName;
    if (itemIndex !== null) {
      // Remove the _index suffix to get the actual field name
      const parts = fieldName.split('_');
      const lastPart = parts[parts.length - 1];
      if (!isNaN(parseInt(lastPart))) {
        actualFieldName = parts.slice(0, -1).join('_');
      }
    }

    const config = getFieldConfig(itemIndex);
    const fieldConfig = config[actualFieldName];

    if (fieldConfig?.validate) {
      if (itemIndex !== null && formData.items[itemIndex]) {
        return fieldConfig.validate(value, formData.items[itemIndex], itemIndex);
      }
      return fieldConfig.validate(value);
    }
    return null;
  }, [formData.items]); // Add formData.items dependency but keep it stable

  // Validate entire form
  const validateForm = useCallback(() => {
    const newErrors = {};

    // Validate main fields
    if (!formData.patient) newErrors.patient = "Please select a patient";
    if (!formData.doctor) newErrors.doctor = "Please select a doctor";

    // Validate condition items
    formData.items.forEach((item, index) => {
      Object.keys(getFieldConfig()).forEach(fieldName => {
        const error = validateField(`${fieldName}_${index}`, item[fieldName], index);
        if (error) {
          newErrors[`${fieldName}_${index}`] = error;
        }
      });
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData.patient, formData.doctor, formData.items, validateField]);

  // Generic input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    const hasSuccess = touched[fieldName] && !errors[fieldName];

    if (hasError) {
      return 'form-input-professional form-input-error';
    } else if (hasSuccess) {
      return 'form-input-professional form-input-success';
    }
    return 'form-input-professional';
  };

  // Generic change handler
  const handleFieldChange = useCallback((fieldPath, value) => {
    // Check if this is an item field (ends with _index)
    const parts = fieldPath.split('_');
    const lastPart = parts[parts.length - 1];
    const isItemField = !isNaN(parseInt(lastPart));

    if (isItemField) {
      const itemIndex = parseInt(lastPart);
      const field = parts.slice(0, -1).join('_'); // Rejoin all parts except the last one

      setFormData(prev => ({
        ...prev,
        items: prev.items.map((item, i) =>
          i === itemIndex ? { ...item, [field]: value } : item
        )
      }));
    } else {
      setFormData(prev => ({ ...prev, [fieldPath]: value }));
    }

    // Clear error
    setErrors(prev => {
      if (prev[fieldPath]) {
        const newErrors = { ...prev };
        delete newErrors[fieldPath];
        return newErrors;
      }
      return prev;
    });
  }, []); // Remove errors dependency

  // Handle blur for validation
  const handleBlur = useCallback((fieldName) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
  }, []);

  // Dropdown handlers
  const handlePatientSelect = useCallback((patient) => {
    handleFieldChange('patient', patient.id);
    setSearchStates(prev => ({
      ...prev,
      patient: `${patient.first_name} ${patient.last_name}`
    }));
  }, [handleFieldChange]);

  const handleDoctorSelect = useCallback((doctor) => {
    handleFieldChange('doctor', doctor.id);
    setSearchStates(prev => ({
      ...prev,
      doctor: `${doctor.first_name} ${doctor.last_name}`
    }));
  }, [handleFieldChange]);

  const handleManagingDoctorSelect = useCallback((index, doctor) => {
    const doctorName = `${doctor.first_name} ${doctor.last_name}`;
    handleFieldChange(`managing_doctor_${index}`, doctorName);
    setSearchStates(prev => ({
      ...prev,
      managingDoctors: prev.managingDoctors.map((name, i) =>
        i === index ? doctorName : name
      )
    }));
  }, [handleFieldChange]);

  // Clear handlers
  const clearPatient = useCallback(() => {
    if (userRole === 'patient') return; // Patients cannot clear/change their own patient binding
    handleFieldChange('patient', '');
    setSearchStates(prev => ({ ...prev, patient: '' }));
  }, [handleFieldChange, userRole]);

  const clearDoctor = useCallback(() => {
    handleFieldChange('doctor', '');
    setSearchStates(prev => ({ ...prev, doctor: '' }));
  }, [handleFieldChange]);

  const clearManagingDoctor = useCallback((index) => {
    handleFieldChange(`managing_doctor_${index}`, '');
    setSearchStates(prev => ({
      ...prev,
      managingDoctors: prev.managingDoctors.map((name, i) =>
        i === index ? '' : name
      )
    }));
  }, [handleFieldChange]);

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    // Removed validation check - submit directly

    const loadingToastId = showLoading("Updating chronic conditions...");

    try {
      const submissionData = {
        id: formData.id,
        patient: formData.patient,
        doctor: formData.doctor,
        items: formData.items.map((item) => ({
          id: item.id,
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
      };

      await updateChronicCondition(submissionData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Chronic conditions updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
      showError(
        error?.data?.non_field_errors?.join(", ") ||
          error?.data?.message ||
          error?.data?.detail ||
          "Failed to update chronic conditions."
      );
    }
  };

  // Render form field
  const renderFormField = (fieldName, itemIndex, value) => {
    const config = getFieldConfig()[fieldName];
    const fieldId = itemIndex !== null ? `${fieldName}_${itemIndex}` : fieldName;
    const hasError = errors[fieldId] && touched[fieldId];

    if (config.type === 'searchable' && fieldName === 'managing_doctor') {
      return (
        <SearchableDropdown
          id={fieldId}
          value={value}
          searchValue={searchStates.managingDoctors[itemIndex] || ''}
          onSearchChange={getDebouncedManagingDoctorSearch(itemIndex)}
          onSelect={(doctor) => handleManagingDoctorSelect(itemIndex, doctor)}
          onClear={() => clearManagingDoctor(itemIndex)}
          placeholder={config.placeholder}
          options={doctors}
          isLoading={loadingDoctors}
          error={errors[fieldId]}
          touched={touched[fieldId]}
          icon={config.icon}
          label={config.label}
          required={config.required}
          getOptionLabel={(doctor) => `${doctor.first_name} ${doctor.last_name}`}
          getOptionValue={(doctor) => doctor.id}
        />
      );
    }

    if (config.type === 'select') {
      return (
        <div className="space-y-2">
          <label htmlFor={fieldId} className="block text-sm font-medium text-gray-700">
            {config.label} {config.required && <span className="text-red-500">*</span>}
          </label>
          <div className="relative">
            <select
              id={fieldId}
              value={value}
              onChange={(e) => handleFieldChange(fieldId, e.target.value)}
              onBlur={() => handleBlur(fieldId)}
              className={`${getInputClasses(fieldId)} pl-10`}
            >
              {config.options.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <config.icon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      );
    }

    if (config.type === 'textarea') {
      return (
        <div className="space-y-2">
          <label htmlFor={fieldId} className="block text-sm font-medium text-gray-700">
            {config.label} {config.required && <span className="text-red-500">*</span>}
          </label>
          <textarea
            id={fieldId}
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            onBlur={() => handleBlur(fieldId)}
            rows={config.rows || 3}
            placeholder={config.placeholder}
            className={getInputClasses(fieldId)}
          />
          {hasError && (
            <p className="flex items-center gap-2 text-sm text-red-600">
              <ExclamationTriangleIcon className="h-4 w-4" />
              {errors[fieldId]}
            </p>
          )}
        </div>
      );
    }

    // Default input field
    return (
      <div className="space-y-2">
        <label htmlFor={fieldId} className="block text-sm font-medium text-gray-700">
          {config.label} {config.required && <span className="text-red-500">*</span>}
        </label>
        <div className="relative">
          <input
            id={fieldId}
            type={config.type}
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value)}
            onBlur={() => handleBlur(fieldId)}
            placeholder={config.placeholder}
            className={`${getInputClasses(fieldId)} ${config.icon ? 'pl-10' : ''}`}
          />
          {config.icon && (
            <config.icon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
          )}
          {hasError && (
            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
          )}
        </div>
        {hasError && (
          <p className="flex items-center gap-2 text-sm text-red-600">
            <ExclamationTriangleIcon className="h-4 w-4" />
            {errors[fieldId]}
          </p>
        )}
      </div>
    );
  };

  // Cleanup debounced functions
  useEffect(() => {
    return () => {
      debouncedPatientSearch.cancel();
      debouncedDoctorSearch.cancel();
      debouncedManagingDoctorSearches.current.forEach(debouncedFn => {
        if (debouncedFn && typeof debouncedFn.cancel === 'function') {
          debouncedFn.cancel();
        }
      });
    };
  }, [debouncedPatientSearch, debouncedDoctorSearch]);

  if (!condition || !Array.isArray(condition.items)) {
    return null;
  }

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
                <PencilIcon className="h-5 w-5 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold">
                Update Chronic Conditions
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
            {/* Patient and Doctor Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient and Doctor Selection
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {userRole === 'patient' ? (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Patient <span className="text-red-500">*</span></label>
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-900">Selected Patient</span>
                          <p className="text-sm text-green-800 font-medium">{`${currentUser?.first_name || ''} ${currentUser?.last_name || ''}`.trim()}</p>
                          <p className="text-xs text-green-700">{currentUser?.email || "No email available"}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <SearchableDropdown
                    id="patient-search"
                    value={formData.patient}
                    searchValue={searchStates.patient}
                    onSearchChange={(term) => debouncedSearch.patient(term)}
                    onSelect={handlePatientSelect}
                    onClear={clearPatient}
                    placeholder="Search patient by name or email..."
                    options={(users?.results || users || []).filter(user => user.role === "patient")}
                    isLoading={loadingUsers}
                    error={errors.patient}
                    touched={touched.patient}
                    icon={UserIcon}
                    label="Patient"
                    required
                    getOptionLabel={(user) => `${user.first_name} ${user.last_name}`}
                    getOptionValue={(user) => user.id}
                  />
                )}

                <SearchableDropdown
                  id="doctor-search"
                  value={formData.doctor}
                  searchValue={searchStates.doctor}
                  onSearchChange={(term) => debouncedSearch.doctor(term)}
                  onSelect={handleDoctorSelect}
                  onClear={clearDoctor}
                  placeholder="Search doctor by name or email..."
                  options={doctors}
                  isLoading={loadingDoctors}
                  error={errors.doctor}
                  touched={touched.doctor}
                  icon={UserGroupIcon}
                  label="Doctor"
                  required
                  getOptionLabel={(doctor) => `${doctor.first_name} ${doctor.last_name}`}
                  getOptionValue={(doctor) => doctor.id}
                />
              </div>
            </div>

            {/* Section Header */}
            <h4 className="text-sm font-medium text-gray-900">Chronic Conditions</h4>

            {/* Conditions List */}
            {formData.items.map((conditionData, index) => (
              <div key={conditionData.id} className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <HeartIcon className="h-4 w-4" />
                    Condition {index + 1}: {conditionData.condition_name || 'Untitled'}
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
                    {renderFormField('condition_name', index, conditionData.condition_name)}
                    {renderFormField('diagnosis_date', index, conditionData.diagnosis_date)}
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {renderFormField('severity', index, conditionData.severity)}
                    {renderFormField('next_review_date', index, conditionData.next_review_date)}
                    {renderFormField('status', index, conditionData.status)}
                  </div>

                  {/* Treatment and Doctor */}
                  <div className="space-y-4">
                    {renderFormField('current_treatment', index, conditionData.current_treatment)}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {renderFormField('managing_doctor', index, conditionData.managing_doctor)}
                      {renderFormField('last_review_date', index, conditionData.last_review_date)}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-2">
                      <InformationCircleIcon className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-900">Additional Notes</span>
                    </div>
                    {renderFormField('notes', index, conditionData.notes)}
                  </div>
                </div>
              </div>
            ))}

            {/* Add Condition Button - Moved here after all conditions */}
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Chronic Condition Updates</h4>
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
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating || !formData.patient || !formData.doctor || formData.items.some((item) => !item.condition_name)}
              onClick={handleSubmit}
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
                  Update Chronic Conditions
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChronicConditionUpdate;