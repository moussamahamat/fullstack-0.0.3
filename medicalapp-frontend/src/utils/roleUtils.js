// Role-based access control utility functions for secretary RBAC

/**
 * Check if the user has a secretary role
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user is a secretary
 */
export const isSecretary = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  return role === 'secretary';
};

/**
 * Check if the user has admin role
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user is an admin
 */
export const isAdmin = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  return role === 'admin';
};

/**
 * Check if the user has doctor role
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user is a doctor
 */
export const isDoctor = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  return role === 'doctor';
};

/**
 * Check if the user has employee role
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user is an employee
 */
export const isEmployee = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  return role === 'employee';
};

/**
 * Check if the user has patient role
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user is a patient
 */
export const isPatient = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  return role === 'patient';
};

/**
 * Check if the user has nurse role
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user is a nurse
 */
export const isNurse = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  return role === 'nurse';
};

/**
 * Check if the user can access sensitive medical data
 * Secretary role should NOT be able to access:
 * - Prescriptions
 * - Lab results  
 * - Medical records
 * - Vital signs
 * - Surgical history
 * - Family medical history
 * - Patient allergies
 * - Chronic conditions
 * - Config data
 * - Appointment status
 * 
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can access sensitive medical data
 */
export const canAccessSensitiveMedicalData = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  // Secretary cannot access sensitive medical data
  if (role === 'secretary') return false;
  
  // All other roles can access sensitive medical data
  return ['admin', 'doctor', 'employee', 'patient'].includes(role);
};

/**
 * Check if the user can manage appointments (view and edit)
 * Secretary can VIEW appointments but cannot access appointment STATUS
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can manage appointments
 */
export const canManageAppointments = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  // Secretary can manage appointments but not appointment status
  return ['admin', 'doctor', 'employee', 'secretary', 'patient'].includes(role);
};

/**
 * Check if the user can access appointment status
 * Secretary should NOT be able to access appointment status
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can access appointment status
 */
export const canAccessAppointmentStatus = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  // Secretary cannot access appointment status
  if (role === 'secretary') return false;
  
  // All other roles can access appointment status
  return ['admin', 'doctor', 'employee', 'patient'].includes(role);
};

/**
 * Check if the user can access config data
 * Secretary should NOT be able to access config data
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can access config data
 */
export const canAccessConfig = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  // Secretary cannot access config data
  if (role === 'secretary') return false;
  
  // Only admin and employee can access config
  return ['admin', 'employee'].includes(role);
};

/**
 * Get user role display name
 * @param {Object} user - User object from auth state
 * @returns {string} - Display name for the user role
 */
export const getUserRoleDisplayName = (user) => {
  if (!user) return 'Guest';
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  const roleNames = {
    'admin': 'Administrator',
    'doctor': 'Doctor',
    'employee': 'Employee', 
    'secretary': 'Secretary',
    'patient': 'Patient'
  };
  
  return roleNames[role] || 'Unknown';
};

/**
 * Check if the user should see medical record components restricted from secretary
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user should see restricted medical components
 */
export const shouldShowRestrictedMedicalComponents = (user) => {
  return canAccessSensitiveMedicalData(user);
};

/**
 * Check if the user can edit/create working hours
 * Secretaries, nurses, and doctors can edit/create their own working hours
 * Admins and employees can edit/create working hours for others
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can edit/create working hours
 */
export const canEditWorkingHours = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  return ['admin', 'employee', 'nurse', 'secretary', 'doctor'].includes(role);
};

/**
 * Check if the user can only view working hours (read-only)
 * This is now deprecated - all users with access can edit their own working hours
 * @param {Object} user - User object from auth state  
 * @returns {boolean} - Always returns false since all users can edit their own hours
 */
export const canOnlyViewWorkingHours = (user) => {
  // All users with access can now edit their own working hours
  return false;
};

/**
 * Check if the user can delete working hours
 * No role can delete working hours based on requirements
 * @param {Object} user - User object from auth state
 * @returns {boolean} - Always returns false as per requirements
 */
export const canDeleteWorkingHours = (user) => {
  // No role can delete working hours
  return false;
};

/**
 * Check if the user can manage working hours for others
 * Only admins and employees can manage working hours for other users
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can manage working hours for others
 */
export const canManageOthersWorkingHours = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  return ['admin', 'employee'].includes(role);
};

/**
 * Check if the user can edit/create day-offs
 * Secretaries, nurses, and doctors can edit/create their own day-offs
 * Admins and employees can edit/create day-offs for others
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can edit/create day-offs
 */
export const canEditDayOffs = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  return ['admin', 'employee', 'nurse', 'secretary', 'doctor'].includes(role);
};

/**
 * Check if the user can delete day-offs
 * No role can delete day-offs based on requirements
 * @param {Object} user - User object from auth state
 * @returns {boolean} - Always returns false as per requirements
 */
export const canDeleteDayOffs = (user) => {
  // No role can delete day-offs
  return false;
};

/**
 * Check if the user can edit/create break times
 * Secretaries, nurses, and doctors can edit/create their own break times
 * Admins and employees can edit/create break times for others
 * @param {Object} user - User object from auth state
 * @returns {boolean} - True if user can edit/create break times
 */
export const canEditBreakTimes = (user) => {
  if (!user) return false;
  const role = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  return ['admin', 'employee', 'nurse', 'secretary', 'doctor'].includes(role);
};

/**
 * Check if the user can delete break times
 * No role can delete break times based on requirements
 * @param {Object} user - User object from auth state
 * @returns {boolean} - Always returns false as per requirements
 */
export const canDeleteBreakTimes = (user) => {
  // No role can delete break times
  return false;
};