import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdateUserMutation } from "../store/slices/userApi";
import { showSuccess, showError, toast } from "../utils/toast";
import { 
  ExclamationTriangleIcon,
  XMarkIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CalendarIcon,
  IdentificationIcon,
  UserGroupIcon,
  InformationCircleIcon,
  CheckCircleIcon
} from "@heroicons/react/24/outline";

const UserUpdate = ({ user, closeModal }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, closeModal);

  // Get current user for admin check
  const currentUser = useSelector((state) => state.auth.user);
  const isAdmin = ((currentUser?.role || '') + '').toLowerCase() === 'admin';

  // Available roles for selection
  const availableRoles = [
    { value: 'admin', label: 'Administrator', color: 'bg-gray-100 text-gray-800' },
    { value: 'doctor', label: 'Doctor', color: 'bg-blue-100 text-blue-800' },
    { value: 'nurse', label: 'Nurse', color: 'bg-pink-100 text-pink-800' },
    { value: 'patient', label: 'Patient', color: 'bg-green-100 text-green-800' },
    { value: 'employee', label: 'Employee', color: 'bg-purple-100 text-purple-800' },
    { value: 'secretary', label: 'Secretary', color: 'bg-emerald-100 text-emerald-800' },
  ];

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    role: "",
    date_of_birth: "",
    address: "",
    gender: "",
  });

  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [roleChangeConfirmed, setRoleChangeConfirmed] = useState(false);
  const [originalRole, setOriginalRole] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      // Normalize date_of_birth to YYYY-MM-DD format
      const rawDob = user.date_of_birth || '';
      let dob = '';
      if (rawDob) {
        try {
          const d = new Date(rawDob);
          if (!isNaN(d.getTime())) {
            dob = d.toISOString().slice(0, 10);
          }
        } catch {}
      }

      const userData = {
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        email: user.email || "",
        phone_number: user.phone_number || "",
        role: user.role || "",
        date_of_birth: dob,
        address: user.address || "",
        gender: user.gender || "",
      };
      setFormData(userData);
      setOriginalRole(user.role || "");
      setRoleChangeConfirmed(false);
    }
  }, [user]);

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

    // If role is being changed, show warning and reset confirmation
    if (name === 'role' && value !== originalRole) {
      setRoleChangeConfirmed(false);
      toast.error('⚠️ Changing user roles may affect their access permissions and data visibility.', {
        duration: 4000,
        position: 'top-center'
      });
    }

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

    // Check if role is being changed and confirmation is needed
    const isRoleChanged = formData.role !== originalRole;
    if (isRoleChanged && !roleChangeConfirmed) {
      toast.error('Please confirm the role change by checking the confirmation box.', {
        duration: 3000,
        position: 'top-center'
      });
      return;
    }

    try {
      await updateUser({ id: user.id, data: formData }).unwrap();
      showSuccess("User updated successfully!");
      closeModal();
    } catch (error) {
      showError("Failed to update user.");
      console.error('Update error:', error);
    }
  };

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="text-red-600">Error: No user data provided</div>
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
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <UserIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update User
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
                    Phone Number <span className="text-red-500">*</span>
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
                    Date of Birth <span className="text-red-500">*</span>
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
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['Male', 'Female', 'Other'].map((g) => (
                      <label key={g} className={`flex items-center justify-between px-3 py-3 rounded-lg border cursor-pointer transition ${formData.gender === g ? 'border-emerald-500 bg-emerald-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                        <span className="text-sm text-gray-900 flex items-center gap-2">
                          <IdentificationIcon className="h-4 w-4 text-emerald-600" />
                          {g}
                        </span>
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={formData.gender === g}
                          onChange={handleChange}
                          className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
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

            {/* Role Management Section */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserGroupIcon className="h-4 w-4" />
                Role Management
              </h4>

              {isAdmin ? (
                <div className="space-y-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />
                    <label className="block text-sm font-medium text-yellow-800">
                      Change User Role (Admin Only)
                    </label>
                  </div>
                  <p className="text-xs text-yellow-700 mb-3">
                    Changing roles will affect user permissions and data access. Use with caution.
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    {availableRoles.map((role) => (
                      <label key={role.value} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="role"
                          value={role.value}
                          checked={formData.role === role.value}
                          onChange={handleChange}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                          disabled={isUpdating}
                        />
                        <span className={`px-2 py-1 rounded text-xs font-medium ${role.color}`}>
                          {role.label}
                        </span>
                      </label>
                    ))}
                  </div>

                  {/* Role Change Confirmation */}
                  {formData.role !== originalRole && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={roleChangeConfirmed}
                          onChange={(e) => setRoleChangeConfirmed(e.target.checked)}
                          className="w-4 h-4 text-red-600 focus:ring-red-500"
                          disabled={isUpdating}
                        />
                        <span className="text-sm text-red-800">
                          I confirm changing role from <strong>{originalRole}</strong> to <strong>{formData.role}</strong>
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Role</label>
                  <div className={`px-3 py-2 rounded-md text-sm font-medium ${
                    availableRoles.find(r => r.value === formData.role)?.color || 'bg-gray-100 text-gray-800'
                  }`}>
                    {availableRoles.find(r => r.value === formData.role)?.label || formData.role}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Only administrators can change user roles</p>
                </div>
              )}
            </div>

            {/* Address Section */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <MapPinIcon className="h-4 w-4" />
                Address Information
              </h4>
              <div className="space-y-2">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  Address <span className="text-red-500">*</span>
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
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">User Profile Update</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Secure data processing ✓ Real-time validation ✓ Role-based access control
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
                  Update User
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserUpdate;