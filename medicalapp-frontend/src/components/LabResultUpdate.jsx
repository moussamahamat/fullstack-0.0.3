import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import debounce from "lodash/debounce";
import { usePatchLabResultMutation } from "../store/slices/labResultsApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  PlusCircleIcon,
  BeakerIcon,
  UserIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

// Constants
const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "requires_repeat", label: "Requires Repeat" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const TEST_CATEGORIES = [
  { value: "blood", label: "Blood Test" },
  { value: "urine", label: "Urine Test" },
  { value: "echo", label: "Echography" },
  { value: "xray", label: "X-Ray" },
  { value: "mri", label: "MRI" },
  { value: "ct", label: "CT Scan" },
  { value: "ultrasound", label: "Ultrasound" },
  { value: "biopsy", label: "Biopsy" },
  { value: "other", label: "Other" },
];

const MAX_NOTES_LENGTH = 1000;
const MAX_TECH_NOTES_LENGTH = 500;
const MAX_TEST_NAME_LENGTH = 30;
const MAX_RESULT_LENGTH = 100;
const MAX_REF_RANGE_LENGTH = 100;
const MAX_UNIT_LENGTH = 24;
const MAX_TEST_CODE_LENGTH = 32;

const LabResultUpdate = ({ labResult, closeModal }) => {
  // Refs
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const doctorDropdownRef = useRef(null);

  // Form state
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    test_code: "",
    labResultItems: [],
  });

  // Search states
  const [search, setSearch] = useState({
    patient: "",
    doctor: "",
  });

  const [showDropdown, setShowDropdown] = useState({
    patient: false,
    doctor: false,
  });

  // Validation states
  const [errors, setErrors] = useState({});

  // Helpers: sanitize error messages and parse backend errors
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch (_) {
      return "An unexpected error occurred";
    }
  }, []);

  const parseBackendErrors = useCallback((errorObj) => {
    const out = { general: null, fields: {} };
    const data = errorObj?.data;
    if (typeof data === "string") out.general = sanitizeErrorMessage(data);
    if (data?.detail) out.general = sanitizeErrorMessage(data.detail);
    if (data?.message && !out.general) out.general = sanitizeErrorMessage(data.message);
    const fieldErrors = data?.errors || data?.field_errors || null;
    if (fieldErrors && typeof fieldErrors === "object") {
      Object.entries(fieldErrors).forEach(([k, v]) => {
        const msg = Array.isArray(v) ? v[0] : v;
        out.fields[k] = sanitizeErrorMessage(msg);
      });
    }
    return out;
  }, [sanitizeErrorMessage]);

  // API queries
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const [updateLabResult, { isLoading: isUpdating }] = usePatchLabResultMutation();

  // Memoized filtered data
  const { patients, doctors } = useMemo(() => {
    // Handle paginated response - access results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return { patients: [], doctors: [] };
    
    return {
      patients: usersList.filter((u) => u.role === "patient"),
      doctors: usersList.filter((u) => u.role === "doctor"),
    };
  }, [users]);

  const filteredPatients = useMemo(() => {
    if (!search.patient) return [];
    const term = search.patient.toLowerCase();
    return patients
      .filter((patient) => {
        const fullName = `${patient.first_name} ${patient.last_name}`.toLowerCase();
        const email = patient.email?.toLowerCase() || "";
        return fullName.includes(term) || email.includes(term);
      })
      .slice(0, 20);
  }, [search.patient, patients]);

  const filteredDoctors = useMemo(() => {
    if (!search.doctor) return [];
    const term = search.doctor.toLowerCase();
    return doctors
      .filter((doctor) => {
        const fullName = `${doctor.first_name} ${doctor.last_name}`.toLowerCase();
        const email = doctor.email?.toLowerCase() || "";
        return fullName.includes(term) || email.includes(term);
      })
      .slice(0, 20);
  }, [search.doctor, doctors]);

  // Debounced search
  const debouncedSearch = useMemo(
    () => ({
      patient: debounce((value) => setSearch((prev) => ({ ...prev, patient: value })), 300),
      doctor: debounce((value) => setSearch((prev) => ({ ...prev, doctor: value })), 300),
    }),
    []
  );

  // Clean up debounce on unmount
  useEffect(() => {
    return () => {
      debouncedSearch.patient.cancel();
      debouncedSearch.doctor.cancel();
    };
  }, [debouncedSearch]);

  // Handle dropdown clicks outside
  useEffect(() => {
    const handleClickOutside = (event, field) => {
      const ref = field === "patient" ? patientDropdownRef : doctorDropdownRef;
      const searchRef = field === "patient" ? patientSearchRef : doctorSearchRef;

      if (
        ref.current &&
        !ref.current.contains(event.target) &&
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowDropdown((prev) => ({ ...prev, [field]: false }));
      }
    };

    const handlers = {};
    ["patient", "doctor"].forEach((field) => {
      if (showDropdown[field]) {
        handlers[field] = (e) => handleClickOutside(e, field);
        document.addEventListener("mousedown", handlers[field]);
      }
    });

    return () => {
      Object.values(handlers).forEach((handler) => {
        document.removeEventListener("mousedown", handler);
      });
    };
  }, [showDropdown]);

  // Use click outside for the main modal
  useClickOutside(modalRef, closeModal, [patientDropdownRef, doctorDropdownRef]);

  // Initialize form data
  useEffect(() => {
    // Handle paginated response - check for actual users array
    const usersList = users?.results || users || [];
    if (labResult && Array.isArray(usersList) && usersList.length > 0) {
      const selectedPatient = patients.find((p) => p.id.toString() === labResult.patient?.toString());
      const selectedDoctor = doctors.find((d) => d.id.toString() === labResult.doctor?.toString());

      const labResultItems = (labResult.lab_result_items || []).map((item) => ({
        id: item.id?.toString() || null,
        test_name: item.test_name || "",
        test_category: item.test_category || "",
        result: item.result || "",
        reference_range: item.reference_range || "",
        unit: item.unit || "",
        is_abnormal: !!item.is_abnormal,
        status: item.status || "pending",
        priority: item.priority || "normal",
        notes: item.notes || "",
        technician_notes: item.technician_notes || "",
      }));

      setFormData({
        patient: labResult.patient?.toString() || "",
        doctor: labResult.doctor?.toString() || "",
        test_code: labResult.test_code || "",
        labResultItems: labResultItems.length > 0 ? labResultItems : [{
          id: null,
          test_name: "",
          test_category: "",
          result: "",
          reference_range: "",
          unit: "",
          is_abnormal: false,
          status: "pending",
          priority: "normal",
          notes: "",
          technician_notes: "",
        }],
      });

      setSearch({
        patient: selectedPatient ? `${selectedPatient.first_name} ${selectedPatient.last_name}` : "",
        doctor: selectedDoctor ? `${selectedDoctor.first_name} ${selectedDoctor.last_name}` : "",
      });
    }
  }, [labResult, users, patients, doctors]);

  // Form validation
  const validateForm = useCallback(() => {
    const newErrors = {};
    if (!formData.patient) newErrors.patient = "Please select a patient";
    const trimmedCode = formData.test_code?.trim();
    if (!trimmedCode) newErrors.test_code = "Test code is required";
    else if (trimmedCode.length > MAX_TEST_CODE_LENGTH) newErrors.test_code = `Test code must not exceed ${MAX_TEST_CODE_LENGTH} characters`;

    formData.labResultItems.forEach((item, index) => {
      const itemErrors = {};
      if (!item.test_name.trim()) {
        itemErrors.test_name = "Test name is required";
      } else if (item.test_name.trim().length > MAX_TEST_NAME_LENGTH) {
        itemErrors.test_name = `Test name must not exceed ${MAX_TEST_NAME_LENGTH} characters`;
      }
      if (!item.status) itemErrors.status = "Status is required";
      if (item.result && item.result.length > MAX_RESULT_LENGTH) itemErrors.result = `Result must not exceed ${MAX_RESULT_LENGTH} characters`;
      if (item.reference_range && item.reference_range.length > MAX_REF_RANGE_LENGTH) itemErrors.reference_range = `Reference range must not exceed ${MAX_REF_RANGE_LENGTH} characters`;
      if (item.unit && item.unit.length > MAX_UNIT_LENGTH) itemErrors.unit = `Unit must not exceed ${MAX_UNIT_LENGTH} characters`;
      if (Object.keys(itemErrors).length > 0) {
        newErrors[`labResultItems.${index}`] = itemErrors;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Get input classes based on validation state
  const getInputClasses = (fieldName, index = null) => {
    const hasError = index !== null
      ? errors[`labResultItems.${index}`]?.[fieldName]
      : errors[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? "border-red-300 focus:ring-red-500 bg-red-50"
        : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
      }
    `;
  };

  // Generate test code
  const generateTestCode = () => {
    const code = `N${Math.floor(Math.random() * 100000000)}`;
    setFormData((prev) => ({ ...prev, test_code: code }));
  };

  // Event handlers
  const handleInputChange = (index, e) => {
    const { name, value, type, checked } = e.target;
    const formattedValue = type === "checkbox" ? checked : value;
    setFormData(prev => ({
      ...prev,
      labResultItems: prev.labResultItems.map((item, i) =>
        i === index ? { ...item, [name]: formattedValue } : item
      ),
    }));

    // Clear error if field is filled
    if (errors[`labResultItems.${index}`]?.[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        if (newErrors[`labResultItems.${index}`]) {
          delete newErrors[`labResultItems.${index}`][name];
          if (Object.keys(newErrors[`labResultItems.${index}`]).length === 0) {
            delete newErrors[`labResultItems.${index}`];
          }
        }
        return newErrors;
      });
    }
  };

  const handleTopLevelInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSearchChange = (field) => (e) => {
    const value = e.target.value;
    debouncedSearch[field](value);
    setShowDropdown(prev => ({ ...prev, [field]: value.length > 0 }));
    if (!value) {
      setFormData(prev => ({ ...prev, [field]: "" }));
      if (field === "patient") {
        setFormData(prev => ({ ...prev, doctor: "" }));
        setSearch(prev => ({ ...prev, doctor: "" }));
      }
    }
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSelect = (field, item) => {
    if (field === "patient") {
      setFormData(prev => ({
        ...prev,
        patient: item.id.toString(),
        doctor: "",
      }));
      setSearch(prev => ({
        ...prev,
        patient: `${item.first_name} ${item.last_name}`,
        doctor: "",
      }));
    } else if (field === "doctor") {
      setFormData(prev => ({ ...prev, [field]: item.id.toString() }));
      setSearch(prev => ({ ...prev, [field]: `${item.first_name} ${item.last_name}` }));
    }

    setShowDropdown(prev => ({ ...prev, [field]: false }));
  };

  const handleClearSelection = (field) => {
    if (field === "patient") {
      setFormData(prev => ({
        ...prev,
        patient: "",
        doctor: "",
      }));
      setSearch(prev => ({
        ...prev,
        patient: "",
        doctor: "",
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: "" }));
      setSearch(prev => ({ ...prev, [field]: "" }));
    }

    const ref = field === "patient" ? patientSearchRef : doctorSearchRef;
    ref.current?.focus();
  };

  const addLabResultItem = () => {
    setFormData(prev => ({
      ...prev,
      labResultItems: [
        ...prev.labResultItems,
        {
          id: null,
          test_name: "",
          test_category: "",
          result: "",
          reference_range: "",
          unit: "",
          is_abnormal: false,
          status: "pending",
          priority: "normal",
          notes: "",
          technician_notes: "",
        },
      ],
    }));
  };

  const removeLabResultItem = (index) => {
    setFormData(prev => ({
      ...prev,
      labResultItems: prev.labResultItems.filter((_, i) => i !== index),
    }));

    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`labResultItems.${index}`];
      return newErrors;
    });
  };

  // Radio button component for status and priority
  const RadioGroup = ({ name, value, options, onChange, index }) => (
    <div className="flex flex-wrap gap-3 mt-2">
      {options.map((option) => (
        <label key={option.value} className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name={`labResultItems[${index}].${name}`}  // Unique name for each item
            value={option.value}
            checked={value === option.value}
            onChange={(e) => handleInputChange(index, {
              target: {
                name: name,
                value: option.value,
                type: "radio"
              }
            })}
            className="h-4 w-4 border-gray-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm text-gray-700">{option.label}</span>
        </label>
      ))}
    </div>
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      showError("Please fill in all required fields");
      return;
    }

    const loadingToastId = showLoading("Updating lab result...");

    try {
      // Sanitize data before submission
      const sanitizeString = (str) => str?.trim().replace(/[<>"'`]/g, '') || null;
      
      const submitData = {
        patient: formData.patient,
        doctor: formData.doctor || null,
        test_code: sanitizeString(formData.test_code)?.slice(0, MAX_TEST_CODE_LENGTH) || null,
        lab_result_items: formData.labResultItems.map((item) => ({
          ...(item.id && { id: item.id }),
          ...(item.test_name && { test_name: item.test_name.trim() }),
          ...(item.test_category && { test_category: item.test_category }),
          ...(item.result && { result: item.result.trim().slice(0, MAX_RESULT_LENGTH) }),
          ...(item.reference_range && { reference_range: item.reference_range.trim().slice(0, MAX_REF_RANGE_LENGTH) }),
          ...(item.unit && { unit: item.unit.trim().slice(0, MAX_UNIT_LENGTH) }),
          is_abnormal: !!item.is_abnormal,
          status: item.status,
          priority: item.priority || "normal",
          ...(item.notes && { notes: item.notes.trim().slice(0, MAX_NOTES_LENGTH) }),
          ...(item.technician_notes && { technician_notes: item.technician_notes.trim().slice(0, MAX_TECH_NOTES_LENGTH) }),
        })),
      };

      await updateLabResult({
        id: labResult.id,
        data: submitData,
      }).unwrap();

      showSuccess("Lab result updated successfully!");
      closeModal();
    } catch (error) {
      console.error("Update error:", error);
      const parsed = parseBackendErrors(error);
      if (parsed?.fields && Object.keys(parsed.fields).length > 0) {
        // Map nested item field errors if backend returns like lab_result_items.0.test_name
        const fieldErrs = {};
        Object.entries(parsed.fields).forEach(([key, msg]) => {
          if (key.startsWith('lab_result_items')) {
            const match = key.match(/lab_result_items\.(\d+)\.(\w+)/);
            if (match) {
              const idx = Number(match[1]);
              const fname = match[2];
              const composite = `labResultItems.${idx}`;
              fieldErrs[composite] = fieldErrs[composite] || {};
              fieldErrs[composite][fname] = msg;
            }
          } else if (key === 'test_code' || key === 'patient' || key === 'doctor') {
            fieldErrs[key] = msg;
          }
        });
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      showError(parsed?.general || "Failed to update lab result.");
    } finally {
      toast.dismiss(loadingToastId);
    }
  };

  const selectedPatient = patients.find((p) => p.id.toString() === formData.patient.toString());
  const selectedDoctor = doctors.find((d) => d.id.toString() === formData.doctor.toString());

  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm})`, "gi");
    return text.split(regex).map((part, i) =>
      regex.test(part) ? (
        <span key={i} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const Dropdown = ({ field, items, isLoading, icon: Icon, searchTerm, onSelect, displayField }) => (
    <div
      ref={field === "patient" ? patientDropdownRef : doctorDropdownRef}
      className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
    >
      {searchTerm && (
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
          {items.length > 0
            ? `Found ${items.length} ${field.replace("_", " ")}${items.length !== 1 ? "s" : ""}`
            : "No results found"}
        </div>
      )}
      <div className="overflow-y-auto max-h-56">
        {isLoading ? (
          <div className="px-4 py-8 text-center">
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Loading {field.replace("_", " ")}s...</span>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <Icon className="h-10 w-10 text-gray-300" />
              <div>
                <span className="text-sm block">No {field.replace("_", " ")}s found</span>
                {searchTerm && (
                  <span className="text-xs text-gray-400">Try different search terms</span>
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
                      {displayField === "name" &&
                        highlightMatch(`${item.first_name} ${item.last_name}`, searchTerm)}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {displayField === "name" && highlightMatch(item.email, searchTerm)}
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
          Click to select a {field.replace("_", " ")}
        </div>
      )}
    </div>
  );

  const SelectedItem = ({ item, type, icon: Icon, onClear, displayText }) => (
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">
            <Icon className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <span className="text-sm font-medium text-green-900">Selected {type}</span>
            <p className="text-sm text-green-800 font-medium">{displayText}</p>
            {item.email && (
              <p className="text-xs text-green-700">{item.email}</p>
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

  if (!labResult || loadingUsers) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading lab result data...</p>
        </div>
      </div>
    );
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
        <div className="relative bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <BeakerIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Lab Result
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200 border border-gray-200 hover:border-gray-300"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Patient Selection */}
            <div className="bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient & Doctor Information
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Patient Search */}
                <div className="relative space-y-2">
                  <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                    Patient <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="patient-search"
                      type="text"
                      ref={patientSearchRef}
                      value={search.patient}
                      onChange={handleSearchChange("patient")}
                      placeholder="Search patient by name or email..."
                      className={`${getInputClasses("patient")} pl-10 pr-10`}
                      name="patient"
                      onFocus={() =>
                        setShowDropdown((prev) => ({
                          ...prev,
                          patient: search.patient.length > 0,
                        }))
                      }
                      autoComplete="off"
                      aria-invalid={!!errors.patient}
                      aria-describedby={errors.patient ? 'patient-error' : undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.patient && !search.patient && (
                        <button
                          type="button"
                          onClick={() => handleClearSelection("patient")}
                          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                          title="Clear selection"
                        >
                          <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                      {errors.patient && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                      )}
                      {showDropdown.patient && !loadingUsers && (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      )}
                      {!showDropdown.patient && !formData.patient && (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                  {errors.patient && (
                    <p id="patient-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.patient}
                    </p>
                  )}
                  {showDropdown.patient && search.patient && (
                    <Dropdown
                      field="patient"
                      items={filteredPatients}
                      isLoading={loadingUsers}
                      icon={UserIcon}
                      searchTerm={search.patient}
                      onSelect={(patient) => handleSelect("patient", patient)}
                      displayField="name"
                    />
                  )}
                </div>

                {/* Doctor Search */}
                <div className="relative space-y-2">
                  <label htmlFor="doctor-search" className="block text-sm font-medium text-gray-700">
                    Doctor
                  </label>
                  <div className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      ref={doctorSearchRef}
                      value={search.doctor}
                      onChange={handleSearchChange("doctor")}
                      placeholder="Search doctor by name or email..."
                      className={`${getInputClasses("doctor")} pl-10 pr-10`}
                      name="doctor"
                      onFocus={() =>
                        setShowDropdown((prev) => ({
                          ...prev,
                          doctor: search.doctor.length > 0,
                        }))
                      }
                      autoComplete="off"
                      aria-invalid={!!errors.doctor}
                      aria-describedby={errors.doctor ? 'doctor-error' : undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.doctor && !search.doctor && (
                        <button
                          type="button"
                          onClick={() => handleClearSelection("doctor")}
                          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                          title="Clear selection"
                        >
                          <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                      {showDropdown.doctor && !loadingUsers && (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      )}
                      {!showDropdown.doctor && !formData.doctor && (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                  {showDropdown.doctor && search.doctor && (
                    <Dropdown
                      field="doctor"
                      items={filteredDoctors}
                      isLoading={loadingUsers}
                      icon={UserGroupIcon}
                      searchTerm={search.doctor}
                      onSelect={(doctor) => handleSelect("doctor", doctor)}
                      displayField="name"
                    />
                  )}
                </div>

                {/* Test Code - Full width row */}
                <div className="space-y-2 md:col-span-2">
                  <label
                    htmlFor="test_code"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Test Code <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="test_code"
                      type="text"
                      name="test_code"
                      value={formData.test_code}
                      onChange={handleTopLevelInputChange}
                      placeholder="Enter or generate test code"
                      className={`${getInputClasses("test_code")} flex-1 min-w-0`}
                      maxLength={MAX_TEST_CODE_LENGTH}
                      pattern={`[A-Za-z0-9._-]{1,${MAX_TEST_CODE_LENGTH}}`}
                      title={`Use up to ${MAX_TEST_CODE_LENGTH} letters, numbers, dot, underscore or dash`}
                      autoComplete="off"
                      aria-invalid={!!errors.test_code}
                      aria-describedby={errors.test_code ? 'test_code-error' : undefined}
                    />
                    <button
                      type="button"
                      onClick={generateTestCode}
                      className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors shrink-0"
                    >
                      Generate
                    </button>
                  </div>
                  {errors.test_code && (
                    <p id="test_code-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.test_code}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Selected Patient */}
            {selectedPatient && !search.patient && (
              <SelectedItem
                item={selectedPatient}
                type="Patient"
                icon={UserIcon}
                onClear={() => handleClearSelection("patient")}
                displayText={`${selectedPatient.first_name} ${selectedPatient.last_name}`}
              />
            )}

            {/* Selected Doctor */}
            {selectedDoctor && !search.doctor && (
              <SelectedItem
                item={selectedDoctor}
                type="Doctor"
                icon={UserGroupIcon}
                onClear={() => handleClearSelection("doctor")}
                displayText={`Dr. ${selectedDoctor.first_name} ${selectedDoctor.last_name}`}
              />
            )}

            {/* Lab Result Items */}
            <div className="space-y-6">
              {formData.labResultItems.map((item, index) => (
                <div key={index} className="bg-gray-50 rounded-xl p-4 relative">
                  <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                    <BeakerIcon className="h-4 w-4" />
                    Test Information #{index + 1}
                  </h4>
                  {formData.labResultItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLabResultItem(index)}
                      className="absolute top-4 right-4 p-2 text-red-600 hover:bg-red-100 rounded-full"
                      title="Remove test"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Test Name */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`labResultItems[${index}].test_name`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Test Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id={`labResultItems[${index}].test_name`}
                          type="text"
                          name="test_name"
                          value={item.test_name}
                          onChange={(e) => handleInputChange(index, e)}
                          placeholder="Enter test name (e.g., Blood Test, X-Ray)"
                          className={`${getInputClasses("test_name", index)} pl-10`}
                          maxLength={MAX_TEST_NAME_LENGTH}
                          aria-invalid={!!errors[`labResultItems.${index}`]?.test_name}
                          aria-describedby={errors[`labResultItems.${index}`]?.test_name ? `labResultItems[${index}].test_name-error` : undefined}
                        />
                        <BeakerIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        {errors[`labResultItems.${index}`]?.test_name && (
                          <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                        )}
                      </div>
                      {errors[`labResultItems.${index}`]?.test_name && (
                        <p id={`labResultItems[${index}].test_name-error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`labResultItems.${index}`].test_name}
                        </p>
                      )}
                    </div>

                    {/* Test Category */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`labResultItems[${index}].test_category`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Test Category
                      </label>
                      <select
                        id={`labResultItems[${index}].test_category`}
                        name="test_category"
                        value={item.test_category}
                        onChange={(e) => handleInputChange(index, e)}
                        className={getInputClasses("test_category", index)}
                      >
                        <option value="">Select category</option>
                        {TEST_CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Priority - Changed to radio buttons */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Priority
                      </label>
                      <RadioGroup
                        name="priority"
                        value={item.priority}
                        options={PRIORITY_OPTIONS}
                        onChange={(e) => handleInputChange(index, e)}
                        index={index}
                      />
                    </div>
                  </div>

                  {/* Status - Changed to radio buttons */}
                  <div className="mt-4 space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <RadioGroup
                      name="status"
                      value={item.status}
                      options={STATUS_OPTIONS}
                      onChange={(e) => handleInputChange(index, e)}
                      index={index}
                    />
                    {errors[`labResultItems.${index}`]?.status && (
                      <p id={`labResultItems[${index}].status-error`} className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors[`labResultItems.${index}`].status}
                      </p>
                    )}
                  </div>

                  {/* Result Information */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    {/* Result */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`labResultItems[${index}].result`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Result
                      </label>
                      <input
                        id={`labResultItems[${index}].result`}
                        type="text"
                        name="result"
                        value={item.result}
                        onChange={(e) => handleInputChange(index, e)}
                        placeholder="Enter test result (e.g., 15.2, Positive, Normal)"
                        className={getInputClasses("result", index)}
                        maxLength={MAX_RESULT_LENGTH}
                        aria-invalid={!!errors[`labResultItems.${index}`]?.result}
                        aria-describedby={errors[`labResultItems.${index}`]?.result ? `labResultItems[${index}].result-error` : undefined}
                      />
                      {errors[`labResultItems.${index}`]?.result && (
                        <p id={`labResultItems[${index}].result-error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`labResultItems.${index}`].result}
                        </p>
                      )}
                    </div>

                    {/* Reference Range */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`labResultItems[${index}].reference_range`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Reference Range
                      </label>
                      <input
                        id={`labResultItems[${index}].reference_range`}
                        type="text"
                        name="reference_range"
                        value={item.reference_range}
                        onChange={(e) => handleInputChange(index, e)}
                        placeholder="e.g., 10-20 mg/dL"
                        className={getInputClasses("reference_range", index)}
                        maxLength={MAX_REF_RANGE_LENGTH}
                        aria-invalid={!!errors[`labResultItems.${index}`]?.reference_range}
                        aria-describedby={errors[`labResultItems.${index}`]?.reference_range ? `labResultItems[${index}].reference_range-error` : undefined}
                      />
                      {errors[`labResultItems.${index}`]?.reference_range && (
                        <p id={`labResultItems[${index}].reference_range-error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`labResultItems.${index}`].reference_range}
                        </p>
                      )}
                    </div>

                    {/* Unit */}
                    <div className="space-y-2">
                      <label
                        htmlFor={`labResultItems[${index}].unit`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        Unit
                      </label>
                      <input
                        id={`labResultItems[${index}].unit`}
                        type="text"
                        name="unit"
                        value={item.unit}
                        onChange={(e) => handleInputChange(index, e)}
                        placeholder="e.g., mg/dL, IU/L"
                        className={getInputClasses("unit", index)}
                        maxLength={MAX_UNIT_LENGTH}
                        aria-invalid={!!errors[`labResultItems.${index}`]?.unit}
                        aria-describedby={errors[`labResultItems.${index}`]?.unit ? `labResultItems[${index}].unit-error` : undefined}
                      />
                      {errors[`labResultItems.${index}`]?.unit && (
                        <p id={`labResultItems[${index}].unit-error`} className="flex items-center gap-2 text-sm text-red-600">
                          <ExclamationTriangleIcon className="h-4 w-4" />
                          {errors[`labResultItems.${index}`].unit}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Is Abnormal Checkbox */}
                  <div className="mt-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="is_abnormal"
                        checked={item.is_abnormal}
                        onChange={(e) => handleInputChange(index, e)}
                        className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        Mark as abnormal result
                      </span>
                    </label>
                  </div>

                  {/* Notes Section */}
                  <div className="mt-4">
                    <h5 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                      <DocumentTextIcon className="h-4 w-4" />
                      Notes
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label
                          htmlFor={`labResultItems[${index}].notes`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Clinical Notes
                        </label>
                        <textarea
                          id={`labResultItems[${index}].notes`}
                          name="notes"
                          value={item.notes}
                          onChange={(e) => handleInputChange(index, e)}
                          rows={4}
                          placeholder="Enter clinical notes and observations..."
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                          maxLength={MAX_NOTES_LENGTH}
                        />
                        <p className="text-xs text-gray-500">
                          {item.notes.length}/{MAX_NOTES_LENGTH} characters
                        </p>
                      </div>
                      <div className="space-y-2">
                        <label
                          htmlFor={`labResultItems[${index}].technician_notes`}
                          className="block text-sm font-medium text-gray-700"
                        >
                          Technician Notes
                        </label>
                        <textarea
                          id={`labResultItems[${index}].technician_notes`}
                          name="technician_notes"
                          value={item.technician_notes}
                          onChange={(e) => handleInputChange(index, e)}
                          rows={4}
                          placeholder="Enter technician notes and technical details..."
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                          maxLength={MAX_TECH_NOTES_LENGTH}
                        />
                        <p className="text-xs text-gray-500">
                          {item.technician_notes.length}/{MAX_TECH_NOTES_LENGTH} characters
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addLabResultItem}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors"
              >
                <PlusCircleIcon className="h-5 w-5" />
                Add Another Test
              </button>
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
              onClick={handleSubmit}
              disabled={
                isUpdating ||
                !formData.patient ||
                !formData.test_code ||
                formData.labResultItems.some((item) => !item.test_name.trim() || !item.status)
              }
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating Lab Result...
                </>
              ) : (
                <>
                  <PencilSquareIcon className="h-4 w-4" />
                  Update Lab Result
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabResultUpdate;