import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { useUpdateVitalSignMutation } from "../store/slices/vitalSignsApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import debounce from "lodash/debounce";
import {
  XMarkIcon,
  HeartIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  CalendarIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardDocumentCheckIcon,
  InformationCircleIcon,
  PencilIcon,
  BeakerIcon,
  ScaleIcon,
} from "@heroicons/react/24/outline";
import { sanitizeString, sanitizeToNull, sanitizeErrorMessage, extractAndSanitizeApiErrors } from "../utils/sanitize";

const VitalSignUpdate = ({ vitalSign, closeModal }) => {
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const recordedBySearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const recordedByDropdownRef = useRef(null);

  // Only use useClickOutside for the main modal, not for dropdowns
  useClickOutside(modalRef, closeModal, [patientDropdownRef, recordedByDropdownRef]);

  // Form state
  const [formData, setFormData] = useState({
    patient: "",
    recorded_by: "",
    measurement_date: "",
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

  // Search states
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [recordedBySearchTerm, setRecordedBySearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showRecordedByDropdown, setShowRecordedByDropdown] = useState(false);

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // API queries
  const { data: usersResponse = [], isLoading: loadingUsers } = useGetUsersQuery();
  // Handle paginated response - extract results array
  const users = usersResponse?.results || usersResponse || [];
  const [updateVitalSign, { isLoading: isUpdating }] = useUpdateVitalSignMutation();

  // Initialize form data when vitalSign is available
  useEffect(() => {
    if (vitalSign && typeof vitalSign === 'object') {
      const patientId = vitalSign.patient?.id ?? vitalSign.patient ?? "";
      const recordedById = vitalSign.recorded_by?.id ?? vitalSign.recorded_by ?? "";
      let measurementDate = "";
      if (vitalSign.measurement_date) {
        try {
          const date = new Date(vitalSign.measurement_date);
          measurementDate = date.toISOString().slice(0, 16);
        } catch (e) {
          console.error("Error parsing measurement_date:", e);
        }
      }
      setFormData({
        patient: patientId,
        recorded_by: recordedById,
        measurement_date: measurementDate,
        temperature: vitalSign.temperature || "",
        blood_pressure_systolic: vitalSign.blood_pressure_systolic || "",
        blood_pressure_diastolic: vitalSign.blood_pressure_diastolic || "",
        heart_rate: vitalSign.heart_rate || "",
        weight: vitalSign.weight || "",
        height: vitalSign.height || "",
        respiratory_rate: vitalSign.respiratory_rate || "",
        oxygen_saturation: vitalSign.oxygen_saturation || "",
        notes: vitalSign.notes || "",
        is_abnormal: vitalSign.is_abnormal || false,
      });

      let patientName = vitalSign.patient_name || "";
      if (vitalSign.patient && typeof vitalSign.patient === 'object') {
        patientName = `${vitalSign.patient.first_name || ''} ${vitalSign.patient.last_name || ''}`.trim();
      } else if (Array.isArray(users) && users.length > 0 && patientId) {
        const patient = users.find((u) => u.id === patientId);
        if (patient) {
          patientName = `${patient.first_name} ${patient.last_name}`.trim();
        }
      }
      setPatientSearchTerm(patientName || "Unknown Patient");

      let recordedByName = "";
      if (vitalSign.recorded_by && typeof vitalSign.recorded_by === 'object') {
        recordedByName = `${vitalSign.recorded_by.first_name || ''} ${vitalSign.recorded_by.last_name || ''}`.trim();
      } else if (Array.isArray(users) && users.length > 0 && recordedById) {
        const recordedBy = users.find((u) => u.id === recordedById);
        if (recordedBy) {
          recordedByName = `${recordedBy.first_name} ${recordedBy.last_name}`.trim();
        }
      }
      setRecordedBySearchTerm(recordedByName || "");
    }
  }, [vitalSign]); // Remove users from dependencies to prevent infinite loop

  // Handle dropdown clicks separately from modal clicks
  useEffect(() => {
    const handlePatientDropdownClickOutside = (event) => {
      if (
        patientDropdownRef.current &&
        !patientDropdownRef.current.contains(event.target) &&
        patientSearchRef.current &&
        !patientSearchRef.current.contains(event.target)
      ) {
        setShowPatientDropdown(false);
      }
    };
    const handleRecordedByDropdownClickOutside = (event) => {
      if (
        recordedByDropdownRef.current &&
        !recordedByDropdownRef.current.contains(event.target) &&
        recordedBySearchRef.current &&
        !recordedBySearchRef.current.contains(event.target)
      ) {
        setShowRecordedByDropdown(false);
      }
    };
    if (showPatientDropdown) {
      document.addEventListener('mousedown', handlePatientDropdownClickOutside);
    }
    if (showRecordedByDropdown) {
      document.addEventListener('mousedown', handleRecordedByDropdownClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handlePatientDropdownClickOutside);
      document.removeEventListener('mousedown', handleRecordedByDropdownClickOutside);
    };
  }, [showPatientDropdown, showRecordedByDropdown]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};
    if (!formData.patient) {
      newErrors.patient = "Please select a patient";
    }
    if (!formData.measurement_date) {
      newErrors.measurement_date = "Measurement date is required";
    }
    if (formData.temperature) {
      const temp = parseFloat(formData.temperature);
      if (temp < 32.0 || temp > 44.0) {
        newErrors.temperature = "Temperature must be between 32.0°C and 44.0°C";
      } else if (temp < 35.0 || temp > 40.0) {
        newErrors.temperature = "Warning: Temperature outside normal range (35.0-40.0°C)";
      }
    }
    if (formData.blood_pressure_systolic) {
      const sys = parseInt(formData.blood_pressure_systolic);
      if (sys < 50 || sys > 300) {
        newErrors.blood_pressure_systolic = "Systolic BP must be between 50 and 300 mmHg";
      } else if (sys < 90 || sys > 180) {
        newErrors.blood_pressure_systolic = "Warning: Systolic BP outside normal range (90-180 mmHg)";
      }
    }
    if (formData.blood_pressure_diastolic) {
      const dia = parseInt(formData.blood_pressure_diastolic);
      if (dia < 30 || dia > 200) {
        newErrors.blood_pressure_diastolic = "Diastolic BP must be between 30 and 200 mmHg";
      } else if (dia < 60 || dia > 120) {
        newErrors.blood_pressure_diastolic = "Warning: Diastolic BP outside normal range (60-120 mmHg)";
      }
    }
    // Cross-field validation: Systolic should be higher than diastolic
    if (formData.blood_pressure_systolic && formData.blood_pressure_diastolic) {
      const sys = parseInt(formData.blood_pressure_systolic);
      const dia = parseInt(formData.blood_pressure_diastolic);
      if (sys <= dia) {
        newErrors.blood_pressure_systolic = "Systolic pressure must be higher than diastolic pressure";
      }
    }
    if (formData.heart_rate) {
      const hr = parseInt(formData.heart_rate);
      if (hr < 20 || hr > 300) {
        newErrors.heart_rate = "Heart rate must be between 20 and 300 bpm";
      } else if (hr < 60 || hr > 100) {
        newErrors.heart_rate = "Warning: Heart rate outside normal range (60-100 bpm)";
      }
    }
    if (formData.weight && (parseFloat(formData.weight) < 0.1 || parseFloat(formData.weight) > 600)) {
      newErrors.weight = "Weight must be between 0.1 and 600 kg";
    }
    if (formData.height && (parseFloat(formData.height) < 20 || parseFloat(formData.height) > 300)) {
      newErrors.height = "Height must be between 20 and 300 cm";
    }
    if (formData.respiratory_rate) {
      const rr = parseInt(formData.respiratory_rate);
      if (rr < 6 || rr > 60) {
        newErrors.respiratory_rate = "Respiratory rate must be between 6 and 60 breaths/min";
      } else if (rr < 12 || rr > 20) {
        newErrors.respiratory_rate = "Warning: Respiratory rate outside normal range (12-20 breaths/min)";
      }
    }
    // Removed validation - submit directly
    return true;
  }, [formData]);

  // Helper function to get input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-green-300 focus:ring-green-500 bg-green-50'
        : 'border-gray-300 focus:ring-green-500 focus:border-green-500 bg-white'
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
        <span key={index} className="bg-green-100 text-green-800 font-medium">
          {part}
        </span>
      ) : part
    );
  };

  // Memoized filtered data
  const { patients, recorders } = useMemo(() => {
    // Handle paginated response - extract results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return { patients: [], recorders: [] };
    
    return {
      patients: usersList.filter((u) => u.role === "patient"),
      recorders: usersList.filter((u) => ['doctor', 'employee'].includes(u.role)),
    };
  }, [users]);

  // Memoized filtered patients and recorders
  const filteredPatients = useMemo(() => {
    if (!patientSearchTerm) return [];
    return patients
      .filter(user => user.role === "patient")
      .filter(user => {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        const email = user.email?.toLowerCase() || '';
        const term = patientSearchTerm.toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const term = patientSearchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      })
      .slice(0, 50);
  }, [patientSearchTerm, patients]);

  const filteredRecorders = useMemo(() => {
    if (!recordedBySearchTerm) return [];
    return recorders
      .filter(user => ['doctor', 'employee'].includes(user.role))
      .filter(user => {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        const email = user.email?.toLowerCase() || '';
        const term = recordedBySearchTerm.toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const term = recordedBySearchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      })
      .slice(0, 50);
  }, [recordedBySearchTerm, recorders]);

  // Debounced search handlers
  const debouncedPatientSearch = useCallback(
    debounce((term) => {
      setPatientSearchTerm(term);
      setShowPatientDropdown(term.length > 0);
    }, 100),
    []
  );

  const debouncedRecorderSearch = useCallback(
    debounce((term) => {
      setRecordedBySearchTerm(term);
      setShowRecordedByDropdown(term.length > 0);
    }, 100),
    []
  );

  // Clean up debounce functions
  useEffect(() => {
    return () => {
      debouncedPatientSearch.cancel();
      debouncedRecorderSearch.cancel();
    };
  }, [debouncedPatientSearch, debouncedRecorderSearch]);

  // Get selected items
  const selectedPatient = patients.find((p) => p.id.toString() === formData.patient.toString());
  const selectedRecorder = recorders.find((r) => r.id.toString() === formData.recorded_by.toString());

  // Event handlers
  const handleInputChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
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
      if (showPatientDropdown || showRecordedByDropdown) {
        setShowPatientDropdown(false);
        setShowRecordedByDropdown(false);
      } else {
        closeModal();
      }
    }
  }, [closeModal, showPatientDropdown, showRecordedByDropdown]);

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

  const handleRecorderSearchChange = (e) => {
    const value = e.target.value;
    debouncedRecorderSearch(value);
    if (value === "") {
      setFormData(prev => ({ ...prev, recorded_by: "" }));
      setShowRecordedByDropdown(false);
    }
    if (errors.recorded_by) {
      setErrors(prev => ({ ...prev, recorded_by: undefined }));
    }
  };

  const handlePatientSelect = useCallback((patient, event) => {
    event?.stopPropagation();
    setFormData(prev => ({
      ...prev,
      patient: patient.id.toString(),
    }));
    setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setShowPatientDropdown(false);
    if (errors.patient) {
      setErrors(prev => ({ ...prev, patient: undefined }));
    }
  }, [errors.patient]);

  const handleRecorderSelect = useCallback((recorder, event) => {
    event?.stopPropagation();
    setFormData(prev => ({
      ...prev,
      recorded_by: recorder.id.toString(),
    }));
    setRecordedBySearchTerm(`${recorder.first_name} ${recorder.last_name}`);
    setShowRecordedByDropdown(false);
    if (errors.recorded_by) {
      setErrors(prev => ({ ...prev, recorded_by: undefined }));
    }
  }, [errors.recorded_by]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setTouched({
      patient: true,
      measurement_date: true,
      recorded_by: true,
      temperature: true,
      blood_pressure_systolic: true,
      blood_pressure_diastolic: true,
      heart_rate: true,
      weight: true,
      height: true,
      respiratory_rate: true,
      oxygen_saturation: true,
      notes: true,
      is_abnormal: true
    });
    // Removed validation check - submit directly
    const loadingToastId = showLoading("Updating vital sign...");
    try {
      if (!formData.patient) {
        throw new Error("Patient is required");
      }
      if (!formData.measurement_date) {
        throw new Error("Measurement date is required");
      }
      const submitData = {
        id: vitalSign.id,
        patient: formData.patient,
        recorded_by: formData.recorded_by || null,
        measurement_date: sanitizeString(formData.measurement_date, { max: 64 }),
        is_abnormal: formData.is_abnormal,
      };
      if (formData.temperature) submitData.temperature = parseFloat(formData.temperature);
      if (formData.blood_pressure_systolic) submitData.blood_pressure_systolic = parseInt(formData.blood_pressure_systolic);
      if (formData.blood_pressure_diastolic) submitData.blood_pressure_diastolic = parseInt(formData.blood_pressure_diastolic);
      if (formData.heart_rate) submitData.heart_rate = parseInt(formData.heart_rate);
      if (formData.weight) submitData.weight = parseFloat(formData.weight);
      if (formData.height) submitData.height = parseFloat(formData.height);
      if (formData.respiratory_rate) submitData.respiratory_rate = parseInt(formData.respiratory_rate);
      if (formData.oxygen_saturation) submitData.oxygen_saturation = parseFloat(formData.oxygen_saturation);
      submitData.notes = sanitizeToNull(formData.notes, { max: 1000, allowNewlines: true });
      await updateVitalSign(submitData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Vital sign updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
      const { general, fieldErrors } = extractAndSanitizeApiErrors(error);
      showError(general || sanitizeErrorMessage("Failed to update vital sign."));
      if (fieldErrors && Object.keys(fieldErrors).length) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
    }
  };

  if (!vitalSign || loadingUsers) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading vital sign data...</p>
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
      onKeyDown={handleKeyDown}
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-300 border border-gray-100"
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-100 rounded-xl border border-green-200">
                <PencilIcon className="h-4 w-4 text-green-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Vital Sign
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
            {/* User Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                User Selection
              </h4>
              {/* Patient Selection */}
              <div className="space-y-2 mb-6">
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
                    onBlur={handleInputBlur}
                    placeholder="Search patient by name or email..."
                    className={`${getInputClasses('patient')} pl-10 pr-10`}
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
                    {formData.patient && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({ ...prev, patient: "" }));
                          setPatientSearchTerm("");
                          patientSearchRef.current?.focus();
                        }}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        title="Clear selection"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                    {errors.patient && touched.patient && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500" />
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
                  <p className="flex items-center gap-2 text-sm text-green-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.patient}
                  </p>
                )}
                {/* Patient Dropdown */}
                {showPatientDropdown && patientSearchTerm && (
                  <div
                    ref={patientDropdownRef}
                    className="absolute z-30 mt-1 w-full max-w-[820px] bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    {patientSearchTerm && (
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
                            <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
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
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-green-50 cursor-pointer"
                              onClick={(e) => handlePatientSelect(patient, e)}
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-green-100 rounded-lg">
                                  <UserIcon className="h-4 w-4 text-green-600" />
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
                {/* Selected Patient Display */}
                {formData.patient && (
                  <div className="bg-gradient-to-r from-green-50 to-green-50 border border-green-200 rounded-xl p-4 mt-4">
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
                              if (vitalSign.patient && typeof vitalSign.patient === 'object') {
                                return `${vitalSign.patient.first_name || ''} ${vitalSign.patient.last_name || ''}`.trim();
                              }
                              const patient = Array.isArray(users) ? users.find(user => user.id === formData.patient) : null;
                              return patient
                                ? `${patient.first_name} ${patient.last_name}`.trim()
                                : vitalSign.patient_name || 'Unknown Patient';
                            })()}
                          </p>
                          <p className="text-xs text-green-700">
                            {(() => {
                              if (vitalSign.patient && typeof vitalSign.patient === 'object') {
                                return vitalSign.patient.email || 'No email available';
                              }
                              const patient = Array.isArray(users) ? users.find(user => user.id === formData.patient) : null;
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
              {/* Recorded By Selection */}
              <div className="space-y-2">
                <label htmlFor="recorded-by-search" className="block text-sm font-medium text-gray-700">
                  Recorded By
                </label>
                <div className="relative">
                  <input
                    id="recorded-by-search"
                    type="text"
                    ref={recordedBySearchRef}
                    value={recordedBySearchTerm}
                    onChange={handleRecorderSearchChange}
                    onBlur={handleInputBlur}
                    placeholder="Search doctor or employee by name or email..."
                    className={`${getInputClasses('recorded_by')} pl-10 pr-10`}
                    name="recorded_by"
                    onFocus={() => {
                      if (recordedBySearchTerm.length > 0) {
                        setShowRecordedByDropdown(true);
                      }
                    }}
                    autoComplete="off"
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                    {formData.recorded_by && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({ ...prev, recorded_by: "" }));
                          setRecordedBySearchTerm("");
                          recordedBySearchRef.current?.focus();
                        }}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        title="Clear selection"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                    {errors.recorded_by && touched.recorded_by && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500" />
                    )}
                    {showRecordedByDropdown && !loadingUsers && (
                      <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                    )}
                    {!showRecordedByDropdown && !formData.recorded_by && (
                      <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                </div>
                {errors.recorded_by && touched.recorded_by && (
                  <p className="flex items-center gap-2 text-sm text-green-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.recorded_by}
                  </p>
                )}
                {/* Recorded By Dropdown */}
                {showRecordedByDropdown && recordedBySearchTerm && (
                  <div
                    ref={recordedByDropdownRef}
                    className="absolute z-30 mt-1 w-full max-w-[820px] bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    {recordedBySearchTerm && (
                      <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
                        {filteredRecorders.length > 0 && (
                          <span>Found {filteredRecorders.length} user{filteredRecorders.length !== 1 ? 's' : ''}</span>
                        )}
                      </div>
                    )}
                    <div className="overflow-y-auto max-h-56">
                      {loadingUsers ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading users...</span>
                          </div>
                        </div>
                      ) : filteredRecorders.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <UserIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No doctors or employees found</span>
                              {recordedBySearchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredRecorders.map((recorder) => (
                            <div
                              key={recorder.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-green-50 cursor-pointer"
                              onClick={(e) => handleRecorderSelect(recorder, e)}
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-green-100 rounded-lg">
                                  <UserIcon className="h-4 w-4 text-green-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    {highlightMatch(`${recorder.first_name} ${recorder.last_name}`, recordedBySearchTerm)}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {highlightMatch(recorder.email, recordedBySearchTerm)}
                                    <span className="ml-2 text-xs text-gray-400">({recorder.role})</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {filteredRecorders.length > 0 && (
                      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                        Click to select a doctor or employee
                      </div>
                    )}
                  </div>
                )}
                {/* Selected Recorded By Display */}
                {formData.recorded_by && (
                  <div className="bg-gradient-to-r from-green-50 to-green-50 border border-green-200 rounded-xl p-4 mt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-900">
                            Selected Recorded By
                          </span>
                          <p className="text-sm text-green-800 font-medium">
                            {(() => {
                              if (vitalSign.recorded_by && typeof vitalSign.recorded_by === 'object') {
                                return `${vitalSign.recorded_by.first_name || ''} ${vitalSign.recorded_by.last_name || ''}`.trim();
                              }
                              const recorder = users.find(user => user.id === formData.recorded_by);
                              return recorder
                                ? `${recorder.first_name} ${recorder.last_name} (${recorder.role})`.trim()
                                : 'Unknown User';
                            })()}
                          </p>
                          <p className="text-xs text-green-700">
                            {(() => {
                              if (vitalSign.recorded_by && typeof vitalSign.recorded_by === 'object') {
                                return vitalSign.recorded_by.email || 'No email available';
                              }
                              const recorder = users.find(user => user.id === formData.recorded_by);
                              return recorder ? recorder.email || 'No email available' : 'No email available';
                            })()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({ ...prev, recorded_by: "" }));
                          setRecordedBySearchTerm("");
                        }}
                        className="p-1 hover:bg-green-200 rounded-full transition-colors"
                        title="Change recorded by"
                      >
                        <XMarkIcon className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {/* Measurement Date */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Measurement Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="measurement_date" className="block text-sm font-medium text-gray-700">
                    Measurement Date & Time <span className="text-green-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="measurement_date"
                      type="datetime-local"
                      name="measurement_date"
                      value={formData.measurement_date}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('measurement_date')} pl-10`}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.measurement_date && touched.measurement_date && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.measurement_date && touched.measurement_date && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.measurement_date}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      name="is_abnormal"
                      checked={formData.is_abnormal}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2"
                    />
                    <span className="text-sm font-medium text-gray-700">Mark as abnormal reading</span>
                  </label>
                </div>
              </div>
            </div>
            {/* Vital Signs Measurements */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <HeartIcon className="h-4 w-4" />
                Vital Signs Measurements
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {/* Temperature */}
                <div className="space-y-2">
                  <label htmlFor="temperature" className="block text-sm font-medium text-gray-700">
                    Temperature (°C)
                  </label>
                  <div className="relative">
                    <input
                      id="temperature"
                      type="number"
                      step="0.1"
                      name="temperature"
                      value={formData.temperature}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="36.5"
                      className={`${getInputClasses('temperature')} pl-10`}
                    />
                    <BeakerIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.temperature && touched.temperature && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.temperature && touched.temperature && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.temperature}
                    </p>
                  )}
                </div>
                {/* Blood Pressure Systolic */}
                <div className="space-y-2">
                  <label htmlFor="blood_pressure_systolic" className="block text-sm font-medium text-gray-700">
                    Systolic BP (mmHg)
                  </label>
                  <div className="relative">
                    <input
                      id="blood_pressure_systolic"
                      type="number"
                      name="blood_pressure_systolic"
                      value={formData.blood_pressure_systolic}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="120"
                      className={`${getInputClasses('blood_pressure_systolic')} pl-10`}
                    />
                    <HeartIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.blood_pressure_systolic && touched.blood_pressure_systolic && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.blood_pressure_systolic && touched.blood_pressure_systolic && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.blood_pressure_systolic}
                    </p>
                  )}
                </div>
                {/* Blood Pressure Diastolic */}
                <div className="space-y-2">
                  <label htmlFor="blood_pressure_diastolic" className="block text-sm font-medium text-gray-700">
                    Diastolic BP (mmHg)
                  </label>
                  <div className="relative">
                    <input
                      id="blood_pressure_diastolic"
                      type="number"
                      name="blood_pressure_diastolic"
                      value={formData.blood_pressure_diastolic}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="80"
                      className={`${getInputClasses('blood_pressure_diastolic')} pl-10`}
                    />
                    <HeartIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.blood_pressure_diastolic && touched.blood_pressure_diastolic && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.blood_pressure_diastolic && touched.blood_pressure_diastolic && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.blood_pressure_diastolic}
                    </p>
                  )}
                </div>
                {/* Heart Rate */}
                <div className="space-y-2">
                  <label htmlFor="heart_rate" className="block text-sm font-medium text-gray-700">
                    Heart Rate (bpm)
                  </label>
                  <div className="relative">
                    <input
                      id="heart_rate"
                      type="number"
                      name="heart_rate"
                      value={formData.heart_rate}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="72"
                      className={`${getInputClasses('heart_rate')} pl-10`}
                    />
                    <HeartIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.heart_rate && touched.heart_rate && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.heart_rate && touched.heart_rate && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.heart_rate}
                    </p>
                  )}
                </div>
                {/* Weight */}
                <div className="space-y-2">
                  <label htmlFor="weight" className="block text-sm font-medium text-gray-700">
                    Weight (kg)
                  </label>
                  <div className="relative">
                    <input
                      id="weight"
                      type="number"
                      step="0.01"
                      name="weight"
                      value={formData.weight}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="70.5"
                      className={`${getInputClasses('weight')} pl-10`}
                    />
                    <ScaleIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.weight && touched.weight && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.weight && touched.weight && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.weight}
                    </p>
                  )}
                </div>
                {/* Height */}
                <div className="space-y-2">
                  <label htmlFor="height" className="block text-sm font-medium text-gray-700">
                    Height (cm)
                  </label>
                  <div className="relative">
                    <input
                      id="height"
                      type="number"
                      step="0.01"
                      name="height"
                      value={formData.height}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="175.5"
                      className={`${getInputClasses('height')} pl-10`}
                    />
                    <ScaleIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.height && touched.height && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.height && touched.height && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.height}
                    </p>
                  )}
                </div>
                {/* Respiratory Rate */}
                <div className="space-y-2">
                  <label htmlFor="respiratory_rate" className="block text-sm font-medium text-gray-700">
                    Respiratory Rate (breaths/min)
                  </label>
                  <div className="relative">
                    <input
                      id="respiratory_rate"
                      type="number"
                      name="respiratory_rate"
                      value={formData.respiratory_rate}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="16"
                      className={`${getInputClasses('respiratory_rate')} pl-10`}
                    />
                    <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.respiratory_rate && touched.respiratory_rate && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.respiratory_rate && touched.respiratory_rate && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.respiratory_rate}
                    </p>
                  )}
                </div>
                {/* Oxygen Saturation */}
                <div className="space-y-2">
                  <label htmlFor="oxygen_saturation" className="block text-sm font-medium text-gray-700">
                    Oxygen Saturation (%)
                  </label>
                  <div className="relative">
                    <input
                      id="oxygen_saturation"
                      type="number"
                      step="0.1"
                      name="oxygen_saturation"
                      value={formData.oxygen_saturation}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="98.0"
                      className={`${getInputClasses('oxygen_saturation')} pl-10`}
                    />
                    <ClipboardDocumentCheckIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {errors.oxygen_saturation && touched.oxygen_saturation && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.oxygen_saturation && touched.oxygen_saturation && (
                    <p className="flex items-center gap-2 text-sm text-green-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.oxygen_saturation}
                    </p>
                  )}
                </div>
              </div>
            </div>
            {/* Notes */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentListIcon className="h-4 w-4" />
                Additional Notes
              </h4>
              <div className="space-y-2">
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                  Notes
                </label>
                <div className="relative">
                  <textarea
                    id="notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    placeholder="Enter any additional notes about the vital signs..."
                    rows={4}
                    className={`${getInputClasses('notes')} pl-10 resize-none`}
                  />
                  <ClipboardDocumentListIcon className="h-5 w-5 text-gray-400 absolute left-3 top-4 pointer-events-none" />
                </div>
              </div>
            </div>
            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Vital Signs Update
                  </h4>
                  <p className="text-sm text-blue-800">
                    Changes to vital sign measurements will be recorded in the patient's medical history. All fields are optional except Patient and Measurement Date.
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
              disabled={isUpdating || !formData.patient || !formData.measurement_date}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <PencilIcon className="h-4 w-4" />
                  Update Vital Sign
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VitalSignUpdate;
