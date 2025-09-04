import React, { useState, useRef } from 'react';
import { XMarkIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { useGetDoctorAvailabilityQuery } from '../store/slices/doctorApi';
import useClickOutside from '../hooks/useClickOutside';
import {
  Calendar, Clock, ChevronRight, ChevronLeft, CheckCircle2,
  AlertCircle, XCircle, Loader2, CheckCircle
} from 'lucide-react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getLocalDateString = (date) => {
  if (!date) return '';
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
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={goToPreviousMonth}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          type="button"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>

        <h3 className="text-lg font-semibold text-gray-900">
          {MONTHS[currentMonth]} {currentYear}
        </h3>

        <button
          onClick={goToNextMonth}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          type="button"
        >
          <ChevronRight className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAYS.map(day => (
          <div key={day} className="p-2 text-center text-xs font-medium text-gray-500">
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
                p-2 text-sm rounded-lg transition-all relative
                ${!currentMonthDate ? 'text-gray-300' : 'text-gray-700'}
                ${disabled
                  ? 'cursor-not-allowed text-gray-300'
                  : 'hover:bg-emerald-50 cursor-pointer'
                }
                ${selected
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : ''
                }
                ${todayDate && !selected
                  ? 'bg-emerald-100 text-emerald-600 font-semibold'
                  : ''
                }
              `}
            >
              {date.getDate()}
              {todayDate && !selected && (
                <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-emerald-600 rounded-full"></div>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center space-x-4 mt-4 text-xs text-gray-500">
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-emerald-100 rounded"></div>
          <span>Today</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-emerald-500 rounded"></div>
          <span>Selected</span>
        </div>
      </div>
    </div>
  );
};

const RescheduleModal = ({ appointment, onClose, onConfirm }) => {
  const [selectedDate, setSelectedDate] = useState(getLocalDateString(parseLocalDate(appointment.date)));
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const modalRef = useRef(null);
  
  useClickOutside(modalRef, onClose);

  const { data: availability, isLoading, error } = useGetDoctorAvailabilityQuery(
    selectedDate && appointment.doctor && appointment.service_type
      ? {
          doctorId: appointment.doctor,
          date: selectedDate,
          serviceId: appointment.service_type
        }
      : skipToken
  );

  const handleSubmit = async () => {
    if (!selectedSlot) return;

    setIsSubmitting(true);
    try {
      // Ensure time format is HH:MM:SS for backend compatibility
      const formatTimeForBackend = (time) => {
        if (time.length === 5) {
          return time + ':00'; // Add seconds if missing
        }
        return time;
      };

      await onConfirm({
        date: selectedDate,
        start_time: formatTimeForBackend(selectedSlot.start_time),
        end_time: formatTimeForBackend(selectedSlot.end_time)
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours));
    date.setMinutes(parseInt(minutes));

    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div ref={modalRef} className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <ArrowPathIcon className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-gray-900">Reschedule Appointment</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700"
            disabled={isSubmitting}
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              Rescheduling appointment for <span className="font-medium">{appointment.patient_name}</span> originally on {formatDate(appointment.date)} at {formatTime(appointment.start_time)}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Calendar Section */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-sm font-medium text-gray-800">Select New Date</h3>
              </div>

              <CalendarPicker
                selectedDate={selectedDate}
                onDateSelect={(date) => {
                  setSelectedDate(date);
                  setSelectedSlot(null);
                }}
                minDate={getLocalDateString(new Date())}
              />
            </div>

            {/* Time Slots Section */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                  <Clock className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-800">Available Time Slots</h3>
                  {selectedDate && (
                    <p className="text-xs text-gray-600">{formatDate(selectedDate)}</p>
                  )}
                </div>
              </div>

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-8">
                  <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center mb-3">
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                  </div>
                  <p className="text-gray-600 text-sm">Loading slots...</p>
                </div>
              ) : error ? (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <span className="text-red-700 text-sm">Unable to load availability.</span>
                </div>
              ) : availability ? (
                <div className="space-y-4">
                  {availability.available_slots?.length > 0 ? (
                    <>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {availability.available_slots.map((slot, idx) => {
                          const isSelected = selectedSlot?.start_time === slot.start_time;
                          const now = new Date();
                          const isToday = selectedDate === getLocalDateString(new Date());
                          const slotTime = new Date(`${selectedDate}T${slot.start_time}`);
                          const isPast = isToday && slotTime <= now;

                          return (
                            <button
                              key={`available-${idx}`}
                              type="button"
                              onClick={() => !isPast && setSelectedSlot(slot)}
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

                      {/* Booked Appointments */}
                      {availability.booked_appointments?.length > 0 && (
                        <div className="border-t border-gray-200 pt-4">
                          <div className="flex items-center gap-2 mb-3">
                            <AlertCircle className="w-4 h-4 text-gray-500" />
                            <h4 className="text-xs font-medium text-gray-700">Unavailable Times</h4>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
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
                    </>
                  ) : (
                    <div className="text-center py-8 bg-gray-50 rounded-lg">
                      <XCircle className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                      <h4 className="text-sm font-medium text-gray-800 mb-1">No Available Times</h4>
                      <p className="text-xs text-gray-600">Try selecting a different date</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 bg-gray-50 rounded-lg">
                  <Clock className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                  <p className="text-xs text-gray-600">Select a date to view available times</p>
                </div>
              )}
            </div>
          </div>

          {/* Selected Slot Summary */}
          {selectedSlot && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                <CheckCircle className="w-4 h-4 mr-2 text-emerald-600" />
                New Appointment Time
              </h3>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-600">Date:</span>
                <span className="font-medium text-gray-900">{formatDate(selectedDate)}</span>
              </div>
              <div className="flex justify-between items-center text-sm mt-1">
                <span className="text-gray-600">Time:</span>
                <span className="font-medium text-gray-900">
                  {formatTime(selectedSlot.start_time)} - {formatTime(selectedSlot.end_time)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4">
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!selectedSlot || isSubmitting}
              className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Rescheduling...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm Reschedule
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RescheduleModal;
