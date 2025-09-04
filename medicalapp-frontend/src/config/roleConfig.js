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
  AcademicCapIcon,
  ClipboardDocumentCheckIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  HeartIcon,
  ShieldCheckIcon,
  BeakerIcon,
  InformationCircleIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";

// Role configuration system for dynamic user creation
export const ROLE_CONFIG = {
  admin: {
    label: "Administrator",
    color: "gray",
    icon: ShieldCheckIcon,
    description: "System administrator with full access",
    sections: ["personal", "demographic", "security"],
    fields: {
      // Only common fields, no role-specific fields for admin
    },
    validation: {},
    theme: {
      primary: "gray-600",
      secondary: "gray-100",
      border: "gray-500",
      bg: "gray-50",
    },
  },
  doctor: {
    label: "Doctor",
    color: "blue",
    icon: UserIcon,
    description: "Medical doctor with patient care responsibilities",
    sections: ["personal", "professional", "demographic", "security"],
    fields: {
      specialization: {
        type: "text",
        label: "Specialization",
        placeholder: "e.g. Cardiology, Pediatrics",
        icon: AcademicCapIcon,
        required: true,
        maxLength: 100,
        section: "professional",
      },
      license_number: {
        type: "text",
        label: "Medical License Number",
        placeholder: "Enter license number",
        icon: ClipboardDocumentCheckIcon,
        required: true,
        maxLength: 50,
        section: "professional",
      },
      department: {
        type: "select",
        label: "Department",
        placeholder: "Select department",
        icon: BuildingOfficeIcon,
        required: true,
        section: "professional",
        apiEndpoint: "/api/departments/",
        valueField: "id",
        labelField: "name",
      },
      years_of_experience: {
        type: "number",
        label: "Years of Experience",
        placeholder: "e.g. 10",
        icon: AcademicCapIcon,
        required: false,
        min: 0,
        max: 80,
        section: "professional",
      },
      consultation_fee: {
        type: "number",
        label: "Consultation Fee",
        placeholder: "e.g. 150.00",
        icon: CurrencyDollarIcon,
        required: false,
        min: 0,
        max: 9999.99,
        step: 0.01,
        section: "professional",
      },
      qualifications: {
        type: "textarea",
        label: "Educational Qualifications",
        placeholder: "e.g. MD from Harvard Medical School, Residency in...",
        icon: AcademicCapIcon,
        required: false,
        maxLength: 2000,
        rows: 4,
        section: "professional",
      },
    },
    validation: {
      specialization: (value) => {
        if (!value?.trim()) return "Specialization is required";
        if (value.length > 100) return "Specialization must be 100 characters or less";
        if (!/^[a-zA-Z\s,.-]+$/.test(value)) return "Specialization can only contain letters, spaces, commas, periods, and hyphens";
        return null;
      },
      license_number: (value) => {
        if (!value?.trim()) return "License number is required";
        if (value.length > 50) return "License number must be 50 characters or less";
        return null;
      },
      department: (value) => {
        if (!value) return "Department is required";
        return null;
      },
      years_of_experience: (value) => {
        if (value !== '' && value !== null && value !== undefined) {
          const num = parseInt(value);
          if (isNaN(num) || num < 0 || num > 80) return "Years of experience must be between 0 and 80";
        }
        return null;
      },
      consultation_fee: (value) => {
        if (value !== '' && value !== null && value !== undefined) {
          const num = parseFloat(value);
          if (isNaN(num) || num < 0 || num > 9999.99) return "Consultation fee must be between 0 and 9999.99";
        }
        return null;
      },
      qualifications: (value) => {
        if (value && value.length > 2000) return "Qualifications must be 2000 characters or less";
        return null;
      },
    },
    theme: {
      primary: "blue-600",
      secondary: "blue-100",
      border: "blue-500",
      bg: "blue-50",
    },
  },
  patient: {
    label: "Patient",
    color: "green",
    icon: HeartIcon,
    description: "Patient receiving medical care",
    sections: ["personal", "demographic", "medical", "security"],
    fields: {
      social_security_number: {
        type: "text",
        label: "Social Security Number",
        placeholder: "XXX-XX-XXXX",
        icon: IdentificationIcon,
        required: false,
        maxLength: 50,
        section: "demographic",
      },
      emergency_contact: {
        type: "tel",
        label: "Emergency Contact",
        placeholder: "+1 (555) 123-4567",
        icon: PhoneIcon,
        required: false,
        maxLength: 20,
        section: "medical",
      },
      blood_type: {
        type: "select",
        label: "Blood Type",
        placeholder: "Select blood type",
        icon: BeakerIcon,
        required: false,
        section: "medical",
        options: [
          { value: "A+", label: "A+" },
          { value: "A-", label: "A-" },
          { value: "B+", label: "B+" },
          { value: "B-", label: "B-" },
          { value: "AB+", label: "AB+" },
          { value: "AB-", label: "AB-" },
          { value: "O+", label: "O+" },
          { value: "O-", label: "O-" },
        ],
      },
      allergies: {
        type: "textarea",
        label: "Known Allergies",
        placeholder: "List any known allergies...",
        icon: InformationCircleIcon,
        required: false,
        maxLength: 1000,
        rows: 3,
        section: "medical",
      },
      medical_history: {
        type: "textarea",
        label: "Medical History",
        placeholder: "Describe medical history...",
        icon: DocumentTextIcon,
        required: false,
        maxLength: 2000,
        rows: 4,
        section: "medical",
      },
      primary_care_physician: {
        type: "searchable_doctor",
        label: "Primary Care Physician",
        placeholder: "Search for primary care physician...",
        icon: UserIcon,
        required: false,
        section: "medical",
        apiEndpoint: "/api/doctors/",
        valueField: "id",
        labelField: (doctor) => `Dr. ${doctor.first_name} ${doctor.last_name}`,
      },
    },
    validation: {
      social_security_number: (value) => {
        if (value && value.length > 50) return "SSN must be 50 characters or less";
        return null;
      },
      emergency_contact: (value) => {
        if (value && !/^[\d\s\-\(\)\+\.]+$/.test(value)) return "Please enter a valid phone number";
        return null;
      },
      allergies: (value) => {
        if (value && value.length > 1000) return "Allergies must be 1000 characters or less";
        return null;
      },
      medical_history: (value) => {
        if (value && value.length > 2000) return "Medical history must be 2000 characters or less";
        return null;
      },
    },
    theme: {
      primary: "green-600",
      secondary: "green-100",
      border: "green-500",
      bg: "green-50",
    },
  },
  employee: {
    label: "Employee",
    color: "purple",
    icon: UserGroupIcon,
    description: "Hospital employee (non-medical staff)",
    sections: ["personal", "professional", "demographic", "security"],
    fields: {
      employee_id: {
        type: "text",
        label: "Employee ID",
        placeholder: "e.g. EMP001",
        icon: IdentificationIcon,
        required: true,
        maxLength: 50,
        section: "professional",
      },
      job_title: {
        type: "text",
        label: "Job Title",
        placeholder: "e.g. HR Manager",
        icon: BuildingOfficeIcon,
        required: true,
        maxLength: 50,
        section: "professional",
      },
      department: {
        type: "select",
        label: "Department",
        placeholder: "Select department",
        icon: BuildingOfficeIcon,
        required: true,
        section: "professional",
        apiEndpoint: "/api/departments/",
        valueField: "id",
        labelField: "name",
      },
      salary: {
        type: "number",
        label: "Salary",
        placeholder: "e.g. 50000.00",
        icon: CurrencyDollarIcon,
        required: false,
        min: 0,
        max: 999999.99,
        step: 0.01,
        section: "professional",
      },
    },
    validation: {
      employee_id: (value) => {
        if (!value?.trim()) return "Employee ID is required";
        if (value.length > 50) return "Employee ID must be 50 characters or less";
        return null;
      },
      job_title: (value) => {
        if (!value?.trim()) return "Job title is required";
        if (value.length > 50) return "Job title must be 50 characters or less";
        return null;
      },
      department: (value) => {
        if (!value) return "Department is required";
        return null;
      },
      salary: (value) => {
        if (value !== '' && value !== null && value !== undefined) {
          const num = parseFloat(value);
          if (isNaN(num) || num < 0 || num > 999999.99) return "Salary must be between 0 and 999,999.99";
        }
        return null;
      },
    },
    theme: {
      primary: "purple-600",
      secondary: "purple-100",
      border: "purple-500",
      bg: "purple-50",
    },
  },
  nurse: {
    label: "Nurse",
    color: "pink",
    icon: HeartIcon,
    description: "Registered nurse providing patient care and medical support",
    sections: ["personal", "professional", "demographic", "security"],
    fields: {
      nursing_license_number: {
        type: "text",
        label: "Nursing License Number",
        placeholder: "e.g. RN123456",
        icon: ClipboardDocumentCheckIcon,
        required: true,
        maxLength: 50,
        section: "professional",
      },
      certification_level: {
        type: "select",
        label: "Certification Level",
        placeholder: "Select certification level",
        icon: AcademicCapIcon,
        required: true,
        section: "professional",
        options: [
          { value: "RN", label: "Registered Nurse (RN)" },
          { value: "LPN", label: "Licensed Practical Nurse (LPN)" },
          { value: "CNA", label: "Certified Nursing Assistant (CNA)" },
          { value: "NP", label: "Nurse Practitioner (NP)" },
          { value: "CNS", label: "Clinical Nurse Specialist (CNS)" },
        ],
      },
      specialization: {
        type: "text",
        label: "Specialization",
        placeholder: "e.g. ICU, ER, Pediatrics, Surgery",
        icon: BeakerIcon,
        required: false,
        maxLength: 100,
        section: "professional",
      },
      department: {
        type: "select",
        label: "Department",
        placeholder: "Select department",
        icon: BuildingOfficeIcon,
        required: false,
        section: "professional",
        apiEndpoint: "/api/departments/",
        valueField: "id",
        labelField: "name",
      },
      shift_preference: {
        type: "select",
        label: "Shift Preference",
        placeholder: "Select preferred shift",
        icon: ClockIcon,
        required: true,
        section: "professional",
        options: [
          { value: "day", label: "Day Shift" },
          { value: "night", label: "Night Shift" },
          { value: "weekend", label: "Weekend Shift" },
          { value: "rotating", label: "Rotating Shift" },
        ],
      },
      years_of_experience: {
        type: "number",
        label: "Years of Experience",
        placeholder: "e.g. 5",
        icon: InformationCircleIcon,
        required: false,
        min: 0,
        max: 50,
        section: "professional",
      },
      certification_expiry_date: {
        type: "date",
        label: "Certification Expiry Date",
        placeholder: "Select expiry date",
        icon: CalendarIcon,
        required: false,
        section: "professional",
      },
      qualifications: {
        type: "textarea",
        label: "Additional Qualifications",
        placeholder: "List additional certifications, training, or qualifications...",
        icon: DocumentTextIcon,
        required: false,
        maxLength: 1000,
        rows: 3,
        section: "professional",
      },
    },
    validation: {
      nursing_license_number: (value) => {
        if (!value?.trim()) return "Nursing license number is required";
        if (value.length > 50) return "License number must be 50 characters or less";
        return null;
      },
      certification_level: (value) => {
        if (!value) return "Certification level is required";
        return null;
      },
      shift_preference: (value) => {
        if (!value) return "Shift preference is required";
        return null;
      },
      years_of_experience: (value) => {
        if (value !== '' && value !== null && value !== undefined) {
          const num = parseInt(value);
          if (isNaN(num) || num < 0 || num > 50) return "Experience must be between 0 and 50 years";
        }
        return null;
      },
      specialization: (value) => {
        if (value && value.length > 100) return "Specialization must be 100 characters or less";
        return null;
      },
      qualifications: (value) => {
        if (value && value.length > 1000) return "Qualifications must be 1000 characters or less";
        return null;
      },
    },
    theme: {
      primary: "pink-600",
      secondary: "pink-100",
      border: "pink-500",
      bg: "pink-50",
    },
  },
  secretary: {
    label: "Secretary",
    color: "emerald",
    icon: UserGroupIcon,
    description: "Administrative secretary with limited medical access",
    sections: ["personal", "demographic", "security"],
    fields: {
      // No role-specific fields for secretary
    },
    validation: {},
    theme: {
      primary: "emerald-600",
      secondary: "emerald-100",
      border: "emerald-500",
      bg: "emerald-50",
    },
  },
};

// Common field definitions used across all roles
export const COMMON_FIELDS = {
  first_name: {
    type: "text",
    label: "First Name",
    placeholder: "Enter first name",
    icon: UserIcon,
    required: true,
    maxLength: 100,
    section: "personal",
  },
  last_name: {
    type: "text",
    label: "Last Name",
    placeholder: "Enter last name",
    icon: UserIcon,
    required: true,
    maxLength: 100,
    section: "personal",
  },
  email: {
    type: "email",
    label: "Email Address",
    placeholder: "user@hospital.com",
    icon: EnvelopeIcon,
    required: true,
    maxLength: 254,
    section: "personal",
  },
  phone_number: {
    type: "tel",
    label: "Phone Number",
    placeholder: "+1 (555) 123-4567",
    icon: PhoneIcon,
    required: true,
    section: "personal",
  },
  address: {
    type: "text",
    label: "Address",
    placeholder: "123 Main Street, City, State 12345",
    icon: MapPinIcon,
    required: true,
    maxLength: 500,
    section: "personal",
  },
  date_of_birth: {
    type: "date",
    label: "Date of Birth",
    placeholder: "",
    icon: CalendarIcon,
    required: true,
    section: "demographic",
  },
  gender: {
    type: "radio",
    label: "Gender",
    icon: IdentificationIcon,
    required: true,
    section: "demographic",
    options: [
      { value: "Male", label: "Male" },
      { value: "Female", label: "Female" },
      { value: "Other", label: "Other" },
    ],
  },
  password: {
    type: "password",
    label: "Password",
    placeholder: "Enter strong password (12+ chars)",
    icon: LockClosedIcon,
    required: true,
    minLength: 12,
    maxLength: 128,
    section: "security",
  },
  confirm_password: {
    type: "password",
    label: "Confirm Password",
    placeholder: "Confirm your password",
    icon: LockClosedIcon,
    required: true,
    section: "security",
  },
};

// Common validation rules for all roles
export const COMMON_VALIDATION = {
  first_name: (value) => {
    if (!value?.trim()) return "First name is required";
    if (value.length > 100) return "First name must be 100 characters or less";
    if (!/^[a-zA-Z\s'-]+$/.test(value)) return "First name can only contain letters, spaces, hyphens, and apostrophes";
    return null;
  },
  last_name: (value) => {
    if (!value?.trim()) return "Last name is required";
    if (value.length > 100) return "Last name must be 100 characters or less";
    if (!/^[a-zA-Z\s'-]+$/.test(value)) return "Last name can only contain letters, spaces, hyphens, and apostrophes";
    return null;
  },
  email: (value) => {
    if (!value?.trim()) return "Email is required";
    if (value.length > 254) return "Email must be 254 characters or less";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Please enter a valid email address";
    return null;
  },
  phone_number: (value) => {
    if (!value?.trim()) return "Phone number is required";
    if (!/^[\d\s\-\(\)\+\.]+$/.test(value)) return "Please enter a valid phone number";
    return null;
  },
  address: (value) => {
    if (!value?.trim()) return "Address is required";
    if (value.length > 500) return "Address must be 500 characters or less";
    return null;
  },
  date_of_birth: (value) => {
    if (!value) return "Date of birth is required";
    const birthDate = new Date(value);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    if (age < 0 || age > 120) return "Please enter a valid date of birth";
    return null;
  },
  gender: (value) => {
    if (!value) return "Gender is required";
    return null;
  },
  password: (value) => {
    if (!value?.trim()) return "Password is required";
    if (value.length < 12 || value.length > 128) return "Password must be between 12-128 characters";
    if (!/[A-Z]/.test(value)) return "Password must include at least one uppercase letter";
    if (!/[a-z]/.test(value)) return "Password must include at least one lowercase letter";
    if (!/[0-9]/.test(value)) return "Password must include at least one number";
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(value)) return "Password must include at least one special character";
    return null;
  },
  confirm_password: (value, formData) => {
    if (!value?.trim()) return "Please confirm your password";
    if (value !== formData.password) return "Passwords do not match";
    return null;
  },
};

// Section configuration for UI organization
export const SECTION_CONFIG = {
  personal: {
    title: "Personal Information",
    icon: UserIcon,
    description: "Basic contact and identification details",
  },
  professional: {
    title: "Professional Information", 
    icon: BuildingOfficeIcon,
    description: "Role-specific professional details",
  },
  medical: {
    title: "Medical Information",
    icon: HeartIcon,
    description: "Medical history and health details",
  },
  demographic: {
    title: "Demographic Information",
    icon: IdentificationIcon,
    description: "Personal demographic details",
  },
  security: {
    title: "Security Information",
    icon: LockClosedIcon,
    description: "Password and security settings",
  },
};

// Utility functions
export const getRoleConfig = (role) => {
  return ROLE_CONFIG[role] || ROLE_CONFIG.admin;
};

export const getRoleOptions = () => {
  return Object.entries(ROLE_CONFIG).map(([value, config]) => ({
    value,
    label: config.label,
    icon: config.icon,
    color: config.color,
  }));
};

export const getFieldsForRole = (role) => {
  const config = getRoleConfig(role);
  return { ...COMMON_FIELDS, ...config.fields };
};

export const getValidationForRole = (role) => {
  const config = getRoleConfig(role);
  return { ...COMMON_VALIDATION, ...config.validation };
};

export const getSectionsForRole = (role) => {
  const config = getRoleConfig(role);
  return config.sections || ["personal", "demographic", "security"];
};