import React, { useState, useRef, useMemo, useCallback } from "react";
import { useCreateDepartmentMutation } from "../store/slices/departmentApi";
import { useGetHospitalsQuery } from "../store/slices/hospitalApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  PlusCircleIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClipboardDocumentCheckIcon,
  InformationCircleIcon,
  UserIcon,
} from "@heroicons/react/24/outline";

const DepartmentCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const searchInputRef = useRef(null);
  const dropdownRef = useRef(null);
  const headSearchInputRef = useRef(null);
  const headDropdownRef = useRef(null);

  useClickOutside(modalRef, closeModal, [dropdownRef, headDropdownRef]);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    hospital: "",
    hospitalId: "",
    headed_department: "",
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [headSearchTerm, setHeadSearchTerm] = useState("");
  const [showHospitalList, setShowHospitalList] = useState(false);
  const [showHeadList, setShowHeadList] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // API calls
  const { data: hospitals = [], isLoading: loadingHospitals } = useGetHospitalsQuery();
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const [createDepartment, { isLoading: isCreating }] = useCreateDepartmentMutation();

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
    const payload = {
      name: normalizeString(data.name, 100),
      description: normalizeString(data.description, 500),
      hospital: data.hospitalId,
    };
    if (data.headed_department) payload.headed_department = data.headed_department;
    return payload;
  }, [normalizeString]);

  // Filtered hospitals
  const filteredHospitals = useMemo(() => {
    // Handle paginated response - access results array
    const hospitalsList = hospitals?.results || hospitals || [];
    if (!Array.isArray(hospitalsList)) return [];
    
    if (!searchTerm.trim()) return hospitalsList.slice(0, 10);
    const term = searchTerm.toLowerCase();
    return hospitalsList.filter(h =>
      h.name.toLowerCase().includes(term)
    ).slice(0, 20);
  }, [hospitals, searchTerm]);

  // Filtered head users (only doctors and admins)
  const filteredHeadUsers = useMemo(() => {
    if (!headSearchTerm.trim()) return [];
    const term = headSearchTerm.toLowerCase();
    return users
      .filter(user => (user.role === 'doctor' || user.role === 'admin'))
      .filter(user => {
        const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
        return fullName.includes(term) || user.email.toLowerCase().includes(term);
      })
      .slice(0, 20);
  }, [users, headSearchTerm]);

  // Validation
  const validateForm = useCallback(() => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "Department name is required";
    }
    if (!formData.hospitalId) {
      newErrors.hospital = "Please select a hospital";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Basic input handler
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }, []);

  // Hospital search
  const handleHospitalSearch = useCallback((e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setShowHospitalList(true);

    if (!value) {
      setFormData(prev => ({ ...prev, hospital: "", hospitalId: "" }));
    }
    if (errors.hospital) {
      setErrors(prev => ({ ...prev, hospital: undefined }));
    }
  }, [errors.hospital]);

  // Hospital selection
  const handleHospitalSelect = useCallback((hospital) => {
    setFormData(prev => ({
      ...prev,
      hospital: hospital.name,
      hospitalId: hospital.id,
    }));
    setSearchTerm(hospital.name);
    setShowHospitalList(false);
    if (errors.hospital) {
      setErrors(prev => ({ ...prev, hospital: undefined }));
    }
  }, [errors.hospital]);

  // Head search
  const handleHeadSearch = useCallback((e) => {
    const value = e.target.value;
    setHeadSearchTerm(value);
    setShowHeadList(value.length > 0);

    if (!value) {
      setFormData(prev => ({ ...prev, headed_department: "" }));
    }
  }, []);

  // Head selection
  const handleHeadSelect = useCallback((user) => {
    setFormData(prev => ({ ...prev, headed_department: user.id }));
    setHeadSearchTerm(`${user.first_name} ${user.last_name}`);
    setShowHeadList(false);
  }, []);

  // Clear selections
  const handleClearHospital = useCallback(() => {
    setFormData(prev => ({ ...prev, hospital: "", hospitalId: "" }));
    setSearchTerm("");
    setShowHospitalList(false);
    searchInputRef.current?.focus();
  }, []);

  const handleClearHead = useCallback(() => {
    setFormData(prev => ({ ...prev, headed_department: "" }));
    setHeadSearchTerm("");
    setShowHeadList(false);
    headSearchInputRef.current?.focus();
  }, []);

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, hospital: true });

    if (!validateForm()) return;

    const loadingToastId = showLoading("Creating department...");
    try {
      const safe = normalizeFormData(formData);
      await createDepartment(safe).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Department created successfully!");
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
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to create department."));
      }
    }
  };

  // Input styling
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

  // Get selected head user
  const selectedHeadUser = (users?.results || users || []).find(u => u.id.toString() === formData.headed_department.toString());

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4">
      <div ref={modalRef} className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden">

        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <BuildingOfficeIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Create Department</h3>
            </div>
            <button onClick={closeModal} className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200">
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Hospital Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <BuildingOfficeIcon className="h-4 w-4" />
                Hospital Assignment
              </h4>

              <div className="relative space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Hospital <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={handleHospitalSearch}
                    onFocus={() => setShowHospitalList(true)}
                    onBlur={(e) => {
                      setTimeout(() => setShowHospitalList(false), 150);
                      handleInputBlur(e);
                    }}
                    placeholder="Type to search hospitals..."
                    className={`${getInputClasses("hospital")} pl-10 pr-10`}
                    autoComplete="off"
                    inputMode="text"
                    aria-invalid={errors.hospital && touched.hospital ? "true" : "false"}
                    aria-describedby={errors.hospital && touched.hospital ? "hospital-error" : undefined}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />

                  {formData.hospitalId && (
                    <button
                      type="button"
                      onClick={handleClearHospital}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                    >
                      <XMarkIcon className="h-4 w-4 text-gray-400" />
                    </button>
                  )}
                </div>

                {errors.hospital && touched.hospital && (
                  <p id="hospital-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.hospital}
                  </p>
                )}

                {/* Hospital Dropdown */}
                {showHospitalList && (
                  <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden">
                    <div ref={dropdownRef} className="overflow-y-auto max-h-56">
                      {loadingHospitals ? (
                        <div className="px-4 py-8 text-center">
                          <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                          <span className="text-sm text-gray-500 mt-2 block">Loading...</span>
                        </div>
                      ) : filteredHospitals.length === 0 ? (
                        <div className="px-4 py-8 text-center text-gray-500">
                          <span className="text-sm">No hospitals found</span>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredHospitals.map((hospital) => (
                            <button
                              key={hospital.id}
                              type="button"
                              className="w-full px-4 py-3 text-left hover:bg-emerald-50 border-b border-gray-50 last:border-b-0"
                              onClick={() => handleHospitalSelect(hospital)}
                            >
                              <div className="flex items-center gap-3">
                                <BuildingOfficeIcon className="h-4 w-4 text-emerald-600" />
                                <div>
                                  <div className="font-medium text-gray-900 text-sm">{hospital.name}</div>
                                  {hospital.location && (
                                    <div className="text-xs text-gray-500">{hospital.location}</div>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Selected Hospital */}
                {formData.hospital && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                        <div>
                          <span className="text-sm font-medium text-green-900">Selected Hospital</span>
                          <p className="text-sm text-green-800">{formData.hospital}</p>
                        </div>
                      </div>
                      <button type="button" onClick={handleClearHospital} className="p-1 hover:bg-green-200 rounded-full">
                        <XMarkIcon className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Head of Department Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Department Head (Optional)
              </h4>

              <div className="relative space-y-2">
                <label className="block text-sm font-medium text-gray-700">Head of Department</label>
                <div className="relative">
                  <input
                    ref={headSearchInputRef}
                    type="text"
                    value={headSearchTerm}
                    onChange={handleHeadSearch}
                    onFocus={() => setShowHeadList(headSearchTerm.length > 0)}
                    onBlur={() => setTimeout(() => setShowHeadList(false), 150)}
                    placeholder="Search for doctors or admins..."
                    className={`${getInputClasses('headed_department')} pl-10 pr-10`}
                    autoComplete="off"
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />

                  {formData.headed_department && (
                    <button
                      type="button"
                      onClick={handleClearHead}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                    >
                      <XMarkIcon className="h-4 w-4 text-gray-400" />
                    </button>
                  )}
                </div>

                {/* Head Users Dropdown */}
                {showHeadList && (
                  <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden">
                    <div ref={headDropdownRef} className="overflow-y-auto max-h-56">
                      {loadingUsers ? (
                        <div className="px-4 py-8 text-center">
                          <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                          <span className="text-sm text-gray-500 mt-2 block">Loading...</span>
                        </div>
                      ) : filteredHeadUsers.length === 0 ? (
                        <div className="px-4 py-8 text-center text-gray-500">
                          <span className="text-sm">No eligible users found</span>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredHeadUsers.map((user) => (
                            <button
                              key={user.id}
                              type="button"
                              className="w-full px-4 py-3 text-left hover:bg-emerald-50 border-b border-gray-50 last:border-b-0"
                              onClick={() => handleHeadSelect(user)}
                            >
                              <div className="flex items-center gap-3">
                                <UserIcon className="h-4 w-4 text-emerald-600" />
                                <div>
                                  <div className="font-medium text-gray-900 text-sm">
                                    {user.first_name} {user.last_name}
                                  </div>
                                  <div className="text-xs text-gray-500">{user.email}</div>
                                  <div className="text-xs text-emerald-600 capitalize">{user.role}</div>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Selected Head */}
                {selectedHeadUser && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                        <div>
                          <span className="text-sm font-medium text-green-900">Selected Head</span>
                          <p className="text-sm text-green-800">
                            {selectedHeadUser.first_name} {selectedHeadUser.last_name}
                          </p>
                          <p className="text-xs text-green-700">{selectedHeadUser.role}</p>
                        </div>
                      </div>
                      <button type="button" onClick={handleClearHead} className="p-1 hover:bg-green-200 rounded-full">
                        <XMarkIcon className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Department Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClipboardDocumentCheckIcon className="h-4 w-4" />
                Department Information
              </h4>

              <div className="space-y-4">
                {/* Department Name */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Department Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    placeholder="Enter department name"
                    className={getInputClasses("name")}
                    maxLength={100}
                    autoComplete="organization"
                    inputMode="text"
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
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    rows={4}
                    placeholder="Enter department description..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                    maxLength={500}
                    aria-invalid={false}
                  />
                </div>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Department Management</h4>
                  <p className="text-sm text-blue-800">
                    Create departments with hospital assignment and optional head of department.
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
              disabled={isCreating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isCreating || !formData.name.trim() || !formData.hospitalId}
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
                  Create Department
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DepartmentCreate;
