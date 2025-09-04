
/**
 * Date and Time Formatting Utilities
 */
export const formatDate = (dateString, options = {}) => {
  if (!dateString) return "N/A";
  
  try {
    const date = new Date(dateString);
    const defaultOptions = {
      year: "numeric",
      month: "short",
      day: "numeric",
    };
    
    return new Intl.DateTimeFormat("en-US", { ...defaultOptions, ...options }).format(date);
  } catch {
    return "Invalid Date";
  }
};

export const formatTime = (timeString) => {
  if (!timeString) return "N/A";
  
  try {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    
    return date.toLocaleTimeString("en-US", {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return "Invalid Time";
  }
};

export const formatDateTime = (dateTimeString) => {
  if (!dateTimeString) return "N/A";
  
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(new Date(dateTimeString));
  } catch {
    return "Invalid DateTime";
  }
};

/**
 * Name Formatting Utilities
 */
export const formatName = (firstName, lastName) => {
  const fullName = [firstName, lastName]
    .filter((name) => name && typeof name === "string")
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(" ");
  return fullName || "N/A";
};

export const getInitials = (firstName, lastName) => {
  const first = firstName?.charAt(0)?.toUpperCase() || '';
  const last = lastName?.charAt(0)?.toUpperCase() || '';
  return first + last || 'N/A';
};

/**
 * Medical Data Formatting Utilities
 */
export const formatPrescriptionsCount = (prescriptions) => {
  if (!Array.isArray(prescriptions) || prescriptions.length === 0) return 0;
  return prescriptions.reduce((total, prescription) => {
    return total + (prescription.medications ? prescription.medications.length : 0);
  }, 0);
};

export const formatAllergiesCount = (allergies) => {
  if (!Array.isArray(allergies) || allergies.length === 0) return 0;
  return allergies.reduce((total, group) => {
    return total + (group.allergy_items ? group.allergy_items.length : 0);
  }, 0);
};

export const formatDuration = (durationDays) => {
  if (!durationDays) return "N/A";
  return `${durationDays} day${durationDays > 1 ? 's' : ''}`;
};

export const formatCurrency = (amount, currency = 'USD') => {
  if (amount === null || amount === undefined) return "N/A";
  
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
  }).format(amount);
};

/**
 * Status Formatting Utilities
 */
export const formatStatus = (status) => {
  if (!status) return "N/A";
  return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

export const getDurationStatus = (durationDays) => {
  if (!durationDays) return 'unknown';
  if (durationDays <= 7) return 'short';
  if (durationDays <= 30) return 'medium';
  return 'long';
};

/**
 * Text Formatting Utilities
 */
export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const capitalizeFirst = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

/**
 * Phone Number Formatting
 */
export const formatPhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return "N/A";
  
  // Remove all non-digits
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // Format as (XXX) XXX-XXXX
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  
  return phoneNumber; // Return original if not 10 digits
};
