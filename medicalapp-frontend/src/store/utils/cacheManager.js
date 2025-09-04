// Store-wide cache management utilities - matches exact imports from store/index.js
import { authApi } from '../slices/authApi';
import { hospitalApi } from '../slices/hospitalApi';
import { departmentApi } from '../slices/departmentApi';
import { userApi } from '../slices/userApi';
import { prescriptionApi } from '../slices/prescriptionApi';
import { labResultsApi } from '../slices/labResultsApi';
import { medicalRecordApi } from '../slices/medicalRecordApi';
import { insurancePolicyApi } from '../slices/insurancePolicyApi';
import { billingApi } from '../slices/billingApi';
import { billingItemApi } from '../slices/billingItemApi';
import { paymentApi } from '../slices/paymentApi';
import { doctorApi } from '../slices/doctorApi';
import { patientApi } from '../slices/patientApi';
import { appointmentApi } from '../slices/appointmentApi';
import { appointmentRequestApi } from '../slices/appointmentRequestApi';
import { configApi } from '../slices/configApi';
import { workingHoursApi } from '../slices/workingHoursApi';
import { dayOffApi } from '../slices/dayOffApi';
import { serviceTypesApi } from '../slices/serviceTypesApi';
import { appointmentStatusApi } from '../slices/appointmentStatusApi';
import { breakTimeApi } from '../slices/breakTimeApi';
import { vitalSignsApi } from '../slices/vitalSignsApi';
import { allergiesApi } from '../slices/allergiesApi';
import { surgeriesApi } from '../slices/surgeriesApi';
import { chronicConditionApi } from '../slices/chronicConditionApi';
import { familyHistoriesApi } from '../slices/familyHistoriesApi';

// All RTK Query API slices (matches exact store configuration)
export const allApiSlices = [
  authApi,
  hospitalApi,
  departmentApi,
  userApi,
  prescriptionApi,
  labResultsApi,
  medicalRecordApi,
  insurancePolicyApi,
  billingApi,
  billingItemApi,
  paymentApi,
  doctorApi,
  patientApi,
  appointmentApi,
  appointmentRequestApi,
  configApi,
  workingHoursApi,
  dayOffApi,
  serviceTypesApi,
  appointmentStatusApi,
  breakTimeApi,
  vitalSignsApi,
  allergiesApi,
  surgeriesApi,
  chronicConditionApi,
  familyHistoriesApi,
];

/**
 * Reset all RTK Query API caches to prevent cross-user data leakage
 * This should be called on logout to ensure User B doesn't see User A's cached data
 */
export const resetAllApiCaches = (dispatch) => {
  allApiSlices.forEach((apiSlice) => {
    try {
      // Strategy 1: Reset entire API state
      dispatch(apiSlice.util.resetApiState());
      
      // Strategy 2: Invalidate all tags to force fresh fetches
      if (apiSlice.util.invalidateTags) {
        const tagTypes = apiSlice.options?.tagTypes || [];
        if (tagTypes.length > 0) {
          tagTypes.forEach(tagType => {
            try {
              dispatch(apiSlice.util.invalidateTags([tagType]));
            } catch (tagError) {
              // Silent handling for production
            }
          });
        }
      }
    } catch (error) {
      // Silent handling for production
    }
  });
};

/**
 * Clear browser storage for medical data
 * This clears localStorage and sessionStorage keys that might contain cached data
 */
export const clearBrowserStorage = () => {
  try {
    // Medical data keys that should be cleared
    const medicalDataPatterns = [
      'appointment', 'prescription', 'lab_result', 'medical', 
      'user_data', 'patient_data', 'billing', 'vital_sign',
      'chronic_condition', 'allergy', 'surgery', 'family_history',
      'payment', 'insurance', 'working_hours', 'break_time',
      'day_off', 'department', 'hospital', 'doctor'
    ];
    
    // Clear localStorage
    const localKeysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && medicalDataPatterns.some(pattern => key.includes(pattern))) {
        localKeysToRemove.push(key);
      }
    }
    localKeysToRemove.forEach(key => localStorage.removeItem(key));
    
    // Clear sessionStorage
    const sessionKeysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && medicalDataPatterns.some(pattern => key.includes(pattern))) {
        sessionKeysToRemove.push(key);
      }
    }
    sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));
    
  } catch (error) {
    // Silent handling for production
  }
};

/**
 * Complete logout cache cleanup
 * This function should be called on logout to ensure complete data isolation
 */
export const performLogoutCacheCleanup = (dispatch) => {
  // 1. Reset all RTK Query API caches FIRST
  resetAllApiCaches(dispatch);
  
  // 2. Clear browser storage
  clearBrowserStorage();
  
  // 3. Clear auth tokens and session hints
  try {
    // Session storage auth keys
    ['session_hint', 'user_profile', 'access_token', 'refresh_token', 'user'].forEach(key => {
      if (sessionStorage.getItem(key)) {
        sessionStorage.removeItem(key);
      }
    });
    
    // Local storage auth keys
    ['session_hint', 'user_profile', 'auth', 'access_token', 'refresh_token', 'user'].forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
      }
    });
    
  } catch (error) {
    // Silent handling for production
  }
};