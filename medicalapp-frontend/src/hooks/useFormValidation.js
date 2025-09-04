
import { useState, useCallback } from 'react';
import { VALIDATION_MESSAGES } from '../constants';

export const useFormValidation = (validationRules = {}) => {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = useCallback((name, value) => {
    const rules = validationRules[name];
    if (!rules) return null;

    for (const rule of rules) {
      const error = rule(value);
      if (error) return error;
    }
    return null;
  }, [validationRules]);

  const validateForm = useCallback((data) => {
    const newErrors = {};
    
    Object.keys(validationRules).forEach(field => {
      const error = validateField(field, data[field]);
      if (error) {
        newErrors[field] = error;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [validateField, validationRules]);

  const setFieldError = useCallback((field, error) => {
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
  }, []);

  const clearFieldError = useCallback((field) => {
    setErrors(prev => {
      const { [field]: removed, ...rest } = prev;
      return rest;
    });
  }, []);

  const setFieldTouched = useCallback((field) => {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }));
  }, []);

  const clearErrors = useCallback(() => {
    setErrors({});
    setTouched({});
  }, []);

  return {
    errors,
    touched,
    validateField,
    validateForm,
    setFieldError,
    clearFieldError,
    setFieldTouched,
    clearErrors
  };
};

// Common validation rules
export const validationRules = {
  required: (value) => {
    if (!value || (typeof value === 'string' && !value.trim())) {
      return VALIDATION_MESSAGES.REQUIRED;
    }
    return null;
  },

  email: (value) => {
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return VALIDATION_MESSAGES.EMAIL;
    }
    return null;
  },

  minLength: (min) => (value) => {
    if (value && value.length < min) {
      return `Must be at least ${min} characters`;
    }
    return null;
  },

  phone: (value) => {
    if (value && !/^\+?[\d\s\-\(\)]+$/.test(value)) {
      return VALIDATION_MESSAGES.PHONE;
    }
    return null;
  },

  positiveNumber: (value) => {
    if (value && (isNaN(value) || Number(value) <= 0)) {
      return 'Must be a positive number';
    }
    return null;
  },

  futureDate: (value) => {
    if (value && new Date(value) <= new Date()) {
      return VALIDATION_MESSAGES.DATE_FUTURE;
    }
    return null;
  },

  pastDate: (value) => {
    if (value && new Date(value) >= new Date()) {
      return VALIDATION_MESSAGES.DATE_PAST;
    }
    return null;
  }
};
