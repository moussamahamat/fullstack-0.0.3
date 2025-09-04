import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { XMarkIcon, CalendarDaysIcon, UserIcon, ClockIcon } from '@heroicons/react/24/solid';
import {
  useCreateWorkingHoursOverrideMutation,
  useUpdateWorkingHoursOverrideMutation,
  useDeleteWorkingHoursOverrideMutation,
  useGetWorkingHoursOverridesQuery,
  useGetWorkingHoursQuery,
} from '../store/slices/workingHoursApi';

const WorkingHoursDateOverride = ({ workingHours, date, doctorId, closeModal }) => {
  const [createWorkingHoursOverride, { isLoading: isCreating }] = useCreateWorkingHoursOverrideMutation();
  const [updateWorkingHoursOverride, { isLoading: isUpdating }] = useUpdateWorkingHoursOverrideMutation();
  const [deleteWorkingHoursOverride, { isLoading: isDeleting }] = useDeleteWorkingHoursOverrideMutation();
  const { data: allOverrides = [] } = useGetWorkingHoursOverridesQuery();
  const { data: allWorkingHours = [] } = useGetWorkingHoursQuery();
  
  const [formData, setFormData] = useState({
    doctor: doctorId,
    date: date,
    is_day_off: false,
    day_off_reason: '',
    start_time: '',
    end_time: '',
    notes: '',
  });

  const [errors, setErrors] = useState({});
  const [existingOverride, setExistingOverride] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const isLoading = isCreating || isUpdating || isDeleting;

  // Function to get doctor name from available data
  const getDoctorName = () => {
    const finalDoctorId = doctorId || workingHours?.doctor;
    
    // Try to get from workingHours object
    if (workingHours?.doctor?.first_name && workingHours?.doctor?.last_name) {
      return `Dr. ${workingHours.doctor.first_name} ${workingHours.doctor.last_name}`;
    }
    
    if (workingHours?.doctor_name) {
      return workingHours.doctor_name.startsWith('Dr.') ? workingHours.doctor_name : `Dr. ${workingHours.doctor_name}`;
    }
    
    // Try to find from all working hours data (which includes doctor info)
    // Handle paginated response - extract results array
    const workingHoursList = allWorkingHours?.results || allWorkingHours || [];
    const doctorFromAll = Array.isArray(workingHoursList) ? workingHoursList.find(wh => 
      (wh.doctor_id === Number(finalDoctorId)) || 
      (wh.doctor?.id === Number(finalDoctorId)) ||
      (wh.id === Number(finalDoctorId))
    ) : null;
    
    if (doctorFromAll) {
      if (doctorFromAll.doctor?.first_name && doctorFromAll.doctor?.last_name) {
        return `Dr. ${doctorFromAll.doctor.first_name} ${doctorFromAll.doctor.last_name}`;
      }
      if (doctorFromAll.doctor_name) {
        return doctorFromAll.doctor_name.startsWith('Dr.') ? doctorFromAll.doctor_name : `Dr. ${doctorFromAll.doctor_name}`;
      }
      if (doctorFromAll.user?.first_name && doctorFromAll.user?.last_name) {
        return `Dr. ${doctorFromAll.user.first_name} ${doctorFromAll.user.last_name}`;
      }
    }
    
    // Try to find from existing overrides with complete doctor info
    // Handle paginated response - extract results array
    const overridesList = allOverrides?.results || allOverrides || [];
    const overrideWithName = Array.isArray(overridesList) ? overridesList.find(override => 
      override.doctor === Number(finalDoctorId) || override.doctor?.id === Number(finalDoctorId)
    ) : null;
    
    if (overrideWithName?.doctor_name) {
      return overrideWithName.doctor_name.startsWith('Dr.') ? overrideWithName.doctor_name : `Dr. ${overrideWithName.doctor_name}`;
    }
    
    // Use API call to fetch doctor name if needed - create a manual fetch
    const fetchDoctorName = async () => {
      try {
        const response = await fetch(`/api/doctors/`, {
          credentials: 'include',
        });
        if (response.ok) {
          const doctors = await response.json();
          const doctor = doctors.find(d => d.id === Number(finalDoctorId));
          if (doctor?.user?.first_name && doctor?.user?.last_name) {
            return `Dr. ${doctor.user.first_name} ${doctor.user.last_name}`;
          }
        }
      } catch (error) {
        console.error('Error fetching doctor info:', error);
      }
      return `Doctor ID: ${finalDoctorId}`;
    };
    
    // For now, try to extract from any available working hours that match this doctor
    const anyDocWork = allWorkingHours.find(wh => 
      String(wh.doctor_id) === String(finalDoctorId) || 
      String(wh.doctor?.id) === String(finalDoctorId)
    );
    
    if (anyDocWork?.doctor_name) {
      return anyDocWork.doctor_name.startsWith('Dr.') ? anyDocWork.doctor_name : `Dr. ${anyDocWork.doctor_name}`;
    }
    
    // Fallback to ID
    return `Doctor ID: ${finalDoctorId}`;
  };

  useEffect(() => {
    
    // Check if an override already exists for this doctor and date
    const finalDoctorId = doctorId || workingHours?.doctor;
    // Handle paginated response - extract results array
    const overridesList = allOverrides?.results || allOverrides || [];
    const existing = Array.isArray(overridesList) ? overridesList.find(override => 
      override.doctor === Number(finalDoctorId) && override.date === date
    ) : null;
    setExistingOverride(existing);
    setIsEditMode(!!existing);
    
    // If editing existing override, populate form with existing data
    if (existing) {
      setFormData(prev => ({
        ...prev,
        is_day_off: existing.is_day_off,
        day_off_reason: existing.reason || '',
        start_time: existing.start_time || '',
        end_time: existing.end_time || '',
        notes: existing.reason || '',
      }));
    } else {
      // Only use working hours default values if NOT editing an existing override
      if (workingHours && workingHours.working_hours_items && workingHours.working_hours_items.length > 0) {
        const firstItem = workingHours.working_hours_items[0];
        setFormData(prev => ({
          ...prev,
          start_time: firstItem.start_time || '',
          end_time: firstItem.end_time || '',
        }));
      }
    }
  }, [workingHours, doctorId, allOverrides, date]);

  const formatDateDisplay = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const validateForm = () => {
    const newErrors = {};

    // Past date validation
    const selectedDate = new Date(formData.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      newErrors.date = 'Cannot create overrides for past dates';
    }

    // Check if doctor ID is valid (with fallback)
    const finalDoctorId = doctorId || workingHours?.doctor;
    if (!finalDoctorId || isNaN(Number(finalDoctorId))) {
      newErrors.doctor = 'Invalid doctor ID';
    }

    if (!formData.is_day_off) {
      if (!formData.start_time) {
        newErrors.start_time = 'Start time is required when not a day off';
      }
      if (!formData.end_time) {
        newErrors.end_time = 'End time is required when not a day off';
      }
      if (formData.start_time && formData.end_time && formData.start_time >= formData.end_time) {
        newErrors.end_time = 'End time must be after start time';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the validation errors');
      return;
    }

    try {
      // Validate doctor ID is a number - use fallback from working hours if needed
      const finalDoctorId = doctorId || workingHours?.doctor;
      if (!finalDoctorId || isNaN(Number(finalDoctorId))) {
        toast.error('Invalid doctor ID. Please try selecting the date again.');
        return;
      }

      const overrideData = {
        doctor: finalDoctorId, // Use validated doctor ID
        date: formData.date,
        is_day_off: formData.is_day_off,
        reason: formData.is_day_off ? formData.day_off_reason : formData.notes || '', // Use 'reason' field as expected by serializer
        start_time: formData.is_day_off ? null : formData.start_time,
        end_time: formData.is_day_off ? null : formData.end_time,
      };

      let result;
      if (isEditMode && existingOverride) {
        // Update existing override
        result = await updateWorkingHoursOverride({ id: existingOverride.id, ...overrideData }).unwrap();
        toast.success(`Successfully updated override for ${formatDateDisplay(formData.date)}`);
      } else {
        // Create new override
        result = await createWorkingHoursOverride(overrideData).unwrap();
        toast.success(`Successfully created override for ${formatDateDisplay(formData.date)}`);
      }
      
      // Only close modal after successful operation
      if (result) {
        closeModal();
      }
    } catch (error) {
      console.error('Error with date override operation:', error);
      
      // More specific error handling
      if (error?.status === 201 || error?.status === 200) {
        // Sometimes RTK Query treats successful responses as errors due to serialization issues
        toast.success(isEditMode ? 'Successfully updated override' : 'Successfully created override');
        closeModal();
        return;
      }
      
      // Handle actual errors with better messaging for upsert behavior
      if (error?.data?.non_field_errors) {
        const errorMessage = error.data.non_field_errors[0] || 'Validation error';
        if (errorMessage.includes('already exists') || errorMessage.includes('unique')) {
          // This should not happen anymore with upsert, but just in case
          toast.info(`Updating existing override for ${formatDateDisplay(formData.date)}...`);
          // Try to refresh the data
          setTimeout(() => {
            closeModal();
          }, 1000);
        } else {
          toast.error(errorMessage);
        }
      } else if (error?.data?.detail) {
        toast.error(error.data.detail);
      } else if (error?.data && typeof error.data === 'object') {
        // Handle field-specific errors
        const fieldErrors = [];
        Object.entries(error.data).forEach(([field, messages]) => {
          if (Array.isArray(messages)) {
            fieldErrors.push(`${field}: ${messages.join(', ')}`);
          } else {
            fieldErrors.push(`${field}: ${messages}`);
          }
        });
        if (fieldErrors.length > 0) {
          toast.error(fieldErrors.join('\n'));
        } else {
          toast.error(isEditMode ? 'Failed to update date override' : 'Failed to create date override');
        }
      } else if (error?.message) {
        toast.error(error.message);
      } else {
        toast.error(isEditMode ? 'Failed to update date override' : 'Failed to create date override');
      }
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleDelete = async () => {
    if (!existingOverride) return;
    
    if (!confirm(`Are you sure you want to delete the override for ${formatDateDisplay(formData.date)}? This will revert to the regular weekly schedule.`)) {
      return;
    }

    try {
      await deleteWorkingHoursOverride(existingOverride.id).unwrap();
      toast.success(`Override deleted for ${formatDateDisplay(formData.date)}`);
      closeModal();
    } catch (error) {
      console.error('Error deleting override:', error);
      toast.error('Failed to delete override');
    }
  };

  return (
    <Transition appear show={true} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={closeModal}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-lg transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-700 to-green-800 rounded-lg flex items-center justify-center">
                      <CalendarDaysIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <Dialog.Title as="h3" className="text-lg font-semibold text-gray-600">
                        {isEditMode ? 'Edit Date Override' : 'Create Date Override'}
                      </Dialog.Title>
                      <p className="text-xs text-gray-600">
                        {isEditMode ? 'Modify working hours for this specific date' : 'Override working hours for a specific date'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={closeModal}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Date Display */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-blue-800">
                      <CalendarDaysIcon className="h-4 w-4" />
                      <span className="font-medium">Date:</span>
                      <span >{formatDateDisplay(formData.date)}</span>
                    </div>
                  </div>

                  {/* Doctor Display */}
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <UserIcon className="h-4 w-4" />
                      <span className="font-medium">Doctor:</span>
                      <span >
                        {getDoctorName()}
                      </span>
                    </div>
                  </div>

                  {/* Edit Mode Info */}
                  {isEditMode && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-blue-800">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <span className="font-medium">Editing Existing Override</span>
                      </div>
                      <p className="text-sm text-blue-700 mt-1">
                        You're modifying an existing override for this date.
                      </p>
                    </div>
                  )}

                  {/* Day Off Option */}
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.is_day_off}
                        onChange={(e) => handleInputChange('is_day_off', e.target.checked)}
                        className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500"
                      />
                      <span className="text-sm font-medium text-gray-900">
                        Mark as Day Off
                      </span>
                    </label>

                    {formData.is_day_off && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Reason (Optional)
                        </label>
                        <input
                          type="text"
                          value={formData.day_off_reason}
                          onChange={(e) => handleInputChange('day_off_reason', e.target.value)}
                          placeholder="e.g., Holiday, Vacation, Training..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        />
                      </div>
                    )}
                  </div>

                  {/* Working Hours (shown when not day off) */}
                  {!formData.is_day_off && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Start Time <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="time"
                          value={formData.start_time}
                          onChange={(e) => handleInputChange('start_time', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent ${
                            errors.start_time ? 'border-red-300' : 'border-gray-300'
                          }`}
                        />
                        {errors.start_time && (
                          <p className="mt-1 text-sm text-red-600">{errors.start_time}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          End Time <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="time"
                          value={formData.end_time}
                          onChange={(e) => handleInputChange('end_time', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent ${
                            errors.end_time ? 'border-red-300' : 'border-gray-300'
                          }`}
                        />
                        {errors.end_time && (
                          <p className="mt-1 text-sm text-red-600">{errors.end_time}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      rows={3}
                      placeholder="Any additional notes about this date override..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>

                  {/* Error Display */}
                  {errors.date && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                      <p className="text-sm text-red-700">{errors.date}</p>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                    >
                      Cancel
                    </button>
                    
                    {/* Delete button - only show in edit mode */}
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isLoading}
                        className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {isDeleting ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Deleting...
                          </>
                        ) : (
                          <>
                            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            Delete Override
                          </>
                        )}
                      </button>
                    )}
                    
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg hover:from-emerald-700 hover:to-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          {isEditMode ? 'Updating...' : 'Creating...'}
                        </>
                      ) : (
                        <>
                          <ClockIcon className="h-4 w-4" />
                          {isEditMode ? 'Update Override' : 'Create Override'}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default WorkingHoursDateOverride;