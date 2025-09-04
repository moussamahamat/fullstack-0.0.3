import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdateBreakTimeMutation } from "../store/slices/breakTimeApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetWorkingHoursQuery } from "../store/slices/workingHoursApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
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

const BreakTimeUpdate = ({ breakTime, closeModal }) => {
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
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);


  // API queries and mutations
  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const { data: workingHours = [], isLoading: loadingWorkingHours } = useGetWorkingHoursQuery();
  const [updateBreakTime, { isLoading: isUpdating }] = useUpdateBreakTimeMutation();

  // Functions to manage multiple break time items
  const addBreakTimeItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { start_time: "", end_time: "", description: "" }]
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
      items: !prev.useMultiple ? prev.items : [prev.items[0] || { start_time: "", end_time: "", description: "" }]
    }));
  };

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

  // Sanitize backend messages to avoid unsafe content in UI/toasts
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>'"`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  // Normalize time format for <input type="time">
  const normalizeTime = (time) => {
    if (!time) return "";
    // Handle formats like "12:00:00" or "12:00"
    const [hours, minutes] = time.split(":");
    return `${hours}:${minutes.padStart(2, "0")}`;
  };

  // Get working hours for selected doctor
  const selectedDoctorWorkingHours = useMemo(() => {
    if (!formData.doctor) return [];
    // Handle paginated response - extract results array
    const workingHoursList = workingHours?.results || workingHours || [];
    if (!Array.isArray(workingHoursList)) return [];
    
    return workingHoursList.filter(
      (wh) => wh.doctor === parseInt(formData.doctor) || wh.doctor?.id === parseInt(formData.doctor)
    );
  }, [workingHours, formData.doctor]);

  // Get available days for the selected doctor
  const availableDays = useMemo(() => {
    // Extract day_of_week from nested items structure
    const workingDays = selectedDoctorWorkingHours.flatMap((wh) => 
      wh.items ? wh.items.map(item => item.day_of_week) : []
    );
    return DAY_CHOICES.filter((day) => workingDays.includes(day.value));
  }, [selectedDoctorWorkingHours]);

  // Get working hours for selected day
  const selectedDayWorkingHours = useMemo(() => {
    if (!formData.doctor || formData.day_of_week === "") return null;
    // Find the working hours item for the selected day
    for (const wh of selectedDoctorWorkingHours) {
      if (wh.items) {
        const dayItem = wh.items.find(item => item.day_of_week === parseInt(formData.day_of_week));
        if (dayItem) {
          return dayItem;
        }
      }
    }
    return null;
  }, [selectedDoctorWorkingHours, formData.day_of_week]);

  // Initialize form data
  useEffect(() => {
    if (breakTime) {
      console.log("Initializing form with break time data:", breakTime);
      
      // Get doctor ID from the serialized response
      let doctorId = "";
      
      // The backend serializer now provides the doctor field directly
      if (breakTime.doctor) {
        doctorId = breakTime.doctor.toString();
      }
      // Fallback to working_hours_item_details if available
      else if (breakTime.working_hours_item_details?.doctor_id) {
        doctorId = breakTime.working_hours_item_details.doctor_id.toString();
      }
      
      // Handle both single break time and multiple items
      const hasMultipleItems = breakTime.uses_items && breakTime.items && breakTime.items.length > 0;
      const items = hasMultipleItems
        ? breakTime.items.map(item => ({
            id: item.id,
            day_of_week: item.day_of_week !== undefined ? item.day_of_week.toString() : "",
            start_time: normalizeTime(item.start_time),
            end_time: normalizeTime(item.end_time),
            description: item.description || "",
          }))
        : [{ // Single break time converted to items format
            day_of_week: breakTime.day_of_week !== undefined ? breakTime.day_of_week.toString() : "",
            start_time: normalizeTime(breakTime.start_time),
            end_time: normalizeTime(breakTime.end_time),
            description: breakTime.description || "",
          }];

      const initialData = {
        doctor: doctorId,
        description: breakTime.description || "",
        is_active: breakTime.is_active !== undefined ? breakTime.is_active : true,
        items: items.length > 0 ? items : [{ day_of_week: "", start_time: "", end_time: "", description: "" }],
        useMultiple: true, // Always use multiple mode
      };
      
      console.log("Setting form data:", initialData);
      console.log("Doctor ID found:", doctorId);
      setFormData(initialData);
    }
  }, [breakTime]);

  // Update doctor search term when doctor is pre-selected
  useEffect(() => {
    if (formData.doctor && doctors.length > 0) {
      const currentDoctor = doctors.find(
        (d) => (d.user?.id || d.id).toString() === formData.doctor
      );
      if (currentDoctor) {
        const firstName = currentDoctor.user?.first_name || currentDoctor.first_name || "";
        const lastName = currentDoctor.user?.last_name || currentDoctor.last_name || "";
        const searchTerm = `Dr. ${firstName} ${lastName}`.trim();
        setDoctorSearchTerm(searchTerm);
      } else {
        setDoctorSearchTerm("");
      }
    } else if (!formData.doctor) {
      setDoctorSearchTerm("");
    }
  }, [formData.doctor, doctors]);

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
        [name]: type === "checkbox" ? checked : value,
        // Reset items times when day changes to ensure they're valid for the new day
        ...(name === "day_of_week" ? { 
          items: prev.items.map(item => ({ ...item, start_time: "", end_time: "" })) 
        } : {}),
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

  const handleDoctorSearchChange = (e) => {
    setDoctorSearchTerm(e.target.value);
    setShowDoctorDropdown(e.target.value.length > 0);
    if (errors.doctor) {
      setErrors((prev) => ({
        ...prev,
        doctor: undefined,
      }));
    }
  };

  const handleDoctorSelect = (doctor) => {
    const doctorId = doctor.user?.id || doctor.id;
    // Reset day/time fields when changing to a different doctor
    const isDifferentDoctor = formData.doctor !== doctorId.toString();
    setFormData((prev) => ({
      ...prev,
      doctor: doctorId.toString(),
      // Only reset these fields if changing to a different doctor
      ...(isDifferentDoctor ? { 
        items: prev.items.map(item => ({ ...item, day_of_week: "", start_time: "", end_time: "" }))
      } : {}),
    }));
    const firstName = doctor.user?.first_name || doctor.first_name || "";
    const lastName = doctor.user?.last_name || doctor.last_name || "";
    setDoctorSearchTerm(`Dr. ${firstName} ${lastName}`.trim());
    setShowDoctorDropdown(false);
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
      setTimeout(() => setShowDoctorDropdown(false), 200);
    }
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        setShowDoctorDropdown(false);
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
        ...(item.id ? { id: item.id } : {}), // Include ID for existing items
      })),
      description: formData.description?.trim() || null,
      is_active: formData.is_active,
    };

    const loadingToastId = showLoading("Updating break time...");
    try {
      await updateBreakTime({ id: breakTime.id, ...formattedData }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Break time updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error, "Data:", error?.data);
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
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update break time."));
      }
    }
  };

  // Filtered doctors based on search query
  const filteredDoctors = useMemo(() => {
    // Handle paginated response - access results array
    const doctorsList = doctors?.results || doctors || [];
    if (!Array.isArray(doctorsList)) return [];
    
    const term = doctorSearchTerm.toLowerCase();
    return doctorsList.filter((doctor) => {
      const firstName = doctor.user?.first_name || doctor.first_name || "";
      const lastName = doctor.user?.last_name || doctor.last_name || "";
      return `${firstName} ${lastName}`.toLowerCase().includes(term);
    });
  }, [doctorSearchTerm, doctors]);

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
                Update Break Time
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
              disabled={isUpdating}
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
                    value={doctorSearchTerm}
                    onChange={handleDoctorSearchChange}
                    onBlur={handleInputBlur}
                    onFocus={() => setShowDoctorDropdown(doctorSearchTerm.length > 0)}
                    placeholder={loadingDoctors ? "Loading doctors..." : "Search for a doctor"}
                    className={`${getInputClasses("doctor")} pl-10`}
                    aria-invalid={Boolean(errors.doctor && touched.doctor)}
                    aria-describedby={errors.doctor && touched.doctor ? "doctor-error" : undefined}
                    disabled={isUpdating || loadingDoctors}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
                {showDoctorDropdown && doctorSearchTerm && (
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
                          Dr. {doctor.first_name || doctor.user?.first_name || ""}{" "}
                          {doctor.last_name || doctor.user?.last_name || ""}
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


            {/* Break Time Items */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  <ClockIcon className="h-4 w-4" />
                  Break Time Slots
                </h4>
                <button
                  type="button"
                  onClick={addBreakTimeItem}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm flex items-center gap-2"
                  disabled={isUpdating}
                >
                  <PlusIcon className="h-4 w-4" />
                  Add Slot
                </button>
              </div>

              <div className="space-y-4">
                {formData.items.map((item, index) => (
                  <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="text-sm font-medium text-gray-900">
                        Break Slot {index + 1}
                      </h5>
                      {formData.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBreakTimeItem(index)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          disabled={isUpdating}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* Day of Week */}
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Day of Week <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={item.day_of_week}
                            onChange={(e) => updateBreakTimeItem(index, 'day_of_week', e.target.value)}
                            disabled={!formData.doctor || availableDays.length === 0 || isUpdating}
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
                            className={`${getInputClasses(`item_${index}_start_time`)} pl-10`}
                            disabled={!item.day_of_week || isUpdating}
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
                            className={`${getInputClasses(`item_${index}_end_time`)} pl-10`}
                            disabled={!item.day_of_week || isUpdating}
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
                            value={item.description}
                            onChange={(e) => updateBreakTimeItem(index, 'description', e.target.value)}
                            placeholder="e.g., Lunch, Meeting"
                            className={`${getInputClasses('description')} pl-10`}
                            disabled={isUpdating}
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

            {/* Overall Description and Status */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4">Additional Settings</h4>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Overall Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={2}
                    placeholder="Optional overall description for all break times"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg resize-none"
                    disabled={isUpdating}
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                    disabled={isUpdating}
                  />
                  <label htmlFor="is_active" className="ml-2 text-sm font-medium text-gray-700">
                    Active
                  </label>
                  <span className="ml-2 text-xs text-gray-500">
                    (Uncheck to deactivate all break times)
                  </span>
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Smart Break Time Update</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Accurate scheduling within working hours ✓ Comprehensive break details
                  </p>
                </div>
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
                    {(() => {
                      // Handle paginated response - extract results array
                      const doctorsList = doctors?.results || doctors || [];
                      const doctor = Array.isArray(doctorsList) ? doctorsList.find((doctor) => doctor.id === parseInt(formData.doctor)) : null;
                      return doctor ? `Dr. ${doctor.first_name || ""} ${doctor.last_name || ""}` : "Dr. Unknown";
                    })()}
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
                  {formData.description && (
                    <p>
                      <span className="font-medium">Overall Description:</span> {formData.description}
                    </p>
                  )}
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
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={
                isUpdating ||
                !formData.doctor ||
                !formData.items.some(item => item.day_of_week !== "" && item.start_time && item.end_time)
              }
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <CalendarDaysIcon className="h-4 w-4" />
                  Update Break Time
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakTimeUpdate;
