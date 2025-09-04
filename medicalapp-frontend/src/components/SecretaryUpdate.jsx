import React, { useState, useRef, useEffect } from "react";
import { useUpdateUserMutation } from "../store/slices/userApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CalendarIcon,
  IdentificationIcon,
  BuildingOfficeIcon,
  InformationCircleIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from "@heroicons/react/24/outline";

const SecretaryUpdate = ({ secretary, closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  const { data: departmentsResponse = {}, isLoading: departmentsLoading, error: departmentsError } = useGetDepartmentsQuery();

  // Safely extract departments array with multiple fallbacks
  const departments = React.useMemo(() => {
    // Handle different API response formats
    if (Array.isArray(departmentsResponse)) {
      return departmentsResponse;
    }
    if (departmentsResponse?.results && Array.isArray(departmentsResponse.results)) {
      return departmentsResponse.results;
    }
    if (departmentsResponse?.data && Array.isArray(departmentsResponse.data)) {
      return departmentsResponse.data;
    }
    return [];
  }, [departmentsResponse]);

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    address: "",
    gender: "",
    date_of_birth: "",
    department: "",
    role: "secretary", // Keep role as secretary
  });

  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (secretary) {
      // Normalize date_of_birth to YYYY-MM-DD format
      const rawDob = secretary.date_of_birth || '';
      let dob = '';
      if (rawDob) {
        try {
          const d = new Date(rawDob);
          if (!isNaN(d.getTime())) {
            dob = d.toISOString().slice(0, 10);
          }
        } catch {}
      }

      setFormData({
        first_name: secretary.first_name || "",
        last_name: secretary.last_name || "",
        email: secretary.email || "",
        phone_number: secretary.phone_number || "",
        address: secretary.address || "",
        gender: secretary.gender || "",
        date_of_birth: dob,
        department: secretary.department || "",
        role: "secretary",
      });
    }
  }, [secretary]);

  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'}
    `.trim();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      closeModal();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const toastId = showLoading("Updating secretary...");

    try {
      await updateUser({ id: secretary.id, data: formData }).unwrap();
      toast.dismiss(toastId);
      showSuccess("Secretary updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(toastId);
      showError("Failed to update secretary.");
      console.error('Update error:', error);
    }
  };

  if (!secretary) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="text-red-600">Error: No secretary data provided</div>
            <button onClick={closeModal} className="ml-4 px-4 py-2 bg-gray-200 rounded">Close</button>
          </div>
        </div>
      </div>
    );
  }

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
        className="bg-white w-full max-w-3xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border-emerald-200">
                <UserIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Secretary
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Department Loading/Error States */}
            {departmentsLoading && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm text-green-800">Loading departments...</span>
                </div>
              </div>
            )}

            {departmentsError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
                  <p className="text-sm text-red-800">Failed to load departments. Please try again.</p>
                </div>
              </div>
            )}

            {/* Personal Information Section */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Personal Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="first_name" className="block text-sm font-medium text-gray-700">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="first_name"
                      type="text"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleChange}
                      placeholder="Enter first name"
                      className={`${getInputClasses('first_name')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="given-name"
                      required
                    />
                    <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.first_name && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.first_name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="last_name" className="block text-sm font-medium text-gray-700">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="last_name"
                      type="text"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleChange}
                      placeholder="Enter last name"
                      className={`${getInputClasses('last_name')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="family-name"
                      required
                    />
                    <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.last_name && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.last_name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter email address"
                      className={`${getInputClasses('email')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="email"
                      required
                    />
                    <EnvelopeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.email && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700">
                    Phone Number
                  </label>
                  <div className="relative">
                    <input
                      id="phone_number"
                      type="tel"
                      name="phone_number"
                      value={formData.phone_number}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                      className={`${getInputClasses('phone_number')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="tel"
                    />
                    <PhoneIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.phone_number && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.phone_number}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700">
                    Date of Birth
                  </label>
                  <div className="relative">
                    <input
                      id="date_of_birth"
                      type="date"
                      name="date_of_birth"
                      value={formData.date_of_birth}
                      onChange={handleChange}
                      className={`${getInputClasses('date_of_birth')} pl-10`}
                      disabled={isUpdating}
                      autoComplete="bday"
                    />
                    <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.date_of_birth && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.date_of_birth}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Gender
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['Male', 'Female', 'Other'].map((g) => (
                      <label key={g} className={`flex items-center justify-between px-3 py-3 rounded-lg border cursor-pointer transition ${formData.gender === g ? 'border-green-500 bg-green-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                        <span className="text-sm text-gray-900 flex items-center gap-2">
                          <IdentificationIcon className="h-4 w-4 text-green-600" />
                          {g}
                        </span>
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={formData.gender === g}
                          onChange={handleChange}
                          className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
                          disabled={isUpdating}
                        />
                      </label>
                    ))}
                  </div>
                  {errors.gender && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.gender}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Work Information Section */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <BuildingOfficeIcon className="h-4 w-4" />
                Work Information
              </h4>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="department" className="block text-sm font-medium text-gray-700">
                    Department
                  </label>
                  <div className="relative">
                    <select
                      id="department"
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      className={`${getInputClasses('department')} pl-10`}
                      disabled={isUpdating || departmentsLoading}
                    >
                      <option value="">Select department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                    <BuildingOfficeIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.department && (
                    <p className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.department}
                    </p>
                  )}
                </div>

                {/* Role Display */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Role</label>
                  <div className="px-3 py-2 rounded-md text-sm font-medium bg-green-100 text-green-800">
                    Secretary
                  </div>
                  <p className="text-xs text-gray-500">Role cannot be changed for secretary profiles</p>
                </div>
              </div>
            </div>

            {/* Address Section */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <MapPinIcon className="h-4 w-4" />
                Address Information
              </h4>
              <div className="space-y-2">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  Address
                </label>
                <div className="relative">
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Enter full address"
                    className={`${getInputClasses('address')} pl-10 pt-3 resize-none`}
                    disabled={isUpdating}
                    autoComplete="street-address"
                  />
                  <MapPinIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                </div>
                {errors.address && (
                  <p className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.address}
                  </p>
                )}
              </div>
            </div>

            {/* Information Banner */}
            <div className="bg-emerald-to-r from-emerald-50 to-green-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-emerald-900 mb-1">Secretary Profile Update</h4>
                  <p className="text-sm text-emerald-800">
                    ✓ Secure data processing ✓ Department assignment ✓ Professional profile management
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
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <CheckCircleIcon className="h-4 w-4" />
                  Update Secretary
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecretaryUpdate;