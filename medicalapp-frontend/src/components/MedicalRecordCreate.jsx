import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useCreateAppointmentMedicalRecordMutation, useCreatePatientMedicalRecordMutation } from "../store/slices/medicalRecordApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetAppointmentsQuery } from "../store/slices/appointmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  UserIcon,
  DocumentTextIcon,
  CalendarIcon,
  XMarkIcon,
  PlusCircleIcon,
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
  HeartIcon,
  ScaleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  InformationCircleIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import { useSelector } from "react-redux";
import debounce from "lodash/debounce";

// Constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

// Helper functions
const filterUsers = (searchTerm, role, users) => {
  if (!searchTerm) return [];
  return users
    .filter(user => user.role === role)
    .filter(user => {
      const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
      const email = user.email?.toLowerCase() || '';
      return fullName.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => {
      if (role === "doctor") {
        const term = searchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        return aNameStarts && !bNameStarts ? -1 : !aNameStarts && bNameStarts ? 1 : 0;
      }
      return 0;
    })
    .slice(0, 50);
};

const filterAppointments = (searchTerm, appointments) => {
  if (!searchTerm) return [];
  return appointments
    .filter(appointment =>
      `${appointment.patient_name || ''} ${appointment.date || ''}`.toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
    .slice(0, 50);
};

const formatFileSize = (bytes) => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const MedicalRecordCreate = ({ closeModal, medicalRecord }) => {
  // Refs
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const doctorDropdownRef = useRef(null);
  const appointmentDropdownRef = useRef(null);

  // State
  const [formData, setFormData] = useState({
    id: medicalRecord?.id || "",
    patient: medicalRecord?.patient || "",
    doctor: medicalRecord?.doctor || "",
    appointment: medicalRecord?.appointment || "",
    chief_complaint: medicalRecord?.chief_complaint || "",
    diagnosis: medicalRecord?.diagnosis || "",
    treatment_plan: medicalRecord?.treatment_plan || medicalRecord?.treatment || "",
    notes: medicalRecord?.notes || "",
    visit_date: medicalRecord?.visit_date ? medicalRecord.visit_date.split('T')[0] : new Date().toISOString().split('T')[0],
    visit_type: medicalRecord?.visit_type || "consultation",
    temperature: medicalRecord?.temperature || "",
    blood_pressure_systolic: medicalRecord?.blood_pressure_systolic || "",
    blood_pressure_diastolic: medicalRecord?.blood_pressure_diastolic || "",
    heart_rate: medicalRecord?.heart_rate || "",
    weight: medicalRecord?.weight || "",
    height: medicalRecord?.height || "",
    next_appointment: medicalRecord?.next_appointment || "",
    referral_doctor: medicalRecord?.referral_doctor || "",
    file: null,
    is_confidential: medicalRecord?.is_confidential || false,
    is_active: medicalRecord?.is_active !== undefined ? medicalRecord.is_active : true,
    is_completed: medicalRecord?.is_completed || false,
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [filePreview, setFilePreview] = useState(null);
  const [fileError, setFileError] = useState("");

  const [search, setSearch] = useState({
    patient: medicalRecord?.patient_name || "",
    doctor: medicalRecord?.doctor_name || "",
    appointment: medicalRecord?.appointment_date || "",
    referral_doctor: "",
  });

  const [showDropdown, setShowDropdown] = useState({
    patient: false,
    doctor: false,
    appointment: false,
    referral_doctor: false,
  });

  // API hooks
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: appointments = [], isLoading: loadingAppointments } = useGetAppointmentsQuery();
  const [createAppointmentMedicalRecord, { isLoading: isCreatingAppointment }] = useCreateAppointmentMedicalRecordMutation();
  const [createPatientMedicalRecord, { isLoading: isCreatingPatient }] = useCreatePatientMedicalRecordMutation();
  const isUpdating = false;
  const { currentUser } = useSelector((state) => state.auth);

  // Custom hooks
  useClickOutside(modalRef, closeModal, [patientDropdownRef, doctorDropdownRef, appointmentDropdownRef]);

  // Memoized data
  const filteredData = useMemo(() => ({
    patients: filterUsers(search.patient, "patient", users),
    doctors: filterUsers(search.doctor, "doctor", users),
    referralDoctors: filterUsers(search.referral_doctor, "doctor", users),
    appointments: filterAppointments(search.appointment, appointments)
  }), [search, users, appointments]);

  const selectedItems = useMemo(() => ({
    patient: users.find((u) => u.id === parseInt(formData.patient)),
    doctor: users.find((u) => u.id === parseInt(formData.doctor)),
    appointment: appointments.find((a) => a.id === parseInt(formData.appointment)),
    referralDoctor: users.find((u) => u.id === parseInt(formData.referral_doctor)),
  }), [formData, users, appointments]);

  const isLoading = isCreatingAppointment || isCreatingPatient || isUpdating;

  // Effects
  useEffect(() => {
    if (currentUser?.role === "doctor" && !formData.doctor && !medicalRecord) {
      setFormData(prev => ({ ...prev, doctor: currentUser.id.toString() }));
      setSearch(prev => ({ ...prev, doctor: `Dr. ${currentUser.first_name} ${currentUser.last_name}` }));
    }
  }, [currentUser, medicalRecord]);

  // Validation
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.patient) newErrors.patient = "Please select a patient";
    if (!formData.doctor) newErrors.doctor = "Please select a doctor";

    if (!formData.chief_complaint?.trim()) {
      newErrors.chief_complaint = "Chief complaint is required";
    } else if (formData.chief_complaint.trim().length < 5) {
      newErrors.chief_complaint = "Chief complaint must be at least 5 characters";
    }

    if (!formData.diagnosis?.trim()) {
      newErrors.diagnosis = "Diagnosis is required";
    } else if (formData.diagnosis.trim().length < 5) {
      newErrors.diagnosis = "Diagnosis must be at least 5 characters";
    }

    if (!formData.treatment_plan?.trim()) {
      newErrors.treatment_plan = "Treatment plan is required";
    } else if (formData.treatment_plan.trim().length < 3) {
      newErrors.treatment_plan = "Treatment plan must be at least 3 characters";
    }

    // Validate vital signs if provided
    if (formData.temperature && (parseFloat(formData.temperature) < 30 || parseFloat(formData.temperature) > 45)) {
      newErrors.temperature = "Temperature must be between 30°C and 45°C";
    }
    if (formData.blood_pressure_systolic && (parseInt(formData.blood_pressure_systolic) < 70 || parseInt(formData.blood_pressure_systolic) > 250)) {
      newErrors.blood_pressure_systolic = "Systolic pressure must be between 70 and 250 mmHg";
    }
    if (formData.blood_pressure_diastolic && (parseInt(formData.blood_pressure_diastolic) < 40 || parseInt(formData.blood_pressure_diastolic) > 150)) {
      newErrors.blood_pressure_diastolic = "Diastolic pressure must be between 40 and 150 mmHg";
    }
    if (formData.heart_rate && (parseInt(formData.heart_rate) < 30 || parseInt(formData.heart_rate) > 200)) {
      newErrors.heart_rate = "Heart rate must be between 30 and 200 bpm";
    }
    if (formData.weight && (parseFloat(formData.weight) < 0 || parseFloat(formData.weight) > 500)) {
      newErrors.weight = "Weight must be between 0 and 500 kg";
    }
    if (formData.height && (parseFloat(formData.height) < 0 || parseFloat(formData.height) > 250)) {
      newErrors.height = "Height must be between 0 and 250 cm";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const validateFile = (file) => {
    if (!file) return true;
    if (file.size > MAX_FILE_SIZE) return "File size must be less than 10MB";
    if (!ALLOWED_FILE_TYPES.includes(file.type)) return "File must be a PDF or image (JPEG, PNG, GIF, WebP)";
    return true;
  };

  // Helper function to get input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'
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
        <span key={index} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : part
    );
  };

  // Handlers
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }, []);

  const handleSearchChange = (field) => (e) => {
    const value = e.target.value;
    debouncedSearch[field](value);
    setShowDropdown(prev => ({ ...prev, [field]: true }));
    if (!value) {
      setFormData(prev => ({ ...prev, [field]: "" }));
      setShowDropdown(prev => ({ ...prev, [field]: false }));
    }
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleSelect = (field) => (item) => {
    setFormData(prev => ({ ...prev, [field]: item.id.toString() }));
    setSearch(prev => ({
      ...prev,
      [field]: field === 'doctor' || field === 'referral_doctor'
        ? `Dr. ${item.first_name} ${item.last_name}`
        : field === 'patient'
          ? `${item.first_name} ${item.last_name}`
          : `${item.patient_name} - ${item.date}`,
    }));
    setShowDropdown(prev => ({ ...prev, [field]: false }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFileError("");

    if (!file) {
      setFormData(prev => ({ ...prev, file: null }));
      setFilePreview(null);
      return;
    }

    const validation = validateFile(file);
    if (validation !== true) {
      setFileError(validation);
      fileInputRef.current.value = '';
      return;
    }

    setFormData(prev => ({ ...prev, file }));

    if (file.type === 'application/pdf') {
      setFilePreview({ type: 'pdf', name: file.name, size: file.size });
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFilePreview({ type: 'image', name: file.name, size: file.size, url: e.target.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  }, [closeModal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      patient: true,
      doctor: true,
      chief_complaint: true,
      diagnosis: true,
      treatment_plan: true,
    });

    if (!validateForm() || fileError) {
      showError(fileError || "Please fill all required fields");
      return;
    }

    const loadingToastId = showLoading(medicalRecord ? "Updating medical record..." : "Creating medical record...");

    try {
      const submitData = new FormData();

      // Handle required fields
      if (formData.patient) submitData.append('patient', parseInt(formData.patient));
      if (formData.doctor) submitData.append('doctor', parseInt(formData.doctor));

      // Handle optional foreign key fields
      if (formData.appointment) submitData.append('appointment', parseInt(formData.appointment));
      if (formData.referral_doctor) submitData.append('referral_doctor', parseInt(formData.referral_doctor));

      // Handle text fields - only append if not empty
      if (formData.chief_complaint?.trim()) submitData.append('chief_complaint', formData.chief_complaint.trim());
      if (formData.diagnosis?.trim()) submitData.append('diagnosis', formData.diagnosis.trim());
      if (formData.treatment_plan?.trim()) submitData.append('treatment_plan', formData.treatment_plan.trim());
      if (formData.notes?.trim()) submitData.append('notes', formData.notes.trim());

      // Handle date fields
      if (formData.visit_date) {
        // Convert date to datetime format expected by backend
        const visitDateTime = new Date(formData.visit_date + 'T' + new Date().toTimeString().split(' ')[0]);
        submitData.append('visit_date', visitDateTime.toISOString());
      }
      if (formData.next_appointment) submitData.append('next_appointment', formData.next_appointment);

      // Handle choice field
      if (formData.visit_type) submitData.append('visit_type', formData.visit_type);

      // Handle numeric fields - only append if not empty
      if (formData.temperature) submitData.append('temperature', parseFloat(formData.temperature));
      if (formData.blood_pressure_systolic) submitData.append('blood_pressure_systolic', parseInt(formData.blood_pressure_systolic));
      if (formData.blood_pressure_diastolic) submitData.append('blood_pressure_diastolic', parseInt(formData.blood_pressure_diastolic));
      if (formData.heart_rate) submitData.append('heart_rate', parseInt(formData.heart_rate));
      if (formData.weight) submitData.append('weight', parseFloat(formData.weight));
      if (formData.height) submitData.append('height', parseFloat(formData.height));

      // Handle boolean fields
      submitData.append('is_confidential', formData.is_confidential || false);
      submitData.append('is_active', formData.is_active !== undefined ? formData.is_active : true);
      submitData.append('is_completed', formData.is_completed || false);

      // Handle file upload
      if (formData.file) {
        submitData.append('file', formData.file);
      }

      // Debug logging to see what's being sent
      console.log('Form data being sent:');
      for (let [key, value] of submitData.entries()) {
        console.log(key, value);
      }

      if (medicalRecord) {
        toast.dismiss(loadingToastId);
        showError("Updating medical records is not supported at this time.");
        return;
      } else {
        if (formData.appointment) {
          await createAppointmentMedicalRecord({ appointmentId: parseInt(formData.appointment), data: submitData }).unwrap();
        } else if (formData.patient) {
          await createPatientMedicalRecord({ patientId: parseInt(formData.patient), data: submitData }).unwrap();
        } else {
          throw new Error("Patient is required when no appointment is selected.");
        }
      }

      toast.dismiss(loadingToastId);
      showSuccess(medicalRecord ? "Medical record updated successfully!" : "Medical record created successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);

      // More detailed error logging
      if (error?.data) {
        console.error("Error data:", error.data);
        if (typeof error.data === 'object') {
          Object.entries(error.data).forEach(([field, messages]) => {
            console.error(`${field}:`, messages);

            // Handle specific field errors
            if (field === 'appointment' && Array.isArray(messages)) {
              const appointmentError = messages[0];
              if (appointmentError.includes('already exists') || appointmentError.includes('unique')) {
                setErrors(prev => ({
                  ...prev,
                  appointment: "This appointment already has a medical record. Please select a different appointment or leave blank."
                }));
                showError("This appointment already has a medical record linked to it.");
                return;
              }
            }
          });
        }
      }

      // Handle specific appointment constraint error
      if (error?.data?.appointment) {
        setErrors(prev => ({
          ...prev,
          appointment: "This appointment already has a medical record. Please select a different appointment or leave blank."
        }));
        showError("This appointment already has a medical record linked to it.");
      } else {
        showError(error?.data?.message || error?.message || "Failed to save medical record.");
      }
    }
  };

  // Debounced search functions
  const debouncedSearch = useMemo(() => ({
    patient: debounce((value) => setSearch(prev => ({ ...prev, patient: value })), 100),
    doctor: debounce((value) => setSearch(prev => ({ ...prev, doctor: value })), 100),
    appointment: debounce((value) => setSearch(prev => ({ ...prev, appointment: value })), 100),
    referral_doctor: debounce((value) => setSearch(prev => ({ ...prev, referral_doctor: value })), 100)
  }), []);

  useEffect(() => {
    return () => {
      Object.values(debouncedSearch).forEach(fn => fn.cancel());
    };
  }, [debouncedSearch]);

  // Component for search dropdowns
  const SearchDropdown = ({ field, items, isLoading, icon, primaryText, secondaryText, dropdownRef }) => {
    if (!showDropdown[field]) return null;

    return (
      <div
        ref={dropdownRef}
        className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
      >
        {search[field] && (
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs text-gray-600">
            {items.length > 0 && (
              <span>Found {items.length} result{items.length !== 1 ? 's' : ''}</span>
            )}
          </div>
        )}
        <div className="overflow-y-auto max-h-56">
          {isLoading ? (
            <div className="px-4 py-8 text-center">
              <div className="flex flex-col items-center gap-3 text-gray-500">
                <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm">Loading...</span>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <div className="flex flex-col items-center gap-3 text-gray-500">
                {icon}
                <div>
                  <span className="text-sm block">No results found</span>
                  {search[field] && (
                    <span className="text-xs text-gray-400">
                      Try searching with different keywords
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
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleSelect(field)(item);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-100 rounded-lg">
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 text-sm truncate">
                        {highlightMatch(primaryText(item), search[field])}
                      </div>
                      {secondaryText && (
                        <div className="text-xs text-gray-500 truncate">
                          {highlightMatch(secondaryText(item), search[field])}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
            Click to select
          </div>
        )}
      </div>
    );
  };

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
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                {medicalRecord ? <PencilIcon className="h-4 w-4 text-emerald-600" /> : <ClipboardDocumentIcon className="h-4 w-4 text-emerald-600" />}
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                {medicalRecord ? "Update Medical Record" : "Create Medical Record"}
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-green-500 hover:text-green-700 hover:bg-green-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
              disabled={isLoading}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Patient & Doctor Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient & Doctor Selection
              </h4>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Patient Field */}
                <div className="relative space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="patient-search">
                    Patient <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="patient-search"
                      type="text"
                      value={search.patient}
                      onChange={handleSearchChange('patient')}
                      onBlur={handleInputBlur}
                      placeholder="Search patient by name or email..."
                      className={`${getInputClasses('patient')} pl-10 pr-10`}
                      onFocus={() => setShowDropdown(prev => ({ ...prev, patient: true }))}
                      name="patient"
                    />
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    {search.patient && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(prev => ({ ...prev, patient: "" }));
                          setFormData(prev => ({ ...prev, patient: "" }));
                          setShowDropdown(prev => ({ ...prev, patient: false }));
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                  {errors.patient && touched.patient && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.patient}
                    </p>
                  )}
                  <SearchDropdown
                    field="patient"
                    items={filteredData.patients}
                    isLoading={loadingUsers}
                    icon={<UserIcon className="h-4 w-4 text-emerald-600" />}
                    primaryText={(item) => `${item.first_name} ${item.last_name}`}
                    secondaryText={(item) => item.email}
                    dropdownRef={patientDropdownRef}
                  />
                  {selectedItems.patient && !search.patient && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">Selected Patient</span>
                            <p className="text-sm text-green-800 font-medium">
                              {selectedItems.patient.first_name} {selectedItems.patient.last_name}
                            </p>
                            <p className="text-xs text-green-700">{selectedItems.patient.email}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, patient: "" }));
                            setSearch(prev => ({ ...prev, patient: "" }));
                          }}
                          className="p-1 hover:bg-green-200 rounded-full transition-colors"
                        >
                          <XMarkIcon className="h-4 w-4 text-green-600" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Doctor Field */}
                <div className="relative space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="doctor-search">
                    Doctor <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="doctor-search"
                      type="text"
                      value={search.doctor}
                      onChange={handleSearchChange('doctor')}
                      onBlur={handleInputBlur}
                      placeholder="Search doctor by name or email..."
                      className={`${getInputClasses('doctor')} pl-10 pr-10`}
                      onFocus={() => setShowDropdown(prev => ({ ...prev, doctor: true }))}
                      name="doctor"
                    />
                    <UserGroupIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    {search.doctor && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(prev => ({ ...prev, doctor: "" }));
                          setFormData(prev => ({ ...prev, doctor: "" }));
                          setShowDropdown(prev => ({ ...prev, doctor: false }));
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                  {errors.doctor && touched.doctor && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.doctor}
                    </p>
                  )}
                  <SearchDropdown
                    field="doctor"
                    items={filteredData.doctors}
                    isLoading={loadingUsers}
                    icon={<UserGroupIcon className="h-4 w-4 text-emerald-600" />}
                    primaryText={(item) => `Dr. ${item.first_name} ${item.last_name}`}
                    secondaryText={(item) => item.email}
                    dropdownRef={doctorDropdownRef}
                  />
                  {selectedItems.doctor && !search.doctor && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <UserGroupIcon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <span className="text-sm font-medium text-green-900">Selected Doctor</span>
                            <p className="text-sm text-green-800 font-medium">
                              Dr. {selectedItems.doctor.first_name} {selectedItems.doctor.last_name}
                            </p>
                            <p className="text-xs text-green-700">{selectedItems.doctor.email}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, doctor: "" }));
                            setSearch(prev => ({ ...prev, doctor: "" }));
                          }}
                          className="p-1 hover:bg-green-200 rounded-full transition-colors"
                        >
                          <XMarkIcon className="h-4 w-4 text-green-600" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Visit Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Visit Information
              </h4>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Visit Date */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="visit-date">
                    Visit Date
                  </label>
                  <div className="relative">
                    <input
                      id="visit-date"
                      type="date"
                      name="visit_date"
                      value={formData.visit_date}
                      onChange={handleChange}
                      max={new Date().toISOString().split('T')[0]}
                      className={`${getInputClasses('visit_date')} pl-10`}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  </div>
                </div>

                {/* Visit Type */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="visit-type">
                    Visit Type
                  </label>
                  <select
                    id="visit-type"
                    name="visit_type"
                    value={formData.visit_type}
                    onChange={handleChange}
                    className={getInputClasses('visit_type')}
                  >
                    <option value="consultation">Consultation</option>
                    <option value="follow_up">Follow-up</option>
                    <option value="emergency">Emergency</option>
                    <option value="routine">Routine Check-up</option>
                    <option value="specialist">Specialist Visit</option>
                  </select>
                </div>

                {/* Appointment (Optional) */}
                <div className="relative space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="appointment-search">
                    Related Appointment
                  </label>
                  <div className="relative">
                    <input
                      id="appointment-search"
                      type="text"
                      value={search.appointment}
                      onChange={handleSearchChange('appointment')}
                      placeholder="Link to appointment..."
                      className="w-full px-4 py-3 pl-10 pr-10 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                      onFocus={() => setShowDropdown(prev => ({ ...prev, appointment: true }))}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    {search.appointment && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(prev => ({ ...prev, appointment: "" }));
                          setFormData(prev => ({ ...prev, appointment: "" }));
                          setShowDropdown(prev => ({ ...prev, appointment: false }));
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                      >
                        <XMarkIcon className="h-4 w-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                  <SearchDropdown
                    field="appointment"
                    items={filteredData.appointments}
                    isLoading={loadingAppointments}
                    icon={<CalendarIcon className="h-4 w-4 text-emerald-600" />}
                    primaryText={(item) => `${item.patient_name} - ${item.date}`}
                    dropdownRef={appointmentDropdownRef}
                  />
                </div>
              </div>
            </div>

            {/* Medical Assessment */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentIcon className="h-4 w-4" />
                Medical Assessment
              </h4>

              <div className="space-y-4">
                {/* Chief Complaint */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="chief-complaint">
                    Chief Complaint <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="chief-complaint"
                    name="chief_complaint"
                    value={formData.chief_complaint}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    rows={2}
                    className={`${getInputClasses('chief_complaint')} resize-none`}
                    placeholder="Patient's main concern or reason for visit"
                    maxLength={500}
                  />
                  {errors.chief_complaint && touched.chief_complaint && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.chief_complaint}
                    </p>
                  )}
                  <p className="text-xs text-gray-500">{(formData.chief_complaint || "").length}/500 characters</p>
                </div>

                {/* Diagnosis */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="diagnosis">
                    Diagnosis <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="diagnosis"
                    name="diagnosis"
                    value={formData.diagnosis}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    rows={3}
                    className={`${getInputClasses('diagnosis')} resize-none`}
                    placeholder="Medical diagnosis and findings"
                    maxLength={1000}
                  />
                  {errors.diagnosis && touched.diagnosis && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.diagnosis}
                    </p>
                  )}
                  <p className="text-xs text-gray-500">{(formData.diagnosis || "").length}/1000 characters</p>
                </div>

                {/* Treatment Plan */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="treatment-plan">
                    Treatment Plan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="treatment-plan"
                    name="treatment_plan"
                    value={formData.treatment_plan}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    rows={3}
                    className={`${getInputClasses('treatment_plan')} resize-none`}
                    placeholder="Prescribed treatment, medications, and recommendations"
                    maxLength={1000}
                  />
                  {errors.treatment_plan && touched.treatment_plan && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.treatment_plan}
                    </p>
                  )}
                  <p className="text-xs text-gray-500">{(formData.treatment_plan || "").length}/1000 characters</p>
                </div>
              </div>
            </div>

            {/* Vital Signs */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <HeartIcon className="h-4 w-4" />
                Vital Signs & Measurements
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Temperature */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="temperature">
                    Temperature (°C)
                  </label>
                  <input
                    id="temperature"
                    type="number"
                    name="temperature"
                    value={formData.temperature}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    step="0.1"
                    min="30"
                    max="45"
                    className={getInputClasses('temperature')}
                    placeholder="36.5"
                  />
                  {errors.temperature && touched.temperature && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.temperature}
                    </p>
                  )}
                </div>

                {/* Blood Pressure Systolic */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="bp-systolic">
                    Systolic BP (mmHg)
                  </label>
                  <input
                    id="bp-systolic"
                    type="number"
                    name="blood_pressure_systolic"
                    value={formData.blood_pressure_systolic}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    min="70"
                    max="250"
                    className={getInputClasses('blood_pressure_systolic')}
                    placeholder="120"
                  />
                  {errors.blood_pressure_systolic && touched.blood_pressure_systolic && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.blood_pressure_systolic}
                    </p>
                  )}
                </div>

                {/* Blood Pressure Diastolic */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="bp-diastolic">
                    Diastolic BP (mmHg)
                  </label>
                  <input
                    id="bp-diastolic"
                    type="number"
                    name="blood_pressure_diastolic"
                    value={formData.blood_pressure_diastolic}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    min="40"
                    max="150"
                    className={getInputClasses('blood_pressure_diastolic')}
                    placeholder="80"
                  />
                  {errors.blood_pressure_diastolic && touched.blood_pressure_diastolic && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.blood_pressure_diastolic}
                    </p>
                  )}
                </div>

                {/* Heart Rate */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="heart-rate">
                    Heart Rate (bpm)
                  </label>
                  <input
                    id="heart-rate"
                    type="number"
                    name="heart_rate"
                    value={formData.heart_rate}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    min="30"
                    max="200"
                    className={getInputClasses('heart_rate')}
                    placeholder="72"
                  />
                  {errors.heart_rate && touched.heart_rate && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.heart_rate}
                    </p>
                  )}
                </div>

                {/* Weight */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="weight">
                    Weight (kg)
                  </label>
                  <input
                    id="weight"
                    type="number"
                    name="weight"
                    value={formData.weight}
                    onChange={handleChange}
                    step="0.1"
                    min="0"
                    max="500"
                    className={getInputClasses('weight')}
                    placeholder="70.5"
                  />
                </div>

                {/* Height */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="height">
                    Height (cm)
                  </label>
                  <input
                    id="height"
                    type="number"
                    name="height"
                    value={formData.height}
                    onChange={handleChange}
                    step="0.1"
                    min="0"
                    max="250"
                    className={getInputClasses('height')}
                    placeholder="175"
                  />
                </div>
              </div>
            </div>

            {/* Follow-up & Additional Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClockIcon className="h-4 w-4" />
                Follow-up & Additional Information
              </h4>

              <div className="space-y-4">
                {/* Notes */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700" htmlFor="notes">
                    Doctor's Notes
                  </label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none"
                    placeholder="Additional observations, patient instructions, etc."
                    maxLength={1000}
                  />
                  <p className="text-xs text-gray-500">{(formData.notes || "").length}/1000 characters</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Next Appointment */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700" htmlFor="next-appointment">
                      Next Follow-up Date
                    </label>
                    <div className="relative">
                      <input
                        id="next-appointment"
                        type="date"
                        name="next_appointment"
                        value={formData.next_appointment}
                        onChange={handleChange}
                        min={new Date().toISOString().split('T')[0]}
                        className={`${getInputClasses('next_appointment')} pl-10`}
                      />
                      <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    </div>
                  </div>

                  {/* File Upload */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700" htmlFor="file-upload">
                      Medical Record File
                      <span className="text-gray-500 font-normal ml-1">(PDF or Image, max 10MB)</span>
                    </label>
                    <input
                      id="file-upload"
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                      className="w-full text-sm py-2 px-3 border border-gray-300 rounded-lg text-gray-700 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    />
                    {fileError && (
                      <p className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {fileError}
                      </p>
                    )}
                    {(filePreview || medicalRecord?.file) && (
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-3 mt-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <DocumentTextIcon className="h-4 w-4 text-green-600" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-green-900 truncate">
                                {filePreview?.name || medicalRecord?.file.split('/').pop()}
                              </p>
                              <p className="text-xs text-green-700">
                                {filePreview ? formatFileSize(filePreview.size) : "Existing file"}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, file: null }));
                              setFilePreview(null);
                              setFileError("");
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className="p-1 hover:bg-green-200 rounded-full transition-colors"
                          >
                            <XMarkIcon className="h-4 w-4 text-green-600" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Settings */}
                <div className="space-y-3">
                  <h5 className="text-sm font-medium text-gray-700">Record Status</h5>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center text-sm text-gray-700">
                      <input
                        type="checkbox"
                        name="is_confidential"
                        checked={formData.is_confidential}
                        onChange={handleChange}
                        className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                      />
                      <span className="ml-2">Mark as Confidential</span>
                    </label>
                    <label className="flex items-center text-sm text-gray-700">
                      <input
                        type="checkbox"
                        name="is_completed"
                        checked={formData.is_completed}
                        onChange={handleChange}
                        className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                      />
                      <span className="ml-2">Mark Visit as Completed</span>
                    </label>
                    <label className="flex items-center text-sm text-gray-700">
                      <input
                        type="checkbox"
                        name="is_active"
                        checked={formData.is_active}
                        onChange={handleChange}
                        className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                      />
                      <span className="ml-2">Active Record</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Medical Record Guidelines
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Complete patient assessment documentation ✓ Accurate vital signs recording ✓ Comprehensive treatment planning ✓ Secure patient data handling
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
              disabled={isLoading}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isLoading || Object.keys(errors).length > 0 || fileError}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {medicalRecord ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  {medicalRecord ? <PencilIcon className="h-4 w-4" /> : <PlusCircleIcon className="h-4 w-4" />}
                  {medicalRecord ? "Update Medical Record" : "Create Medical Record"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicalRecordCreate;
