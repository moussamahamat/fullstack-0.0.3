import React, { useState, useMemo } from 'react';
import {
  Calendar, Clock, User, Stethoscope, CreditCard, CheckCircle,
  XCircle, ChevronRight, ChevronLeft, Info, UserCircle,
  ShieldCheck, AlertCircle, Loader2
} from 'lucide-react';
import {
  useGetDoctorsQuery,
  useGetDoctorAvailabilityQuery,
} from '../store/slices/doctorApi';
import { useGetServiceTypesQuery } from '../store/slices/serviceTypesApi';
import { useCreateAppointmentMutation } from '../store/slices/appointmentApi';
import { useGetPatientsQuery } from '../store/slices/patientApi';
import { skipToken } from '@reduxjs/toolkit/query';

// Constants and configuration
const FORM_STEPS = [
  { id: 1, label: "Doctor & Service", icon: User },
  { id: 2, label: "Date & Time", icon: Calendar },
  { id: 3, label: "Patient & Payment", icon: CreditCard },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'emergency', label: 'Emergency' },
];

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'online', label: 'Online' },
];

const INITIAL_FORM_STATE = {
  patient: '',
  doctor: '',
  service_type: '',
  date: '',
  start_time: '',
  end_time: '',
  priority: 'normal',
  payment_type: 'cash',
  additional_info: '',
  want_reminder: true,
  service: '',
};

// Utility functions
const toArray = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (data.results && Array.isArray(data.results)) return data.results;
  return [data];
};

const extractErrorMessage = (error) => {
  if (!error?.data) return 'Error booking appointment. Please try again.';
  if (typeof error.data === 'string') return error.data;
  if (error.data.detail) return error.data.detail;
  if (error.data.non_field_errors) return error.data.non_field_errors.join(', ');

  const fieldErrors = [];
  Object.entries(error.data).forEach(([field, errors]) => {
    const errorText = Array.isArray(errors) ? errors.join(', ') : errors;
    fieldErrors.push(`${field}: ${errorText}`);
  });

  return fieldErrors.length > 0 ? fieldErrors.join('\n') : 'An error occurred';
};

// UI Components
const LoadingState = ({ className = "h-12" }) => (
  <div className={`animate-pulse bg-gray-100 ${className} rounded-lg`} />
);

const ErrorState = ({ message }) => (
  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
    <span className="text-red-700 text-sm">{message}</span>
  </div>
);

const AppointmentBookingPage = () => {
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState({});

  // API Queries
  const {
    data: doctorsRaw,
    isLoading: doctorsLoading,
    error: doctorsError
  } = useGetDoctorsQuery();

  const {
    data: serviceTypesRaw,
    isLoading: serviceTypesLoading,
    error: serviceTypesError
  } = useGetServiceTypesQuery();

  const {
    data: patientsRaw,
    isLoading: patientsLoading,
    error: patientsError
  } = useGetPatientsQuery();

  const [createAppointment, {
    isLoading: creatingAppointment
  }] = useCreateAppointmentMutation();

  const {
    data: availability,
    isLoading: loadingAvailability,
    error: availabilityError
  } = useGetDoctorAvailabilityQuery(
    formData.doctor && formData.date && formData.service_type
      ? {
          doctorId: formData.doctor,
          date: formData.date,
          serviceId: formData.service_type
        }
      : skipToken
  );

  // Memoized data transformations
  const doctors = useMemo(() => toArray(doctorsRaw), [doctorsRaw]);
  const serviceTypes = useMemo(() => toArray(serviceTypesRaw), [serviceTypesRaw]);
  const patients = useMemo(() => toArray(patientsRaw), [patientsRaw]);

  const selectedDoctor = useMemo(
    () => doctors.find((d) => String(d.id) === String(formData.doctor)),
    [doctors, formData.doctor]
  );

  const selectedService = useMemo(
    () => serviceTypes.find((s) => String(s.id) === String(formData.service_type)),
    [serviceTypes, formData.service_type]
  );

  const selectedPatient = useMemo(
    () => patients.find((p) => String(p.id) === String(formData.patient)),
    [patients, formData.patient]
  );

  // Event handlers
  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const newFormData = { ...prev, [field]: value };

      // Auto-populate service field from service_type
      if (field === 'service_type' && value) {
        const service = serviceTypes.find(s => String(s.id) === String(value));
        if (service?.department_id) {
          newFormData.service = service.department_id;
        }
      }

      return newFormData;
    });

    // Clear field errors
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }

    // Reset time selection when key fields change
    if (['doctor', 'date', 'service_type'].includes(field)) {
      setFormData((prev) => ({ ...prev, start_time: '', end_time: '' }));
      setSelectedSlot(null);
    }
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

    if (stepNumber === 1) {
      if (!formData.doctor) newErrors.doctor = 'Please select a doctor';
      if (!formData.service_type) newErrors.service_type = 'Please select a service';
    }

    if (stepNumber === 2) {
      if (!formData.date) newErrors.date = 'Please select a date';
      if (!formData.start_time) newErrors.start_time = 'Please select a time slot';
    }

    if (stepNumber === 3) {
      if (!formData.patient) newErrors.patient = 'Please select a patient';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;

    try {
      const appointmentData = {
        patient: parseInt(formData.patient),
        doctor: parseInt(formData.doctor),
        service_type: parseInt(formData.service_type),
        date: formData.date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        priority: formData.priority || 'normal',
        payment_type: formData.payment_type,
        want_reminder: formData.want_reminder,
        status: 1,
      };

      if (formData.additional_info?.trim()) {
        appointmentData.additional_info = formData.additional_info.trim();
      }

      if (formData.service) {
        appointmentData.service = parseInt(formData.service);
      }

      await createAppointment(appointmentData).unwrap();
      alert('Appointment booked successfully!');
      resetForm();
    } catch (error) {
      alert(extractErrorMessage(error));
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM_STATE);
    setCurrentStep(1);
    setSelectedSlot(null);
    setErrors({});
  };

  // Step Components
  const renderStep1 = () => (
    <div className="space-y-4">
      <div className="text-center">
        <h2 className="text-lg text-gray-900 mb-2">Select Doctor & Service</h2>
        <p className="text-gray-600 text-sm">Choose your preferred doctor and required service</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Doctor Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Doctor
            </div>
          </label>

          {doctorsLoading ? (
            <LoadingState className="h-32" />
          ) : doctorsError ? (
            <ErrorState message="Failed to load doctors" />
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {doctors.map((doctor) => (
                <button
                  key={doctor.id}
                  type="button"
                  onClick={() => handleInputChange('doctor', doctor.id)}
                  className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-all ${
                    String(formData.doctor) === String(doctor.id)
                      ? 'border-emerald-600 bg-emerald-50 shadow-sm'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <UserCircle className="w-6 h-6 text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-700 truncate text-base">
                      Dr. {doctor.first_name} {doctor.last_name}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">{doctor.specialization}</p>
                  </div>
                  {doctor.consultation_fee && (
                    <div className="text-right">
                      <span className="text-sm font-medium text-gray-700">
                        ${doctor.consultation_fee}
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {errors.doctor && (
            <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {errors.doctor}
            </p>
          )}
        </div>

        {/* Service Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              Service
            </div>
          </label>

          {serviceTypesLoading ? (
            <LoadingState className="h-32" />
          ) : serviceTypesError ? (
            <ErrorState message="Failed to load services" />
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {serviceTypes.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => handleInputChange('service_type', service.id)}
                  className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-all ${
                    String(formData.service_type) === String(service.id)
                      ? 'border-emerald-600 bg-emerald-50 shadow-sm'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6 text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-700 text-base truncate">{service.name}</h3>
                    <p className="text-sm text-gray-500 truncate">{service.department_name}</p>
                  </div>
                  {service.base_price && (
                    <div className="text-right">
                      <span className="text-sm font-medium text-gray-700">
                        ${service.base_price}
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {errors.service_type && (
            <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {errors.service_type}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => {
    const isToday = formData.date === new Date().toISOString().split('T')[0];
    const now = new Date();

    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Select Date & Time</h2>
          <p className="text-gray-600 text-sm">Choose your preferred appointment date and time</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Date Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Date
              </div>
            </label>
            <input
              type="date"
              value={formData.date}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => handleInputChange('date', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
            />
            {errors.date && (
              <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.date}
              </p>
            )}
          </div>

          {/* Priority Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
            <select
              value={formData.priority}
              onChange={(e) => handleInputChange('priority', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Time Slot Selection */}
        {formData.date && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Available Time Slots
              </div>
            </label>

            {loadingAvailability ? (
              <div className="flex justify-center items-center h-32">
                <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
              </div>
            ) : availabilityError ? (
              <ErrorState message="Failed to load time slots" />
            ) : availability?.available_slots ? (
              <div className="space-y-4">
                {availability.available_slots.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {availability.available_slots.map((slot, idx) => {
                      const slotTime = new Date(`${formData.date}T${slot.start_time}`);
                      const isPast = isToday && slotTime <= now;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => !isPast && handleSlotSelect(slot)}
                          disabled={isPast}
                          className={`p-3 text-sm border rounded-lg transition-all ${
                            isPast
                              ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                              : selectedSlot?.start_time === slot.start_time
                                ? 'bg-gray-900 text-white border-gray-900 shadow-md'
                                : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                          }`}
                        >
                          {slot.start_time}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <XCircle className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                    <p className="text-gray-600">No available time slots for this date</p>
                  </div>
                )}

                {/* Booked Appointments */}
                {availability.booked_appointments?.length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Already Booked</h4>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {availability.booked_appointments.map((appointment, idx) => (
                        <div
                          key={idx}
                          className="p-2 text-xs bg-gray-100 text-gray-600 border border-gray-200 rounded text-center"
                          title={`${appointment.patient_name} - ${appointment.service_name}`}
                        >
                          {appointment.start_time}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                Select a date to view available time slots
              </div>
            )}

            {errors.start_time && (
              <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.start_time}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Patient & Payment Details</h2>
        <p className="text-gray-600 text-sm">Review your appointment and complete booking</p>
      </div>

      {/* Appointment Summary */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle className="w-5 h-5 text-gray-600" />
          <h3 className="font-medium text-gray-900">Appointment Summary</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <div>
              <span className="font-medium text-gray-700">Doctor:</span>
              <span className="ml-2 text-gray-900">
                Dr. {selectedDoctor?.first_name} {selectedDoctor?.last_name}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Service:</span>
              <span className="ml-2 text-gray-900">{selectedService?.name}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Date:</span>
              <span className="ml-2 text-gray-900">{formData.date}</span>
            </div>
          </div>
          <div className="space-y-2">
            <div>
              <span className="font-medium text-gray-700">Time:</span>
              <span className="ml-2 text-gray-900">
                {formData.start_time} - {formData.end_time}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Duration:</span>
              <span className="ml-2 text-gray-900">
                {selectedService?.duration_minutes} minutes
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Fee:</span>
              <span className="ml-2 text-gray-900">${selectedService?.base_price}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Patient Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Patient
            </div>
          </label>
          {patientsLoading ? (
            <LoadingState className="h-12" />
          ) : patientsError ? (
            <ErrorState message="Failed to load patients" />
          ) : (
            <select
              value={formData.patient}
              onChange={(e) => handleInputChange('patient', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
            >
              <option value="">Select a patient...</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.first_name} {patient.last_name}
                </option>
              ))}
            </select>
          )}
          {errors.patient && (
            <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {errors.patient}
            </p>
          )}
        </div>

        {/* Payment Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Payment Method
            </div>
          </label>
          <select
            value={formData.payment_type}
            onChange={(e) => handleInputChange('payment_type', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
          >
            {PAYMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Additional Options */}
      <div className="space-y-4">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={formData.want_reminder}
            onChange={(e) => handleInputChange('want_reminder', e.target.checked)}
            className="w-4 h-4 text-gray-600 border-gray-300 rounded focus:ring-gray-500"
          />
          <span className="text-sm text-gray-700">Send appointment reminders</span>
        </label>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Additional Notes (Optional)
          </label>
          <textarea
            value={formData.additional_info}
            onChange={(e) => handleInputChange('additional_info', e.target.value)}
            placeholder="Any additional information or special requests..."
            rows={3}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent resize-none"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-4">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-lg font-bold text-gray-700 mb-4">Book Appointment</h1>

          {/* Progress Steps */}
          <div className="flex justify-center items-center space-x-4">
            {FORM_STEPS.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      currentStep === step.id
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : currentStep > step.id
                        ? 'bg-gray-500 border-gray-500 text-white'
                        : 'bg-white border-gray-300 text-gray-500'
                    }`}
                  >
                    {currentStep > step.id ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-xs font-medium ${
                      currentStep === step.id ? 'text-gray-700' : 'text-gray-500'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < FORM_STEPS.length - 1 && (
                  <ChevronRight
                    className={`w-5 h-5 ${
                      currentStep > step.id ? 'text-gray-600' : 'text-gray-300'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 lg:p-8">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}

          {/* Navigation */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={creatingAppointment}
                className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {creatingAppointment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Booking...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Book Appointment
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentBookingPage;
