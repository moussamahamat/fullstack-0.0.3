import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Calendar, Clock, User, Stethoscope, CheckCircle,
  ChevronRight, ChevronLeft, Loader2, AlertCircle, XCircle,
  Star, X, Search, Heart, Baby, Flower, ShieldCheck, Award,
  MapPin, Phone, Mail, CheckCircle2, ChevronDown,
  Badge, Users, Calendar as CalendarIcon
} from 'lucide-react';
import {
  useGetDoctorsQuery,
  useGetDoctorAvailabilityQuery,
} from '../../store/slices/doctorApi';
import { useGetServiceTypesQuery } from '../../store/slices/serviceTypesApi';
import { useCreateAppointmentMutation } from '../../store/slices/appointmentApi';
import { useGetPatientsQuery } from '../../store/slices/patientApi';
import { skipToken } from '@reduxjs/toolkit/query';
import useClickOutside from "../../hooks/useClickOutside";

const FORM_STEPS = [
  { id: 1, label: "Service", icon: Stethoscope, description: "Choose your medical service" },
  { id: 2, label: "Doctor", icon: User, description: "Select your preferred doctor" },
  { id: 3, label: "Schedule", icon: Calendar, description: "Pick date and time" },
  { id: 4, label: "Confirm", icon: CheckCircle, description: "Review and confirm" },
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
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const createLocalDate = (year, month, day) => new Date(year, month, day);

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

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `fixed top-4 right-4 z-[100] px-4 py-3 rounded-lg text-white shadow-lg transform transition-all duration-300 ${
    type === 'success' ? 'bg-emerald-500' : 'bg-red-500'
  }`;
  toast.innerHTML = `
    <div class="flex items-center space-x-2">
      <div class="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-xs">
        ${type === 'success' ? '✓' : '✕'}
      </div>
      <span class="text-sm font-medium">${message}</span>
    </div>
  `;
  document.body.appendChild(toast);

  setTimeout(() => toast.style.transform = 'translateX(0)', 100);
  setTimeout(() => {
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => document.body.contains(toast) && document.body.removeChild(toast), 300);
  }, 3000);
};

const CalendarPicker = ({ selectedDate, onDateSelect, minDate, availability }) => {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const firstDayOfMonth = createLocalDate(currentYear, currentMonth, 1);
  const startDate = createLocalDate(currentYear, currentMonth, 1 - firstDayOfMonth.getDay());

  const calendarDays = [];
  const current = new Date(startDate);
  for (let i = 0; i < 42; i++) {
    calendarDays.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const goToPreviousMonth = () => {
    setCurrentMonth(prev => (prev === 0 ? 11 : prev - 1));
    if (currentMonth === 0) setCurrentYear(prev => prev - 1);
  };

  const goToNextMonth = () => {
    setCurrentMonth(prev => (prev === 11 ? 0 : prev + 1));
    if (currentMonth === 11) setCurrentYear(prev => prev + 1);
  };

  const isDateDisabled = (date) => minDate && getLocalDateString(date) < minDate;
  const isDateSelected = (date) => selectedDate && getLocalDateString(date) === selectedDate;
  const isToday = (date) => getLocalDateString(date) === getLocalDateString(today);
  const isCurrentMonth = (date) => date.getMonth() === currentMonth;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <button onClick={goToPreviousMonth} className="p-1 hover:bg-gray-100 rounded-md">
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>
        <h3 className="text-sm font-semibold text-gray-900">
          {MONTHS[currentMonth].substring(0, 3)} {currentYear}
        </h3>
        <button onClick={goToNextMonth} className="p-1 hover:bg-gray-100 rounded-md">
          <ChevronRight className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAYS.map(day => (
          <div key={day} className="text-center text-[10px] font-medium text-gray-500">
            {day.substring(0, 1)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((date, index) => {
          const disabled = isDateDisabled(date);
          const selected = isDateSelected(date);
          const todayDate = isToday(date);
          const currentMonthDate = isCurrentMonth(date);
          const dateString = getLocalDateString(date);

          const hasBookedSlots = availability?.booked_appointments?.some(
            appt => appt.date === dateString
          );

          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onDateSelect(dateString)}
              className={`
                relative p-1 text-sm rounded-md transition-all
                ${!currentMonthDate ? 'text-gray-300' : 'text-gray-700'}
                ${disabled ? 'cursor-not-allowed text-gray-300' : 'hover:bg-emerald-50 cursor-pointer'}
                ${selected ? 'bg-emerald-500 text-white hover:bg-emerald-600' : ''}
                ${todayDate && !selected ? 'bg-emerald-100 text-emerald-600 font-medium' : ''}
              `}
            >
              {date.getDate()}
              {hasBookedSlots && currentMonthDate && !selected && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-red-500 rounded-full"></div>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center space-x-3 mt-2 text-[10px] text-gray-500">
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 bg-emerald-100 rounded"></div>
          <span>Today</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 bg-emerald-500 rounded"></div>
          <span>Selected</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 bg-red-500 rounded"></div>
          <span>Booked</span>
        </div>
      </div>
    </div>
  );
};

const AppointmentCreatePatient = () => {
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [serviceSearchTerm, setServiceSearchTerm] = useState('');
  const [doctorSearchTerm, setDoctorSearchTerm] = useState('');
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);
  const patientInputRef = useRef(null);

  useClickOutside(patientInputRef, () => setPatientDropdownOpen(false));

  const { data: doctors = [], isLoading: doctorsLoading } = useGetDoctorsQuery();
  const { data: serviceTypes = [] } = useGetServiceTypesQuery();
  const { data: patients = [] } = useGetPatientsQuery();
  const [createAppointment, { isLoading: creatingAppointment }] = useCreateAppointmentMutation();

  const { data: availability = [], isLoading: loadingAvailability } = useGetDoctorAvailabilityQuery(
    formData.doctor && formData.date && formData.service_type ? {
      doctorId: parseInt(formData.doctor),
      date: formData.date,
      serviceId: parseInt(formData.service_type)
    } : skipToken
  );

  const filteredServices = useMemo(() => {
    if (!serviceSearchTerm.trim()) return serviceTypes;
    const searchTerm = serviceSearchTerm.toLowerCase();
    return serviceTypes.filter((service) => {
      const serviceMatch =
        service.name.toLowerCase().includes(searchTerm) ||
        service.description?.toLowerCase().includes(searchTerm) ||
        service.department_name?.toLowerCase().includes(searchTerm);
      const departmentDoctors = doctors.filter((doctor) => String(doctor.department) === String(service.department));
      const doctorMatch = departmentDoctors.some((doctor) =>
        `${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchTerm) ||
        `Dr. ${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchTerm));
      return serviceMatch || doctorMatch;
    });
  }, [serviceTypes, serviceSearchTerm, doctors]);

  const filteredPatients = useMemo(() => {
    if (!patientSearchTerm.trim()) return patients;
    const searchTerm = patientSearchTerm.toLowerCase();
    return patients.filter((patient) =>
      `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm) ||
      patient.email?.toLowerCase().includes(searchTerm) ||
      patient.phone?.includes(searchTerm)
    );
  }, [patients, patientSearchTerm]);

  const filteredDoctors = useMemo(() => {
    if (!formData.service_type) return [];
    const selectedService = serviceTypes.find((s) => String(s.id) === String(formData.service_type));
    if (!selectedService) return [];
    const departmentId = selectedService.department;
    if (!departmentId) return [];

    let filtered = doctors.filter((doctor) => String(doctor.department) === String(departmentId));
    if (doctorSearchTerm.trim()) {
      const searchTerm = doctorSearchTerm.toLowerCase();
      filtered = filtered.filter((doctor) =>
        `${doctor.first_name} ${doctor.last_name}`.toLowerCase().includes(searchTerm) ||
        doctor.specialization?.toLowerCase().includes(searchTerm));
    }
    filtered.sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`));
    return filtered;
  }, [formData.service_type, doctors, serviceTypes, doctorSearchTerm]);

  const selectedDoctor = useMemo(() => doctors.find((d) => String(d.id) === String(formData.doctor)), [doctors, formData.doctor]);
  const selectedService = useMemo(() => serviceTypes.find((s) => String(s.id) === String(formData.service_type)), [serviceTypes, formData.service_type]);
  const selectedPatient = useMemo(() => patients.find((p) => String(p.id) === String(formData.patient)), [patients, formData.patient]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const newFormData = { ...prev, [field]: value };
      if (field === 'service_type' && value) {
        const service = serviceTypes.find((s) => String(s.id) === String(value));
        if (service?.department) newFormData.service = String(service.department);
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
    handleInputChange('patient', patient.id);
    setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setPatientDropdownOpen(false);
  };

  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
    setFormData((prev) => ({
      ...prev,
      start_time: slot.start_time,
      end_time: slot.end_time,
    }));
  };

  const validateStep = (stepNumber) => {
    const newErrors = {};
    if (stepNumber === 1 && !formData.service_type) newErrors.service_type = 'Please select a service type';
    if (stepNumber === 2 && !formData.doctor) newErrors.doctor = 'Please select a doctor';
    if (stepNumber === 3) {
      if (!formData.date) newErrors.date = 'Please select a date';
      if (!formData.start_time) newErrors.start_time = 'Please select a time slot';
    }
    if (stepNumber === 4 && !formData.patient) newErrors.patient = 'Please select a patient';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => validateStep(currentStep) && setCurrentStep((prev) => prev + 1);
  const handlePrevious = () => setCurrentStep((prev) => prev - 1);

  const handleSubmit = async () => {
    if (!validateStep(4)) return;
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
      showToast('Appointment scheduled successfully!');
      resetForm();
    } catch (error) {
      showToast(extractErrorMessage(error), 'error');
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

  useEffect(() => {
    if (selectedPatient && !patientSearchTerm) {
      setPatientSearchTerm(`${selectedPatient.first_name} ${selectedPatient.last_name}`);
    }
  }, [selectedPatient]);

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-semibold text-gray-800">What type of care do you need?</h2>
        <p className="text-sm text-gray-600">Select a medical service</p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search services..."
            value={serviceSearchTerm}
            onChange={(e) => setServiceSearchTerm(e.target.value)}
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
          />
          {serviceSearchTerm && (
            <button onClick={() => setServiceSearchTerm('')} className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredServices.map((service) => {
            const ServiceIcon = getServiceIcon(service.name);
            const isSelected = formData.service_type === String(service.id);

            return (
              <div
                key={service.id}
                onClick={() => handleInputChange('service_type', String(service.id))}
                className={`relative bg-white border rounded-xl p-5 cursor-pointer hover:shadow-lg transition-all duration-200 ${
                  isSelected ? 'border-emerald-500 bg-emerald-50 shadow-md' : 'border-gray-200 hover:border-emerald-300'
                }`}
              >
                {isSelected && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                )}

                <div className="flex items-start space-x-4">
                  <div className={`w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    isSelected ? 'bg-emerald-500' : 'bg-gradient-to-br from-emerald-100 to-emerald-200'
                  }`}>
                    <ServiceIcon className={`w-8 h-8 ${isSelected ? 'text-white' : 'text-emerald-600'}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-base mb-1">{service.name}</h4>
                    <p className="text-emerald-600 font-medium text-sm mb-3">{service.department_name}</p>
                    <p className="text-xs text-gray-600 line-clamp-2">{service.description}</p>
                    <div className="flex items-center space-x-2 mt-3">
                      <Users className="w-3 h-3 text-gray-500" />
                      <span className="text-xs text-gray-600">
                        {doctors.filter(doc => String(doc.department) === String(service.department)).length} doctors available
                      </span>
                    </div>
                  </div>

                  {service.cost && (
                    <div className="text-right flex-shrink-0">
                      <div className="bg-emerald-100 rounded-lg p-2 text-center">
                        <p className="text-xs text-emerald-600 font-medium">Starting at</p>
                        <p className="text-lg font-bold text-emerald-700">{service.cost}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isSelected ? 'bg-emerald-500 text-white shadow-sm' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:shadow-sm'
                  }`}>
                    {isSelected ? (
                      <span className="flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 mr-2" /> Service Selected
                      </span>
                    ) : (
                      <span className="flex items-center justify-center">
                        <Stethoscope className="w-4 h-4 mr-2" /> Choose Service
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {errors.service_type && (
          <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
            <p className="text-red-700 text-sm">{errors.service_type}</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-semibold text-gray-800">Choose your doctor</h2>
        <p className="text-sm text-gray-600">
          {filteredDoctors.length} available doctors in {selectedService?.department_name}
        </p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search doctors by name, specialization..."
            value={doctorSearchTerm}
            onChange={(e) => setDoctorSearchTerm(e.target.value)}
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
          />
          {doctorSearchTerm && (
            <button onClick={() => setDoctorSearchTerm('')} className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>

        {filteredDoctors.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDoctors.map((doctor) => {
              const isSelected = formData.doctor === String(doctor.id);
              return (
                <div
                  key={doctor.id}
                  onClick={() => handleInputChange('doctor', String(doctor.id))}
                  className={`relative bg-white border rounded-xl p-5 cursor-pointer hover:shadow-lg transition-all duration-200 ${
                    isSelected ? 'border-emerald-500 bg-emerald-50 shadow-md' : 'border-gray-200 hover:border-emerald-300'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  )}

                  <div className="flex items-start space-x-4">
                    <div className={`w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'bg-emerald-500' : 'bg-gradient-to-br from-emerald-100 to-emerald-200'
                    }`}>
                      <User className={`w-8 h-8 ${isSelected ? 'text-white' : 'text-emerald-600'}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-semibold text-gray-900 text-base">
                          Dr. {doctor.first_name} {doctor.last_name}
                        </h4>
                        {doctor.license_number && <Badge className="w-4 h-4 text-emerald-600" />}
                      </div>
                      <p className="text-emerald-600 font-medium text-sm mb-3">
                        {doctor.specialization || 'General Practice'}
                      </p>
                      <div className="space-y-1 mb-3">
                        {doctor.address && (
                          <div className="flex items-start space-x-2">
                            <MapPin className="w-3 h-3 text-gray-500 mt-0.5 flex-shrink-0" />
                            <span className="text-xs text-gray-600 line-clamp-1">{doctor.address}</span>
                          </div>
                        )}
                        {doctor.phone && (
                          <div className="flex items-center space-x-2">
                            <Phone className="w-3 h-3 text-gray-500" />
                            <span className="text-xs text-gray-600">{doctor.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                      isSelected ? 'bg-emerald-500 text-white shadow-sm' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:shadow-sm'
                    }`}>
                      {isSelected ? (
                        <span className="flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 mr-2" /> Doctor Selected
                        </span>
                      ) : (
                        <span className="flex items-center justify-center">
                          <CalendarIcon className="w-4 h-4 mr-2" /> Book with Dr. {doctor.last_name}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No doctors found</h3>
            <p className="text-gray-600 mb-4">
              {doctorSearchTerm ? 'Try adjusting your search' : 'No doctors available for this service'}
            </p>
          </div>
        )}

        {errors.doctor && (
          <div className="flex items-center space-x-2 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700 text-sm font-medium">{errors.doctor}</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-1">
      <div className="text-center">
        <h2 className="text-lg font-semibold text-gray-800">Pick a date and time</h2>
        <p className="text-sm text-gray-600">Available slots with Dr. {selectedDoctor?.first_name} {selectedDoctor?.last_name}</p>
      </div>

      <div className="space-y-1">
        <div className="bg-white rounded-lg p-3">
          <div className="flex items-center mb-3">
            <Calendar className="w-5 h-5 mr-2 text-emerald-600" />
            <h3 className="text-sm font-medium text-gray-800">Select Date</h3>
          </div>
          <CalendarPicker
            selectedDate={formData.date}
            onDateSelect={(date) => handleInputChange('date', date)}
            minDate={getLocalDateString(new Date())}
            availability={availability}
          />
          {errors.date && (
            <div className="flex items-center space-x-2 mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <p className="text-red-700 text-sm">{errors.date}</p>
            </div>
          )}
        </div>

        {formData.date && (
          <div className="bg-white border border-gray-200 rounded-lg p-4 mx-3">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                <Clock className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-800">Available Time Slots</h3>
                <p className="text-xs text-gray-600">{formatDate(formData.date)}</p>
              </div>
            </div>

            {loadingAvailability ? (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center mb-3">
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                </div>
                <p className="text-gray-600 text-sm">Loading slots...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Available Slots */}
                {availability?.available_slots?.length > 0 && (
                  <>
                    <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 gap-2">
                      {availability.available_slots.map((slot, idx) => {
                        const isSelected = selectedSlot?.start_time === slot.start_time;
                        const isToday = formData.date === getLocalDateString(new Date());
                        const slotTime = new Date(`${formData.date}T${slot.start_time}`);
                        const isPast = isToday && slotTime <= new Date();

                        return (
                          <button
                            key={`available-${idx}`}
                            type="button"
                            onClick={() => !isPast && handleSlotSelect(slot)}
                            disabled={isPast}
                            className={`p-2 text-xs font-medium border rounded transition-all ${
                              isPast
                                ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-emerald-500 text-white border-emerald-500'
                                  : 'bg-white text-gray-700 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50'
                            }`}
                          >
                            {formatTime(slot.start_time)}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Booked Appointments */}
                {availability?.booked_appointments?.length > 0 && (
                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertCircle className="w-4 h-4 text-gray-500" />
                      <h4 className="text-xs font-medium text-gray-700">Unavailable Times</h4>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 gap-2">
                      {availability.booked_appointments.map((appointment, idx) => (
                        <div
                          key={`booked-${idx}`}
                          className="p-2 text-xs text-center bg-red-50 text-red-600 border border-red-200 rounded cursor-not-allowed"
                        >
                          <div className="font-medium">{formatTime(appointment.start_time)}</div>
                          <div className="text-xs">Booked</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(!availability?.available_slots || availability.available_slots.length === 0) &&
                 (!availability?.booked_appointments || availability.booked_appointments.length === 0) && (
                  <div className="text-center py-8 bg-gray-50 rounded-lg">
                    <XCircle className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <h4 className="text-sm font-medium text-gray-800 mb-1">No Available Times</h4>
                    <p className="text-xs text-gray-600">Try selecting a different date</p>
                  </div>
                )}
              </div>
            )}

            {errors.start_time && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mt-4">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span className="text-red-700 text-sm">{errors.start_time}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-2">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-semibold text-gray-800">Confirm your appointment</h2>
        <p className="text-sm text-gray-600">Review and confirm booking details</p>
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-lg mx-4">
          <label className="block text-sm font-medium text-gray-800 mb-3 flex items-center">
            <User className="w-4 h-4 mr-2 text-emerald-600" />
            Select Patient
          </label>

          <div className="relative" ref={patientInputRef}>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search for a patient..."
                value={patientSearchTerm}
                onChange={(e) => {
                  setPatientSearchTerm(e.target.value);
                  setPatientDropdownOpen(true);
                  if (selectedPatient && !`${selectedPatient.first_name} ${selectedPatient.last_name}`.toLowerCase().includes(e.target.value.toLowerCase())) {
                    setFormData(prev => ({ ...prev, patient: '' }));
                  }
                }}
                onFocus={() => setPatientDropdownOpen(true)}
                className={`w-full pl-10 pr-10 py-3 border ${
                  errors.patient ? 'border-red-300 focus:ring-red-500 focus:border-red-500' :
                  'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'
                } rounded-lg text-sm`}
              />
              {patientSearchTerm && (
                <button
                  onClick={() => {
                    setPatientSearchTerm('');
                    setFormData(prev => ({ ...prev, patient: '' }));
                  }}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  type="button"
                >
                  <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
            </div>

            {patientDropdownOpen && filteredPatients.length > 0 && (
              <div className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {filteredPatients.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => handlePatientSelection(patient)}
                    className={`p-3 hover:bg-emerald-50 cursor-pointer ${
                      formData.patient === String(patient.id) ? 'bg-emerald-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-sm text-gray-900">
                          {patient.first_name} {patient.last_name}
                        </div>
                        <div className="text-xs space-y-0.5 mt-1">
                          {patient.email && (
                            <div className="text-gray-500 flex items-center">
                              <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                              {patient.email}
                            </div>
                          )}
                        </div>
                      </div>
                      {formData.patient === String(patient.id) && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errors.patient && (
            <div className="flex items-center space-x-2 mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <p className="text-red-700 text-xs">{errors.patient}</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg mx-4">
          <label htmlFor="additional_info" className="block text-sm font-medium text-gray-800 mb-2">
            Additional Information (Optional)
          </label>
          <textarea
            id="additional_info"
            placeholder="Any specific concerns or notes..."
            value={formData.additional_info}
            onChange={(e) => handleInputChange('additional_info', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm resize-none"
          />
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 mx-4">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.want_reminder}
              onChange={(e) => handleInputChange('want_reminder', e.target.checked)}
              className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 rounded"
            />
            <span className="text-sm text-gray-800">Send me appointment reminders</span>
          </label>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mx-4">
          <h3 className="text-sm font-medium text-gray-900 mb-4 flex items-center">
            <CheckCircle className="w-4 h-4 mr-2 text-emerald-600" />
            Appointment Summary
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-200/50">
              <span className="text-gray-600">Service:</span>
              <span className="font-medium text-gray-900">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-200/50">
              <span className="text-gray-600">Doctor:</span>
              <span className="font-medium text-gray-900">Dr. {selectedDoctor?.first_name} {selectedDoctor?.last_name}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-200/50">
              <span className="text-gray-600">Date:</span>
              <span className="font-medium text-gray-900">{formatDate(formData.date)}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-emerald-200/50">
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
      </div>
    </div>
  );

  const getCurrentStepComponent = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  return (
    <div className="flex  items-start justify-center  min-h-screen bg-gray-50 px-4 sm:px-6 lg:px-8 py-6 md:py-10">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-lg flex flex-col overflow-hidden border border-gray-100  max-h-[calc(100vh-3rem)]">
        <div className="bg-white border-b border-gray-200 py-2 px-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-gray-900">Book Appointment</h1>
              <p className="text-gray-500 text-sm mt-1">Step {currentStep} of {FORM_STEPS.length}</p>
            </div>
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
                  <div className={`flex items-center space-x-2 ${
                    isActive ? 'text-emerald-600' : isCompleted ? 'text-emerald-500' : 'text-gray-400'
                  }`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      isActive ? 'bg-emerald-500 text-white' :
                      isCompleted ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-200'
                    }`}>
                      {isCompleted ? <CheckCircle className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
                    </div>
                    <div className="hidden md:block">
                      <p className="text-xs font-medium">{step.label}</p>
                      <p className="text-xs opacity-75">{step.description}</p>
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

        <div className="flex-1 p-4 overflow-y-auto">
          {getCurrentStepComponent()}
        </div>

        <div className="bg-gray-50 p-4 border-t">
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="flex items-center px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </button>

            <div className="flex space-x-2">
              {currentStep < FORM_STEPS.length ? (
                <button
                  onClick={handleNext}
                  disabled={
                    (!formData.service_type && currentStep === 1) ||
                    (!formData.doctor && currentStep === 2) ||
                    ((!formData.date || !formData.start_time) && currentStep === 3)
                  }
                  className="btn-primary flex items-center gap-2"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={creatingAppointment || !formData.patient}
                  className="btn-primary flex items-center gap-2"
                >
                  {creatingAppointment ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-1" />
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

export default AppointmentCreatePatient;
