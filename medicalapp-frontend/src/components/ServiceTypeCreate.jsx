import React, { useState, useRef, useMemo, useCallback, useEffect } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { useCreateServiceTypeMutation } from "../store/slices/serviceTypesApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import debounce from "lodash/debounce";
import {
  XMarkIcon,
  PlusCircleIcon,
  ClipboardDocumentCheckIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  BuildingOfficeIcon,
  ClockIcon,
  WrenchScrewdriverIcon,
  InformationCircleIcon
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

const ServiceTypeCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const deptSearchRef = useRef(null);
  const deptDropdownRef = useRef(null);

  // Close modal when clicking outside of the modal
  useClickOutside(modalRef, closeModal, [deptDropdownRef]);

  // Close dropdown when clicking outside of the dropdown and search input
  useClickOutside(deptDropdownRef, () => {
    if (showDeptDropdown) setShowDeptDropdown(false);
  }, [deptSearchRef]);

  // initial form state based on ServiceType model fields
  const [formData, setFormData] = useState({
    department: "",
    name: "",
    description: "",
    duration_minutes: "",
    base_price: "",
    is_active: true,
    requires_preparation: false,
    preparation_time_minutes: ""
  });

  const [deptSearchTerm, setDeptSearchTerm] = useState("");
  const [showDeptDropdown, setShowDeptDropdown] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Query departments for a select list
  const { data: departmentsResponse = {}, isLoading: loadingDepartments } = useGetDepartmentsQuery();
  const departments = departmentsResponse.results || [];
  const [createServiceType, { isLoading: isCreating }] = useCreateServiceTypeMutation();

  // Validate the form values based on some simple rules.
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

  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <span key={index} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : part
    );
  };

  const debouncedDeptSearch = useCallback(
    debounce((term) => {
      setDeptSearchTerm(term);
      setShowDeptDropdown(term.length > 0);
    }, 100),
    []
  );

  const filteredDepartments = useMemo(() => {
    if (!deptSearchTerm) return [];
    const term = deptSearchTerm.toLowerCase();
    return Array.isArray(departments) ? departments.filter(dept =>
      dept.name.toLowerCase().includes(term)
    ) : [];
  }, [deptSearchTerm, departments]);

  useEffect(() => {
    return () => {
      debouncedDeptSearch.cancel();
    };
  }, [debouncedDeptSearch]);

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

  const handleDeptSearchChange = (e) => {
    const value = e.target.value;
    debouncedDeptSearch(value);
    if (value === "") {
      setFormData(prev => ({ ...prev, department: "" }));
      setShowDeptDropdown(false);
    }
    if (errors.department) {
      setErrors(prev => ({ ...prev, department: undefined }));
    }
  };

  const handleDeptSelect = useCallback((dept) => {
    setFormData(prev => ({
      ...prev,
      department: dept.id
    }));
    setDeptSearchTerm(dept.name);
    setShowDeptDropdown(false);
    if (errors.department) {
      setErrors(prev => ({ ...prev, department: undefined }));
    }
  }, [errors.department]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      if (showDeptDropdown) {
        setShowDeptDropdown(false);
      } else {
        closeModal();
      }
    }
  }, [closeModal, showDeptDropdown]);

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
      if (errors.department) {
        deptSearchRef.current?.focus();
      } else if (errors.name) {
        document.getElementsByName('name')[0]?.focus();
      } else if (errors.duration_minutes) {
        document.getElementsByName('duration_minutes')[0]?.focus();
      } else if (errors.base_price) {
        document.getElementsByName('base_price')[0]?.focus();
      }
      return;
    }

    const loadingToastId = showLoading("Creating service type...");
    try {
      await createServiceType({
        department: formData.department,
        name: formData.name.trim(),
        description: formData.description.trim(),
        duration_minutes: parseInt(formData.duration_minutes),
        base_price: parseFloat(formData.base_price),
        is_active: formData.is_active,
        requires_preparation: formData.requires_preparation,
        preparation_time_minutes: formData.requires_preparation
          ? parseInt(formData.preparation_time_minutes)
          : 0
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Service type created successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);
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
      showError(sanitizeErrorMessage(error?.data?.message || "Failed to create service type."));
    }
  };

  const handleReset = () => {
    setFormData({
      department: "",
      name: "",
      description: "",
      duration_minutes: "",
      base_price: "",
      is_active: true,
      requires_preparation: false,
      preparation_time_minutes: ""
    });
    setDeptSearchTerm("");
    setErrors({});
    setTouched({});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4" onKeyDown={handleKeyDown}>
      <div ref={modalRef} className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <ClipboardDocumentCheckIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Create Service Type</h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Department Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <BuildingOfficeIcon className="h-4 w-4" />
                Department Assignment
              </h4>

              <div className="relative space-y-2">
                <label htmlFor="department-search" className="block text-sm font-medium text-gray-700">
                  Department <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="department-search"
                    type="text"
                    ref={deptSearchRef}
                    value={deptSearchTerm}
                    onChange={handleDeptSearchChange}
                    onBlur={handleInputBlur}
                    placeholder="Search department..."
                    className={`${getInputClasses('department')} pl-10 pr-10`}
                    name="department"
                    onFocus={() => {
                      if (deptSearchTerm.length > 0) {
                        setShowDeptDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    aria-invalid={errors.department && touched.department ? "true" : "false"}
                    aria-describedby={errors.department && touched.department ? "department-error" : undefined}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>

                {errors.department && touched.department && (
                  <p id="department-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.department}
                  </p>
                )}

                {/* Department Dropdown */}
                {showDeptDropdown && deptSearchTerm && (
                  <div
                    ref={deptDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    <div className="overflow-y-auto max-h-56">
                      {loadingDepartments ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading departments...</span>
                          </div>
                        </div>
                      ) : filteredDepartments.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <BuildingOfficeIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No departments found</span>
                              {deptSearchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredDepartments.map((dept) => (
                            <div
                              key={dept.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleDeptSelect(dept);
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                  <BuildingOfficeIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    {highlightMatch(dept.name, deptSearchTerm)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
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

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Service Type Features
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Automatic scheduling integration ✓ Department-based organization ✓ Flexible pricing ✓ Preparation time management
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors px-2 py-1"
            >
              Reset Form
            </button>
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
                disabled={isCreating || !formData.department || !formData.name || !formData.duration_minutes || !formData.base_price}
                className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isCreating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <PlusCircleIcon className="h-4 w-4" />
                    Create Service Type
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceTypeCreate;
