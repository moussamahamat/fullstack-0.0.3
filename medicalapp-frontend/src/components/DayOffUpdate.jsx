import React, { useState, useEffect, useRef, useCallback } from "react";
import { useUpdateDayOffMutation } from "../store/slices/dayOffApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  CalendarDaysIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";

const DayOffUpdate = ({ dayOff, closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    doctor: "",
    start_date: "",
    end_date: "",
    description: "",
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const [updateDayOff, { isLoading: isUpdating }] = useUpdateDayOffMutation();

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  // Sanitize backend messages to avoid unsafe content in toasts
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  // Initialize form data
  useEffect(() => {
    console.log("Initial dayOff prop:", dayOff);
    if (dayOff) {
      const initialData = {
        doctor: dayOff.doctor ? parseInt(dayOff.doctor) : "",
        start_date: dayOff.start_date || "",
        end_date: dayOff.end_date || "",
        description: dayOff.description || "",
      };
      setFormData(initialData);
      console.log("Initial formData:", initialData);
    }
  }, [dayOff]);

  // Update search query when doctor is pre-selected
  useEffect(() => {
    if (formData.doctor) {
      // Handle paginated response - extract results array
      const doctorsList = doctors?.results || doctors || [];
      const selectedDoctor = Array.isArray(doctorsList) ? doctorsList.find((doctor) => doctor.id === parseInt(formData.doctor)) : null;
      if (selectedDoctor) {
        setSearchQuery(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`);
      } else {
        setSearchQuery("");
      }
    }
  }, [formData.doctor, doctors]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.doctor) {
      newErrors.doctor = "Doctor is required";
    }

    if (!formData.start_date) {
      newErrors.start_date = "Start date is required";
    }

    if (!formData.end_date) {
      newErrors.end_date = "End date is required";
    } else if (formData.start_date && formData.end_date < formData.start_date) {
      newErrors.end_date = "End date must be after start date";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Reason is required";
    }

    setErrors(newErrors);
    return newErrors;
  }, [formData]);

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
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "doctor" ? parseInt(value) || "" : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors]);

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
    setFormData((prev) => ({
      ...prev,
      doctor: doctor.id,
    }));
    setSearchQuery(`${doctor.first_name} ${doctor.last_name}`);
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

  // Calculate days between dates
  const calculateDaysBetween = (startDate, endDate) => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const timeDiff = end.getTime() - start.getTime();
    const dayDiff = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1; // +1 to include both start and end dates
    return dayDiff;
  };

  // Format date for display
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      doctor: true,
      start_date: true,
      end_date: true,
      description: true,
    });

    const currentErrors = validateForm();
    if (Object.keys(currentErrors).length > 0) {
      const order = ["doctor_search", "start_date", "end_date", "description"]; // doctor_search is the input name
      for (const field of order) {
        const errKey = field === "doctor_search" ? "doctor" : field;
        if (currentErrors[errKey]) {
          document.getElementsByName(field)[0]?.focus();
          break;
        }
      }
      return;
    }

    const formattedData = {
      doctor: parseInt(formData.doctor),
      start_date: formData.start_date,
      end_date: formData.end_date,
      description: formData.description.trim(),
    };

    console.log("Submitting payload:", formattedData); // Log payload for debugging

    const loadingToastId = showLoading("Updating day off record...");
    try {
      await updateDayOff({
        id: dayOff.id,
        ...formattedData,
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Day off updated successfully!");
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
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update day off."));
      }
    }
  };

  // Filtered doctors based on search query
  // Handle paginated response - extract results array
  const doctorsList = doctors?.results || doctors || [];
  const filteredDoctors = Array.isArray(doctorsList) ? doctorsList.filter((doctor) =>
    `${doctor.first_name} ${doctor.last_name}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  ) : [];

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
                Update Day Off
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
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onBlur={handleInputBlur}
                    onFocus={() => setIsDropdownOpen(true)}
                    placeholder={loadingDoctors ? "Loading doctors..." : "Search for a doctor"}
                    className={`${getInputClasses("doctor")} pl-10`}
                    aria-invalid={Boolean(errors.doctor && touched.doctor)}
                    aria-describedby={errors.doctor && touched.doctor ? "doctor-error" : undefined}
                    disabled={isUpdating || loadingDoctors}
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
                          Dr. {doctor.first_name} {doctor.last_name}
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

            {/* Schedule Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Schedule Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="start_date" className="block text-sm font-medium text-gray-700">
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="start_date"
                      type="date"
                      name="start_date"
                      value={formData.start_date}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      min={getTodayDate()}
                      className={`${getInputClasses("start_date")} pl-10`}
                      aria-invalid={Boolean(errors.start_date && touched.start_date)}
                      aria-describedby={errors.start_date && touched.start_date ? "start_date-error" : undefined}
                      disabled={isUpdating}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.start_date && touched.start_date && (
                    <p id="start_date-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.start_date}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="end_date" className="block text-sm font-medium text-gray-700">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="end_date"
                      type="date"
                      name="end_date"
                      value={formData.end_date}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      min={formData.start_date || getTodayDate()}
                      className={`${getInputClasses("end_date")} pl-10`}
                      aria-invalid={Boolean(errors.end_date && touched.end_date)}
                      aria-describedby={errors.end_date && touched.end_date ? "end_date-error" : undefined}
                      disabled={isUpdating}
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.end_date && touched.end_date && (
                    <p id="end_date-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.end_date}
                    </p>
                  )}
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Reason for Day Off <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      rows={3}
                      placeholder="Provide a reason for the day off (e.g., vacation, medical leave, conference)..."
                      className={`${getInputClasses("description")} pl-10 pt-3 resize-none`}
                      aria-invalid={Boolean(errors.description && touched.description)}
                      aria-describedby={errors.description && touched.description ? "description-error" : undefined}
                      disabled={isUpdating}
                      maxLength={500}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                  <div className="flex justify-between items-center">
                    {errors.description && touched.description && (
                      <p id="description-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 ml-auto">
                      {formData.description.length}/500 characters
                    </p>
                  </div>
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Smart Day Off Update</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Accurate scheduling ✓ Comprehensive day off details
                  </p>
                </div>
              </div>
            </div>

            {/* Day Off Preview */}
            {formData.doctor && formData.start_date && formData.end_date && formData.description && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <CalendarDaysIcon className="h-4 w-4" />
                  Day Off Preview
                </h4>
                <div className="text-sm text-gray-800 space-y-1">
                  <p className="font-medium">
                    {(() => {
                      // Handle paginated response - extract results array
                      const doctorsList = doctors?.results || doctors || [];
                      const doctor = Array.isArray(doctorsList) ? doctorsList.find((doctor) => doctor.id === parseInt(formData.doctor)) : null;
                      return doctor ? `${doctor.first_name || ""} ${doctor.last_name || ""}` : "Unknown Doctor";
                    })()}
                  </p>
                  <p>
                    <span className="font-medium">Period:</span> {formatDateForDisplay(formData.start_date)} -{" "}
                    {formatDateForDisplay(formData.end_date)}
                  </p>
                  <p>
                    <span className="font-medium">Duration:</span>{" "}
                    {calculateDaysBetween(formData.start_date, formData.end_date)} day
                    {calculateDaysBetween(formData.start_date, formData.end_date) !== 1 ? "s" : ""}
                  </p>
                  <p>
                    <span className="font-medium">Reason:</span> {formData.description}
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
                !formData.start_date ||
                !formData.end_date ||
                !formData.description.trim()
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
                  Update Day Off
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DayOffUpdate;
