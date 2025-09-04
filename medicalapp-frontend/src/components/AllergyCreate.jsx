import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { useCreateAllergyMutation } from "../store/slices/allergiesApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import debounce from "lodash/debounce";
import {
  XMarkIcon,
  PlusCircleIcon,
  ExclamationTriangleIcon,
  UserIcon,
  BeakerIcon,
  CalendarIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DocumentTextIcon,
  InformationCircleIcon,
  ClipboardDocumentCheckIcon,
  TrashIcon,
  CakeIcon,
  GlobeAltIcon,
  QuestionMarkCircleIcon,
} from "@heroicons/react/24/outline";
import {
  getFormSectionClasses,
  getInputClasses,
  getTextareaClasses,
  getSelectClasses,
  getLabelClasses,
  getErrorClasses,
  getPrimaryButtonClasses,
  getSecondaryButtonClasses,
  getFormContainerClasses,
  getModalHeaderClasses,
  getModalContentClasses,
  getModalFooterClasses,
  hasFieldError,
  getFieldErrorMessage,
} from "../utils/formStyles";

const AllergyCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const doctorDropdownRef = useRef(null);

  useClickOutside(modalRef, closeModal, [patientDropdownRef, doctorDropdownRef]);

  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    allergy_items: [{
      allergy_name: "",
      allergy_type: "",
      severity: "",
      reaction_description: "",
      date_discovered: "",
      is_active: true,
      notes: "",
    }],
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  // Removed validation states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const submitButtonRef = useRef(null);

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

  // Removed focus management

  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const [bulkCreateAllergies, { isLoading: isCreating }] = useCreateAllergyMutation();

  const allergyTypeOptions = [
    { value: "drug", label: "Drug Allergy" },
    { value: "food", label: "Food Allergy" },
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
    { value: "moderate", label: "Moderate", color: "text-yellow-600", bgColor: "bg-yellow-50", borderColor: "border-yellow-200" },
    { value: "severe", label: "Severe", color: "text-orange-600", bgColor: "bg-orange-50", borderColor: "border-orange-200" },
  ];

  useEffect(() => {
    const handleDropdownClickOutside = (event) => {
      if (
        patientDropdownRef.current &&
        !patientDropdownRef.current.contains(event.target) &&
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowPatientDropdown(false);
      }
      if (
        doctorDropdownRef.current &&
        !doctorDropdownRef.current.contains(event.target) &&
        !document.getElementById('doctor-search')?.contains(event.target)
      ) {
        setShowDoctorDropdown(false);
      }
    };

    if (showPatientDropdown || showDoctorDropdown) {
      document.addEventListener('mousedown', handleDropdownClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleDropdownClickOutside);
      };
    }
  }, [showPatientDropdown, showDoctorDropdown]);

  // Removed validation function

  const getInputClasses = () => {
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      border-gray-300 focus:ring-green-500 focus:border-green-500 bg-white
    `.trim();
  };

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

  const filteredPatients = useMemo(() => {
    if (!searchTerm) return [];
    // Handle paginated response - extract results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return [];
    
    return usersList
      .filter(user => user.role === "patient")
      .filter(user => {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        const email = user.email?.toLowerCase() || '';
        const term = searchTerm.toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const term = searchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      })
      .slice(0, 50);
  }, [searchTerm, users]);

  const filteredDoctors = useMemo(() => {
    if (!doctorSearchTerm) return [];
    // Handle paginated response - extract results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return [];
    
    return usersList
      .filter(user => user.role === "doctor")
      .filter(user => {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        const email = user.email?.toLowerCase() || '';
        const term = doctorSearchTerm.toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const term = doctorSearchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      })
      .slice(0, 50);
  }, [doctorSearchTerm, users]);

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

  useEffect(() => {
    return () => {
      debouncedPatientSearch.cancel();
      debouncedDoctorSearch.cancel();
    };
  }, [debouncedPatientSearch, debouncedDoctorSearch]);

  const handleInputChange = useCallback((index, e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      const newAllergyItems = [...prev.allergy_items];
      newAllergyItems[index] = { ...newAllergyItems[index], [name]: type === 'checkbox' ? checked : value };
      return { ...prev, allergy_items: newAllergyItems };
    });

    // Removed error clearing and validation
  }, []);

  // Removed blur validation handler

  const handlePatientSearchChange = (e) => {
    const value = e.target.value;
    debouncedPatientSearch(value);

    if (value === "") {
      setFormData(prev => ({ ...prev, patient: "" }));
      setShowPatientDropdown(false);
    }

    // Removed patient error clearing
  };

  const handleDoctorSearchChange = (e) => {
    const value = e.target.value;
    debouncedDoctorSearch(value);

    if (value === "") {
      setFormData(prev => ({ ...prev, doctor: "" }));
      setShowDoctorDropdown(false);
    }

    // Removed doctor error clearing
  };

  const handlePatientSelect = useCallback((patient) => {
    setFormData(prev => ({ ...prev, patient: patient.id }));
    setSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setShowPatientDropdown(false);

    // Removed patient error clearing
    // Removed touched state
  }, []);

  const handleDoctorSelect = useCallback((doctor) => {
    setFormData(prev => ({ ...prev, doctor: doctor.id }));
    setDoctorSearchTerm(`${doctor.first_name} ${doctor.last_name}`);
    setShowDoctorDropdown(false);

    // Removed doctor error clearing
    // Removed touched state
  }, []);

  const addAllergy = () => {
    setFormData(prev => ({
      ...prev,
      allergy_items: [...prev.allergy_items, {
        allergy_name: "",
        allergy_type: "",
        severity: "",
        reaction_description: "",
        date_discovered: "",
        is_active: true,
        notes: "",
      }],
    }));
  };

  const removeAllergy = (index) => {
    setFormData(prev => ({
      ...prev,
      allergy_items: prev.allergy_items.filter((_, i) => i !== index),
    }));
    // Removed error and touched state management
  };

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

    // Removed validation - submit directly

    const payload = {
      patient: parseInt(formData.patient), // Ensure patient is an integer ID
      doctor: parseInt(formData.doctor),  // Ensure doctor is an integer ID
      allergy_items: formData.allergy_items.map(allergy => ({
        allergy_name: allergy.allergy_name.trim(),
        allergy_type: allergy.allergy_type,
        severity: allergy.severity,
        reaction_description: allergy.reaction_description.trim(),
        date_discovered: allergy.date_discovered || null,
        is_active: allergy.is_active,
        notes: allergy.notes.trim() || null,
      })),
    };

    console.log("Sending payload:", payload); // Debug payload
    // Show loading toast after modal closes
    const loadingToastId = showLoading("Creating allergy records...");
    try {
      const response = await bulkCreateAllergies(payload).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("✅ Allergy records created successfully!");
      // Reset form data for next use
      setFormData({
        patient: "",
        doctor: "",
        allergy_items: [{
          allergy_name: "",
          allergy_type: "",
          severity: "",
          reaction_description: "",
          date_discovered: "",
          is_active: true,
          notes: "",
        }],
      });
      setSearchTerm("");
      setDoctorSearchTerm("");
      // Modal already closed at beginning
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error); // Debug error
      const backend = error?.data;
      const newErrors = {};
      if (backend && typeof backend === 'object') {
        if (backend.patient) newErrors.patient = sanitizeErrorMessage(Array.isArray(backend.patient) ? backend.patient[0] : backend.patient);
        if (backend.doctor) newErrors.doctor = sanitizeErrorMessage(Array.isArray(backend.doctor) ? backend.doctor[0] : backend.doctor);
        if (Array.isArray(backend.allergy_items)) {
          newErrors.allergy_items = backend.allergy_items.map((err) => {
            const allergyErrors = {};
            if (err && typeof err === 'object') {
              Object.keys(err).forEach((key) => {
                const field = key.includes('.') ? key.split('.')[1] : key;
                const val = err[key];
                allergyErrors[field] = sanitizeErrorMessage(Array.isArray(val) ? val[0] : val);
              });
            }
            return allergyErrors;
          });
        }
      }

      // Show generic error message instead of field-specific validation
      const fallback = sanitizeErrorMessage(backend?.detail) || sanitizeErrorMessage(error?.message) || 'Failed to create allergy records.';
      showError(fallback);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [isCreating, isSubmitting, formData, bulkCreateAllergies, closeModal]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Removed modal overlay loading - now handled by toast */}
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-100 rounded-xl border border-green-200">
                <ExclamationTriangleIcon className="h-4 w-4 text-green-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Add New Allergies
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

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient and Doctor Selection
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="relative space-y-2">
                  <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                    Patient <span className="text-green-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="patient-search"
                      type="text"
                      ref={searchRef}
                      value={searchTerm}
                      onChange={handlePatientSearchChange}
                      onBlur={() => {}}
                      placeholder="Search patient by name or email..."
                      className={`${getInputClasses('patient')} pl-10 pr-10`}
                      name="patient"
                      onFocus={() => {
                        if (searchTerm.length > 0) {
                          setShowPatientDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      aria-invalid={false}
                      aria-describedby={undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.patient && !searchTerm && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData(prev => ({ ...prev, patient: "" }));
                            setSearchTerm("");
                            searchRef.current?.focus();
                          }}
                          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                          title="Clear selection"
                        >
                          <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                      {showPatientDropdown && !loadingUsers && (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      )}
                      {!showPatientDropdown && !formData.patient && (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                  {showPatientDropdown && searchTerm && (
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
                                {searchTerm && (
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
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handlePatientSelect(patient);
                                }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                }}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-green-100 rounded-lg">
                                    <UserIcon className="h-4 w-4 text-green-600" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 text-sm truncate">
                                      {highlightMatch(`${patient.first_name} ${patient.last_name}`, searchTerm)}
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
                      {filteredPatients.length > 0 && (
                        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                          Click to select a patient
                        </div>
                      )}
                    </div>
                  )}
                  {formData.patient && !searchTerm && (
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
                              {users.find(user => user.id === formData.patient)?.first_name} {users.find(user => user.id === formData.patient)?.last_name}
                            </p>
                            <p className="text-xs text-green-700">
                              {users.find(user => user.id === formData.patient)?.email}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData(prev => ({ ...prev, patient: "" }));
                            setSearchTerm("");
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
                    Doctor <span className="text-green-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      value={doctorSearchTerm}
                      onChange={handleDoctorSearchChange}
                      onBlur={() => {}}
                      placeholder="Search doctor by name or email..."
                      className={`${getInputClasses('doctor')} pl-10 pr-10`}
                      name="doctor"
                      onFocus={() => {
                        if (doctorSearchTerm.length > 0) {
                          setShowDoctorDropdown(true);
                        }
                      }}
                      autoComplete="off"
                      aria-invalid={false}
                      aria-describedby={undefined}
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      {formData.doctor && !doctorSearchTerm && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData(prev => ({ ...prev, doctor: "" }));
                            setDoctorSearchTerm("");
                            document.getElementById('doctor-search')?.focus();
                          }}
                          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                          title="Clear selection"
                        >
                          <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                      {showDoctorDropdown && !loadingUsers && (
                        <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                      )}
                      {!showDoctorDropdown && !formData.doctor && (
                        <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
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
                        {loadingUsers ? (
                          <div className="px-4 py-8 text-center">
                            <div className="flex flex-col items-center gap-3 text-gray-500">
                              <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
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
                                className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-green-50 cursor-pointer"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleDoctorSelect(doctor);
                                }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                }}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-green-100 rounded-lg">
                                    <UserIcon className="h-4 w-4 text-green-600" />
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
                  {formData.doctor && !doctorSearchTerm && (
                    <div className="bg-gradient-to-r from-green-50 to-green-50 border border-green-200 rounded-xl p-4 mt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">
                              Selected Doctor
                            </span>
                            <p className="text-sm text-green-800 font-medium">
                              {users.find(user => user.id === formData.doctor)?.first_name} {users.find(user => user.id === formData.doctor)?.last_name}
                            </p>
                            <p className="text-xs text-green-700">
                              {users.find(user => user.id === formData.doctor)?.email}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData(prev => ({ ...prev, doctor: "" }));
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

            {formData.allergy_items.map((allergy, index) => (
              <div key={index} className="bg-gray-50 border border-gray-200 rounded-xl p-4 relative">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <BeakerIcon className="h-4 w-4" />
                    Allergy Information {index + 1}
                  </h4>
                  {formData.allergy_items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAllergy(index)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded-full transition-colors"
                      title="Remove allergy"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <label htmlFor={`allergy_name-${index}`} className="block text-sm font-medium text-gray-700">
                      Allergy Name <span className="text-green-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id={`allergy_name-${index}`}
                        name="allergy_name"
                        type="text"
                        value={allergy.allergy_name}
                        onChange={(e) => handleInputChange(index, e)}
                        onBlur={() => {}}
                        placeholder="e.g., Penicillin, Peanuts, Pollen"
                        className={`${getInputClasses('allergy_name', index)} pl-10`}
                        aria-invalid={false}
                        aria-describedby={undefined}
                      />
                      <ExclamationTriangleIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor={`date_discovered-${index}`} className="block text-sm font-medium text-gray-700">
                      Date Discovered
                    </label>
                    <div className="relative">
                      <input
                        id={`date_discovered-${index}`}
                        name="date_discovered"
                        type="date"
                        value={allergy.date_discovered}
                        onChange={(e) => handleInputChange(index, e)}
                        onBlur={() => {}}
                        className={`${getInputClasses('date_discovered', index)} pl-10`}
                        aria-invalid={false}
                        aria-describedby={undefined}
                      />
                      <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor={`allergy_type-${index}`} className="block text-sm font-medium text-gray-700">
                      Allergy Type <span className="text-green-500">*</span>
                    </label>
                    <div className="relative">
                      {renderAllergyTypeIcon(allergy.allergy_type || "other", "h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none")}
                      <select
                        id={`allergy_type-${index}`}
                        name="allergy_type"
                        value={allergy.allergy_type}
                        onChange={(e) => handleInputChange(index, e)}
                        onBlur={() => {}}
                        className={`${getInputClasses('allergy_type', index)} pl-10`}
                        aria-invalid={false}
                        aria-describedby={undefined}
                      >
                        <option value="">Select allergy type</option>
                        {allergyTypeOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor={`severity-${index}`} className="block text-sm font-medium text-gray-700">
                      Severity Level <span className="text-green-500">*</span>
                    </label>
                    <select
                      id={`severity-${index}`}
                      name="severity"
                      value={allergy.severity}
                      onChange={(e) => handleInputChange(index, e)}
                      onBlur={() => {}}
                      className={getInputClasses('severity', index)}
                      aria-invalid={false}
                      aria-describedby={undefined}
                    >
                      <option value="">Select severity level</option>
                      {severityOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <label htmlFor={`reaction_description-${index}`} className="block text-sm font-medium text-gray-700">
                      Reaction Description <span className="text-green-500">*</span>
                    </label>
                    <textarea
                      id={`reaction_description-${index}`}
                      name="reaction_description"
                      value={allergy.reaction_description}
                      onChange={(e) => handleInputChange(index, e)}
                      onBlur={() => {}}
                      placeholder="Describe the allergic reaction symptoms (e.g., hives, swelling, difficulty breathing, nausea...)"
                      rows={4}
                      className={getInputClasses('reaction_description', index)}
                      aria-invalid={false}
                      aria-describedby={undefined}
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor={`notes-${index}`} className="block text-sm font-medium text-gray-700">
                      Additional Notes
                    </label>
                    <textarea
                      id={`notes-${index}`}
                      name="notes"
                      value={allergy.notes}
                      onChange={(e) => handleInputChange(index, e)}
                      onBlur={() => {}}
                      placeholder="Any additional information about the allergy (treatments, triggers, etc.)"
                      rows={3}
                      className={getInputClasses('notes', index)}
                      aria-invalid={false}
                      aria-describedby={undefined}
                    />
                  </div>

                  <div className="flex items-center space-x-3">
                    <input
                      id={`is_active-${index}`}
                      name="is_active"
                      type="checkbox"
                      checked={allergy.is_active}
                      onChange={(e) => handleInputChange(index, e)}
                      className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                    />
                    <label htmlFor={`is_active-${index}`} className="text-sm font-medium text-gray-700">
                      This allergy is currently active
                    </label>
                  </div>
                </div>
              </div>
            ))}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={addAllergy}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-200 font-medium"
              >
                <PlusCircleIcon className="h-5 w-5" />
                Add Another Allergy
              </button>
            </div>

            <div className="bg-gradient-to-r from-green-50 to-orange-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-green-900 mb-1">
                    Allergy Management
                  </h4>
                  <p className="text-sm text-green-800">
                    ✓ Critical patient safety information ✓ Drug interaction alerts ✓ Treatment precautions ✓ Emergency response planning
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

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
              ref={submitButtonRef}
              disabled={isCreating || isSubmitting || !formData.patient || !formData.doctor || formData.allergy_items.some(a => !a.allergy_name || !a.allergy_type || !a.severity || !a.reaction_description)}
              onClick={handleSubmit}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {(isCreating || isSubmitting) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating...
                </>
              ) : (
                <>
                  <PlusCircleIcon className="h-4 w-4" />
                  Add Allergy Records
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllergyCreate;