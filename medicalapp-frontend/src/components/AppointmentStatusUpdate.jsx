import React, { useState, useRef, useEffect, useCallback } from "react";
import { useUpdateAppointmentStatusMutation } from "../store/slices/appointmentStatusApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const AppointmentStatusUpdate = ({ appointmentStatus, closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color_code: "#007bff",
    order: 0,
    is_active: true,
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // API mutation
  const [updateAppointmentStatus, { isLoading: isUpdating }] = useUpdateAppointmentStatusMutation();

  // Status choices from backend
  const STATUS_CHOICES = [
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "checked_in", label: "Checked In" },
    { value: "in_progress", label: "In Progress" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "no_show", label: "No Show" },
    { value: "rescheduled", label: "Rescheduled" },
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

  // Initialize form data
  useEffect(() => {
    if (appointmentStatus) {
      setFormData({
        name: appointmentStatus.name || "",
        description: appointmentStatus.description || "",
        color_code: appointmentStatus.color_code || "#007bff",
        order: appointmentStatus.order || 0,
        is_active: appointmentStatus.is_active !== undefined ? appointmentStatus.is_active : true,
      });
      setTouched({
        name: false,
        color_code: false,
        order: false,
        description: false,
        is_active: false,
      });
    }
  }, [appointmentStatus]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.name) {
      newErrors.name = "Status name is required";
    } else if (!STATUS_CHOICES.some((choice) => choice.value === formData.name)) {
      newErrors.name = "Invalid status name";
    }

    if (!formData.color_code.match(/^#[0-9A-Fa-f]{6}$/)) {
      newErrors.color_code = "Color code must be a valid hex color (e.g., #007bff)";
    }

    if (formData.order < 0) {
      newErrors.order = "Display order must be a non-negative number";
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
        ? "border-red-300 focus:ring-red-500 bg-red-50"
        : "border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white"}
    `.trim();
  };

  // Event handlers
  const handleInputChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : name === "order" ? parseInt(value) || 0 : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      name: true,
      color_code: true,
      order: true,
    });

    const currentErrors = validateForm();
    if (Object.keys(currentErrors).length > 0) {
      const order = ["name", "color_code", "order", "description"]; // focus order
      for (const field of order) {
        if (currentErrors[field]) {
          document.getElementsByName(field)[0]?.focus();
          break;
        }
      }
      showError("Please fix the errors in the form");
      return;
    }

    const formattedData = {
      id: appointmentStatus.id,
      name: formData.name,
      description: formData.description.trim() || null,
      color_code: formData.color_code,
      order: formData.order,
      is_active: formData.is_active,
    };

    const loadingToastId = showLoading("Updating appointment status...");
    try {
      await updateAppointmentStatus(formattedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Appointment status updated successfully!");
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
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update appointment status."));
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
                Update Appointment Status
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
            {/* Status Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Status Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Status Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses("name")}
                    aria-invalid={Boolean(errors.name && touched.name)}
                    aria-describedby={errors.name && touched.name ? "name-error" : undefined}
                    disabled={isUpdating}
                  >
                    <option value="">Select status</option>
                    {STATUS_CHOICES.map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.label}
                      </option>
                    ))}
                  </select>
                  {errors.name && touched.name && (
                    <p id="name-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.name}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="color_code" className="block text-sm font-medium text-gray-700">
                    Color Code <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="color_code"
                      type="color"
                      name="color_code"
                      value={formData.color_code}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className="h-10 w-10 p-1 border border-gray-300 rounded-lg"
                      disabled={isUpdating}
                    />
                    <input
                      type="text"
                      name="color_code"
                      value={formData.color_code}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="#007bff"
                      className={`${getInputClasses("color_code")} flex-1`}
                      aria-invalid={Boolean(errors.color_code && touched.color_code)}
                      aria-describedby={errors.color_code && touched.color_code ? "color_code-error" : undefined}
                      disabled={isUpdating}
                    />
                  </div>
                  {errors.color_code && touched.color_code && (
                    <p id="color_code-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.color_code}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="order" className="block text-sm font-medium text-gray-700">
                    Display Order
                  </label>
                  <input
                    id="order"
                    type="number"
                    name="order"
                    value={formData.order}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    min="0"
                    className={getInputClasses("order")}
                    aria-invalid={Boolean(errors.order && touched.order)}
                    aria-describedby={errors.order && touched.order ? "order-error" : undefined}
                    disabled={isUpdating}
                  />
                  {errors.order && touched.order && (
                    <p id="order-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.order}
                    </p>
                  )}
                </div>
                <div className="space-y-2 lg:col-span-3">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    rows={3}
                    placeholder="Optional description for the status"
                    className={`${getInputClasses("description")} resize-none`}
                    aria-invalid={Boolean(errors.description && touched.description)}
                    aria-describedby={errors.description && touched.description ? "description-error" : undefined}
                    disabled={isUpdating}
                    maxLength={255}
                  />
                  <div className="flex justify-between items-center">
                    {errors.description && touched.description && (
                      <p id="description-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 ml-auto">
                      {formData.description.length}/255 characters
                    </p>
                  </div>
                </div>
                <div className="flex items-center lg:col-span-3">
                  <input
                    type="checkbox"
                    id="is_active"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isUpdating}
                  />
                  <label htmlFor="is_active" className="ml-2 text-sm font-medium text-gray-700">
                    Active
                  </label>
                  <span className="ml-2 text-xs text-gray-500">
                    (Uncheck to deactivate this status)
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Appointment Status Update</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Update predefined statuses ✓ Customize with color and order ✓ Modify optional description
                  </p>
                </div>
              </div>
            </div>

            {/* Status Preview */}
            {formData.name && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <DocumentTextIcon className="h-4 w-4" />
                  Status Preview
                </h4>
                <div className="text-sm text-gray-800 space-y-1">
                  <p>
                    <span className="font-medium">Status:</span>{" "}
                    {STATUS_CHOICES.find((choice) => choice.value === formData.name)?.label || "N/A"}
                  </p>
                  <p>
                    <span className="font-medium">Color:</span>{" "}
                    <span
                      className="inline-block w-4 h-4 rounded-full mr-1"
                      style={{ backgroundColor: formData.color_code }}
                    ></span>
                    {formData.color_code}
                  </p>
                  <p>
                    <span className="font-medium">Display Order:</span> {formData.order}
                  </p>
                  {formData.description && (
                    <p>
                      <span className="font-medium">Description:</span> {formData.description}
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
              disabled={isUpdating || !formData.name || !formData.color_code}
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
                  Update Status
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentStatusUpdate;
