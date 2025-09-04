// API Endpoints
export const API_ENDPOINTS = {
  AUTH: '/auth',
  USERS: '/users',
  DOCTORS: '/doctors',
  PATIENTS: '/patients',
  APPOINTMENTS: '/appointments',
  PRESCRIPTIONS: '/prescriptions',
  LAB_RESULTS: '/lab-results',
  MEDICAL_RECORDS: '/medical-records',
  HOSPITALS: '/hospitals',
  DEPARTMENTS: '/departments',
  SERVICE_TYPES: '/service-types',
  WORKING_HOURS: '/working-hours',
  DAY_OFFS: '/day-offs',
  BREAK_TIMES: '/break-times',
  CONFIGS: '/configs',
  BILLING: '/billing',
  PAYMENTS: '/payments',
  INSURANCE: '/insurance',
  VITAL_SIGNS: '/vital-signs',
  ALLERGIES: '/allergies',
  CHRONIC_CONDITIONS: '/chronic-conditions',
  FAMILY_HISTORIES: '/family-histories',
  SURGICAL_HISTORIES: '/surgical-histories',
  APPOINTMENT_STATUS: '/appointment-status'
};

// Use the correct backend URL for Replit environment
export const API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:8000' 
  : 'https://f0c86c2f-a0d0-4213-a673-fbc304e53193-00-zinyxgmuxii3.janeway.replit.dev:8000';

// Table Configuration
export const TABLE_CONFIG = {
  ITEMS_PER_PAGE_OPTIONS: [5, 10, 20, 50, 100],
  DEFAULT_ITEMS_PER_PAGE: 10,
  MAX_SEARCH_RESULTS: 50
};

// Date Formats
export const DATE_FORMATS = {
  DISPLAY: 'MMM dd, yyyy',
  INPUT: 'yyyy-MM-dd',
  TIME: 'HH:mm',
  DATETIME: 'MMM dd, yyyy HH:mm'
};

// User Roles
export const USER_ROLES = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  PATIENT: 'patient',
  NURSE: 'nurse',
  RECEPTIONIST: 'receptionist'
};

// Routes
export const ROUTES = {
  PUBLIC: {
    HOME: '/',
    SIGNIN: '/signin',
    SIGNUP: '/signup',
    LANDING: '/landing',
    BOOKING: '/booking',
    UNAUTHORIZED: '/unauthorized'
  },
  DASHBOARD: {
    BASE: '/dashboard',
    HOME: '/dashboard/',

    // Service Types
    SERVICE_TYPES: '/dashboard/service',
    SERVICE_TYPE_CREATE: '/dashboard/service/create',
    SERVICE_TYPE_UPDATE: (id) => `/dashboard/service/update/${id}`,
    SERVICE_TYPE_VIEW: (id) => `/dashboard/service/view/${id}`,

    // Appointments
    APPOINTMENTS: '/dashboard/appointment',
    APPOINTMENT_CREATE: '/dashboard/appointment/create',
    APPOINTMENT_UPDATE: (id) => `/dashboard/appointment/update/${id}`,
    APPOINTMENT_VIEW: (id) => `/dashboard/appointment/view/${id}`,
    APPOINTMENT_BOOKING: '/dashboard/appointmentboking',

    // Hospitals
    HOSPITALS: '/dashboard/hospital',
    HOSPITAL_CREATE: '/dashboard/hospital/create',
    HOSPITAL_UPDATE: (id) => `/dashboard/hospital/update/${id}`,
    HOSPITAL_VIEW: (id) => `/dashboard/hospital/view/${id}`,

    // Departments
    DEPARTMENTS: '/dashboard/department',
    DEPARTMENT_CREATE: '/dashboard/department/create',
    DEPARTMENT_UPDATE: (id) => `/dashboard/department/update/${id}`,
    DEPARTMENT_VIEW: (id) => `/dashboard/department/view/${id}`,

    // Users
    USERS: '/dashboard/user',
    USER_CREATE: '/dashboard/user/create',
    USER_UPDATE: (id) => `/dashboard/user/update/${id}`,
    USER_VIEW: (id) => `/dashboard/user/view/${id}`,

    // Doctors
    DOCTORS: '/dashboard/doctor',
    DOCTOR_CREATE: '/dashboard/doctor/create',
    DOCTOR_UPDATE: (id) => `/dashboard/doctor/update/${id}`,
    DOCTOR_VIEW: (id) => `/dashboard/doctor/view/${id}`,
    DOCTOR_PROFILE: (id) => `/dashboard/doctor/${id}`,

    // Patients
    PATIENTS: '/dashboard/patient',
    PATIENT_CREATE: '/dashboard/patient/create',
    PATIENT_UPDATE: (id) => `/dashboard/patient/update/${id}`,
    PATIENT_VIEW: (id) => `/dashboard/patient/view/${id}`,
    PATIENT_APPOINTMENTS: (id) => `/dashboard/patient/${id}/appointments`,

    // Prescriptions
    PRESCRIPTIONS: '/dashboard/prescription',
    PRESCRIPTION_CREATE: '/dashboard/prescription/create',
    PRESCRIPTION_UPDATE: (id) => `/dashboard/prescription/update/${id}`,
    PRESCRIPTION_VIEW: (id) => `/dashboard/prescription/view/${id}`,

    // Lab Results
    LAB_RESULTS: '/dashboard/lab-result',
    LAB_RESULT_CREATE: '/dashboard/lab-result/create',
    LAB_RESULT_UPDATE: (id) => `/dashboard/lab-result/update/${id}`,
    LAB_RESULT_VIEW: (id) => `/dashboard/lab-result/view/${id}`,

    // Medical Records
    MEDICAL_RECORDS: '/dashboard/medical-record',
    MEDICAL_RECORD_CREATE: '/dashboard/medical/create',
    MEDICAL_RECORD_UPDATE: (id) => `/dashboard/medical/update/${id}`,
    MEDICAL_RECORD_VIEW: (id) => `/dashboard/medical/view/${id}`,

    // Others
    CONFIGS: '/dashboard/config',
    WORKING_HOURS: '/dashboard/working-hours',
    DAY_OFFS: '/dashboard/day-off',
    BREAK_TIMES: '/dashboard/break-time',
    APPOINTMENT_STATUS: '/dashboard/appointment-status',
    CHRONIC_CONDITIONS: '/dashboard/chronic-condition',
    FAMILY_HISTORIES: '/dashboard/family-histories',
    SURGICAL_HISTORIES: '/dashboard/surgerical-histories',
    VITAL_SIGNS: '/dashboard/vital-signs',
    ALLERGIES: '/dashboard/allergy',
    HISTORICAL: '/dashboard/historical'
  }
};

// Status Colors
export const STATUS_COLORS = {
  SUCCESS: 'bg-green-100 text-green-800 border-green-200',
  ERROR: 'bg-red-100 text-red-800 border-red-200',
  WARNING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  INFO: 'bg-blue-100 text-blue-800 border-blue-200',
  ACTIVE: 'bg-green-100 text-green-800 border-green-200',
  INACTIVE: 'bg-gray-100 text-gray-800 border-gray-200',
  CHRONIC: 'bg-purple-100 text-purple-800 border-purple-200',
  ACUTE: 'bg-orange-100 text-orange-800 border-orange-200'
};

// Form Validation Messages
export const VALIDATION_MESSAGES = {
  REQUIRED: 'This field is required',
  EMAIL: 'Please enter a valid email address',
  PASSWORD_MIN: 'Password must be at least 8 characters',
  PHONE: 'Please enter a valid phone number',
  DATE_FUTURE: 'Date cannot be in the future',
  DATE_PAST: 'Date cannot be in the past',
  TIME_INVALID: 'Please enter a valid time',
  DURATION_POSITIVE: 'Duration must be positive'
};