import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useCreateBreakTimeMutation } from "../store/slices/breakTimeApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetWorkingHoursQuery } from "../store/slices/workingHoursApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import { useSelector } from "react-redux";
import {
  XMarkIcon,
  CalendarDaysIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

const BreakTimeCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    doctor: "",
    description: "",
    is_active: true,
    items: [{ day_of_week: "", start_time: "", end_time: "", description: "" }], // Support multiple items
    useMultiple: true, // Always use multiple mode
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // API queries and mutations
  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const { data: workingHours = [], isLoading: loadingWorkingHours } = useGetWorkingHoursQuery();
  const [createBreakTime, { isLoading: isCreating }] = useCreateBreakTimeMutation();

  // Functions to manage multiple break time items
  const addBreakTimeItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { day_of_week: "", start_time: "", end_time: "", description: "" }]
    }));
  };

  const removeBreakTimeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };

  const updateBreakTimeItem = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  // Toggle between single and multiple mode
  const toggleMultipleMode = () => {
    setFormData(prev => ({
      ...prev,
      useMultiple: !prev.useMultiple,
      items: !prev.useMultiple ? prev.items : [prev.items[0] || { day_of_week: "", start_time: "", end_time: "", description: "" }]
    }));
  };

  // Get authenticated user
  const { currentUser } = useSelector((state) => state.auth);

  // Day of week options
  const DAY_CHOICES = [
    { value: 0, label: "Monday" },
    { value: 1, label: "Tuesday" },
    { value: 2, label: "Wednesday" },
    { value: 3, label: "Thursday" },
    { value: 4, label: "Friday" },
    { value: 5, label: "Saturday" },
    { value: 6, label: "Sunday" },
  ];

  // Sanitize backend messages to avoid unsafe content in toasts
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  // Get working hours for selected doctor
  const selectedDoctorWorkingHours = useMemo(() => {
    if (!formData.doctor) return [];
    // Handle paginated response - extract results array
    const workingHoursList = workingHours?.results || workingHours || [];
    return Array.isArray(workingHoursList) ? workingHoursList.filter(
      (wh) => wh.doctor === parseInt(formData.doctor) || wh.doctor?.id === parseInt(formData.doctor)
    ) : [];
  }, [workingHours, formData.doctor]);

  // Get working hours items for selected doctor
  const selectedDoctorWorkingHoursItems = useMemo(() => {
    if (!selectedDoctorWorkingHours.length) return [];
    const allItems = [];
    selectedDoctorWorkingHours.forEach(wh => {
      if (wh.items) {
        wh.items.forEach(item => {
          allItems.push({
            ...item,
            doctor_id: wh.doctor,
            working_hours_id: wh.id
          });
        });
      }
    });
    return allItems;
  }, [selectedDoctorWorkingHours]);

  // Get available days for the selected doctor
  const availableDays = useMemo(() => {
    const workingDays = selectedDoctorWorkingHoursItems.map((item) => item.day_of_week);
    return DAY_CHOICES.filter((day) => workingDays.includes(day.value));
  }, [selectedDoctorWorkingHoursItems]);

  // Get working hours for selected day
  const selectedDayWorkingHours = useMemo(() => {
    if (!formData.doctor || formData.day_of_week === "") return null;
    return selectedDoctorWorkingHoursItems.find(
      (item) => item.day_of_week === parseInt(formData.day_of_week)
    );
  }, [selectedDoctorWorkingHoursItems, formData.day_of_week]);

  // Auto-select current user as doctor if they are a doctor
  useEffect(() => {
    const doctorsList = doctors?.results || doctors || [];
    if (currentUser && doctorsList.length > 0) {
      const currentUserAsDoctor = doctorsList.find(
        (doctor) => doctor.id === currentUser.id || doctor.user?.id === currentUser.id
      );
      if (currentUserAsDoctor) {
        const doctorId = currentUserAsDoctor.id || currentUserAsDoctor.user?.id;
        setFormData((prev) => ({
          ...prev,
          doctor: doctorId.toString(),
          day_of_week: "",
          start_time: "",
          end_time: "",
        }));
        setSearchQuery(
          `Dr. ${currentUserAsDoctor.first_name || currentUserAsDoctor.user?.first_name} ${
            currentUserAsDoctor.last_name || currentUserAsDoctor.user?.last_name
          }`
        );
      }
    }
  }, [currentUser, doctors]);

  // Update search query when doctor changes
  useEffect(() => {
    const doctorsList = doctors?.results || doctors || [];
    if (formData.doctor && doctorsList.length > 0) {
      const selectedDoctor = doctorsList.find((doctor) => doctor.id === parseInt(formData.doctor));
      if (selectedDoctor) {
        setSearchQuery(
          `Dr. ${selectedDoctor.first_name || selectedDoctor.user?.first_name} ${
            selectedDoctor.last_name || selectedDoctor.user?.last_name
          }`
        );
      } else {
        setSearchQuery("");
      }
    }
  }, [formData.doctor, doctors]);

  // Reset dependent fields when doctor or day changes
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      day_of_week: "",
      items: prev.items.map(item => ({ ...item, start_time: "", end_time: "" }))
    }));
    setTouched((prev) => ({
      ...prev,
      day_of_week: false,
      start_time: false,
      end_time: false,
    }));
  }, [formData.doctor]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map(item => ({ ...item, start_time: "", end_time: "" }))
    }));
    setTouched((prev) => ({
      ...prev,
      start_time: false,
      end_time: false,
    }));
  }, [formData.day_of_week]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.doctor) {
      newErrors.doctor = "Doctor is required";
    }

    // Validate all items have required fields
    let hasValidItems = false;
    formData.items.forEach((item, index) => {
      if (!item.day_of_week && item.day_of_week !== 0) {
        newErrors[`item_${index}_day_of_week`] = "Day of week is required";
      }
      
      if (item.day_of_week !== "" && item.start_time && item.end_time) {
        hasValidItems = true;
        
        // Basic time validation first
        if (item.end_time <= item.start_time) {
          newErrors[`item_${index}_end_time`] = "End time must be after start time";
        }
        
        // Find working hours for this specific day - more robust lookup
        if (formData.doctor && workingHours && workingHours.length > 0) {
          const doctorId = parseInt(formData.doctor);
          const dayOfWeek = parseInt(item.day_of_week);
          
          // Find working hours for the selected doctor
          const selectedDoctorWorkingHours = workingHours.filter(
            (wh) => {
              const whDoctorId = wh.doctor?.id || wh.doctor;
              return whDoctorId === doctorId;
            }
          );
          
          // Find working hours for the specific day
          let selectedDayWorkingHours = null;
          for (const wh of selectedDoctorWorkingHours) {
            if (wh.items && Array.isArray(wh.items)) {
              const dayItem = wh.items.find(whItem => parseInt(whItem.day_of_week) === dayOfWeek);
              if (dayItem) {
                selectedDayWorkingHours = dayItem;
                break;
              }
            }
          }
          
          if (!selectedDayWorkingHours) {
            // Only show error if we have working hours data but no match for this day
            if (selectedDoctorWorkingHours.length > 0) {
              newErrors[`item_${index}_day_of_week`] = "No working hours set for this day";
            }
          } else {
            // Validate time ranges against working hours
            if (item.start_time < selectedDayWorkingHours.start_time) {
              newErrors[`item_${index}_start_time`] = `Start time must be after ${selectedDayWorkingHours.start_time}`;
            }
            if (item.end_time > selectedDayWorkingHours.end_time) {
              newErrors[`item_${index}_end_time`] = `End time must be before ${selectedDayWorkingHours.end_time}`;
            }
          }
        }
      }
    });

    if (!hasValidItems) {
      newErrors.items = "At least one break time slot with day, start and end times is required";
    }

    setErrors(newErrors);
    return newErrors;
  }, [formData, workingHours]);

  // Helper function to get input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'}
    `.trim();
  };

  // Event handlers
  const handleInputChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      setFormData((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : name === "doctor" ? parseInt(value) || "" : value,
      }));
      if (errors[name]) {
        setErrors((prev) => ({
          ...prev,
          [name]: undefined,
        }));
      }
    },
    [errors]
  );

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setIsDropdownOpen(true);
    if (errors.doctor) {
      setErrors((prev) => ({
        ...prev,
        doctor: undefined,
      }));
    }
  };

  const handleDoctorSelect = (doctor) => {
    const doctorId = doctor.id || doctor.user?.id;
    setFormData((prev) => ({
      ...prev,
      doctor: doctorId.toString(),
      day_of_week: "",
      start_time: "",
      end_time: "",
    }));
    setSearchQuery(
      `Dr. ${doctor.first_name || doctor.user?.first_name} ${doctor.last_name || doctor.user?.last_name}`
    );
    setIsDropdownOpen(false);
    setTouched((prev) => ({
      ...prev,
      doctor: true,
    }));
  };

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));
    if (name === "doctor_search") {
      setTimeout(() => setIsDropdownOpen(false), 200);
    }
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
        closeModal();
      }
    },
    [closeModal]
  );

  // Format time for display
  const formatTimeForDisplay = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours);
    const period = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${period}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all items
    let allValid = true;
    const itemErrors = {};
    
    formData.items.forEach((item, index) => {
      if (!item.start_time || !item.end_time) {
        allValid = false;
        itemErrors[`item_${index}`] = "Both start and end times are required";
      }
    });

    setTouched({
      doctor: true,
      day_of_week: true,
      items: true,
    });

    const currentErrors = validateForm();
    if (Object.keys(currentErrors).length > 0 || !allValid) {
      showError("Please fix the errors in the form");
      return;
    }

    // No need to validate working hours here - validation already handled individual items

    // Prepare data for submission - now each item can have different days
    const formattedData = {
      // Always use the new structure with individual items
      doctor: formData.doctor,
      uses_items: true,
      items: formData.items.map(item => ({
        day_of_week: parseInt(item.day_of_week),
        start_time: item.start_time,
        end_time: item.end_time,
        description: item.description?.trim() || null,
      })),
      description: formData.description?.trim() || null,
      is_active: formData.is_active,
    };

    console.log("Submitting payload:", formattedData); // Log payload for debugging

    const loadingToastId = showLoading("Creating break time...");
    try {
      await createBreakTime(formattedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Break time created successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      if (error?.data && typeof error.data === "object") {
        if (error.data.non_field_errors) {
          showError(sanitizeErrorMessage(error.data.non_field_errors[0]));
        } else if (error.data.detail) {
          showError(sanitizeErrorMessage(error.data.detail));
        } else {
          const backendErrors = {};
          Object.keys(error.data).forEach((key) => {
            const raw = Array.isArray(error.data[key]) ? error.data[key][0] : error.data[key];
            backendErrors[key] = sanitizeErrorMessage(raw);
          });
          setErrors(backendErrors);
          showError("Please check the form for errors");
        }
      } else {
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to create break time."));
      }
    }
  };

  // Filtered doctors based on search query
  const filteredDoctors = useMemo(() => {
    // Handle paginated response - access results array
    const doctorsList = doctors?.results || doctors || [];
    if (!Array.isArray(doctorsList)) return [];
    
    const term = searchQuery.toLowerCase();
    return doctorsList.filter((doctor) => {
      const firstName = doctor.first_name || doctor.user?.first_name || "";
      const lastName = doctor.last_name || doctor.user?.last_name || "";
      return `${firstName} ${lastName}`.toLowerCase().includes(term);
    });
  }, [searchQuery, doctors]);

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
                <CalendarDaysIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Create Break Time
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
              disabled={isCreating}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Doctor Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserGroupIcon className="h-4 w-4" />
                Doctor Selection
              </h4>
              <div className="space-y-2 relative">
                <label htmlFor="doctor_search" className="block text-sm font-medium text-gray-700">
                  Doctor <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="doctor_search"
                    name="doctor_search"
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onBlur={handleInputBlur}
                    onFocus={() => setIsDropdownOpen(true)}
                    placeholder={loadingDoctors ? "Loading doctors..." : "Search for a doctor"}
                    className={`${getInputClasses("doctor")} pl-10`}
                    aria-invalid={Boolean(errors.doctor && touched.doctor)}
                    aria-describedby={errors.doctor && touched.doctor ? "doctor-error" : undefined}
                    disabled={isCreating || loadingDoctors}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
                {isDropdownOpen && searchQuery && (
                  <div
                    ref={searchRef}
                    className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                  >
                    {filteredDoctors.length > 0 ? (
                      filteredDoctors.map((doctor) => (
                        <div
                          key={doctor.id}
                          onClick={() => handleDoctorSelect(doctor)}
                          className="px-4 py-2 hover:bg-emerald-50 cursor-pointer text-sm text-gray-900 flex items-center gap-2"
                        >
                          <UserGroupIcon className="h-4 w-4 text-emerald-600" />
                          Dr. {doctor.first_name || doctor.user?.first_name}{" "}
                          {doctor.last_name || doctor.user?.last_name}
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        No doctors found
                      </div>
                    )}
                  </div>
                )}
                {errors.doctor && touched.doctor && (
                  <p id="doctor-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.doctor}
                  </p>
                )}
              </div>
            </div>


            {/* Break Time Slots */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  <ClockIcon className="h-4 w-4" />
                  Break Time Slots
                </h4>
                <button
                  type="button"
                  onClick={addBreakTimeItem}
                  className="px-3 py-1.5 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-1"
                >
                  <PlusIcon className="h-4 w-4" />
                  Add Slot
                </button>
              </div>
              
              <div className="space-y-4">
                {formData.items.map((item, index) => (
                  <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="text-sm font-medium text-gray-800">
                        Slot {index + 1}
                      </h5>
                      {formData.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBreakTimeItem(index)}
                          className="text-red-600 hover:text-red-800 p-1 rounded transition-colors"
                          aria-label={`Remove slot ${index + 1}`}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* Day of Week */}
                      <div className="space-y-2 md:col-span-2 lg:col-span-1">
                        <label className="block text-sm font-medium text-gray-700">
                          Day of Week <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={item.day_of_week}
                            onChange={(e) => updateBreakTimeItem(index, 'day_of_week', e.target.value)}
                            disabled={!formData.doctor || availableDays.length === 0 || isCreating}
                            className={`${getInputClasses(`item_${index}_day_of_week`)} pl-10`}
                          >
                            <option value="">
                              {!formData.doctor
                                ? "Select doctor first"
                                : availableDays.length === 0
                                ? "No working days available"
                                : "Select day"}
                            </option>
                            {availableDays.map((day) => (
                              <option key={day.value} value={day.value}>
                                {day.label}
                              </option>
                            ))}
                          </select>
                          <CalendarDaysIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                        {errors[`item_${index}_day_of_week`] && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}_day_of_week`]}
                          </p>
                        )}
                      </div>
                      {/* Start Time */}
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Start Time <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="time"
                            value={item.start_time}
                            onChange={(e) => updateBreakTimeItem(index, 'start_time', e.target.value)}
                            step="60"
                            className={`${getInputClasses(`item_${index}_start_time`)} pl-10`}
                            disabled={!item.day_of_week || isCreating}
                          />
                          <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                        {errors[`item_${index}_start_time`] && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}_start_time`]}
                          </p>
                        )}
                      </div>
                      
                      {/* End Time */}
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          End Time <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="time"
                            value={item.end_time}
                            onChange={(e) => updateBreakTimeItem(index, 'end_time', e.target.value)}
                            min={item.start_time}
                            step="60"
                            className={`${getInputClasses(`item_${index}_end_time`)} pl-10`}
                            disabled={!item.day_of_week || isCreating}
                          />
                          <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                        {errors[`item_${index}_end_time`] && (
                          <p className="flex items-center gap-2 text-sm text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            {errors[`item_${index}_end_time`]}
                          </p>
                        )}
                      </div>
                      
                      {/* Description */}
                      <div className="space-y-2 lg:col-span-3">
                        <label className="block text-sm font-medium text-gray-700">
                          Description
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={item.description || ''}
                            onChange={(e) => updateBreakTimeItem(index, 'description', e.target.value)}
                            placeholder="Optional description (e.g., Lunch break, Meeting, etc.)"
                            className={`${getInputClasses('description')} pl-10`}
                            disabled={isCreating}
                            maxLength={255}
                          />
                          <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* General Settings */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4">General Settings</h4>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                  disabled={isCreating}
                />
                <label htmlFor="is_active" className="ml-2 text-sm font-medium text-gray-700">
                  Active
                </label>
                <span className="ml-2 text-xs text-gray-500">
                  (Uncheck to create an inactive break time)
                </span>
              </div>
            </div>

            {/* Break Time Preview */}
            {formData.doctor && formData.items.some(item => item.day_of_week !== "" && item.start_time && item.end_time) && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <ClockIcon className="h-4 w-4" />
                  Break Time Preview
                </h4>
                <div className="text-sm text-gray-800 space-y-2">
                  <p className="font-medium">
                    Dr. {(doctors?.results || doctors || []).find((doctor) => doctor.id === parseInt(formData.doctor))?.first_name}{" "}
                    {(doctors?.results || doctors || []).find((doctor) => doctor.id === parseInt(formData.doctor))?.last_name}
                  </p>
                  <div>
                    <span className="font-medium">Break Times:</span>
                  </div>
                  
                  {formData.items.filter(item => item.day_of_week !== "" && item.start_time && item.end_time).map((item, index) => (
                    <div key={index} className="ml-4 p-2 bg-white rounded border">
                      <p>
                        <span className="font-medium">
                          {DAY_CHOICES.find((day) => day.value === parseInt(item.day_of_week))?.label} - 
                          Slot {index + 1}:
                        </span>{" "}
                        {formatTimeForDisplay(item.start_time)} - {formatTimeForDisplay(item.end_time)}
                      </p>
                      {item.description && (
                        <p className="text-xs text-gray-600">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                  <p>
                    <span className="font-medium">Status:</span> {formData.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              disabled={isCreating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={
                isCreating ||
                !formData.doctor ||
                !formData.items.some(item => item.day_of_week !== "" && item.start_time && item.end_time)
              }
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating...
                </>
              ) : (
                <>
                  <CalendarDaysIcon className="h-4 w-4" />
                  Create Break Time
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakTimeCreate;
