import React, { useState, useRef } from "react";
import { useCreateAppointmentRequestMutation } from "../store/slices/appointmentrequestApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";

const AppointmentRequest = () => {
  const modalRef = useRef(null);

  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    service: "",
    date: "",
    start_time: "",
    end_time: "",
    payment_type: "",
    id_request: "",
  });

  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: services = [], isLoading: loadingDepartments } = useGetDepartmentsQuery();
  const [createAppointmentRequest] = useCreateAppointmentRequestMutation();

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: ["service", "doctor", "patient"].includes(name) ? parseInt(value) || "" : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const loadingToastId = showLoading("Creating medical record...");

    console.log("Submitting form data:", JSON.stringify(formData, null, 2)); // Debugging

    try {
      await createAppointmentRequest(formData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Medical record created successfully!");
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
      showError(`Failed to create medical record. Error: ${error?.data?.detail || "Unknown error"}`);
    }
  };

  return (
    <div ref={modalRef}>
      <h3 className="text-center text-base font-semibold mb-2">Create Medical Record</h3>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">

        {/* Service (Department) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
          <select
            name="service"
            value={formData.service}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
          >
            <option value="">Select service</option>
            {loadingDepartments ? (
              <option disabled>Loading...</option>
            ) : (
              services.map((dep) => (
                <option key={dep.id} value={dep.id}>{dep.name}</option>
              ))
            )}
          </select>
        </div>

        {/* Doctor */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Doctor</label>
          <select
            name="doctor"
            value={formData.doctor}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
          >
            <option value="">Select doctor</option>
            {loadingUsers ? (
              <option disabled>Loading...</option>
            ) : (
              users.filter((user) => user.role === "doctor").map((user) => (
                <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
              ))
            )}
          </select>
        </div>

        {/* Patient */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Patient</label>
          <select
            name="patient"
            value={formData.patient}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
          >
            <option value="">Select patient</option>
            {loadingUsers ? (
              <option disabled>Loading...</option>
            ) : (
              users.filter((user) => user.role === "patient").map((user) => (
                <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
              ))
            )}
          </select>
        </div>

        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
          />
        </div>

        {/* Start Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
          <input
            type="time"
            name="start_time"
            value={formData.start_time}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
          />
        </div>

        {/* End Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
          <input
            type="time"
            name="end_time"
            value={formData.end_time}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
          />
        </div>

        {/* Payment Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type</label>
          <input
            type="text"
            name="payment_type"
            value={formData.payment_type}
            onChange={handleChange}
            required
            className="w-full text-sm py-2 px-4 border border-gray-200 rounded-md"
            placeholder="Enter payment type"
          />
        </div>

        {/* Buttons */}
        <div className="flex justify-end space-x-2">
          <button type="submit" className="px-4 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-800">Submit</button>
          <button type="button" className="bg-gray-500 text-sm text-white rounded px-4 py-1 hover:bg-gray-600">Close</button>
        </div>
      </form>
    </div>
  );
};

export default AppointmentRequest;




import React, { useState, useRef } from "react";
import { useCreateAppointmentRequestMutation } from "../store/slices/appointmentrequestApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";

// Icon components
const ChevronLeftIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

const CloseIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const AppointmentRequestCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    service: "",
    start_time: "",
    end_time: "",
    payment_type: "",
    id_request: "",
  });

  // Available time slots (this could be fetched based on doctor's schedule)
  const timeSlots = [
    "09:00", "13:00", "09:30", "13:30", "10:00", "14:00",
    "10:30", "14:30", "11:00", "15:00", "11:30", "15:30",
    "12:00", "16:00", "12:30", "16:30"
  ];

  const formatTimeSlot = (time) => {
    const [hours, minutes] = time.split(':');
    const hour12 = parseInt(hours) === 0 ? 12 : parseInt(hours) > 12 ? parseInt(hours) - 12 : parseInt(hours);
    const ampm = parseInt(hours) >= 12 ? 'PM' : 'AM';
    return `${String(hour12).padStart(2, '0')}:${minutes} ${ampm}`;
  };

  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: services = [], isLoading: loadingDepartments } = useGetDepartmentsQuery();
  const [createAppointmentRequest, { isLoading: isSubmitting }] = useCreateAppointmentRequestMutation();

  // Calendar utilities
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getMonthYear = (date) => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const isPastDate = (day) => {
    const today = new Date();
    const dateToCheck = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return dateToCheck < today.setHours(0, 0, 0, 0);
  };

  const isSelectedDate = (day) => {
    return selectedDate &&
           day === selectedDate.getDate() &&
           currentDate.getMonth() === selectedDate.getMonth() &&
           currentDate.getFullYear() === selectedDate.getFullYear();
  };

  // Calendar navigation
  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // Date selection
  const handleDateClick = (day) => {
    if (isPastDate(day)) return;

    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(clickedDate);
    setSelectedService(null);
    setSelectedDoctor(null);
    setSelectedTimeSlot(null);
    setShowAppointmentForm(false);

    // Reset form data
    setFormData({
      patient: "",
      doctor: "",
      service: "",
      start_time: "",
      end_time: "",
      payment_type: "",
      id_request: "",
    });
  };

  // Service selection
  const handleServiceSelect = (serviceId) => {
    setSelectedService(serviceId);
    setSelectedDoctor(null);
    setSelectedTimeSlot(null);
    setShowAppointmentForm(false);

    // Update form data with selected service
    setFormData(prev => ({
      ...prev,
      service: serviceId,
      doctor: "",
      start_time: "",
      end_time: "",
    }));
  };

  // Doctor selection
  const handleDoctorSelect = (doctorId) => {
    setSelectedDoctor(doctorId);
    setSelectedTimeSlot(null);
    setShowAppointmentForm(false);

    // Update form data with selected doctor
    setFormData(prev => ({
      ...prev,
      doctor: doctorId,
      start_time: "",
      end_time: "",
    }));
  };

  // Time slot selection
  const handleTimeSlotClick = (timeSlot) => {
    setSelectedTimeSlot(timeSlot);
    setShowAppointmentForm(true);

    // Set start and end time in form data
    const [hours, minutes] = timeSlot.split(':');
    const startMinutes = parseInt(hours) * 60 + parseInt(minutes);
    const endMinutes = startMinutes + 30; // Add 30 minutes
    const endHours = Math.floor(endMinutes / 60);
    const endMins = endMinutes % 60;
    const endTime = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;

    // Update form data with selected times
    setFormData(prev => ({
      ...prev,
      start_time: timeSlot,
      end_time: endTime,
    }));
  };

  // Form handling
  const handleChange = (e) => {
    const { name, value } = e.target;
    const processedValue = ["service", "doctor", "patient"].includes(name) ? parseInt(value) || "" : value;

    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));

    // If service is changed, reset doctor and time selection
    if (name === 'service') {
      setSelectedService(processedValue);
      setSelectedDoctor(null);
      setSelectedTimeSlot(null);
      setShowAppointmentForm(false);
      setFormData(prev => ({
        ...prev,
        doctor: "",
        start_time: "",
        end_time: "",
      }));
    }

    // If doctor is changed, reset time selection
    if (name === 'doctor') {
      setSelectedDoctor(processedValue);
      setSelectedTimeSlot(null);
      setShowAppointmentForm(false);
      setFormData(prev => ({
        ...prev,
        start_time: "",
        end_time: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedDate) {
      showError("Please select a date");
      return;
    }

    if (!selectedService) {
      showError("Please select a service");
      return;
    }

    if (!selectedDoctor) {
      showError("Please select a doctor");
      return;
    }

    if (!selectedTimeSlot) {
      showError("Please select a time slot");
      return;
    }

    const appointmentData = {
      ...formData,
      date: selectedDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
    };

    const loadingToastId = showLoading("Creating appointment request...");

    try {
      await createAppointmentRequest(appointmentData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess(`Appointment scheduled for ${selectedDate.toLocaleDateString()}`);
      setShowAppointmentForm(false);
      setSelectedDate(null);
      setSelectedService(null);
      setSelectedDoctor(null);
      setSelectedTimeSlot(null);
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
      showError(`Failed to create appointment request. Error: ${error?.data?.detail || "Unknown error"}`);
    }
  };

  // Render calendar days
  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-12"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const isPast = isPastDate(day);
      const isSelected = isSelectedDate(day);
      const isTodayDate = isToday(day);

      days.push(
        <div
          key={day}
          onClick={() => handleDateClick(day)}
          className={`
            h-12 flex items-center justify-center text-sm font-medium cursor-pointer
            transition-all duration-200 relative group
            ${isPast
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-700 hover:bg-blue-50 hover:text-blue-600'
            }
            ${isSelected
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : ''
            }
            ${isTodayDate && !isSelected
              ? 'bg-blue-100 text-blue-600 font-bold'
              : ''
            }
            rounded-lg
          `}
        >
          {day}
        </div>
      );
    }

    return days;
  };

  const doctors = users.filter(user => user.role === "doctor");
  const patients = users.filter(user => user.role === "patient");

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div ref={modalRef} className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden">

        {/* Header */}
        <div className="bg-slate-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Schedule Appointment</h2>
              <p className="text-slate-300 mt-1">Select a date to create a new appointment</p>
            </div>
            <button
              onClick={closeModal}
              className="text-white hover:text-gray-200 transition-colors duration-200"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="flex h-[600px]">
          {/* Calendar Section */}
          <div className="flex-1 p-6 border-r border-gray-200">
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={goToPreviousMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              >
                <ChevronLeftIcon />
              </button>
              <h3 className="text-xl font-semibold text-gray-800">
                {getMonthYear(currentDate)}
              </h3>
              <button
                onClick={goToNextMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              >
                <ChevronRightIcon />
              </button>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2">
              {/* Day headers */}
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="h-10 flex items-center justify-center text-sm font-semibold text-gray-500">
                  {day}
                </div>
              ))}

              {/* Calendar days */}
              {renderCalendarDays()}
            </div>

            {/* Legend */}
            <div className="mt-6 flex flex-wrap gap-4 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-100 rounded"></div>
                <span>Today</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-600 rounded"></div>
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-gray-200 rounded"></div>
                <span>Past dates</span>
              </div>
            </div>
          </div>

          {/* Service Selection Section */}
          {selectedDate && !selectedService && (
            <div className="w-80 p-6 border-r border-gray-200 bg-gray-50">
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-gray-800 mb-2">Select Service</h4>
                <p className="text-blue-600 font-medium">
                  {selectedDate?.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>

              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {loadingDepartments ? (
                  <div className="text-center py-8 text-gray-500">Loading services...</div>
                ) : (
                  services.map((service) => (
                    <button
                      key={service.id}
                      onClick={() => handleServiceSelect(service.id)}
                      className="w-full p-4 text-left border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-all duration-200"
                    >
                      <div className="font-medium text-gray-800">
                        {service.name}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {/* You can add service description here */}
                        Available
                      </div>
                    </button>
                  ))
                )}
              </div>

              <button
                onClick={() => setSelectedDate(null)}
                className="mt-4 w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                ← Back to Calendar
              </button>
            </div>
          )}

          {/* Doctor Selection Section */}
          {selectedDate && selectedService && !selectedDoctor && (
            <div className="w-80 p-6 border-r border-gray-200 bg-gray-50">
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-gray-800 mb-2">Select Doctor</h4>
                <p className="text-blue-600 font-medium">
                  {selectedDate?.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
                <p className="text-gray-600 text-sm mt-1">
                  {services.find(s => s.id === selectedService)?.name}
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Choose Doctor</label>
                <select
                  value={selectedDoctor || ""}
                  onChange={(e) => handleDoctorSelect(parseInt(e.target.value))}
                  className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select a doctor</option>
                  {loadingUsers ? (
                    <option disabled>Loading doctors...</option>
                  ) : (
                    doctors
                      .filter(doctor => {
                        // Here you can filter doctors by specialty/service
                        // For now, showing all doctors
                        return true;
                      })
                      .map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          Dr. {doctor.first_name} {doctor.last_name}
                        </option>
                      ))
                  )}
                </select>
              </div>

              <button
                onClick={() => {
                  setSelectedService(null);
                  setSelectedDoctor(null);
                }}
                className="mt-4 w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                ← Back to Services
              </button>
            </div>
          )}

          {/* Time Slot Selection Section */}
          {selectedDate && selectedDoctor && (
            <div className="w-80 p-6 border-r border-gray-200 bg-gray-50">
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-gray-800 mb-2">Available Times</h4>
                <p className="text-blue-600 font-medium">
                  {selectedDate?.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
                <p className="text-gray-600 text-sm mt-1">
                  Dr. {doctors.find(d => d.id === selectedDoctor)?.first_name} {doctors.find(d => d.id === selectedDoctor)?.last_name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
                {timeSlots.map((timeSlot) => (
                  <button
                    key={timeSlot}
                    onClick={() => handleTimeSlotClick(timeSlot)}
                    className={`py-3 px-4 rounded-lg font-medium text-white transition-all duration-200 ${
                      selectedTimeSlot === timeSlot
                        ? 'bg-blue-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {formatTimeSlot(timeSlot)}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  setSelectedDoctor(null);
                  setSelectedTimeSlot(null);
                  setShowAppointmentForm(false);
                }}
                className="mt-4 w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                ← Back to Doctor Selection
              </button>
            </div>
          )}

          {/* Appointment Form Section */}
          <div className="w-96 bg-gray-50 flex flex-col">
            <div className="flex-1 p-6 overflow-y-auto">
              {!selectedDate ? (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">Select a Date</h4>
                    <p className="text-gray-600">Click on any available date in the calendar to start scheduling</p>
                  </div>
                </div>
              ) : !selectedService ? (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">Select a Service</h4>
                    <p className="text-gray-600">Choose the type of medical service you need</p>
                  </div>
                </div>
              ) : !selectedDoctor ? (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">Select a Doctor</h4>
                    <p className="text-gray-600">Choose a doctor who specializes in {services.find(s => s.id === selectedService)?.name}</p>
                  </div>
                </div>
              ) : !showAppointmentForm ? (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">Select a Time</h4>
                    <p className="text-gray-600">Choose an available time slot to continue with booking</p>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold text-gray-800">New Appointment</h4>
                    <p className="text-blue-600 font-medium">
                      {selectedDate?.toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })} at {formatTimeSlot(selectedTimeSlot)}
                    </p>
                    <p className="text-gray-600 text-sm">
                      {services.find(s => s.id === selectedService)?.name} • Dr. {doctors.find(d => d.id === selectedDoctor)?.first_name} {doctors.find(d => d.id === selectedDoctor)?.last_name}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Patient */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                      <select
                        name="patient"
                        value={formData.patient}
                        onChange={handleChange}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Select patient</option>
                        {loadingUsers ? (
                          <option disabled>Loading...</option>
                        ) : (
                          patients.map((patient) => (
                            <option key={patient.id} value={patient.id}>
                              {patient.first_name} {patient.last_name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    {/* Payment Type */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type *</label>
                      <input
                        type="text"
                        name="payment_type"
                        value={formData.payment_type}
                        onChange={handleChange}
                        required
                        placeholder="e.g., Insurance, Cash"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    {/* Request ID */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Request ID</label>
                      <input
                        type="text"
                        name="id_request"
                        value={formData.id_request}
                        onChange={handleChange}
                        placeholder="Optional"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Fixed Button Area */}
            {showAppointmentForm && (
              <div className="border-t border-gray-200 p-4 bg-white">
                <div className="flex gap-2">
                  <button
                    type="submit"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                      isSubmitting
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-slate-600 text-white hover:bg-slate-700'
                    }`}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Appointment'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAppointmentForm(false);
                      setSelectedTimeSlot(null);
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentRequestCreate;




{/* Header */}
<div className="bg-white rounded-lg shadow-sm border px-6 py-2 mb-2">
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 className="text-xl font-semibold text-gray-900">Doctors</h1>
    </div>

    <div className="flex flex-col sm:flex-row gap-3">
      {/* Search */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search doctors..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors w-full sm:w-64"
        />
      </div>

      {/* Add Button */}
      <button
        onClick={openCreateModal}
        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
      >
        <PlusIcon className="h-4 w-4" />
        Add Doctor
      </button>
    </div>
  </div>
</div>
