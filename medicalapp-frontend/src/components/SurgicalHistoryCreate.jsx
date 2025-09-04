import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { debounce } from "lodash";
import { useCreateSurgeryMutation } from "../store/slices/surgeriesApi";
import { useGetPatientsQuery } from "../store/slices/patientApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { sanitizeToNull } from "../utils/sanitize";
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
} from "@heroicons/react/24/outline";

// Validation functions
const surgicalHistoryValidators = {
  validateSurgicalHistoryData: (formData) => {
    const errors = {};
    let isValid = true;

    if (!formData.patient) {
      errors.patient = "Patient is required";
      isValid = false;
    }

    if (!formData.doctor) {
      errors.doctor = "Doctor is required";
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

      // Optional fields with reasonable limits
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

    if (formData.items.length === 0) {
      errors.items = "At least one surgical procedure is required";
      isValid = false;
    }

    return { errors, isValid };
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
      case "procedure_date":
        if (!value) {
          return {
            isValid: false,
            error: "Procedure date is required",
          };
        }
        const procedureDate = new Date(value);
        if (isNaN(procedureDate.getTime())) {
          return {
            isValid: false,
            error: "Invalid date format",
          };
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (procedureDate > today) {
          return {
            isValid: false,
            error: "Procedure date cannot be in the future",
          };
        }
        return { isValid: true, error: "" };
      case "hospital":
      case "surgeon":
        if (value?.length > 255) {
          return {
            isValid: false,
            error: `${fieldName} cannot exceed 255 characters`,
          };
        }
        return { isValid: true, error: "" };
      case "indication":
      case "complications":
      case "outcome":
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

  transformSurgicalHistoryForSubmission: (formData) => ({
    patient: formData.patient,
    doctor: formData.doctor,
    items: formData.items.map((item) => ({
      procedure_date: item.procedure_date,
      hospital: sanitizeToNull(item.hospital, { max: 255 }),
      surgeon: sanitizeToNull(item.surgeon, { max: 255 }),
      indication: sanitizeToNull(item.indication, { max: 1000, allowNewlines: true }),
      complications: sanitizeToNull(item.complications, { max: 1000, allowNewlines: true }),
      outcome: sanitizeToNull(item.outcome, { max: 1000, allowNewlines: true }),
      notes: sanitizeToNull(item.notes, { max: 1000, allowNewlines: true }),
    })),
  }),
};

// Error handling
const surgicalHistoryErrorHandlers = {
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
    return error.message || "An unexpected error occurred while creating surgical history.";
  },
};

// Custom hooks
const useFormValidation = (formData) => {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateForm = useCallback(() => {
    const validation = surgicalHistoryValidators.validateSurgicalHistoryData(formData);
    setErrors(validation.errors);
    return validation.isValid;
  }, [formData]);

  const validateField = useCallback(
    (fieldName, value, isItemField = false, itemIndex = null) => {
      const fieldValidation = surgicalHistoryValidators.validateField(fieldName, value, isItemField, itemIndex);
      setErrors((prev) => {
        if (isItemField && itemIndex !== null) {
          const itemErrors = prev[`item_${itemIndex}`] || {};
          return {
            ...prev,
            [`item_${itemIndex}`]: {
              ...itemErrors,
              [fieldName]: fieldValidation.error || undefined,
            },
          };
        }
        return {
          ...prev,
          [fieldName]: fieldValidation.error || undefined,
        };
      });
      return fieldValidation.isValid;
    },
    []
  );

  const markFieldTouched = useCallback((fieldName, isItemField = false, itemIndex = null) => {
    setTouched((prev) => {
      if (isItemField && itemIndex !== null) {
        return {
          ...prev,
          [`item_${itemIndex}`]: {
            ...(prev[`item_${itemIndex}`] || {}),
            [fieldName]: true,
          },
        };
      }
      return { ...prev, [fieldName]: true };
    });
  }, []);

  const clearFieldError = useCallback((fieldName, isItemField = false, itemIndex = null) => {
    setErrors((prev) => {
      if (isItemField && itemIndex !== null) {
        const itemErrors = { ...(prev[`item_${itemIndex}`] || {}) };
        delete itemErrors[fieldName];
        const newErrors = { ...prev };
        if (Object.keys(itemErrors).length === 0) {
          delete newErrors[`item_${itemIndex}`];
        } else {
          newErrors[`item_${itemIndex}`] = itemErrors;
        }
        return newErrors;
      }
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
            procedure_date: "",
            hospital: "",
            surgeon: "",
            indication: "",
            complications: "",
            outcome: "",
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
          procedure_date: "",
          hospital: "",
          surgeon: "",
          indication: "",
          complications: "",
          outcome: "",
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
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[`item_${index}`];
      return newErrors;
    });
    setTouched((prev) => {
      const newTouched = { ...prev };
      delete newTouched[`item_${index}`];
      return newTouched;
    });
  }, []);

  return { formData, updateFormData, updateItemData, addItem, removeItem, setFormData };
};

// Reusable DropdownSearch Component
const DropdownSearch = ({
  label,
  name,
  searchTerm,
  setSearchTerm,
  data,
  isLoading,
  error,
  onSelect,
  selectedItem,
  formDataValue,
  errors,
  touched,
  getInputClasses,
  clearFieldError,
  markFieldTouched,
  validateField,
  containerRef,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);
  const dropdownRef = useRef(null);

  useClickOutside(dropdownRef, () => setShowDropdown(false), [containerRef]);

  const debouncedSearch = useCallback(
    debounce((term) => {
      setSearchTerm(term);
      setShowDropdown(term.trim().length > 0);
    }, 300),
    []
  );

  const handleSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      debouncedSearch(value);
      if (!value.trim()) {
        onSelect({ id: "" });
        setShowDropdown(false);
      }
      clearFieldError(name);
    },
    [debouncedSearch, onSelect, clearFieldError, name]
  );

  const handleBlur = useCallback(
    (e) => {
      markFieldTouched(name);
      validateField(name, formDataValue);
    },
    [markFieldTouched, validateField, name, formDataValue]
  );

  const highlightMatch = (text = "", term) => {
    if (!term || !text) return text;
    const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    return text.split(regex).map((part, index) =>
      regex.test(part) ? (
        <span key={index} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const filteredData = useMemo(() => {
    if (!searchTerm || !data.length) return [];
    const term = searchTerm.toLowerCase();
    return data
      .filter((item) => {
        const fullName = `${item.first_name || ""} ${item.last_name || ""}`.toLowerCase();
        const email = (item.email || "").toLowerCase();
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
  }, [searchTerm, data]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-500">*</span>
      </label>
      <div ref={containerRef} className="relative">
        <input
          type="text"
          ref={searchRef}
          value={searchTerm}
          onChange={handleSearchChange}
          onBlur={handleBlur}
          onFocus={() => searchTerm.trim() && setShowDropdown(true)}
          placeholder={`Search ${name} by name or email...`}
          className={`${getInputClasses(name)} pl-10 pr-10`}
          name={name}
          autoComplete="off"
        />
        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          {touched[name] && !errors[name] && formDataValue && (
            <CheckCircleIcon className="h-5 w-5 text-green-500" />
          )}
          {errors[name] && touched[name] && (
            <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
          )}
          {showDropdown ? (
            <ChevronUpIcon className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDownIcon className="h-4 w-4 text-gray-400" />
          )}
        </div>

        {showDropdown && searchTerm.trim() && (
          <div
            ref={dropdownRef}
            className="absolute z-30 mt-1 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
            style={{ width: containerRef.current?.offsetWidth || "auto" }}
          >
            <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
              {filteredData.length > 0 ? (
                <span>Found {filteredData.length} {name}{filteredData.length !== 1 ? "s" : ""}</span>
              ) : (
                <span>No {name}s found</span>
              )}
            </div>
            <div className="overflow-y-auto max-h-56">
              {isLoading ? (
                <div className="px-4 py-8 text-center">
                  <div className="flex flex-col items-center gap-3 text-gray-500">
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm">Loading {name}s...</span>
                  </div>
                </div>
              ) : error ? (
                <div className="px-4 py-8 text-center">
                  <div className="flex flex-col items-center gap-3 text-red-500">
                    <ExclamationTriangleIcon className="h-10 w-10" />
                    <div>
                      <span className="text-sm block">Failed to load {name}s</span>
                      <span className="text-xs">Please try again later</span>
                    </div>
                  </div>
                </div>
              ) : filteredData.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <div className="flex flex-col items-center gap-3 text-gray-500">
                    <UserIcon className="h-10 w-10 text-gray-300" />
                    <div>
                      <span className="text-sm block">No {name}s found</span>
                      <span className="text-xs text-gray-400">
                        Try searching with different keywords
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-1">
                  {filteredData.map((item) => (
                    <div
                      key={item.id}
                      className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                      onClick={() => {
                        onSelect(item);
                        setShowDropdown(false);
                      }}
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 rounded-lg">
                          <UserIcon className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 text-sm truncate">
                            {highlightMatch(
                              `${item.first_name || ""} ${item.last_name || ""}`.trim(),
                              searchTerm
                            )}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {highlightMatch(item.email || "", searchTerm)}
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
      {errors[name] && touched[name] && (
        <p className="flex items-center gap-2 text-sm text-red-600">
          <ExclamationTriangleIcon className="h-4 w-4" />
          {errors[name]}
        </p>
      )}

      {selectedItem && !showDropdown && formDataValue && (
        <div className="bg-gradient-to-r from-green-50 to-cyan-50 border border-green-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <UserIcon className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <span className="text-sm font-medium text-green-900">Selected {label}</span>
                <p className="text-sm text-green-800 font-medium">
                  {selectedItem.first_name || ""} {selectedItem.last_name || ""}
                </p>
                <p className="text-xs text-green-700">
                  {selectedItem.email || "No email provided"}
                  {selectedItem.age && name === "patient" ? ` • Age: ${selectedItem.age}` : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelect({ id: "" });
                setSearchTerm("");
                setShowDropdown(false);
              }}
              className="p-1 hover:bg-green-200 rounded-full transition-colors"
              title={`Change ${name}`}
            >
              <XMarkIcon className="h-4 w-4 text-green-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Procedure Item Component
const ProcedureItem = ({
  index,
  item,
  errors,
  touched,
  getInputClasses,
  handleInputChange,
  handleInputBlur,
  removeItem,
  totalItems,
}) => {
  const fields = [
    {
      name: "procedure_date",
      label: "Procedure Date",
      type: "date",
      required: true,
      icon: CalendarIcon,
      placeholder: "",
      max: new Date().toISOString().split("T")[0],
    },
    {
      name: "hospital",
      label: "Hospital/Facility",
      type: "text",
      icon: ClipboardDocumentListIcon,
      placeholder: "e.g., General Hospital",
    },
    {
      name: "surgeon",
      label: "Surgeon Name",
      type: "text",
      icon: UserIcon,
      placeholder: "e.g., Dr. Jane Doe",
    },
    {
      name: "indication",
      label: "Indication for Surgery",
      type: "textarea",
      placeholder: "e.g., Appendicitis, Joint replacement due to arthritis",
      maxLength: 1000,
      description: "Optional details about the reason for the surgery",
    },
    {
      name: "complications",
      label: "Complications",
      type: "textarea",
      placeholder: "e.g., Post-operative infection, Bleeding",
      maxLength: 1000,
      description: "Optional details about any complications",
    },
    {
      name: "outcome",
      label: "Outcome",
      type: "textarea",
      placeholder: "e.g., Full recovery, Partial mobility restored",
      maxLength: 1000,
      description: "Optional details about the surgery outcome",
    },
    {
      name: "notes",
      label: "Additional Notes",
      type: "textarea",
      placeholder: "Additional notes about the surgical procedure...",
      maxLength: 1000,
      description: "Optional notes for additional context",
    },
  ];

  return (
    <div className="border border-gray-200 rounded-xl p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h5 className="text-sm font-medium text-gray-700">
          Procedure {index + 1}
        </h5>
        {totalItems > 1 && (
          <button
            type="button"
            onClick={() => removeItem(index)}
            className="p-1 hover:bg-red-100 rounded-full transition-colors"
            title="Remove procedure"
          >
            <TrashIcon className="h-4 w-4 text-red-600" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div
            key={field.name}
            className={`space-y-2 ${(field.type === "textarea" || field.name === "surgeon") ? "md:col-span-2" : ""}`}
          >
            <label className="block text-sm font-medium text-gray-700">
              {field.label} {field.required && <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
              {field.type === "textarea" ? (
                <textarea
                  id={`item_${index}_${field.name}`}
                  name={field.name}
                  value={item[field.name] || ""}
                  onChange={(e) => handleInputChange(e, index)}
                  onBlur={(e) => handleInputBlur(e, index)}
                  rows={3}
                  placeholder={field.placeholder}
                  className={`${getInputClasses(field.name, true, index)} resize-none`}
                  maxLength={field.maxLength}
                />
              ) : (
                <input
                  id={`item_${index}_${field.name}`}
                  name={field.name}
                  type={field.type}
                  value={item[field.name] || ""}
                  onChange={(e) => handleInputChange(e, index)}
                  onBlur={(e) => handleInputBlur(e, index)}
                  placeholder={field.placeholder}
                  className={`${getInputClasses(field.name, true, index)} pl-10`}
                  max={field.max}
                />
              )}
              {field.icon && (
                <field.icon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
              )}
              {touched[`item_${index}`]?.[field.name] &&
                !errors[`item_${index}`]?.[field.name] &&
                item[field.name] && (
                  <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                )}
              {errors[`item_${index}`]?.[field.name] &&
                touched[`item_${index}`]?.[field.name] && (
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                )}
            </div>
            {field.description && (
              <div className="flex justify-between items-center">
                <p className="text-xs text-gray-500">{field.description}</p>
                {field.maxLength && (
                  <p className="text-xs text-gray-500">
                    {(item[field.name] || "").length}/{field.maxLength} characters
                  </p>
                )}
              </div>
            )}
            {errors[`item_${index}`]?.[field.name] &&
              touched[`item_${index}`]?.[field.name] && (
                <p className="flex items-center gap-2 text-sm text-red-600">
                  <ExclamationTriangleIcon className="h-4 w-4" />
                  {errors[`item_${index}`][field.name]}
                </p>
              )}
          </div>
        ))}
      </div>
    </div>
  );
};

const SurgicalHistoryCreate = ({ closeModal, initialData = null }) => {
  const modalRef = useRef(null);
  const patientContainerRef = useRef(null);
  const doctorContainerRef = useRef(null);
  const validationTimers = useRef({});

  const { formData, updateFormData, updateItemData, addItem, removeItem, setFormData } = useFormData(initialData);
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

  const [patientSearchTerm, setPatientSearchTerm] = useState(initialData?.patient_name || "");
  const [doctorSearchTerm, setDoctorSearchTerm] = useState(initialData?.doctor_name || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useClickOutside(modalRef, closeModal);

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

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient?.id === formData.patient),
    [patients, formData.patient]
  );

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor?.id === formData.doctor),
    [doctors, formData.doctor]
  );


  const getInputClasses = useCallback(
    (fieldName, isItemField = false, itemIndex = null) => {
      const hasError =
        isItemField && itemIndex !== null
          ? errors[`item_${itemIndex}`]?.[fieldName] && touched[`item_${itemIndex}`]?.[fieldName]
          : errors[fieldName] && touched[fieldName];
      const hasSuccess =
        isItemField && itemIndex !== null
          ? touched[`item_${itemIndex}`]?.[fieldName] &&
            !errors[`item_${itemIndex}`]?.[fieldName] &&
            formData.items[itemIndex]?.[fieldName]
          : touched[fieldName] && !errors[fieldName] && formData[fieldName];
      return `
        w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
        focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
        ${
          hasError
            ? "border-red-300 focus:ring-red-500 bg-red-50"
            : hasSuccess
            ? "border-green-300 focus:ring-green-500 bg-green-50"
            : "border-gray-300 focus:ring-emerald-500 bg-white"
        }
      `;
    },
    [errors, touched, formData]
  );

  const handleInputChange = useCallback(
    (e, index = null) => {
      const { name, value } = e.target;
      if (index !== null) {
        if (validationTimers.current[`item_${index}_${name}`]) {
          clearTimeout(validationTimers.current[`item_${index}_${name}`]);
        }
        updateItemData(index, { [name]: value });
        clearFieldError(name, true, index);
        if (touched[`item_${index}`]?.[name]) {
          validationTimers.current[`item_${index}_${name}`] = setTimeout(() => {
            validateField(name, value, true, index);
          }, 800);
        }
      } else {
        if (validationTimers.current[name]) clearTimeout(validationTimers.current[name]);
        updateFormData({ [name]: value });
        clearFieldError(name);
        if (touched[name]) {
          validationTimers.current[name] = setTimeout(() => {
            validateField(name, value);
          }, 800);
        }
      }
    },
    [updateFormData, updateItemData, clearFieldError, validateField, touched]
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
        if (validationTimers.current[name]) clearTimeout(validationTimers.current[name]);
        markFieldTouched(name);
        validateField(name, value);
      }
    },
    [markFieldTouched, validateField]
  );

  const [createSurgicalHistory, { isLoading: isCreating }] = useCreateSurgeryMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Removed validation check - submit directly

    const transformedData = surgicalHistoryValidators.transformSurgicalHistoryForSubmission(formData);
    const loadingToastId = showLoading("Creating surgical history...");

    try {
      await createSurgicalHistory(transformedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Surgical history created successfully!");
      setFormData({
        patient: "",
        doctor: "",
        items: [
          {
            procedure_date: "",
            hospital: "",
            surgeon: "",
            indication: "",
            complications: "",
            outcome: "",
            notes: "",
          },
        ],
      });
      setPatientSearchTerm("");
      setDoctorSearchTerm("");
      setTouched({});
      setErrors({});
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      const errorMessage = surgicalHistoryErrorHandlers.handleApiError(error);
      showError(errorMessage);
      if (error?.data && typeof error.data === "object") {
        const newErrors = {};
        Object.entries(error.data).forEach(([field, value]) => {
          if (field === "items") {
            value.forEach((itemErrors, index) => {
              newErrors[`item_${index}`] = Object.fromEntries(
                Object.entries(itemErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
              );
            });
          } else {
            newErrors[field] = Array.isArray(value) ? value[0] : value;
          }
        });
        setErrors((prev) => ({ ...prev, ...newErrors }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (patientsError) {
      showError("Failed to load patients. Please try again.");
    }
    if (doctorsError) {
      showError("Failed to load doctors. Please try again.");
    }
    return () => {
      Object.values(validationTimers.current).forEach((timer) => clearTimeout(timer));
    };
  }, [patientsError, doctorsError]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-8 pb-4" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-300 border border-gray-100"
      >
        <div className="relative bg-white text-gray-900 px-6 py-4 flex-shrink-0 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                <ClipboardDocumentListIcon className="h-5 w-5 text-emerald-700" />
              </div>
              <div>
                <h3 id="modal-title" className="text-lg font-semibold">
                  {initialData ? "Edit Surgical History" : "Create Surgical History"}
                </h3>
                {/* Completion UI removed as requested */}
              </div>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200 border border-gray-200"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            {Object.keys(errors).length > 0 && isSubmitting && (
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
                              Procedure {parseInt(key.replace("item_", "")) + 1} - {field}: {error}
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
                <DropdownSearch
                  label="Patient"
                  name="patient"
                  searchTerm={patientSearchTerm}
                  setSearchTerm={setPatientSearchTerm}
                  data={patients}
                  isLoading={loadingPatients}
                  error={patientsError}
                  onSelect={(patient) => {
                    updateFormData({ patient: patient.id });
                    setPatientSearchTerm(
                      patient.id ? `${patient.first_name || ""} ${patient.last_name || ""}`.trim() : ""
                    );
                    clearFieldError("patient");
                    markFieldTouched("patient");
                  }}
                  selectedItem={selectedPatient}
                  formDataValue={formData.patient}
                  errors={errors}
                  touched={touched}
                  getInputClasses={getInputClasses}
                  clearFieldError={clearFieldError}
                  markFieldTouched={markFieldTouched}
                  validateField={validateField}
                  containerRef={patientContainerRef}
                />

                <DropdownSearch
                  label="Doctor"
                  name="doctor"
                  searchTerm={doctorSearchTerm}
                  setSearchTerm={setDoctorSearchTerm}
                  data={doctors}
                  isLoading={loadingDoctors}
                  error={doctorsError}
                  onSelect={(doctor) => {
                    updateFormData({ doctor: doctor.id });
                    setDoctorSearchTerm(
                      doctor.id ? `${doctor.first_name || ""} ${doctor.last_name || ""}`.trim() : ""
                    );
                    clearFieldError("doctor");
                    markFieldTouched("doctor");
                  }}
                  selectedItem={selectedDoctor}
                  formDataValue={formData.doctor}
                  errors={errors}
                  touched={touched}
                  getInputClasses={getInputClasses}
                  clearFieldError={clearFieldError}
                  markFieldTouched={markFieldTouched}
                  validateField={validateField}
                  containerRef={doctorContainerRef}
                />
              </div>

              {/* Selected Confirmations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {selectedPatient && formData.patient && (
                  <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-green-900">
                            {`${selectedPatient.first_name || ""} ${selectedPatient.last_name || ""}`.trim()}
                          </p>
                          <p className="text-xs text-green-700">
                            {selectedPatient.email || selectedPatient.username || "Selected patient"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateFormData({ patient: "" });
                          setPatientSearchTerm("");
                        }}
                        className="text-sm text-green-700 hover:text-green-800 hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                )}
                {selectedDoctor && formData.doctor && (
                  <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-green-900">
                            {`${selectedDoctor.first_name || ""} ${selectedDoctor.last_name || ""}`.trim()}
                          </p>
                          <p className="text-xs text-green-700">
                            {selectedDoctor.email || selectedDoctor.username || "Selected doctor"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateFormData({ doctor: "" });
                          setDoctorSearchTerm("");
                        }}
                        className="text-sm text-green-700 hover:text-green-800 hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-medium text-gray-700">
                  Surgical Procedures <span className="text-red-500">*</span>
                </h4>
              </div>

              {formData.items.map((item, index) => (
                <ProcedureItem
                  key={index}
                  index={index}
                  item={item}
                  errors={errors}
                  touched={touched}
                  getInputClasses={getInputClasses}
                  handleInputChange={handleInputChange}
                  handleInputBlur={handleInputBlur}
                  removeItem={removeItem}
                  totalItems={formData.items.length}
                />
              ))}
              <button
                type="button"
                onClick={addItem}
                className="w-full px-5 py-2.5 text-sm bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg transition-all duration-200 font-medium flex items-center justify-center gap-2"
              >
                <PlusCircleIcon className="h-4 w-4" />
                Add Another Procedure
              </button>

              {errors.items && (
                <p className="flex items-center gap-2 text-sm text-red-600">
                  <ExclamationTriangleIcon className="h-4 w-4" />
                  {errors.items}
                </p>
              )}
            </div>

            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                  <ClipboardDocumentListIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xs font-medium text-emerald-900 mb-1">
                    Surgical History Guidelines
                  </h4>
                  <ul className="text-xs text-emerald-800 space-y-1">
                    <li>• Select a patient and doctor for the surgical history</li>
                    <li>• Ensure the procedure date is accurate for each procedure</li>
                    <li>• Provide hospital and surgeon details if known</li>
                    <li>• Include indications, complications, and outcomes for completeness</li>
                    <li>• Use notes for additional relevant information</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Required fields:</span> Patient, Doctor, Procedure Date(s)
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
                  !formData.doctor ||
                  formData.items.length === 0 ||
                  formData.items.some((item) => !item.procedure_date)
                }
                className="w-full sm:w-auto px-5 py-2.5 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isCreating || isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {isSubmitting ? "Submitting..." : "Creating..."}
                  </>
                ) : (
                  <>
                    <PlusCircleIcon className="h-4 w-4" />
                    {initialData ? "Update Surgical History" : "Save Surgical History"}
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

export default SurgicalHistoryCreate;
