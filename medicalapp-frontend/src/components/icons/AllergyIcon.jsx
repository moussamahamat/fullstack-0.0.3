import React from "react";

// A professional medical-style shield with a cross to represent an allergy/medical record
// Matches Heroicons outline aesthetics (24x24, currentColor stroke)
const AllergyIcon = ({ className = "h-5 w-5", strokeWidth = 1.5, ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    {/* Shield outline */}
    <path d="M12 3l6 2v5c0 5.25-3.75 9-6 10-2.25-1-6-4.75-6-10V5l6-2z" />
    {/* Medical cross */}
    <path d="M12 9v6M9 12h6" />
  </svg>
);

export default AllergyIcon;
