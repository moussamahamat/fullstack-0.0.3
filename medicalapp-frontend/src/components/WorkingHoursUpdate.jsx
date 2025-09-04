import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  useUpdateWorkingHourMutation,
  useCreateWorkingHourMutation,
  useUpdateWorkingHourItemMutation,
  useCreateWorkingHourItemMutation,
  useGetWorkingHourQuery
} from "../store/slices/workingHoursApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  ClockIcon,
  UserGroupIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  TrashIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

// Days of the week for the dropdown
const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const WorkingHoursUpdate = ({ workingHours, closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    id: "",
    user: "",
    user_name: "",
    is_active: true,
  });

  // Time slots state
  const [timeSlots, setTimeSlots] = useState([
    { id: 1, day_of_week: 0, start_time: "09:00", end_time: "17:00" }
  ]);

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const [updateWorkingHours, { isLoading: isUpdating }] = useUpdateWorkingHourMutation();
  const [createWorkingHours] = useCreateWorkingHourMutation();
  const [updateWorkingHoursItem] = useUpdateWorkingHourItemMutation();
  const [createWorkingHoursItem] = useCreateWorkingHourItemMutation();

  // Initialize form data when workingHours prop changes
  useEffect(() => {
    if (workingHours) {
      // Set basic form data
      setFormData({
        id: workingHours.id,
        user: workingHours.doctor?.id || workingHours.doctor,
        user_name: workingHours.doctor_name || 
                    (workingHours.doctor?.first_name && workingHours.doctor?.last_name 
                      ? `${workingHours.doctor.first_name} ${workingHours.doctor.last_name}`
                      : ''),
        is_active: workingHours.is_active !== undefined ? workingHours.is_active : true,
      });

      // Set time slots
      if (workingHours.items && workingHours.items.length > 0) {
        setTimeSlots(workingHours.items.map((item, index) => ({
          id: item.id || `temp-${index}`,
          day_of_week: item.day_of_week,
          start_time: item.start_time?.slice(0, 5) || "09:00",
          end_time: item.end_time?.slice(0, 5) || "17:00"
        })));
      } else if (workingHours.day_of_week !== undefined) {
        // Backward compatibility with old format
        setTimeSlots([{
          id: workingHours.id || 'temp-0',
          day_of_week: workingHours.day_of_week,
          start_time: workingHours.start_time?.slice(0, 5) || "09:00",
          end_time: workingHours.end_time?.slice(0, 5) || "17:00"
        }]);
      }

      // Set search query if doctor is available
      if (workingHours.doctor) {
        const doctor = workingHours.doctor;
        if (doctor.first_name && doctor.last_name) {
          setSearchQuery(`${doctor.first_name} ${doctor.last_name}`);
        } else if (workingHours.doctor_name) {
          setSearchQuery(workingHours.doctor_name);
        }
      }
    }
  }, [workingHours]);

  // Filter users (employees) based on search query
  // Handle paginated response - extract results array
  const usersList = users?.results || users || [];
  const filteredUsers = Array.isArray(usersList) ? usersList.filter(
    (user) =>
      // Only show employees (exclude patients)
      user.role !== 'patient' &&
      (`${user.first_name} ${user.last_name}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      user.specialization?.toLowerCase().includes(searchQuery.toLowerCase()))
  ) : [];

  // Handle input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Clear error when field is edited
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  // Handle time slot changes
  const handleTimeSlotChange = (index, field, value) => {
    const newTimeSlots = [...timeSlots];
    newTimeSlots[index] = {
      ...newTimeSlots[index],
      [field]: field === 'day_of_week' ? daysOfWeek.indexOf(value) : value
    };
    setTimeSlots(newTimeSlots);
  };

  // Add a new time slot
  const addTimeSlot = () => {
    setTimeSlots([
      ...timeSlots,
      { 
        id: `temp-${Date.now()}`,
        day_of_week: 0, 
        start_time: "09:00", 
        end_time: "17:00" 
      },
    ]);
  };

  // Remove a time slot
  const removeTimeSlot = (index) => {
    if (timeSlots.length > 1) {
      const newTimeSlots = [...timeSlots];
      newTimeSlots.splice(index, 1);
      setTimeSlots(newTimeSlots);
    }
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      // Prepare time slots data first
      const timeSlotsData = timeSlots.map((slot) => ({
        id: String(slot.id).startsWith('temp-') ? undefined : slot.id,
        day_of_week: typeof slot.day_of_week === 'number' 
          ? slot.day_of_week 
          : daysOfWeek.indexOf(slot.day_of_week),
        start_time: slot.start_time,
        end_time: slot.end_time,
      }));

      let workingHoursId = formData.id;

      // If we have an ID, update existing working hours
      if (workingHoursId) {
        // Update working hours with items included
        await updateWorkingHours({
          id: workingHoursId,
          doctor: formData.user,
          is_active: formData.is_active,
          items: timeSlotsData
        }).unwrap();
      } else {
        // For new working hours, include the time slots in the initial creation
        const response = await createWorkingHours({
          doctor: formData.user,
          is_active: formData.is_active,
          items: timeSlotsData
        }).unwrap();
        
        if (response && response.id) {
          workingHoursId = response.id;
        } else {
          throw new Error("Failed to create working hours: No ID returned");
        }
      }

      // Time slots are now handled within the create/update logic above
      
      // Show success message
      toast.success(
        workingHoursId === formData.id 
          ? "Working hours updated successfully" 
          : "Working hours created successfully"
      );
      
      closeModal(true);
    } catch (error) {
      console.error("Error saving working hours:", error);
      console.error("Full error details:", JSON.stringify(error, null, 2));
      
      // Extract and display validation errors if they exist
      if (error?.data) {
        const { data } = error;
        if (typeof data === 'object') {
          // Handle field-level validation errors
          const fieldErrors = Object.entries(data)
            .filter(([key]) => key !== 'detail' && key !== 'message')
            .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`);
          
          if (fieldErrors.length > 0) {
            toast.error(`Validation error: ${fieldErrors.join('; ')}`);
            return;
          }
        }
        
        // Handle other error formats
        if (data.detail || data.message) {
          toast.error(data.detail || data.message);
          return;
        }
      }
      
      // Fallback error message
      toast.error(
        error?.message || 
        "An error occurred while saving working hours. Please check the console for details."
      );
    }
  };

  // Form validation
  const validateForm = () => {
    const newErrors = {};

    if (!formData.user) {
      newErrors.user = "Employee is required";
    }

    // Validate each time slot
    timeSlots.forEach((slot, index) => {
      if (slot.day_of_week === "" || slot.day_of_week === undefined) {
        newErrors[`timeSlot_${index}_day`] = "Day is required";
      }
      if (!slot.start_time) {
        newErrors[`timeSlot_${index}_start`] = "Start time is required";
      } else if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(slot.start_time)) {
        newErrors[`timeSlot_${index}_start`] = "Invalid time format (HH:MM)";
      }
      if (!slot.end_time) {
        newErrors[`timeSlot_${index}_end`] = "End time is required";
      } else if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(slot.end_time)) {
        newErrors[`timeSlot_${index}_end`] = "Invalid time format (HH:MM)";
      } else if (slot.start_time && slot.end_time <= slot.start_time) {
        newErrors[`timeSlot_${index}_end`] = "End time must be after start time";
      }
    });

    return newErrors;
  };

  // Format time for display
  const formatTime = (timeString) => {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${period}`;
  };

  // Toggle active status
  const toggleActiveStatus = () => {
    setFormData(prev => ({
      ...prev,
      is_active: !prev.is_active
    }));
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  if (!workingHours) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl p-6 max-w-md w-full">
          <div className="text-center">
            <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-yellow-500" />
            <h3 className="mt-2 text-lg font-medium text-gray-900">No working hours selected</h3>
            <p className="mt-1 text-sm text-gray-500">Please select working hours to edit.</p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => closeModal(false)}
                className="inline-flex justify-center rounded-md border border-transparent bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div 
        ref={modalRef}
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <ClockIcon className="h-6 w-6 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">
                Update Working Hours
              </h2>
            </div>
            <button
              onClick={() => closeModal(false)}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              aria-label="Close"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Doctor Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Doctor
              <span className="text-red-500 ml-1">*</span>
            </label>
            <div className="relative" ref={searchRef}>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserGroupIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Search employees..."
                  value={formData.user_name || searchQuery}
                  readOnly={!!formData.user}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  onFocus={() => !formData.user && setIsDropdownOpen(true)}
                />
                {formData.user && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        user: "",
                        user_name: ""
                      }));
                      setSearchQuery("");
                    }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Doctor dropdown */}
              {isDropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
                  {loadingUsers ? (
                    <div className="px-4 py-2 text-gray-500">Loading employees...</div>
                  ) : filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <div
                        key={user.id}
                        className={`px-4 py-2 hover:bg-gray-100 cursor-pointer ${
                          formData.user === user.id ? 'bg-emerald-50' : ''
                        }`}
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            user: user.id,
                            user_name: `${user.first_name} ${user.last_name}`
                          }));
                          setSearchQuery(`${user.first_name} ${user.last_name}`);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-medium mr-3">
                            {user.first_name.charAt(0)}{user.last_name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              {user.first_name} {user.last_name} ({user.role})
                            </div>
                            <div className="text-sm text-gray-500">
                              {user.specialization || user.role || 'Employee'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-gray-500">No employees found</div>
                  )}
                </div>
              )}
            </div>
            {errors.user && (
              <p className="mt-1 text-sm text-red-600">{errors.user}</p>
            )}
          </div>

          {/* Active Status Toggle */}
          <div className="mb-6">
            <div className="flex items-center">
              <button
                type="button"
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                  formData.is_active ? 'bg-emerald-600' : 'bg-gray-200'
                }`}
                role="switch"
                aria-checked={formData.is_active}
                onClick={toggleActiveStatus}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    formData.is_active ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="ml-3">
                <span className="text-sm font-medium text-gray-700">
                  {formData.is_active ? 'Active' : 'Inactive'}
                </span>
                <p className="text-xs text-gray-500">
                  {formData.is_active ? 'This schedule is currently active' : 'This schedule is currently inactive'}
                </p>
              </span>
            </div>
          </div>

          {/* Time Slots Section */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-800">Time Slots</h3>
              <button
                type="button"
                onClick={addTimeSlot}
                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <PlusIcon className="-ml-0.5 mr-1.5 h-4 w-4" />
                Add Time Slot
              </button>
            </div>

            {timeSlots.map((slot, index) => (
              <div key={slot.id} className="bg-gray-50 p-4 rounded-lg mb-4 relative">
                {timeSlots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTimeSlot(index)}
                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                    aria-label="Remove time slot"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Day of Week */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Day of Week <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                      value={daysOfWeek[slot.day_of_week] || ''}
                      onChange={(e) => handleTimeSlotChange(index, 'day_of_week', e.target.value)}
                    >
                      <option value="">Select a day</option>
                      {daysOfWeek.map((day, i) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                    {errors[`timeSlot_${index}_day`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`timeSlot_${index}_day`]}</p>
                    )}
                  </div>

                  {/* Start Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <ClockIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="time"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        value={slot.start_time}
                        onChange={(e) => handleTimeSlotChange(index, 'start_time', e.target.value)}
                      />
                    </div>
                    {errors[`timeSlot_${index}_start`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`timeSlot_${index}_start`]}</p>
                    )}
                  </div>

                  {/* End Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <ClockIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="time"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        value={slot.end_time}
                        onChange={(e) => handleTimeSlotChange(index, 'end_time', e.target.value)}
                        min={slot.start_time}
                      />
                    </div>
                    {errors[`timeSlot_${index}_end`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`timeSlot_${index}_end`]}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Form Actions */}
          <div className="mt-8 flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => closeModal(false)}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              disabled={isUpdating}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50"
              disabled={isUpdating || !formData.user || timeSlots.length === 0}
            >
              {isUpdating ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Updating...
                </>
              ) : (
                'Update Schedule'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkingHoursUpdate;
