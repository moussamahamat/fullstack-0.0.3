
import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useRegisterMutation } from "../store/slices/authApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import {
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  LockClosedIcon,
  CalendarIcon,
  DocumentTextIcon,
  IdentificationIcon,
  UserGroupIcon,
  ExclamationTriangleIcon,
  AcademicCapIcon,
  ClipboardDocumentCheckIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/outline";
import "./SignUp.css";

function SignUp() {
  const navigate = useNavigate();
  const [register, { isLoading: isRegistering }] = useRegisterMutation();
  const { data: departments, isLoading: isLoadingDepartments } = useGetDepartmentsQuery();

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    address: "",
    password: "",
    confirm_password: "",
    role: "patient",
    gender: "",
    date_of_birth: "",
    social_security_number: "",
    emergency_contact: "",
    // Doctor-specific fields
    specialization: "",
    license_number: "",
    department: "",
    years_of_experience: '',
    qualifications: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Security constants
  const PASSWORD_MIN_LENGTH = 12;

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    // First name validation
    if (!formData.first_name.trim()) {
      newErrors.first_name = "First name is required";
    } else if (formData.first_name.trim().length < 2) {
      newErrors.first_name = "First name must be at least 2 characters";
    }

    // Last name validation
    if (!formData.last_name.trim()) {
      newErrors.last_name = "Last name is required";
    } else if (formData.last_name.trim().length < 2) {
      newErrors.last_name = "Last name must be at least 2 characters";
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Phone validation
    const phone = formData.phone_number.replace(/\s+/g, '');
    if (!phone) {
      newErrors.phone_number = "Phone number is required";
    } else if (!/^((0033|0)[67]\d{8})$/.test(phone)) {
      newErrors.phone_number = "Please enter a valid French mobile number (e.g. 0033699466758 or 0699466758)";
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (formData.address.trim().length < 10) {
      newErrors.address = "Please enter a complete address";
    }

    // Password validation (strong policy)
    const pwd = formData.password;
    if (!pwd.trim()) {
      newErrors.password = "Password is required";
    } else {
      const requirements = [
        { test: new RegExp(`.{${PASSWORD_MIN_LENGTH},}`).test(pwd), msg: `at least ${PASSWORD_MIN_LENGTH} characters` },
        { test: /[a-z]/.test(pwd), msg: "one lowercase letter" },
        { test: /[A-Z]/.test(pwd), msg: "one uppercase letter" },
        { test: /[0-9]/.test(pwd), msg: "one number" },
        { test: /[^A-Za-z0-9]/.test(pwd), msg: "one special character" },
      ];
      const missing = requirements.filter(r => !r.test).map(r => r.msg);
      if (missing.length) {
        newErrors.password = `Password must include ${missing.join(", ")}`;
      }
    }

    // Confirm password validation
    if (!formData.confirm_password.trim()) {
      newErrors.confirm_password = "Please confirm your password";
    } else if (formData.password !== formData.confirm_password) {
      newErrors.confirm_password = "Passwords do not match";
    }

    // Gender validation
    if (!formData.gender) {
      newErrors.gender = "Gender is required";
    }

    // Date of birth validation
    if (!formData.date_of_birth) {
      newErrors.date_of_birth = "Date of birth is required";
    } else {
      const birthDate = new Date(formData.date_of_birth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 0 || age > 120) {
        newErrors.date_of_birth = "Please enter a valid date of birth";
      }
    }

    // Emergency contact validation (optional for patients)
    const emergencyPhone = formData.emergency_contact.replace(/\s+/g, '');
    if (emergencyPhone && !/^((0033|0)[67]\d{8})$/.test(emergencyPhone)) {
      newErrors.emergency_contact = "Please enter a valid French mobile number";
    }

    // Doctor-specific validations
    if (formData.role === "doctor") {
      if (!formData.specialization.trim()) {
        newErrors.specialization = "Specialization is required for doctors";
      }

      if (!formData.license_number.trim()) {
        newErrors.license_number = "License number is required for doctors";
      }

      if (!formData.department) {
        newErrors.department = "Department is required for doctors";
      }

      // Years of experience (optional but must be valid if provided)
      if (formData.years_of_experience !== '' && String(formData.years_of_experience).trim() !== '') {
        const val = Number(formData.years_of_experience);
        if (!Number.isInteger(val) || val < 0 || val > 80) {
          newErrors.years_of_experience = "Years of experience must be an integer between 0 and 80";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Helper function to get input classes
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

  // Sanitize server-provided messages to avoid rendering HTML in toasts
  const sanitizeErrorMessage = (msg) => {
    if (!msg) return "";
    return String(msg).replace(/<[^>]*>/g, "").slice(0, 200);
  };

  // Parse and sanitize backend errors into field errors + general message
  const parseBackendErrors = (error) => {
    try {
      const data = error?.data || {};
      const fieldErrors = {};
      if (data?.errors && typeof data.errors === 'object') {
        for (const [key, val] of Object.entries(data.errors)) {
          if (Array.isArray(val)) {
            fieldErrors[key] = sanitizeErrorMessage(val[0]);
          } else if (typeof val === 'string') {
            fieldErrors[key] = sanitizeErrorMessage(val);
          }
        }
      }
      const general = sanitizeErrorMessage(data?.message || error?.error || "");
      return { ...(general ? { general } : {}), ...fieldErrors };
    } catch (_) {
      return { general: "An unexpected error occurred. Please try again." };
    }
  };

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({
      ...prev,
      [name]: true,
    }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all relevant fields as touched
    const fieldsToTouch = [
      'first_name', 'last_name', 'email', 'phone_number', 'address',
      'password', 'confirm_password', 'gender', 'date_of_birth', 'emergency_contact'
    ];
    
    if (formData.role === 'doctor') {
      fieldsToTouch.push('specialization', 'license_number', 'department', 'years_of_experience');
    }

    setTouched(fieldsToTouch.reduce((acc, field) => ({ ...acc, [field]: true }), {}));

    if (!validateForm()) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        document.getElementsByName(firstErrorField)[0]?.focus();
      }
      return;
    }

    const loadingToastId = showLoading("Creating account...");
    try {
      const { confirm_password, ...submitData } = formData;
      
      // Prepare the payload
      const payload = {
        ...submitData,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone_number: formData.phone_number.trim(),
        emergency_contact: formData.emergency_contact.trim(),
        address: formData.address.trim(),
        social_security_number: formData.social_security_number.trim(),
        password: formData.password.trim(),
      };

      // Add doctor-specific fields if role is doctor
      if (formData.role === 'doctor') {
        payload.specialization = formData.specialization.trim();
        payload.license_number = formData.license_number.trim();
        payload.department = formData.department || null;
        payload.years_of_experience = formData.years_of_experience === '' ? 0 : Number(formData.years_of_experience);
        payload.qualifications = formData.qualifications.trim() || null;
      }

      await register(payload).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Registration successful! Please login to continue.");
      navigate("/signin");
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Registration error:", error);
      const parsed = parseBackendErrors(error);
      if (parsed) {
        const { general, ...fieldErrors } = parsed;
        if (general) showError(general);
        if (Object.keys(fieldErrors).length) {
          setErrors(prev => ({ ...prev, ...fieldErrors }));
          setTouched(prev => ({
            ...prev,
            ...Object.keys(fieldErrors).reduce((acc, k) => ({ ...acc, [k]: true }), {})
          }));
        }
      } else {
        showError("Registration failed. Please try again.");
      }
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-card">
        <h2 className="signup-title">Sign Up</h2>
        
        <form onSubmit={handleSubmit} className="signup-form">
          {/* Role Selection - First */}
          <div className="form-section">
            <h3 className="section-title">Account Type</h3>
            <div className="role-selection">
              <button
                type="button"
                className={`role-button ${formData.role === "patient" ? "active" : ""}`}
                onClick={() => setFormData(prev => ({ ...prev, role: "patient" }))}
              >
                <UserIcon className="role-icon" />
                Patient
              </button>
              <button
                type="button"
                className={`role-button ${formData.role === "doctor" ? "active" : ""}`}
                onClick={() => setFormData(prev => ({ ...prev, role: "doctor" }))}
              >
                <AcademicCapIcon className="role-icon" />
                Doctor
              </button>
            </div>
          </div>

          {/* Personal Information */}
          <div className="form-section">
            <h3 className="section-title">Personal Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="first_name">
                  First Name <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <UserIcon className="input-icon" />
                  <input
                    type="text"
                    id="first_name"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('first_name')}
                    placeholder="Enter first name"
                    maxLength={100}
                    required
                  />
                </div>
                {errors.first_name && touched.first_name && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.first_name}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="last_name">
                  Last Name <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <UserIcon className="input-icon" />
                  <input
                    type="text"
                    id="last_name"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('last_name')}
                    placeholder="Enter last name"
                    maxLength={100}
                    required
                  />
                </div>
                {errors.last_name && touched.last_name && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.last_name}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="email">
                  Email <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <EnvelopeIcon className="input-icon" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('email')}
                    placeholder="Enter email address"
                    maxLength={254}
                    required
                  />
                </div>
                {errors.email && touched.email && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="phone_number">
                  Phone Number <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <PhoneIcon className="input-icon" />
                  <input
                    type="tel"
                    id="phone_number"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('phone_number')}
                    placeholder="0699466758 or 0033699466758"
                    maxLength={20}
                    required
                  />
                </div>
                {errors.phone_number && touched.phone_number && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.phone_number}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Demographic Information */}
          <div className="form-section">
            <h3 className="section-title">Demographic Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="date_of_birth">
                  Date of Birth <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <CalendarIcon className="input-icon" />
                  <input
                    type="date"
                    id="date_of_birth"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('date_of_birth')}
                    required
                  />
                </div>
                {errors.date_of_birth && touched.date_of_birth && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.date_of_birth}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>Gender <span className="required">*</span></label>
                <div className="gender-options">
                  {['Male', 'Female', 'Other'].map((g) => (
                    <label key={g} className="gender-option">
                      <input
                        type="radio"
                        name="gender"
                        value={g}
                        checked={formData.gender === g}
                        onChange={handleChange}
                        onBlur={handleInputBlur}
                        required
                      />
                      <IdentificationIcon className="gender-icon" />
                      {g}
                    </label>
                  ))}
                </div>
                {errors.gender && touched.gender && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.gender}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Doctor-specific fields */}
          {formData.role === "doctor" && (
            <div className="form-section">
              <h3 className="section-title">Professional Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="specialization">
                    Specialization <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <AcademicCapIcon className="input-icon" />
                    <input
                      type="text"
                      id="specialization"
                      name="specialization"
                      value={formData.specialization}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('specialization')}
                      placeholder="e.g. Cardiology, Neurology, Pediatrics"
                      maxLength={100}
                      required
                    />
                  </div>
                  {errors.specialization && touched.specialization && (
                    <p className="error-message">
                      <ExclamationTriangleIcon className="error-icon" />
                      {errors.specialization}
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="license_number">
                    License Number <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <ClipboardDocumentCheckIcon className="input-icon" />
                    <input
                      type="text"
                      id="license_number"
                      name="license_number"
                      value={formData.license_number}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('license_number')}
                      placeholder="e.g. D123456789, MD-2024-001"
                      maxLength={50}
                      required
                    />
                  </div>
                  {errors.license_number && touched.license_number && (
                    <p className="error-message">
                      <ExclamationTriangleIcon className="error-icon" />
                      {errors.license_number}
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="department">
                    Department <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <BuildingOfficeIcon className="input-icon" />
                    <select
                      id="department"
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('department')}
                      disabled={isLoadingDepartments}
                      required
                    >
                      <option value="">Select department</option>
                      {departments?.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {errors.department && touched.department && (
                    <p className="error-message">
                      <ExclamationTriangleIcon className="error-icon" />
                      {errors.department}
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="years_of_experience">Years of Experience</label>
                  <div className="input-wrapper">
                    <AcademicCapIcon className="input-icon" />
                    <input
                      type="number"
                      id="years_of_experience"
                      name="years_of_experience"
                      value={formData.years_of_experience}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('years_of_experience')}
                      placeholder="e.g. 10"
                      min={0}
                      max={80}
                    />
                  </div>
                  {errors.years_of_experience && touched.years_of_experience && (
                    <p className="error-message">
                      <ExclamationTriangleIcon className="error-icon" />
                      {errors.years_of_experience}
                    </p>
                  )}
                </div>

                <div className="form-group full-width">
                  <label htmlFor="qualifications">Qualifications (optional)</label>
                  <div className="input-wrapper">
                    <DocumentTextIcon className="input-icon" />
                    <textarea
                      id="qualifications"
                      name="qualifications"
                      value={formData.qualifications}
                      onChange={handleChange}
                      onBlur={handleInputBlur}
                      className={getInputClasses('qualifications')}
                      placeholder="e.g. MBBS, MD (Cardiology), FRCP; Harvard Medical School; Board Certified"
                      rows={3}
                      maxLength={2000}
                    />
                  </div>
                  <p className="character-count">{formData.qualifications.length}/2000 characters</p>
                </div>
              </div>
            </div>
          )}

          {/* Security Information */}
          <div className="form-section">
            <h3 className="section-title">Security Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="password">
                  Password <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <LockClosedIcon className="input-icon" />
                  <input
                    type="password"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('password')}
                    placeholder={`At least ${PASSWORD_MIN_LENGTH} chars, upper, lower, number, special`}
                    maxLength={128}
                    required
                  />
                </div>
                {errors.password && touched.password && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirm_password">
                  Confirm Password <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <LockClosedIcon className="input-icon" />
                  <input
                    type="password"
                    id="confirm_password"
                    name="confirm_password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('confirm_password')}
                    placeholder="Confirm your password"
                    maxLength={128}
                    required
                  />
                </div>
                {errors.confirm_password && touched.confirm_password && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.confirm_password}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Additional Information */}
          <div className="form-section">
            <h3 className="section-title">Additional Information</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="social_security_number">Social Security Number</label>
                <div className="input-wrapper">
                  <DocumentTextIcon className="input-icon" />
                  <input
                    type="text"
                    id="social_security_number"
                    name="social_security_number"
                    value={formData.social_security_number}
                    onChange={handleChange}
                    className={getInputClasses('social_security_number')}
                    placeholder="Enter SSN (optional)"
                    maxLength={20}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="emergency_contact">Emergency Contact</label>
                <div className="input-wrapper">
                  <PhoneIcon className="input-icon" />
                  <input
                    type="tel"
                    id="emergency_contact"
                    name="emergency_contact"
                    value={formData.emergency_contact}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('emergency_contact')}
                    placeholder="Emergency contact number (optional)"
                    maxLength={20}
                  />
                </div>
                {errors.emergency_contact && touched.emergency_contact && (
                  <p className="error-message">
                    <ExclamationTriangleIcon className="error-icon" />
                    {errors.emergency_contact}
                  </p>
                )}
              </div>

              <div className="form-group full-width">
                <label htmlFor="address">
                  Address <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <MapPinIcon className="input-icon" />
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    onBlur={handleInputBlur}
                    className={getInputClasses('address')}
                    placeholder="Enter full address"
                    rows={3}
                    maxLength={500}
                    required
                  />
                </div>
                <div className="form-row">
                  {errors.address && touched.address && (
                    <p className="error-message">
                      <ExclamationTriangleIcon className="error-icon" />
                      {errors.address}
                    </p>
                  )}
                  <p className="character-count">{formData.address.length}/500 characters</p>
                </div>
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="submit-button"
            disabled={isRegistering}
          >
            {isRegistering ? (
              <>
                <div className="loading-spinner"></div>
                Creating Account...
              </>
            ) : (
              "Register"
            )}
          </button>
        </form>

        <p className="login-link">
          Already have an account?{" "}
          <button 
            onClick={() => navigate("/signin")} 
            className="login-button"
            disabled={isRegistering}
          >
            Login
          </button>
        </p>
      </div>
    </div>
  );
}

export default SignUp;
