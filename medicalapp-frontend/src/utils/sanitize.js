// Utility to sanitize error messages and extract API errors safely

export const sanitizeErrorMessage = (msg) => {
  if (msg == null) return "An unexpected error occurred";
  try {
    return String(msg)
      .normalize('NFKC')
      .replace(/[<>"'`]/g, '')
      .slice(0, 300);
  } catch {
    return "An unexpected error occurred";
  }
};

export const extractAndSanitizeApiErrors = (error) => {
  const result = { fieldErrors: {}, general: "" };
  const data = error?.data;

  if (data && typeof data === "object") {
    if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
      result.general = sanitizeErrorMessage(data.non_field_errors[0]);
    } else if (typeof data.detail === 'string') {
      result.general = sanitizeErrorMessage(data.detail);
    } else {
      Object.keys(data).forEach((k) => {
        const raw = Array.isArray(data[k]) ? data[k][0] : data[k];
        result.fieldErrors[k] = sanitizeErrorMessage(raw);
      });
      if (!result.general && Object.keys(result.fieldErrors).length) {
        result.general = "Please check the form for errors";
      }
    }
  } else {
    result.general = sanitizeErrorMessage(error?.data?.message || error?.message || "Request failed");
  }

  return result;
};

// Generic input sanitization for form fields
// - Trims
// - Strips HTML tags
// - Normalizes whitespace
// - Limits length
export const sanitizeString = (value, options = {}) => {
  const { max = 1000, allowNewlines = false } = options;
  if (value == null) return "";
  try {
    let v = String(value).normalize('NFKC');
    // Remove any HTML tags
    v = v.replace(/<[^>]*>/g, "");
    // Remove dangerous characters often used in injections
    v = v.replace(/[\u0000\u0008\u0009\u000B\u000C\u000E-\u001F]/g, "");
    // Normalize whitespace
    if (allowNewlines) {
      // Collapse spaces and tabs; keep single newlines; remove excessive blank lines
      v = v.replace(/[\t ]+/g, " ")
           .replace(/\r\n/g, "\n")
           .replace(/\n{3,}/g, "\n\n");
    } else {
      v = v.replace(/\s+/g, " ");
    }
    v = v.trim();
    if (max && Number.isFinite(max)) v = v.slice(0, max);
    return v;
  } catch {
    return "";
  }
};

// Helper to return null for empty sanitized strings
export const sanitizeToNull = (value, options = {}) => {
  const v = sanitizeString(value, options);
  return v === "" ? null : v;
};
