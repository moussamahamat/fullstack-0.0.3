import React, { useRef, useState, useCallback, useEffect } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { useUpdateConfigMutation } from "../store/slices/configApi";
import {
  XMarkIcon,
  CalendarDaysIcon,
  KeyIcon,
  ClockIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const ConfigUpdate = ({ configRecord, closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state matching Config model
  const [formData, setFormData] = useState({
    slot_duration: 30,
    lead_time: "",
    finish_time: "",
    appointment_buffer_time: 5,
    website_name: "Medical Appointment System",
    app_offered_by_label: "Offered by",
    default_reschedule_limit: 3,
    allow_staff_change_on_reschedule: true,
    advance_booking_days: 90,
    cancellation_deadline_hours: 24,
    enable_waitlist: true,
    auto_confirm_appointments: false,
    send_email_reminders: true,
    send_sms_reminders: false,
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [updateConfig, { isLoading: isUpdating }] = useUpdateConfigMutation();

  // Refs for first-invalid focus
  const refs = {
    website_name: useRef(null),
    app_offered_by_label: useRef(null),
    default_reschedule_limit: useRef(null),
    slot_duration: useRef(null),
    appointment_buffer_time: useRef(null),
    lead_time: useRef(null),
    finish_time: useRef(null),
    advance_booking_days: useRef(null),
    cancellation_deadline_hours: useRef(null),
  };

  // Sanitize backend or dynamic messages
  const sanitizeErrorMessage = (msg) => {
    if (!msg) return "";
    try {
      const str = String(msg);
      const withoutTags = str.replace(/<[^>]*>/g, "");
      return withoutTags.length > 500 ? `${withoutTags.slice(0, 500)}…` : withoutTags;
    } catch {
      return "An unexpected error occurred.";
    }
  };

  const focusFirstInvalid = (errs) => {
    if (!errs) return;
    const order = [
      "website_name",
      "app_offered_by_label",
      "default_reschedule_limit",
      "slot_duration",
      "appointment_buffer_time",
      "lead_time",
      "finish_time",
      "advance_booking_days",
      "cancellation_deadline_hours",
    ];
    for (const field of order) {
      if (errs[field]) {
        const el = refs[field]?.current || document.getElementsByName(field)[0];
        if (el && typeof el.focus === "function") {
          el.focus();
          if (el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        break;
      }
    }
  };

  // Initialize formData with configRecord
  useEffect(() => {
    if (configRecord) {
      setFormData({
        slot_duration: configRecord.slot_duration || 30,
        lead_time: configRecord.lead_time || "",
        finish_time: configRecord.finish_time || "",
        appointment_buffer_time: configRecord.appointment_buffer_time || 5,
        website_name: configRecord.website_name || "Medical Appointment System",
        app_offered_by_label: configRecord.app_offered_by_label || "Offered by",
        default_reschedule_limit: configRecord.default_reschedule_limit || 3,
        allow_staff_change_on_reschedule: configRecord.allow_staff_change_on_reschedule || true,
        advance_booking_days: configRecord.advance_booking_days || 90,
        cancellation_deadline_hours: configRecord.cancellation_deadline_hours || 24,
        enable_waitlist: configRecord.enable_waitlist || true,
        auto_confirm_appointments: configRecord.auto_confirm_appointments || false,
        send_email_reminders: configRecord.send_email_reminders || true,
        send_sms_reminders: configRecord.send_sms_reminders || false,
      });
    }
  }, [configRecord]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    // Required fields
    if (!formData.slot_duration) {
      newErrors.slot_duration = "Slot duration is required";
    } else if (formData.slot_duration < 15) {
      newErrors.slot_duration = "Slot duration must be at least 15 minutes";
    }

    if (!formData.appointment_buffer_time && formData.appointment_buffer_time !== 0) {
      newErrors.appointment_buffer_time = "Buffer time is required";
    }

    if (!formData.website_name.trim()) {
      newErrors.website_name = "Website name is required";
    }

    if (!formData.app_offered_by_label.trim()) {
      newErrors.app_offered_by_label = "Offered by label is required";
    }

    if (!formData.default_reschedule_limit) {
      newErrors.default_reschedule_limit = "Reschedule limit is required";
    }

    if (!formData.advance_booking_days) {
      newErrors.advance_booking_days = "Advance booking days is required";
    }

    if (!formData.cancellation_deadline_hours) {
      newErrors.cancellation_deadline_hours = "Cancellation deadline is required";
    }

    // Time validation
    if (formData.lead_time && formData.finish_time && formData.lead_time >= formData.finish_time) {
      newErrors.lead_time = "Lead time must be before finish time";
      newErrors.finish_time = "Finish time must be after lead time";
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
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "number" ? parseInt(value) || "" : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        closeModal();
      }
    },
    [closeModal]
  );

  // Format time for display
  const formatTimeForDisplay = (time) => {
    if (!time) return "Not set";
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours);
    const period = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${period}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      slot_duration: true,
      lead_time: true,
      finish_time: true,
      appointment_buffer_time: true,
      website_name: true,
      app_offered_by_label: true,
      default_reschedule_limit: true,
      advance_booking_days: true,
      cancellation_deadline_hours: true,
    });

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      focusFirstInvalid(validationErrors);
      showError("Please fix the errors in the form");
      return;
    }

    if (!configRecord?.id) {
      showError("Invalid configuration record.");
      return;
    }

    const formattedData = {
      id: configRecord.id,
      slot_duration: parseInt(formData.slot_duration),
      lead_time: formData.lead_time || null,
      finish_time: formData.finish_time || null,
      appointment_buffer_time: parseInt(formData.appointment_buffer_time),
      website_name: formData.website_name,
      app_offered_by_label: formData.app_offered_by_label,
      default_reschedule_limit: parseInt(formData.default_reschedule_limit),
      allow_staff_change_on_reschedule: formData.allow_staff_change_on_reschedule,
      advance_booking_days: parseInt(formData.advance_booking_days),
      cancellation_deadline_hours: parseInt(formData.cancellation_deadline_hours),
      enable_waitlist: formData.enable_waitlist,
      auto_confirm_appointments: formData.auto_confirm_appointments,
      send_email_reminders: formData.send_email_reminders,
      send_sms_reminders: formData.send_sms_reminders,
    };

    const loadingToastId = showLoading("Updating configuration...");
    try {
      await updateConfig(formattedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Configuration updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error, "Data:", error?.data);
      // Map backend field errors to inline errors when possible
      const backend = error?.data;
      const fieldErrs = {};
      if (backend && typeof backend === "object") {
        Object.entries(backend).forEach(([field, val]) => {
          if (typeof val === "string") fieldErrs[field] = sanitizeErrorMessage(val);
          else if (Array.isArray(val)) fieldErrs[field] = sanitizeErrorMessage(val.join(", "));
        });
      }
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
        setTouched({
          slot_duration: true,
          lead_time: true,
          finish_time: true,
          appointment_buffer_time: true,
          website_name: true,
          app_offered_by_label: true,
          default_reschedule_limit: true,
          advance_booking_days: true,
          cancellation_deadline_hours: true,
        });
        focusFirstInvalid(fieldErrs);
        const summary = Object.entries(fieldErrs)
          .map(([k, v]) => `${k}: ${sanitizeErrorMessage(v)}`)
          .join("; ");
        showError(summary || "Failed to update configuration.");
      } else {
        const errorMessage =
          sanitizeErrorMessage(backend?.detail) ||
          sanitizeErrorMessage(error?.message) ||
          "Failed to update configuration.";
        showError(errorMessage);
      }
    }
  };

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
                Update System Configuration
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
            {/* General Settings */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <KeyIcon className="h-4 w-4" />
                General Settings
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="website_name" className="block text-sm font-medium text-gray-700">
                    Website Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="website_name"
                      type="text"
                      name="website_name"
                      value={formData.website_name}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter website name"
                      className={`${getInputClasses("website_name")} pl-10`}
                      ref={refs.website_name}
                      aria-invalid={Boolean(errors.website_name && touched.website_name)}
                      aria-describedby={errors.website_name && touched.website_name ? "website_name-error" : undefined}
                      disabled={isUpdating}
                      maxLength={255}
                    />
                    <KeyIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.website_name && touched.website_name && (
                    <p id="website_name-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.website_name}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="app_offered_by_label" className="block text-sm font-medium text-gray-700">
                    Offered By Label <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="app_offered_by_label"
                      type="text"
                      name="app_offered_by_label"
                      value={formData.app_offered_by_label}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter offered by label"
                      className={`${getInputClasses("app_offered_by_label")} pl-10`}
                      ref={refs.app_offered_by_label}
                      aria-invalid={Boolean(errors.app_offered_by_label && touched.app_offered_by_label)}
                      aria-describedby={errors.app_offered_by_label && touched.app_offered_by_label ? "app_offered_by_label-error" : undefined}
                      disabled={isUpdating}
                      maxLength={255}
                    />
                    <KeyIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.app_offered_by_label && touched.app_offered_by_label && (
                    <p id="app_offered_by_label-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.app_offered_by_label}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="default_reschedule_limit" className="block text-sm font-medium text-gray-700">
                    Reschedule Limit <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="default_reschedule_limit"
                      type="number"
                      name="default_reschedule_limit"
                      value={formData.default_reschedule_limit}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter reschedule limit"
                      className={`${getInputClasses("default_reschedule_limit")} pl-10`}
                      ref={refs.default_reschedule_limit}
                      aria-invalid={Boolean(errors.default_reschedule_limit && touched.default_reschedule_limit)}
                      aria-describedby={errors.default_reschedule_limit && touched.default_reschedule_limit ? "default_reschedule_limit-error" : undefined}
                      disabled={isUpdating}
                      min={1}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.default_reschedule_limit && touched.default_reschedule_limit && (
                    <p id="default_reschedule_limit-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.default_reschedule_limit}
                    </p>
                  )}
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="allow_staff_change_on_reschedule"
                    name="allow_staff_change_on_reschedule"
                    checked={formData.allow_staff_change_on_reschedule}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isUpdating}
                  />
                  <label
                    htmlFor="allow_staff_change_on_reschedule"
                    className="ml-2 text-sm font-medium text-gray-700"
                  >
                    Allow Staff Change on Reschedule
                  </label>
                </div>
              </div>
            </div>

            {/* Time Settings */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClockIcon className="h-4 w-4" />
                Time Settings
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="slot_duration" className="block text-sm font-medium text-gray-700">
                    Slot Duration (minutes) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="slot_duration"
                      type="number"
                      name="slot_duration"
                      value={formData.slot_duration}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter slot duration"
                      className={`${getInputClasses("slot_duration")} pl-10`}
                      ref={refs.slot_duration}
                      aria-invalid={Boolean(errors.slot_duration && touched.slot_duration)}
                      aria-describedby={errors.slot_duration && touched.slot_duration ? "slot_duration-error" : undefined}
                      disabled={isUpdating}
                      min={15}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.slot_duration && touched.slot_duration && (
                    <p id="slot_duration-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.slot_duration}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="appointment_buffer_time" className="block text-sm font-medium text-gray-700">
                    Buffer Time (minutes) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="appointment_buffer_time"
                      type="number"
                      name="appointment_buffer_time"
                      value={formData.appointment_buffer_time}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter buffer time"
                      className={`${getInputClasses("appointment_buffer_time")} pl-10`}
                      ref={refs.appointment_buffer_time}
                      aria-invalid={Boolean(errors.appointment_buffer_time && touched.appointment_buffer_time)}
                      aria-describedby={errors.appointment_buffer_time && touched.appointment_buffer_time ? "appointment_buffer_time-error" : undefined}
                      disabled={isUpdating}
                      min={0}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.appointment_buffer_time && touched.appointment_buffer_time && (
                    <p id="appointment_buffer_time-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.appointment_buffer_time}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="lead_time" className="block text-sm font-medium text-gray-700">
                    Lead Time
                  </label>
                  <div className="relative">
                    <input
                      id="lead_time"
                      type="time"
                      name="lead_time"
                      value={formData.lead_time}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses("lead_time")} pl-10`}
                      ref={refs.lead_time}
                      aria-invalid={Boolean(errors.lead_time && touched.lead_time)}
                      aria-describedby={errors.lead_time && touched.lead_time ? "lead_time-error" : undefined}
                      disabled={isUpdating}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.lead_time && touched.lead_time && (
                    <p id="lead_time-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.lead_time}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="finish_time" className="block text-sm font-medium text-gray-700">
                    Finish Time
                  </label>
                  <div className="relative">
                    <input
                      id="finish_time"
                      type="time"
                      name="finish_time"
                      value={formData.finish_time}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses("finish_time")} pl-10`}
                      ref={refs.finish_time}
                      aria-invalid={Boolean(errors.finish_time && touched.finish_time)}
                      aria-describedby={errors.finish_time && touched.finish_time ? "finish_time-error" : undefined}
                      disabled={isUpdating}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.finish_time && touched.finish_time && (
                    <p id="finish_time-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.finish_time}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Booking Settings */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Booking Settings
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="advance_booking_days" className="block text-sm font-medium text-gray-700">
                    Advance Booking Days <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="advance_booking_days"
                      type="number"
                      name="advance_booking_days"
                      value={formData.advance_booking_days}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter advance booking days"
                      className={`${getInputClasses("advance_booking_days")} pl-10`}
                      ref={refs.advance_booking_days}
                      aria-invalid={Boolean(errors.advance_booking_days && touched.advance_booking_days)}
                      aria-describedby={errors.advance_booking_days && touched.advance_booking_days ? "advance_booking_days-error" : undefined}
                      disabled={isUpdating}
                      min={1}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.advance_booking_days && touched.advance_booking_days && (
                    <p id="advance_booking_days-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.advance_booking_days}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="cancellation_deadline_hours" className="block text-sm font-medium text-gray-700">
                    Cancellation Deadline (hours) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="cancellation_deadline_hours"
                      type="number"
                      name="cancellation_deadline_hours"
                      value={formData.cancellation_deadline_hours}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter cancellation deadline"
                      className={`${getInputClasses("cancellation_deadline_hours")} pl-10`}
                      ref={refs.cancellation_deadline_hours}
                      aria-invalid={Boolean(errors.cancellation_deadline_hours && touched.cancellation_deadline_hours)}
                      aria-describedby={errors.cancellation_deadline_hours && touched.cancellation_deadline_hours ? "cancellation_deadline_hours-error" : undefined}
                      disabled={isUpdating}
                      min={1}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.cancellation_deadline_hours && touched.cancellation_deadline_hours && (
                    <p id="cancellation_deadline_hours-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.cancellation_deadline_hours}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Notification Settings */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <InformationCircleIcon className="h-4 w-4" />
                Notification Settings
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="enable_waitlist"
                    name="enable_waitlist"
                    checked={formData.enable_waitlist}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isUpdating}
                  />
                  <label htmlFor="enable_waitlist" className="ml-2 text-sm font-medium text-gray-700">
                    Enable Waitlist
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="auto_confirm_appointments"
                    name="auto_confirm_appointments"
                    checked={formData.auto_confirm_appointments}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isUpdating}
                  />
                  <label
                    htmlFor="auto_confirm_appointments"
                    className="ml-2 text-sm font-medium text-gray-700"
                  >
                    Auto Confirm Appointments
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="send_email_reminders"
                    name="send_email_reminders"
                    checked={formData.send_email_reminders}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isUpdating}
                  />
                  <label htmlFor="send_email_reminders" className="ml-2 text-sm font-medium text-gray-700">
                    Send Email Reminders
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="send_sms_reminders"
                    name="send_sms_reminders"
                    checked={formData.send_sms_reminders}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isUpdating}
                  />
                  <label htmlFor="send_sms_reminders" className="ml-2 text-sm font-medium text-gray-700">
                    Send SMS Reminders
                  </label>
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Smart Configuration Update
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Comprehensive system settings ✓ Optimized scheduling
                  </p>
                </div>
              </div>
            </div>

            {/* Configuration Preview */}
            {(formData.slot_duration || formData.lead_time || formData.finish_time || formData.appointment_buffer_time ||
              formData.website_name || formData.app_offered_by_label || formData.default_reschedule_limit ||
              formData.advance_booking_days || formData.cancellation_deadline_hours) && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <DocumentTextIcon className="h-4 w-4" />
                  Configuration Preview
                </h4>
                <div className="text-sm text-gray-800 space-y-1">
                  <p>
                    <span className="font-medium">Website Name:</span> {formData.website_name || "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Offered By Label:</span>{" "}
                    {formData.app_offered_by_label || "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Slot Duration:</span>{" "}
                    {formData.slot_duration ? `${formData.slot_duration} minutes` : "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Lead Time:</span> {formatTimeForDisplay(formData.lead_time)}
                  </p>
                  <p>
                    <span className="font-medium">Finish Time:</span> {formatTimeForDisplay(formData.finish_time)}
                  </p>
                  <p>
                    <span className="font-medium">Buffer Time:</span>{" "}
                    {formData.appointment_buffer_time ? `${formData.appointment_buffer_time} minutes` : "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Reschedule Limit:</span>{" "}
                    {formData.default_reschedule_limit || "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Allow Staff Change:</span>{" "}
                    {formData.allow_staff_change_on_reschedule ? "Yes" : "No"}
                  </p>
                  <p>
                    <span className="font-medium">Advance Booking Days:</span>{" "}
                    {formData.advance_booking_days || "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Cancellation Deadline:</span>{" "}
                    {formData.cancellation_deadline_hours ? `${formData.cancellation_deadline_hours} hours` : "Not set"}
                  </p>
                  <p>
                    <span className="font-medium">Waitlist:</span> {formData.enable_waitlist ? "Enabled" : "Disabled"}
                  </p>
                  <p>
                    <span className="font-medium">Auto Confirm:</span>{" "}
                    {formData.auto_confirm_appointments ? "Enabled" : "Disabled"}
                  </p>
                  <p>
                    <span className="font-medium">Email Reminders:</span>{" "}
                    {formData.send_email_reminders ? "Enabled" : "Disabled"}
                  </p>
                  <p>
                    <span className="font-medium">SMS Reminders:</span>{" "}
                    {formData.send_sms_reminders ? "Enabled" : "Disabled"}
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
                !formData.slot_duration ||
                !formData.appointment_buffer_time ||
                !formData.website_name.trim() ||
                !formData.app_offered_by_label.trim() ||
                !formData.default_reschedule_limit ||
                !formData.advance_booking_days ||
                !formData.cancellation_deadline_hours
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
                  Update Configuration
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigUpdate;
