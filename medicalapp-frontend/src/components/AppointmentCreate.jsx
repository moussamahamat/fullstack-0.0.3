import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  Calendar, Clock, User, Stethoscope, CheckCircle,
  ChevronRight, ChevronLeft, Loader2, AlertCircle, XCircle,
  Star, X, Search, Heart, Baby, Flower, ShieldCheck, Award,
  MapPin, Mail, CheckCircle2, ChevronDown,
  Badge, Users, Calendar as CalendarIcon, FileText,
  Info
} from 'lucide-react';
import {
  useGetDoctorsQuery,
  useGetDoctorAvailabilityQuery,
} from '../store/slices/doctorApi';
import { useGetServiceTypesQuery } from '../store/slices/serviceTypesApi';
import { useCreateAppointmentMutation } from '../store/slices/appointmentApi';
import { useGetPatientsQuery } from '../store/slices/patientApi';
import { useGetDoctorMedicalRecordsQuery } from '../store/slices/medicalRecordApi';
import { useGetAppointmentsQuery } from '../store/slices/appointmentApi';
import { skipToken } from '@reduxjs/toolkit/query';
import useClickOutside from "../hooks/useClickOutside";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { sanitizeErrorMessage } from "../utils/sanitize";

const FORM_STEPS = [
  { id: 1, label: "Service", icon: Stethoscope, description: "Choose your medical service" },
  { id: 2, label: "Doctor", icon: User, description: "Select your preferred doctor" },
  { id: 3, label: "Schedule", icon: Calendar, description: "Pick date and time" },
  { id: 4, label: "Patient", icon: CheckCircle, description: "Select patient and confirm" },
];

const INITIAL_FORM_STATE = {
  patient: '',
  doctor: '',
  service_type: '',
  date: '',
  start_time: '',
  end_time: '',
  additional_info: '',
  want_reminder: true,
  service: '',
  medical_record: '',
  appointment: '',
  auto_linked_records: false,
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const createLocalDate = (year, month, day) => {
  return new Date(year, month, day);
};

const parseLocalDate = (dateString) => {
  if (!dateString) return null;
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const extractErrorMessage = (error) => {
  if (!error?.data) return 'Error booking appointment. Please try again.';
  if (typeof error.data === 'string') return error.data;
  if (error.data.detail) return error.data.detail;
  if (error.data.non_field_errors) return error.data.non_field_errors.join(', ');

  const fieldErrors = [];
  Object.entries(error.data).forEach(([field, errors]) => {
    const errorText = Array.isArray(errors) ? errors.join(', ') : String(errors);
    fieldErrors.push(`${field}: ${errorText}`);
  });

  return fieldErrors.length > 0 ? fieldErrors.join('\n') : 'An error occurred';
};

const getServiceIcon = (serviceName) => {
  const name = serviceName.toLowerCase();
  if (name.includes('cardiology') || name.includes('cardiac') || name.includes('heart')) return Heart;
  if (name.includes('pediatric') || name.includes('child')) return Baby;
  if (name.includes('gynecology') || name.includes('women')) return Flower;
  if (name.includes('dermatology') || name.includes('skin')) return ShieldCheck;
  if (name.includes('orthopedic') || name.includes('bone')) return Award;
  return Stethoscope;
};

const formatDate = (dateString) => {
  const date = parseLocalDate(dateString);
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const formatTime = (timeString) => {
  const [hours, minutes] = timeString.split(':');
  const date = new Date();
  date.setHours(parseInt(hours), parseInt(minutes));
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

const groupBy = (arr, keyFn) =>
  arr.reduce((acc, item) => {
    const key = keyFn(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

// This is a custom toast implementation, replace with centralized one.
// const showToast = (message, type = 'success') => {
//   const wrapper = document.createElement('div');
//   wrapper.className = `fixed top-6 right-6 z-[1000] px-6 py-3 rounded-xl shadow-xl transform transition-all duration-300 ${
//     type === 'success' ? 'bg-green-600' : 'bg-red-600'
//   } text-white`;
//   const row = document.createElement('div');
//   row.className = 'flex items-center gap-3';
//   const icon = document.createElement('div');
//   icon.className = 'w-5 h-5 rounded-full bg-white/20 flex items-center justify-center';
//   icon.textContent = type === 'success' ? '✓' : '✕';
//   const text = document.createElement('span');
//   text.className = 'text-sm font-medium';
//   text.textContent = sanitizeErrorMessage(message);
//   row.appendChild(icon);
//   row.appendChild(text);
//   wrapper.appendChild(row);
//   document.body.appendChild(wrapper);

//   setTimeout(() => {
//     wrapper.style.transform = 'translateX(0)';
//   }, 100);

//   setTimeout(() => {
//     wrapper.style.transform = 'translateX(100%)';
//     setTimeout(() => {
//       if (document.body.contains(wrapper)) {
//         document.body.removeChild(wrapper);
//       }
//     }, 300);
//   }, 3000);
// };

const CalendarPicker = ({ selectedDate, onDateSelect, minDate }) => {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const firstDayOfMonth = createLocalDate(currentYear, currentMonth, 1);
  const lastDayOfMonth = createLocalDate(currentYear, currentMonth + 1, 0);
  const startDate = createLocalDate(currentYear, currentMonth, 1 - firstDayOfMonth.getDay());

  const calendarDays = [];
  const current = new Date(startDate);

  for (let i = 0; i < 42; i++) {
    calendarDays.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const goToPreviousMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const isDateDisabled = (date) => {
    if (!minDate) return false;
    const dateString = getLocalDateString(date);
    return dateString < minDate;
  };

  const isDateSelected = (date) => {
    if (!selectedDate) return false;
    const dateString = getLocalDateString(date);
    return dateString === selectedDate;
  };

  const isToday = (date) => {
    const dateString = getLocalDateString(date);
    const todayString = getLocalDateString(today);
    return dateString === todayString;
  };

  const isCurrentMonth = (date) => {
    return date.getMonth() === currentMonth;
  };

  const handleDateClick = (date) => {
    if (!isDateDisabled(date)) {
      const dateString = getLocalDateString(date);
      onDateSelect(dateString);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={goToPreviousMonth}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
          type="button"
          aria-label="Previous Month"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h3 className="text-lg font-semibold text-gray-900">
          {MONTHS[currentMonth]} {currentYear}
        </h3>
        <button
          onClick={goToNextMonth}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
          type="button"
          aria-label="Next Month"
        >
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAYS.map(day => (
          <div key={day} className="p-2 text-center text-xs font-medium text-gray-600">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((date, index) => {
          const disabled = isDateDisabled(date);
          const selected = isDateSelected(date);
          const todayDate = isToday(date);
          const currentMonthDate = isCurrentMonth(date);

          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => handleDateClick(date)}
              className={`
                p-2 text-sm rounded-full transition-all relative focus:outline-none focus:ring-2 focus:ring-emerald-500
                ${!currentMonthDate ? 'text-gray-400' : 'text-gray-800'}
                ${disabled
                  ? 'cursor-not-allowed text-gray-300'
                  : 'hover:bg-emerald-100 cursor-pointer'
                }
                ${selected
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : ''
                }
                ${todayDate && !selected
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : ''
                }
              `}
              aria-label={`Select ${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`}
            >
              {date.getDate()}
              {todayDate && !selected && (
                <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-emerald-600 rounded-full"></div>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-6 mt-4 text-xs text-gray-600">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-emerald-50 rounded-full"></div>
          <span>Today</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-emerald-600 rounded-full"></div>
          <span>Selected</span>
        </div>
      </div>
    </div>
  );
};

const AppointmentCreate = ({ closeModal }) => {
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [serviceSearchTerm, setServiceSearchTerm] = useState('');
  const [doctorSearchTerm, setDoctorSearchTerm] = useState('');
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);
  const patientInputRef = useRef(null);
  const serviceSearchRef = useRef(null);
  const doctorSearchRef = useRef(null);
  const scheduleContainerRef = useRef(null);
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);
  useClickOutside(patientInputRef, () => setPatientDropdownOpen(false));

  const { data: doctors = [], isLoading: doctorsLoading, error: doctorsError } = useGetDoctorsQuery();
  const { data: serviceTypes = [], isLoading: serviceTypesLoading, error: serviceTypesError } = useGetServiceTypesQuery();
  const { data: patients = [], isLoading: patientsLoading, error: patientsError } = useGetPatientsQuery();
  const [createAppointment, { isLoading: creatingAppointment }] = useCreateAppointmentMutation();
  const { data: medicalRecords = [], isLoading: loadingMedicalRecords } = useGetDoctorMedicalRecordsQuery(
    formData.doctor, {
      skip: !formData.doctor
    }
  );
  // Normalize potential paginated/object response to a flat array for safe usage
  const medicalRecordsList = useMemo(() => {
    if (Array.isArray(medicalRecords)) return medicalRecords;
    if (medicalRecords && Array.isArray(medicalRecords.results)) return medicalRecords.results;
    return [];
  }, [medicalRecords]);
  const { data: appointments = [], isLoading: loadingAppointments } = useGetAppointmentsQuery(
    formData.patient, {
      skip: !formData.patient
    }
  );
  const {
    data: availability,
    error: availabilityError,
    isFetching: isFetchingAvailability,
    refetch: refetchAvailability,
  } = useGetDoctorAvailabilityQuery(
    formData.doctor && formData.date && formData.service_type
      ? {
          doctorId: parseInt(formData.doctor),
          date: formData.date,
          serviceId: parseInt(formData.service_type)
        }
      : skipToken,
    {
      // Ensure fresh data when form fields change
      refetchOnMountOrArgChange: true,
      // Keep availability data up to date
      refetchOnFocus: true,
    }
  );

  const filteredServices = useMemo(() => {
    // Handle paginated response - access results array
    const serviceTypesList = serviceTypes?.results || serviceTypes || [];
    const doctorsList = doctors?.results || doctors || [];
    
    if (!Array.isArray(serviceTypesList)) return [];
    if (!serviceSearchTerm.trim()) return serviceTypesList;
    
    const searchTerm = serviceSearchTerm.toLowerCase();
    return serviceTypesList.filter((service) => {
      const serviceMatch =
        service.name.toLowerCase().includes(searchTerm) ||
        service.description?.toLowerCase().includes(searchTerm) ||
        service.department_name?.toLowerCase().includes(searchTerm);
      
      const departmentDoctors = Array.isArray(doctorsList) ? doctorsList.filter((doctor) =>
        String(doctor.department) === String(service.department)
      ) : [];
      
      const doctorMatch = departmentDoctors.some((doctor) =>
        `${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchTerm) ||
        `Dr. ${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchTerm) ||
        doctor.first_name.toLowerCase().includes(searchTerm) ||
        doctor.last_name.toLowerCase().includes(searchTerm) ||
        doctor.specialization?.toLowerCase().includes(searchTerm) ||
        doctor.license_number?.toLowerCase().includes(searchTerm)
      );
      return serviceMatch || doctorMatch;
    });
  }, [serviceTypes, serviceSearchTerm, doctors]);

  const filteredPatients = useMemo(() => {
    // Handle paginated response - access results array
    const patientsList = patients?.results || patients || [];
    if (!Array.isArray(patientsList)) return [];
    if (!patientSearchTerm.trim()) return patientsList;
    const searchTerm = patientSearchTerm.toLowerCase();
    return patientsList.filter((patient) =>
      `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm) ||
      patient.email?.toLowerCase().includes(searchTerm) ||
      patient.phone?.includes(searchTerm)
    );
  }, [patients, patientSearchTerm]);

  const filteredDoctors = useMemo(() => {
    if (!formData.service_type) return [];
    // Handle paginated response - access results array
    const serviceTypesList = serviceTypes?.results || serviceTypes || [];
    const selectedService = Array.isArray(serviceTypesList) ? serviceTypesList.find((s) => String(s.id) === String(formData.service_type)) : null;
    if (!selectedService) return [];
    const departmentId = selectedService.department;
    if (!departmentId) return [];
    const doctorsList = doctors?.results || doctors || [];
    let filtered = Array.isArray(doctorsList) ? doctorsList.filter((doctor) => {
      const doctorDepartmentId = doctor.department;
      return String(doctorDepartmentId) === String(departmentId);
    }) : [];
    if (doctorSearchTerm.trim()) {
      const searchTerm = doctorSearchTerm.toLowerCase();
      filtered = filtered.filter((doctor) =>
        `${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchTerm) ||
        doctor.specialization?.toLowerCase().includes(searchTerm) ||
        doctor.department_name?.toLowerCase().includes(searchTerm) ||
        doctor.license_number?.toLowerCase().includes(searchTerm)
      );
    }
    filtered.sort((a, b) =>
      `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`)
    );
    return filtered;
  }, [formData.service_type, doctors, serviceTypes, doctorSearchTerm]);

  const selectedDoctor = useMemo(() => {
    // Handle paginated response - access results array
    const doctorsList = doctors?.results || doctors || [];
    if (!Array.isArray(doctorsList)) return null;
    return doctorsList.find((d) => String(d.id) === String(formData.doctor));
  }, [doctors, formData.doctor]);

  const selectedService = useMemo(() => {
    // Handle paginated response - access results array
    const serviceTypesList = serviceTypes?.results || serviceTypes || [];
    if (!Array.isArray(serviceTypesList)) return null;
    return serviceTypesList.find((s) => String(s.id) === String(formData.service_type));
  }, [serviceTypes, formData.service_type]);

  const selectedPatient = useMemo(() => {
    // Handle paginated response - access results array
    const patientsList = patients?.results || patients || [];
    if (!Array.isArray(patientsList)) return null;
    return patientsList.find((p) => String(p.id) === String(formData.patient));
  }, [patients, formData.patient]);

  const selectedMedicalRecord = useMemo(() => {
    // Handle paginated response - access results array
    const recordsList = medicalRecordsList?.results || medicalRecordsList || [];
    if (!Array.isArray(recordsList)) return null;
    return recordsList.find(r => r.id?.toString() === formData.medical_record?.toString());
  }, [medicalRecordsList, formData.medical_record]);

  const selectedAppointment = useMemo(() => {
    // Handle paginated response - access results array
    const appointmentsList = appointments?.results || appointments || [];
    if (!Array.isArray(appointmentsList)) return null;
    return appointmentsList.find(a => a.id.toString() === formData.appointment.toString());
  }, [appointments, formData.appointment]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const newFormData = { ...prev, [field]: value };
      if (field === 'service_type' && value) {
        // Handle paginated response - access results array
        const serviceTypesList = serviceTypes?.results || serviceTypes || [];
        const service = Array.isArray(serviceTypesList) ? serviceTypesList.find((s) => String(s.id) === String(value)) : null;
        if (service?.department) {
          newFormData.service = String(service.department);
        }
        newFormData.doctor = '';
        setDoctorSearchTerm('');
      }
      return newFormData;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (['doctor', 'date', 'service_type'].includes(field)) {
      setFormData((prev) => ({ ...prev, start_time: '', end_time: '' }));
      setSelectedSlot(null);
    }
  };

  const handlePatientSelection = (patient) => {
    const patientRecords = medicalRecordsList.filter(r => r.patient?.toString() === patient.id?.toString());
    // Handle paginated response - extract results array
    const appointmentsList = appointments?.results || appointments || [];
    const patientAppointments = Array.isArray(appointmentsList) ? appointmentsList.filter(a => a.patient.toString() === patient.id.toString()) : [];
    const recentRecord = patientRecords.sort((a, b) =>
      new Date(b.visit_date) - new Date(a.visit_date)
    )[0];
    const recentAppointment = patientAppointments.sort((a, b) =>
      new Date(b.date) - new Date(a.date)
    )[0];
    setFormData(prev => ({
      ...prev,
      patient: patient.id,
      medical_record: recentRecord?.id || "",
      appointment: recentAppointment?.id || "",
      auto_linked_records: !!(recentRecord || recentAppointment)
    }));
    setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setPatientDropdownOpen(false);
  };

  const handleServiceSelection = (serviceId) => {
    handleInputChange('service_type', serviceId);
  };

  const handleDoctorSelection = (doctorId) => {
    // Handle paginated response - access results array
    const doctorsList = doctors?.results || doctors || [];
    const doctor = Array.isArray(doctorsList) ? doctorsList.find((d) => String(d.id) === String(doctorId)) : null;
    if (!doctor) return;
    setFormData(prev => ({
      ...prev,
      doctor: doctorId,
      date: '',
      start_time: '',
      end_time: ''
    }));
    setSelectedSlot(null);
    setDoctorSearchTerm('');
  };

  const handleDateSelect = (date) => {
    handleInputChange('date', date);
  };

  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
    setFormData((prev) => ({
      ...prev,
      start_time: slot.start_time,
      end_time: slot.end_time,
    }));
  };

  const handlePatientInputFocus = () => {
    setPatientDropdownOpen(true);
  };

  const handlePatientSearchChange = (e) => {
    setPatientSearchTerm(e.target.value);
    setPatientDropdownOpen(true);
    if (selectedPatient && !`${selectedPatient.first_name} ${selectedPatient.last_name}`.toLowerCase().includes(e.target.value.toLowerCase())) {
      setFormData(prev => ({
        ...prev,
        patient: '',
        medical_record: '',
        appointment: '',
        auto_linked_records: false
      }));
    }
  };

  const validateStep = useCallback((stepNumber) => {
    const newErrors = {};
    if (stepNumber === 1) {
      if (!formData.service_type) newErrors.service_type = 'Please select a service type';
    }
    if (stepNumber === 2) {
      if (!formData.doctor) newErrors.doctor = 'Please select a doctor';
    }
    if (stepNumber === 3) {
      if (!formData.date) newErrors.date = 'Please select a date';
      if (!formData.start_time) newErrors.start_time = 'Please select a time slot';
    }
    if (stepNumber === 4) {
      if (!formData.patient) newErrors.patient = 'Please select a patient';
    }
    setErrors(newErrors);
    return newErrors;
  }, [formData]);

  const focusFirstInvalid = useCallback((stepNumber, errs) => {
    const focusSchedule = () => {
      if (scheduleContainerRef.current) {
        scheduleContainerRef.current.tabIndex = -1;
        scheduleContainerRef.current.focus();
        scheduleContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    if (stepNumber === 1 && errs.service_type) {
      serviceSearchRef.current?.focus();
    } else if (stepNumber === 2 && errs.doctor) {
      doctorSearchRef.current?.focus();
    } else if (stepNumber === 3 && (errs.date || errs.start_time)) {
      focusSchedule();
    } else if (stepNumber === 4 && errs.patient) {
      patientInputRef.current?.focus();
    }
  }, []);

  const handleNext = () => {
    const newErrors = validateStep(currentStep);
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep((prev) => prev + 1);
    } else {
      focusFirstInvalid(currentStep, newErrors);
    }
  };

  const handlePrevious = () => {
    setCurrentStep((prev) => prev - 1);
    setErrors({});
  };

  const handleSubmit = async () => {
    const newErrors = validateStep(4);
    if (Object.keys(newErrors).length > 0) {
      focusFirstInvalid(4, newErrors);
      return;
    }
    try {
      const appointmentData = {
        patient: parseInt(formData.patient),
        doctor: parseInt(formData.doctor),
        service_type: parseInt(formData.service_type),
        date: formData.date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        want_reminder: formData.want_reminder,
        status: 1,
        ...(formData.additional_info?.trim() && { additional_info: formData.additional_info.trim() }),
        ...(formData.service && { service: parseInt(formData.service) }),
      };
      await createAppointment(appointmentData).unwrap();
      showSuccess('Appointment scheduled successfully! Medical record will be auto-created.');
      resetForm();
      closeModal();
    } catch (error) {
      // Map backend field errors if present
      if (error?.data && typeof error.data === 'object' && !Array.isArray(error.data)) {
        const backendErrs = {};
        Object.keys(error.data).forEach((k) => {
          const v = error.data[k];
          backendErrs[k] = Array.isArray(v) ? v.join(', ') : String(v);
        });
        if (Object.keys(backendErrs).length > 0) {
          setErrors((prev) => ({ ...prev, ...backendErrs }));
          // Navigate to relevant step based on first field error
          const fieldToStep = {
            service_type: 1,
            doctor: 2,
            date: 3,
            start_time: 3,
            end_time: 3,
            patient: 4,
          };
          const firstField = Object.keys(backendErrs)[0];
          if (fieldToStep[firstField]) {
            setCurrentStep(fieldToStep[firstField]);
            focusFirstInvalid(fieldToStep[firstField], backendErrs);
          }
        }
      }
      showError(sanitizeErrorMessage(extractErrorMessage(error)));
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM_STATE);
    setCurrentStep(1);
    setSelectedSlot(null);
    setErrors({});
    setServiceSearchTerm('');
    setDoctorSearchTerm('');
    setPatientSearchTerm('');
    setPatientDropdownOpen(false);
  };

  const handleClose = () => {
    resetForm();
    closeModal();
  };

  useEffect(() => {
    if (selectedPatient && !patientSearchTerm) {
      setPatientSearchTerm(`${selectedPatient.first_name} ${selectedPatient.last_name}`);
    }
  }, [selectedPatient]);

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-gray-900">Select Your Medical Service</h2>
        <p className="text-sm text-gray-600">Choose the type of care you need</p>
      </div>
      <div className="space-y-4" ref={scheduleContainerRef}>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-500" />
          </div>
          <input
            type="text"
            placeholder="Search services or doctors..."
            value={serviceSearchTerm}
            onChange={(e) => setServiceSearchTerm(e.target.value)}
            className={`w-full pl-12 pr-10 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm shadow-sm ${errors.service_type ? 'border-red-500' : 'border-gray-300'}`}
            aria-label="Search services"
            aria-invalid={!!errors.service_type}
            aria-describedby={errors.service_type ? 'service_type-error' : undefined}
            ref={serviceSearchRef}
          />
          {serviceSearchTerm && (
            <button
              onClick={() => setServiceSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center"
              aria-label="Clear search"
            >
              <X className="h-5 w-5 text-gray-500 hover:text-gray-700" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((service) => {
            const ServiceIcon = getServiceIcon(service.name);
            const isSelected = formData.service_type === String(service.id);
            return (
              <div
                key={service.id}
                onClick={() => handleServiceSelection(String(service.id))}
                className={`relative bg-white border rounded-xl p-6 cursor-pointer hover:shadow-md transition-all duration-200 ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50 shadow-md'
                    : 'border-gray-200 hover:border-emerald-300'
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleServiceSelection(String(service.id))}
                aria-label={`Select ${service.name} service`}
              >
                {isSelected && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                )}
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isSelected
                      ? 'bg-emerald-600'
                      : 'bg-gradient-to-br from-emerald-100 to-emerald-200'
                  }`}>
                    <ServiceIcon className={`w-6 h-6 ${isSelected ? 'text-white' : 'text-emerald-600'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm mb-1">{service.name}</h4>
                    <p className="text-emerald-600 font-medium text-sm mb-2">{service.department_name}</p>
                    <p className="text-xs text-gray-600 line-clamp-2 capitalize truncate">{service.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Users className="w-4 h-4 text-gray-500" />
                      <span className="text-xs text-gray-600">
                        {Array.isArray(doctors?.results || doctors) ? (doctors?.results || doctors).filter(doc => String(doc.department) === String(service.department)).length : 0} doctors
                      </span>
                    </div>
                  </div>
                  {service.cost && (
                    <div className="text-right flex-shrink-0">
                      <div className="bg-emerald-100 rounded-lg p-2 text-center">
                        <p className="text-xs text-emerald-700 font-medium">Starting at</p>
                        <p className="text-base font-bold text-emerald-800">{service.cost}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button
                    className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                      isSelected
                        ? 'btn-emerald'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:shadow-sm'
                    }`}
                    aria-label={isSelected ? `${service.name} selected` : `Select ${service.name}`}
                  >
                    {isSelected ? (
                      <span className="flex items-center justify-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Selected
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <Stethoscope className="w-4 h-4" />
                        Choose Service
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {errors.service_type && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p id="service_type-error" className="text-red-700 text-sm">{errors.service_type}</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-gray-900">Choose Your Doctor</h2>
        <p className="text-sm text-gray-600">
          {filteredDoctors.length} doctors in {selectedService?.department_name}
        </p>
      </div>
      <div className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-500" />
          </div>
          <input
            type="text"
            placeholder="Search by name or specialization..."
            value={doctorSearchTerm}
            onChange={(e) => setDoctorSearchTerm(e.target.value)}
            className={`w-full pl-12 pr-10 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm shadow-sm ${errors.doctor ? 'border-red-500' : 'border-gray-300'}`}
            aria-label="Search doctors"
            aria-invalid={!!errors.doctor}
            aria-describedby={errors.doctor ? 'doctor-error' : undefined}
            ref={doctorSearchRef}
          />
          {doctorSearchTerm && (
            <button
              onClick={() => setDoctorSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center"
              aria-label="Clear search"
            >
              <X className="h-5 w-5 text-gray-500 hover:text-gray-700" />
            </button>
          )}
        </div>
        {doctorSearchTerm && (
          <div className="text-sm text-gray-600">
            Showing {filteredDoctors.length} of {doctors.filter(d =>
              String(d.department) === String(selectedService?.department)
            ).length} doctors
          </div>
        )}
        {errors.doctor && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p id="doctor-error" className="text-red-700 text-sm">{errors.doctor}</p>
          </div>
        )}
        {filteredDoctors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDoctors.map((doctor) => {
              const isSelected = formData.doctor === String(doctor.id);
              return (
                <div
                  key={doctor.id}
                  onClick={() => handleDoctorSelection(String(doctor.id))}
                  className={`relative bg-white border rounded-xl p-6 cursor-pointer hover:shadow-md transition-all duration-200 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50 shadow-md'
                      : 'border-gray-200 hover:border-emerald-300'
                  }`}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleDoctorSelection(String(doctor.id))}
                  aria-label={`Select Dr. ${doctor.first_name} ${doctor.last_name}`}
                >
                  {isSelected && (
                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      isSelected
                        ? 'bg-emerald-600'
                        : 'bg-gradient-to-br from-emerald-100 to-emerald-200'
                    }`}>
                      <User className={`w-6 h-6 ${isSelected ? 'text-white' : 'text-emerald-600'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900 text-sm">
                          Dr. {doctor.first_name} {doctor.last_name}
                        </h4>
                        {doctor.license_number && (
                          <Badge className="w-4 h-4 text-emerald-600" title="Verified Doctor" />
                        )}
                      </div>
                      <p className="text-emerald-600 font-medium text-sm mb-2">
                        {doctor.specialization || 'General Practice'}
                      </p>
                      <div className="space-y-1 mb-3">
                        {doctor.address && (
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                            <span className="text-xs text-gray-600 line-clamp-1">{doctor.address}</span>
                          </div>
                        )}
                        {doctor.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4 text-gray-500" />
                            <span className="text-xs text-gray-600">{doctor.phone}</span>
                          </div>
                        )}
                        {doctor.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4 text-gray-500" />
                            <span className="text-xs text-gray-600">{doctor.email}</span>
                          </div>
                        )}
                      </div>
                      {doctor.next_available && (
                        <div className="flex items-center gap-2 mb-3">
                          <CalendarIcon className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs text-emerald-600 font-medium">
                            Next available: {doctor.next_available}
                          </span>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1 mb-3">
                        {doctor.languages && (
                          <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs">
                            {doctor.languages}
                          </span>
                        )}
                        {doctor.is_online_consultation && (
                          <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">
                            Online Available
                          </span>
                        )}
                        {doctor.is_emergency_available && (
                          <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-xs">
                            Emergency
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isSelected
                          ? 'btn-emerald'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:shadow-sm'
                      }`}
                      aria-label={isSelected ? `Dr. ${doctor.last_name} selected` : `Select Dr. ${doctor.last_name}`}
                    >
                      {isSelected ? (
                        <span className="flex items-center justify-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Selected
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <CalendarIcon className="w-4 h-4" />
                          Book with Dr. {doctor.last_name}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-50 rounded-xl">
            <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Doctors Found</h3>
            <p className="text-gray-600 mb-4">
              {doctorSearchTerm
                ? 'Try adjusting your search'
                : 'No doctors available for this service'
              }
            </p>
            {doctorSearchTerm && (
              <button
                onClick={() => setDoctorSearchTerm('')}
                className="text-emerald-600 hover:text-emerald-700 font-medium text-sm"
                aria-label="Clear search"
              >
                Clear search
              </button>
            )}
          </div>
        )}
        {errors.doctor && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-700 text-sm">{errors.doctor}</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-gray-900">Schedule Your Appointment</h2>
        <p className="text-sm text-gray-600">Available slots with Dr. {selectedDoctor?.first_name} {selectedDoctor?.last_name}</p>
      </div>
      <div className="space-y-4">
        <div className="rounded-xl">
          <div className="flex items-center mb-4">
            <Calendar className="w-5 h-5 mr-2 text-emerald-600" />
            <h3 className="text-base font-medium text-gray-900">Select Date</h3>
          </div>
          <CalendarPicker
            selectedDate={formData.date}
            onDateSelect={handleDateSelect}
            minDate={getLocalDateString(new Date())}
          />
          {errors.date && (
            <div className="flex items-center gap-2 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-700 text-sm">{errors.date}</p>
            </div>
          )}
        </div>
        {formData.date && (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-base font-medium text-gray-900">Available Time Slots</h3>
                <p className="text-sm text-gray-600">{formatDate(formData.date)}</p>
              </div>
            </div>
            {isFetchingAvailability ? (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center mb-3">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
                <p className="text-gray-600 text-sm">Loading available slots...</p>
              </div>
            ) : availabilityError ? (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="text-red-700 text-sm">Unable to load availability</span>
              </div>
            ) : availability ? (
              <div className="space-y-4">
                {availability.available_slots?.length > 0 ? (
                  <>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                      {availability.available_slots.map((slot, idx) => {
                        const isSelected = selectedSlot?.start_time === slot.start_time;
                        const now = new Date();
                        const isToday = formData.date === getLocalDateString(new Date());
                        const slotTime = new Date(`${formData.date}T${slot.start_time}`);
                        const isPast = isToday && slotTime <= now;
                        return (
                          <button
                            key={`available-${idx}`}
                            type="button"
                            onClick={() => !isPast && handleSlotSelect(slot)}
                            disabled={isPast}
                            className={`p-2 text-sm font-medium border rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                              isPast
                                ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-gray-800 border-gray-200 hover:border-emerald-300 hover:bg-emerald-100'
                            }`}
                            aria-label={`Select time slot ${formatTime(slot.start_time)}`}
                          >
                            {formatTime(slot.start_time)}
                          </button>
                        );
                      })}
                    </div>
                    {availability.booked_appointments?.length > 0 && (
                      <div className="border-t border-gray-200 pt-4">
                        <div className="flex items-center gap-2 mb-3">
                          <AlertCircle className="w-5 h-5 text-gray-500" />
                          <h4 className="text-sm font-medium text-gray-700">Unavailable Times</h4>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                          {availability.booked_appointments.map((appointment, idx) => (
                            <div
                              key={`booked-${idx}`}
                              className="p-2 text-sm text-center bg-red-50 text-red-600 border border-red-200 rounded-lg cursor-not-allowed"
                              aria-label={`Booked time slot ${formatTime(appointment.start_time)}`}
                            >
                              <div className="font-medium">{formatTime(appointment.start_time)}</div>
                              <div className="text-xs">Booked</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8 bg-gray-50 rounded-xl">
                    <XCircle className="mx-auto h-10 w-10 text-gray-400 mb-3" />
                    <h4 className="text-base font-medium text-gray-900 mb-2">No Available Times</h4>
                    <p className="text-sm text-gray-600">Try selecting a different date</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 rounded-xl">
                <Clock className="mx-auto h-10 w-10 text-gray-400 mb-3" />
                <p className="text-sm text-gray-600">Select a date to view available times</p>
              </div>
            )}
            {errors.start_time && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl mt-4">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="text-red-700 text-sm">{errors.start_time}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold text-gray-900">Confirm Your Appointment</h2>
        <p className="text-sm text-gray-600">Select patient and review details</p>
      </div>
      <div className="space-y-6">
        <div className="bg-emerald-50 rounded-xl p-6">
          <label className="block text-base font-medium text-gray-900 mb-3 flex items-center">
            <User className="w-5 h-5 mr-2 text-emerald-600" />
            Select Patient
          </label>
          <div className="relative" ref={patientInputRef}>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-500" />
              </div>
              <input
                type="text"
                placeholder="Search for a patient..."
                value={patientSearchTerm}
                onChange={handlePatientSearchChange}
                onFocus={handlePatientInputFocus}
                className={`w-full pl-12 pr-10 py-3 border ${
                  errors.patient ? 'border-red-300 focus:ring-red-500 focus:border-red-500' :
                  'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'
                } rounded-xl text-sm shadow-sm`}
                aria-label="Search patients"
              />
              {patientSearchTerm && (
                <button
                  onClick={() => {
                    setPatientSearchTerm('');
                    setFormData(prev => ({
                      ...prev,
                      patient: '',
                      medical_record: '',
                      appointment: '',
                      auto_linked_records: false
                    }));
                  }}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center"
                  aria-label="Clear patient search"
                >
                  <X className="h-5 w-5 text-gray-500 hover:text-gray-700" />
                </button>
              )}
            </div>
            {patientDropdownOpen && filteredPatients.length > 0 && (
              <div className="absolute z-20 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {filteredPatients.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => handlePatientSelection(patient)}
                    className={`p-4 hover:bg-emerald-50 cursor-pointer ${
                      formData.patient === String(patient.id) ? 'bg-emerald-50' : ''
                    }`}
                    role="option"
                    aria-selected={formData.patient === String(patient.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-sm text-gray-900">
                          {patient.first_name} {patient.last_name}
                        </div>
                        <div className="text-xs space-y-1 mt-1">
                          {patient.email && (
                            <div className="text-gray-600 flex items-center">
                              <Mail className="w-4 h-4 mr-1" />
                              {patient.email}
                            </div>
                          )}
                          {patient.phone && (
                            <div className="text-gray-600 flex items-center">
                              <Phone className="w-4 h-4 mr-1" />
                              {patient.phone}
                            </div>
                          )}
                        </div>
                      </div>
                      {formData.patient === String(patient.id) && (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {patientDropdownOpen && filteredPatients.length === 0 && (
              <div className="absolute z-20 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg p-4 text-center text-sm text-gray-600">
                No patients found. Try a different search.
              </div>
            )}
          </div>
          {errors.patient && (
            <div className="flex items-center gap-2 mt-3 p-3 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-700 text-sm">{errors.patient}</p>
            </div>
          )}
        </div>
        {formData.auto_linked_records && (selectedMedicalRecord || selectedAppointment) && (
          <div className="bg-blue-50 rounded-xl p-6">
            <div className="flex items-center mb-4">
              <Info className="w-5 h-5 text-blue-600 mr-2" />
              <h4 className="text-base font-medium text-blue-900">Linked Medical Records</h4>
            </div>
            <p className="text-sm text-blue-800 mb-4">
              The following records were automatically linked to this patient:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedMedicalRecord && (
                <div className="flex items-center gap-3 bg-white p-4 rounded-lg border border-gray-200">
                  <FileText className="h-5 h-5 text-gray-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      Medical Record #{selectedMedicalRecord.id}
                    </p>
                    {selectedMedicalRecord.diagnosis && (
                      <p className="text-xs text-gray-600 truncate">
                        {selectedMedicalRecord.diagnosis}
                      </p>
                    )}
                    <p className="text-xs text-gray-600">
                      {new Date(selectedMedicalRecord.visit_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}
              {selectedAppointment && (
                <div className="flex items-center gap-3 bg-white p-4 rounded-lg border border-gray-200">
                  <CalendarIcon className="h-5 h-5 text-gray-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      Appointment #{selectedAppointment.id}
                    </p>
                    <p className="text-xs text-gray-600 truncate">
                      {new Date(selectedAppointment.date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <label htmlFor="additional_info" className="block text-base font-medium text-gray-900 mb-2">
            Additional Information (Optional)
          </label>
          <textarea
            id="additional_info"
            placeholder="Add any specific concerns or notes..."
            value={formData.additional_info}
            onChange={(e) => handleInputChange('additional_info', e.target.value)}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm shadow-sm resize-none"
            aria-label="Additional information"
          />
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              id="want_reminder"
              type="checkbox"
              checked={formData.want_reminder}
              onChange={(e) => handleInputChange('want_reminder', e.target.checked)}
              className="h-5 w-5 text-emerald-600 focus:ring-emerald-500 rounded"
              aria-checked={formData.want_reminder}
            />
            <span className="text-sm text-gray-900">Send appointment reminders</span>
          </label>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
          <h3 className="text-base font-medium text-gray-900 mb-4 flex items-center">
            <CheckCircle className="w-5 h-5 mr-2 text-emerald-600" />
            Appointment Summary
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-100">
              <span className="text-gray-600">Service:</span>
              <span className="font-medium text-gray-900">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-100">
              <span className="text-gray-600">Doctor:</span>
              <span className="font-medium text-gray-900">Dr. {selectedDoctor?.first_name} {selectedDoctor?.last_name}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-100">
              <span className="text-gray-600">Date:</span>
              <span className="font-medium text-gray-900">{formatDate(formData.date)}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-100">
              <span className="text-gray-600">Time:</span>
              <span className="font-medium text-gray-900">{formatTime(formData.start_time)} - {formatTime(formData.end_time)}</span>
            </div>
            {selectedService?.cost && (
              <div className="flex justify-between items-center text-sm py-2">
                <span className="text-gray-600">Cost:</span>
                <span className="font-medium text-emerald-600">${selectedService.cost}</span>
              </div>
            )}
          </div>
        </div>
        <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 border border-emerald-200 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <FileText className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h4 className="text-base font-medium text-emerald-900 mb-2">
                Medical Record Auto-Creation
              </h4>
              <p className="text-sm text-emerald-800">
                A new medical record will be created for this appointment.
                {formData.auto_linked_records ? ' It will be linked to existing medical history.' : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-300 border border-gray-100"
      >
        <div className="bg-white border-b border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 id="modal-title" className="text-xl font-semibold text-gray-900">Book Appointment</h1>
              <p className="text-sm text-gray-600">Step {currentStep} of {FORM_STEPS.length}</p>
            </div>
            <button
              onClick={handleClose}
              className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
        <div className="bg-white px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {FORM_STEPS.map((step, index) => {
              const StepIcon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              return (
                <React.Fragment key={step.id}>
                  <div className={`flex items-center gap-3 ${
                    isActive ? 'text-emerald-600' : isCompleted ? 'text-emerald-500' : 'text-gray-400'
                  }`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : isCompleted
                          ? 'bg-emerald-100 text-emerald-600'
                          : 'bg-gray-200'
                    }`}>
                      {isCompleted ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        <StepIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="hidden lg:block">
                      <p className="text-sm font-medium">{step.label}</p>
                      <p className="text-xs text-gray-600">{step.description}</p>
                    </div>
                  </div>
                  {index < FORM_STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 ${
                      isCompleted ? 'bg-emerald-300' : 'bg-gray-300'
                    }`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          {renderStepContent()}
        </div>
        <div className="bg-gray-50 p-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label="Previous step"
            >
              <ChevronLeft className="w-5 h-5 mr-1" />
              Previous
            </button>
            <div className="flex gap-3">
              {currentStep < FORM_STEPS.length ? (
                <button
                  onClick={handleNext}
                  disabled={!formData.service_type && currentStep === 1 ||
                           !formData.doctor && currentStep === 2 ||
                           (!formData.date || !formData.start_time) && currentStep === 3}
                  className="btn-emerald flex items-center px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Next step"
                >
                  Next
                  <ChevronRight className="w-5 h-5 ml-1" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={creatingAppointment || !formData.patient}
                  className="btn-emerald flex items-center px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Confirm appointment"
                >
                  {creatingAppointment ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-1 animate-spin" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-1" />
                      Confirm Appointment
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentCreate;