import React, {
  useState,
  useRef,
  useCallback,
  useEffect
} from "react";
import { useUpdateHospitalMutation } from "../store/slices/hospitalApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  BuildingOffice2Icon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  PhoneIcon,
  MapPinIcon,
  GlobeAltIcon,
  ClipboardDocumentCheckIcon,
  InformationCircleIcon,
  PencilIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import { getInputClasses } from '../utils/formStyles';


const HospitalUpdate = ({ hospital, closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    name: hospital?.name || '',
    description: hospital?.description || '',
    address: hospital?.address || '',
    phone: hospital?.phone || '',
    email: hospital?.email || '',
    website: hospital?.website || '',
    is_active: hospital?.is_active ?? true
  });

  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});

  const [updateHospital, { isLoading: isUpdating }] = useUpdateHospitalMutation();

  // Helpers: sanitize error messages and normalize values before submission
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  const normalizeString = useCallback((val, maxLen = 100, allowCharsRegex = /[\s\S]/g) => {
    if (val === null || val === undefined) return "";
    const trimmed = String(val).trim().replace(/[<>"'`]/g, "");
    const safe = (trimmed.match(allowCharsRegex) || []).join("");
    return safe.slice(0, maxLen);
  }, []);

  const normalizeFormData = useCallback((data) => {
    const phoneDigits = String(data.phone || "").replace(/\s+/g, "").slice(0, 20);
    return {
      name: normalizeString(data.name, 100),
      address: normalizeString(data.address, 200),
      description: normalizeString(data.description, 500),
      phone: phoneDigits,
      email: normalizeString(data.email, 200), // Added normalization for email
      website: normalizeString(data.website, 200),
    };
  }, [normalizeString]);

  useEffect(() => {
    if (hospital) {
      setFormData({
        name: hospital.name || "",
        address: hospital.address || "",
        description: hospital.description || "",
        phone: hospital.phone || "",
        email: hospital.email || "", // Ensure email is set from existing hospital data
        website: hospital.website || "",
      });
    }
  }, [hospital]);

  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Hospital name is required";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Hospital name must be at least 2 characters";
    } else if (formData.name.trim().length > 100) {
      newErrors.name = "Hospital name must be less than 100 characters";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (formData.address.trim().length < 5) {
      newErrors.address = "Address must be at least 5 characters";
    }

    const phone = formData.phone.replace(/\s+/g, '');
    if (
      phone &&
      !/^((0033|0)[67]\d{8})$/.test(phone)
    ) {
      newErrors.phone = "Please enter a valid French mobile number (e.g. 0033699466758 or 0699466758)";
    }

    // Email validation
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (formData.website && !/^https?:\/\/.+\..+/.test(formData.website)) {
      newErrors.website = "Please enter a valid website URL";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));
    // Validate on blur
    const fieldError = validateField(name, value);
    if (fieldError) {
      setErrors((prev) => ({
        ...prev,
        [name]: fieldError,
      }));
    } else if (errors[name]) {
      // Clear error if validation passes on blur
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors]);

  const validateField = (name, value) => {
    switch (name) {
      case 'name':
        if (!value.trim()) return 'Hospital name is required';
        if (value.trim().length < 2) return 'Hospital name must be at least 2 characters long';
        if (value.trim().length > 100) return 'Hospital name must be less than 100 characters'; // Corrected max length
        return '';
      case 'address':
        if (!value.trim()) return 'Address is required';
        if (value.trim().length < 5) return 'Address must be at least 5 characters'; // Corrected min length
        if (value.trim().length > 200) return 'Address must be less than 200 characters'; // Corrected max length
        return '';
      case 'phone':
        const phone = value.replace(/\s+/g, ''); // Remove spaces for validation
        if (
          phone &&
          !/^((0033|0)[67]\d{8})$/.test(phone)
        ) {
          return "Please enter a valid French mobile number (e.g. 0033699466758 or 0699466758)";
        }
        return '';
      case 'email':
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return 'Please enter a valid email address';
        }
        return '';
      case 'website':
        if (value && !/^https?:\/\/.+\..+/.test(value)) {
          return 'Please enter a valid website URL';
        }
        return '';
      default:
        return '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      name: true,
      address: true,
      phone: true,
      email: true, // Mark email as touched
      website: true,
    });

    if (!validateForm()) {
      return;
    }

    const loadingToastId = showLoading("Updating hospital...");

    try {
      const safe = normalizeFormData(formData);
      await updateHospital({
        id: hospital.id,
        name: safe.name,
        address: safe.address,
        description: safe.description,
        phone: safe.phone,
        email: safe.email, // Include email in the payload
        website: safe.website
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Hospital updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      if (error?.data && typeof error.data === 'object') {
        if (error.data.non_field_errors) {
          showError(sanitizeErrorMessage(error.data.non_field_errors[0]));
        } else if (error.data.detail) {
          showError(sanitizeErrorMessage(error.data.detail));
        } else {
          const backendErrors = {};
          Object.keys(error.data).forEach(key => {
            const raw = Array.isArray(error.data[key]) ? error.data[key][0] : error.data[key];
            backendErrors[key] = sanitizeErrorMessage(raw);
          });
          setErrors(backendErrors);
          showError("Please check the form for errors");
        }
      } else {
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update hospital."));
      }
    }
  };

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  }, [closeModal]);

  const getDynamicInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    const isValid = !errors[fieldName] && touched[fieldName] && formData[fieldName];

    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : isValid
        ? 'border-green-300 focus:ring-green-500 bg-green-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'
      }
    `.trim();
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
                <PencilIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Hospital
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
            {/* Basic Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentCheckIcon className="h-4 w-4" />
                Basic Information
              </h4>

              <div className="space-y-4">
                {/* Hospital Name */}
                <div className="space-y-2">
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Hospital Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter hospital name (e.g., City General Hospital)"
                      className={getDynamicInputClasses('name')}
                      maxLength={100}
                      autoComplete="organization"
                      inputMode="text"
                      aria-invalid={errors.name && touched.name ? "true" : "false"}
                      aria-describedby={errors.name && touched.name ? "name-error" : undefined}
                      disabled={isUpdating}
                    />
                    {!errors.name && touched.name && formData.name && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.name && touched.name && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.name && touched.name && (
                    <p id="name-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.name}
                    </p>
                  )}
                  <p className="text-xs text-gray-500">
                    {formData.name.length}/100 characters
                  </p>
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
                    onBlur={handleInputBlur}
                    rows={4}
                    placeholder="Enter hospital description, services, and specialties..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                    maxLength={500}
                    disabled={isUpdating}
                  />
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-gray-500">
                      Optional: Describe the hospital's services and specialties
                    </p>
                    <p className="text-xs text-gray-500">
                      {formData.description.length}/500
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <PhoneIcon className="h-4 w-4" />
                Contact Information
              </h4>

              <div className="space-y-4">
                {/* Address */}
                <div className="space-y-2">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="address"
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="Enter complete hospital address"
                      className={`${getDynamicInputClasses('address')} pl-10`}
                      autoComplete="street-address"
                      inputMode="text"
                      maxLength={200}
                      aria-invalid={errors.address && touched.address ? "true" : "false"}
                      aria-describedby={errors.address && touched.address ? "address-error" : undefined}
                      disabled={isUpdating}
                    />
                    <MapPinIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                    {!errors.address && touched.address && formData.address && (
                      <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                    {errors.address && touched.address && (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                    )}
                  </div>
                  {errors.address && touched.address && (
                    <p id="address-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.address}
                    </p>
                  )}
                </div>

                {/* Phone and Email Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Phone Number */}
                  <div className="space-y-2">
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                      Phone Number
                    </label>
                    <div className="relative">
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="0699466758 or 0033699466758"
                        className={`${getDynamicInputClasses('phone')} pl-10`}
                        autoComplete="tel"
                        inputMode="tel"
                        maxLength={20}
                        pattern="^((0033|0)[67]\d{8})$"
                        title="French mobile number: 0699466758 or 0033699466758"
                        aria-invalid={errors.phone && touched.phone ? "true" : "false"}
                        aria-describedby={errors.phone && touched.phone ? "phone-error" : undefined}
                        disabled={isUpdating}
                      />
                      <PhoneIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      {!errors.phone && touched.phone && formData.phone && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                      {errors.phone && touched.phone && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                    </div>
                    {errors.phone && touched.phone && (
                      <p id="phone-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* Email Address */}
                  <div className="space-y-2">
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="Enter hospital email address"
                        className={`${getDynamicInputClasses('email')} pl-10`}
                        autoComplete="email"
                        inputMode="email"
                        maxLength={200}
                        aria-invalid={errors.email && touched.email ? "true" : "false"}
                        aria-describedby={errors.email && touched.email ? "email-error" : undefined}
                        disabled={isUpdating}
                      />
                      <EnvelopeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      {!errors.email && touched.email && formData.email && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                      {errors.email && touched.email && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                    </div>
                    {errors.email && touched.email && (
                      <p id="email-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.email}
                      </p>
                    )}
                  </div>

                  {/* Website */}
                  <div className="space-y-2">
                    <label htmlFor="website" className="block text-sm font-medium text-gray-700">
                      Website
                    </label>
                    <div className="relative">
                      <input
                        id="website"
                        type="url"
                        name="website"
                        value={formData.website}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        placeholder="https://example.com"
                        className={`${getDynamicInputClasses('website')} pl-10`}
                        autoComplete="url"
                        inputMode="url"
                        maxLength={200}
                        pattern="https?://.+\..+"
                        title="Enter a valid URL starting with http:// or https://"
                        aria-invalid={errors.website && touched.website ? "true" : "false"}
                        aria-describedby={errors.website && touched.website ? "website-error" : undefined}
                        disabled={isUpdating}
                      />
                      <GlobeAltIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                      {!errors.website && touched.website && formData.website && (
                        <CheckCircleIcon className="h-5 w-5 text-green-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                      {errors.website && touched.website && (
                        <ExclamationTriangleIcon className="h-5 w-5 text-red-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
                      )}
                    </div>
                    {errors.website && touched.website && (
                      <p id="website-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.website}
                      </p>
                    )}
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Hospital Updates
                  </h4>
                  <p className="text-sm text-blue-800">
                    Changes to hospital information will be reflected across all departments, staff, and patient records associated with this facility.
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
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isUpdating || !formData.name.trim() || !formData.address.trim()}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <PencilIcon className="h-4 w-4" />
                  Update Hospital
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalUpdate;