import React, { useState, useRef } from 'react';
import { toast } from 'react-toastify';
import { useCancelAppointmentMutation } from '../store/slices/appointmentApi';
import { ExclamationTriangleIcon, XMarkIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';
import useClickOutside from '../hooks/useClickOutside';

const CANCELLATION_REASONS = [
  { value: 'patient_illness', label: 'Patient is feeling unwell' },
  { value: 'patient_emergency', label: 'Patient has an emergency' },
  { value: 'patient_unavailable', label: 'Patient is not available' },
  { value: 'transportation_issue', label: 'Patient has transportation issues' },
  { value: 'family_emergency', label: 'Family emergency' },
  { value: 'work_commitment', label: 'Work commitment' },
  { value: 'personal_reasons', label: 'Personal reasons' },
  { value: 'financial_concerns', label: 'Financial concerns' },
  { value: 'other', label: 'Other patient reason' }
];

const CancellationModal = ({ appointment, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation();
  const modalRef = useRef(null);

  useClickOutside(modalRef, onClose);

  const handleConfirm = async () => {
    if (!reason) {
      toast.warning('Please select a cancellation reason');
      return;
    }

    try {
      const selectedOption = CANCELLATION_REASONS.find(option => option.value === reason);
      const result = await cancelAppointment({
        id: appointment.id,
        reason: selectedOption?.label || reason
      }).unwrap();

      // Show success message
      toast.success('Appointment cancelled successfully');

      // Call parent callbacks to refresh the list
      if (onConfirm) {
        await onConfirm();
      }
      onClose();

    } catch (error) {
      console.error('Cancellation failed:', error);

      // Handle different error scenarios
      let errorMessage = 'Failed to cancel appointment.';

      if (error?.data) {
        if (typeof error.data === 'string') {
          errorMessage = error.data;
        } else if (error.data.detail) {
          // Handle specific backend messages
          if (error.data.detail.includes('policy') || error.data.detail.includes('attempts limit')) {
            errorMessage = 'Cannot cancel appointment: Policy restrictions or cancellation limit reached.';
          } else if (error.data.detail.includes('deadline')) {
            errorMessage = 'Cannot cancel appointment: Cancellation deadline has passed.';
          } else {
            errorMessage = error.data.detail;
          }
        } else if (error.data.message) {
          errorMessage = error.data.message;
        } else if (error.data.error) {
          errorMessage = error.data.error;
        }
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (error?.status === 400) {
        errorMessage = 'Cannot cancel this appointment due to policy restrictions.';
      } else if (error?.status === 404) {
        errorMessage = 'Appointment not found.';
      } else if (error?.status === 403) {
        errorMessage = 'You do not have permission to cancel this appointment.';
      }

      toast.error(errorMessage);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div ref={modalRef} className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-white px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-full flex-shrink-0">
                <ExclamationTriangleIcon className="h-5 w-5 sm:h-6 sm:w-6 text-red-600" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-xl font-semibold text-gray-900">Cancel Appointment</h3>
                <p className="text-xs sm:text-sm text-red-600 mt-1">This action cannot be undone</p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isCancelling}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white/50 rounded-lg transition-colors flex-shrink-0"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-4 sm:px-6 py-4 sm:py-6 flex-1 overflow-y-auto">
          {/* Appointment Info */}
          <div className="bg-gray-50 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6 border border-gray-200">
            <div className="flex items-center space-x-3">
              <CalendarDaysIcon className="h-5 w-5 text-gray-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  Appointment for <span className="text-green-600">{appointment.patient_name}</span>
                </p>
                <p className="text-sm text-gray-600">{appointment.formatted_date}</p>
              </div>
            </div>
          </div>

          {/* Cancellation Reasons */}
          <div className="mb-4 sm:mb-6">
            <label className="block text-sm font-semibold text-gray-900 mb-3 sm:mb-4">
              Please select a reason for cancellation *
            </label>
            <div className="space-y-2 sm:space-y-3">
              {CANCELLATION_REASONS.map((option) => (
                <label 
                  key={option.value} 
                  className={`flex items-center p-2.5 sm:p-3 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                    reason === option.value 
                      ? 'border-green-500 bg-green-50 shadow-sm' 
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  } ${isCancelling ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  <input
                    type="radio"
                    name="cancellation-reason"
                    value={option.value}
                    checked={reason === option.value}
                    onChange={(e) => setReason(e.target.value)}
                    disabled={isCancelling}
                    className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 flex-shrink-0"
                  />
                  <span className={`ml-3 text-sm font-medium ${
                    reason === option.value ? 'text-green-900' : 'text-gray-700'
                  }`}>
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 sm:px-6 py-4 border-t border-gray-200 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end space-y-2 space-y-reverse sm:space-y-0 sm:space-x-3">
            <button
              onClick={onClose}
              disabled={isCancelling}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Keep Appointment
            </button>
            <button
              onClick={handleConfirm}
              disabled={isCancelling || !reason}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            >
              {isCancelling ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Cancelling...
                </>
              ) : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancellationModal;