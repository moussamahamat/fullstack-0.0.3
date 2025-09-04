import React, { useState, useEffect, useRef, useCallback } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdateServiceTypeMutation } from "../store/slices/serviceTypesApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  ClipboardDocumentCheckIcon,
  BuildingOfficeIcon,
  ClockIcon,
  WrenchScrewdriverIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";

// Sanitize backend error messages for safe display
const sanitizeErrorMessage = (msg) => {
  if (msg == null) return "";
  try {
    return String(msg)
      .replace(/[\n\r\t]+/g, " ")
      .replace(/<[^>]*>/g, "")
      .trim();
  } catch {
    return "Unexpected error";
  }
};

const ServiceTypeUpdate = ({ serviceType, closeModal }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, closeModal);

  // Form state based on the ServiceType model
  const [formData, setFormData] = useState({
    department: "",
    name: "",
    description: "",
    duration_minutes: "",
    base_price: "",
    is_active: true,
    requires_preparation: false,
    preparation_time_minutes: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { data: departments = [] } = useGetDepartmentsQuery();
  const [updateServiceType, { isLoading }] = useUpdateServiceTypeMutation();

  // Populate the form with existing service type data when available
  useEffect(() => {
    if (serviceType) {
      setFormData({
        department: serviceType.department || "",
        name: serviceType.name || "",
        description: serviceType.description || "",
        duration_minutes:
          serviceType.duration_minutes !== undefined
            ? serviceType.duration_minutes.toString()
            : "",
        base_price:
          serviceType.base_price !== undefined
            ? serviceType.base_price.toString()
            : "",
        is_active: serviceType.is_active,
        requires_preparation: serviceType.requires_preparation,
        preparation_time_minutes:
          serviceType.preparation_time_minutes !== undefined
            ? serviceType.preparation_time_minutes.toString()
            : "",
      });
    }
  }, [serviceType]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.department) {
      newErrors.department = "Please select a department";
    }
    if (!formData.name) {
      newErrors.name = "Service name is required";
    }
    if (!formData.duration_minutes) {
      newErrors.duration_minutes = "Duration is required";
    } else if (isNaN(parseInt(formData.duration_minutes)) || parseInt(formData.duration_minutes) <= 0) {
      newErrors.duration_minutes = "Duration must be a positive number";
    }
    if (!formData.base_price) {
      newErrors.base_price = "Base price is required";
    } else {
      const price = parseFloat(formData.base_price);
      if (isNaN(price) || price <= 0) {
        newErrors.base_price = "Price must be a positive number";
      }
    }
    if(formData.requires_preparation && !formData.preparation_time_minutes) {
      newErrors.preparation_time_minutes = "Preparation time is required if service requires preparation";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'
      }
    `.trim();
  };

  const handleInputChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;
    setFormData(prev => ({ ...prev, [name]: val }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      department: true,
      name: true,
      duration_minutes: true,
      base_price: true,
      preparation_time_minutes: true
    });

    if (!validateForm()) {
      // Focus the first invalid field for better UX
      if (errors.department) {
        document.getElementById('department')?.focus();
      } else if (errors.name) {
        document.getElementById('name')?.focus();
      } else if (errors.duration_minutes) {
        document.getElementById('duration_minutes')?.focus();
      } else if (errors.base_price) {
        document.getElementById('base_price')?.focus();
      } else if (errors.preparation_time_minutes) {
        document.getElementById('preparation_time_minutes')?.focus();
      }
      return;
    }

    const loadingToast = showLoading("Updating service type...");
    try {
      await updateServiceType({
        id: serviceType.id,
        department: formData.department,
        name: formData.name.trim(),
        description: formData.description.trim(),
        duration_minutes: parseInt(formData.duration_minutes),
        base_price: parseFloat(formData.base_price),
        is_active: formData.is_active,
        requires_preparation: formData.requires_preparation,
        preparation_time_minutes: formData.requires_preparation
          ? parseInt(formData.preparation_time_minutes)
          : 0,
      }).unwrap();
      toast.dismiss(loadingToast);
      showSuccess("Service type updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToast);
      // Map backend field errors if present
      if (error && typeof error === 'object') {
        const data = error.data;
        if (data && typeof data === 'object') {
          const backendErrors = {};
          Object.keys(data).forEach((key) => {
            const raw = Array.isArray(data[key]) ? data[key][0] : data[key];
            backendErrors[key] = sanitizeErrorMessage(raw);
          });
          if (Object.keys(backendErrors).length) {
            setErrors((prev) => ({ ...prev, ...backendErrors }));
            showError("Please check the form for errors");
            return;
          }
        }
      }
      showError(sanitizeErrorMessage(error?.data?.message || "Failed to update service type."));
    }
  };

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  }, [closeModal]);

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
                <PencilIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Service Type
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Department Assignment */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <BuildingOfficeIcon className="h-4 w-4" />
                Department Assignment
              </h4>

              <div className="space-y-2">
                <label htmlFor="department" className="block text-sm font-medium text-gray-700">
                  Department <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className={`${getInputClasses('department')} pl-10`}
                    aria-invalid={errors.department && touched.department ? "true" : "false"}
                    aria-describedby={errors.department && touched.department ? "department-error" : undefined}
                  >
                    <option value="">Select department</option>
                    {(departments?.results || departments || []).map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  <BuildingOfficeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  {errors.department && touched.department && (
                    <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                  )}
                </div>
                {errors.department && touched.department && (
                  <p id="department-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.department}
                  </p>
                )}
              </div>
            </div>

            {/* Basic Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentCheckIcon className="h-4 w-4" />
                Basic Information
              </h4>

              <div className="space-y-4">
                {/* Service Name */}
                <div className="space-y-2">
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Service Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    placeholder="e.g. Basic Consultation"
                    className={getInputClasses('name')}
                    aria-invalid={errors.name && touched.name ? "true" : "false"}
                    aria-describedby={errors.name && touched.name ? "name-error" : undefined}
                  />
                  {errors.name && touched.name && (
                    <p id="name-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Enter service description..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                    maxLength={500}
                  />
                  <p className="text-xs text-gray-500">
                    {formData.description.length}/500 characters
                  </p>
                </div>
              </div>
            </div>

            {/* Pricing & Duration */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <span className="inline-block h-4 w-4 text-center font-bold">#</span>
                Pricing & Duration
              </h4>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Duration */}
                <div className="space-y-2">
                  <label htmlFor="duration_minutes" className="block text-sm font-medium text-gray-700">
                    Duration (minutes) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="duration_minutes"
                      type="number"
                      name="duration_minutes"
                      value={formData.duration_minutes}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g. 30"
                      className={`${getInputClasses('duration_minutes')} pl-10`}
                      min="1"
                      aria-invalid={errors.duration_minutes && touched.duration_minutes ? "true" : "false"}
                      aria-describedby={errors.duration_minutes && touched.duration_minutes ? "duration-error" : undefined}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.duration_minutes && touched.duration_minutes && (
                    <p id="duration-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.duration_minutes}
                    </p>
                  )}
                </div>

                {/* Base Price */}
                <div className="space-y-2">
                  <label htmlFor="base_price" className="block text-sm font-medium text-gray-700">
                    Base Price <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="base_price"
                      type="number"
                      name="base_price"
                      value={formData.base_price}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g. 100.00"
                      step="0.01"
                      className={`${getInputClasses('base_price')} pl-10`}
                      aria-invalid={errors.base_price && touched.base_price ? "true" : "false"}
                      aria-describedby={errors.base_price && touched.base_price ? "price-error" : undefined}
                    />
                    <span className="inline-block h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none text-center font-bold">#</span>
                  </div>
                  {errors.base_price && touched.base_price && (
                    <p id="price-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.base_price}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Preparation Requirements */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <WrenchScrewdriverIcon className="h-4 w-4" />
                Preparation Requirements
              </h4>

              <div className="space-y-4">
                {/* Requires Preparation Checkbox */}
                <div className="flex items-center gap-3">
                  <input
                    id="requires_preparation"
                    type="checkbox"
                    name="requires_preparation"
                    checked={formData.requires_preparation}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                  />
                  <label htmlFor="requires_preparation" className="text-sm font-medium text-gray-700">
                    This service requires preparation time
                  </label>
                </div>

                {/* Preparation Time - only show if checkbox is checked */}
                {formData.requires_preparation && (
                  <div className="space-y-2">
                    <label htmlFor="preparation_time_minutes" className="block text-sm font-medium text-gray-700">
                      Preparation Time (minutes) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="preparation_time_minutes"
                        type="number"
                        name="preparation_time_minutes"
                        value={formData.preparation_time_minutes}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="e.g. 10"
                        min="0"
                        className={`${getInputClasses('preparation_time_minutes')} pl-10`}
                        aria-invalid={errors.preparation_time_minutes && touched.preparation_time_minutes ? "true" : "false"}
                        aria-describedby={errors.preparation_time_minutes && touched.preparation_time_minutes ? "prep-error" : undefined}
                      />
                      <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    </div>
                    {errors.preparation_time_minutes && touched.preparation_time_minutes && (
                      <p id="prep-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.preparation_time_minutes}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      Time needed to prepare before this service can begin
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Status Settings */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircleIcon className="h-4 w-4" />
                Status Settings
              </h4>

              <div className="flex items-center gap-3">
                <input
                  id="is_active"
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                  Service is active and available for booking
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Inactive services will not be available for new appointments
              </p>
            </div>

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Service Type Updates
                  </h4>
                  <p className="text-sm text-blue-800">
                    Changes to pricing and duration will apply to new appointments. Existing appointments will retain their original settings.
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              disabled={isLoading}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isLoading || !formData.department || !formData.name || !formData.duration_minutes || !formData.base_price}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <PencilIcon className="h-4 w-4" />
                  Update Service Type
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceTypeUpdate;
