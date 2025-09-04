
// Standardized form styling utilities for consistent design across the application

export const getFormSectionClasses = () => {
  return 'form-section-professional';
};

export const getInputClasses = (fieldName, errors = {}, touched = {}) => {
  const hasError = errors[fieldName] && touched[fieldName];
  const hasSuccess = touched[fieldName] && !errors[fieldName];
  
  if (hasError) {
    return 'form-input-professional form-input-error';
  } else if (hasSuccess) {
    return 'form-input-professional form-input-success';
  }
  return 'form-input-professional';
};

export const getInputWithIconClasses = (fieldName, errors = {}, touched = {}) => {
  const baseClasses = getInputClasses(fieldName, errors, touched);
  return `${baseClasses} form-input-with-icon`;
};

export const getTextareaClasses = (fieldName, errors = {}, touched = {}) => {
  const hasError = errors[fieldName] && touched[fieldName];
  const hasSuccess = touched[fieldName] && !errors[fieldName];
  
  if (hasError) {
    return 'form-textarea-professional form-input-error';
  } else if (hasSuccess) {
    return 'form-textarea-professional form-input-success';
  }
  return 'form-textarea-professional';
};

export const getSelectClasses = (fieldName, errors = {}, touched = {}) => {
  const hasError = errors[fieldName] && touched[fieldName];
  const hasSuccess = touched[fieldName] && !errors[fieldName];
  
  if (hasError) {
    return 'form-select-professional form-input-error';
  } else if (hasSuccess) {
    return 'form-select-professional form-input-success';
  }
  return 'form-select-professional';
};

export const getFileInputClasses = () => {
  return 'form-file-professional';
};

export const getLabelClasses = () => {
  return 'form-label-professional';
};

export const getErrorClasses = () => {
  return 'form-error-professional';
};

export const getSuccessClasses = () => {
  return 'form-success-professional';
};

export const getHelpTextClasses = () => {
  return 'form-help-text';
};

export const getPrimaryButtonClasses = () => {
  return 'btn-primary-professional';
};

export const getSecondaryButtonClasses = () => {
  return 'btn-secondary-professional';
};

export const getDropdownClasses = () => {
  return 'dropdown-professional';
};

export const getDropdownItemClasses = () => {
  return 'dropdown-item-professional';
};

export const getFormContainerClasses = () => {
  return 'form-container-professional';
};

export const getModalHeaderClasses = () => {
  return 'modal-header-professional';
};

export const getModalContentClasses = () => {
  return 'modal-content-professional';
};

export const getModalFooterClasses = () => {
  return 'modal-footer-professional';
};

// Helper function to create standardized input field props
export const getStandardInputProps = (fieldName, formData, errors, touched) => {
  return {
    className: getInputClasses(fieldName, errors, touched),
    'aria-invalid': errors[fieldName] && touched[fieldName] ? 'true' : 'false',
    'aria-describedby': errors[fieldName] && touched[fieldName] ? `${fieldName}-error` : undefined,
  };
};

// Helper function for input with icon props
export const getInputWithIconProps = (fieldName, formData, errors, touched) => {
  return {
    className: getInputWithIconClasses(fieldName, errors, touched),
    'aria-invalid': errors[fieldName] && touched[fieldName] ? 'true' : 'false',
    'aria-describedby': errors[fieldName] && touched[fieldName] ? `${fieldName}-error` : undefined,
  };
};

// Form validation helper - returns error message if field has error
export const getFieldErrorMessage = (fieldName, errors, touched) => {
  if (errors[fieldName] && touched[fieldName]) {
    return errors[fieldName];
  }
  return null;
};

// Helper to check if field has error
export const hasFieldError = (fieldName, errors, touched) => {
  return errors[fieldName] && touched[fieldName];
};

// Main form styles function that was being imported
export const getFormStyles = () => {
  return {
    container: getFormContainerClasses(),
    section: getFormSectionClasses(),
    input: getInputClasses,
    inputWithIcon: getInputWithIconClasses,
    textarea: getTextareaClasses,
    select: getSelectClasses,
    label: getLabelClasses(),
    error: getErrorClasses(),
    success: getSuccessClasses(),
    helpText: getHelpTextClasses(),
    primaryButton: getPrimaryButtonClasses(),
    secondaryButton: getSecondaryButtonClasses(),
    fieldWrapper: getFieldWrapperClasses(),
    grid2: getFormGrid2Classes(),
    grid3: getFormGrid3Classes()
  };
};

// Standard form grid classes
export const getFormGrid2Classes = () => 'form-grid-2';
export const getFormGrid3Classes = () => 'form-grid-3';

// Responsive form classes
export const getResponsiveFormClasses = () => {
  return 'space-y-6 w-full max-w-none';
};

// Standard form field wrapper
export const getFieldWrapperClasses = () => {
  return 'space-y-2 w-full';
};

// Icon positioning classes
export const getIconLeftClasses = () => 'input-icon-left';
export const getIconRightClasses = () => 'input-icon-right';

// Card styling
export const getCardClasses = () => 'card-professional';

// Loading spinner
export const getSpinnerClasses = () => 'spinner-professional';
