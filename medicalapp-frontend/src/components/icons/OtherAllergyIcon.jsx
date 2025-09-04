import React from "react";

const OtherAllergyIcon = ({ className = "h-5 w-5", strokeWidth = 1.5, ...props }) => (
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
    {/* Circle with question */}
    <circle cx="12" cy="12" r="8" />
    <path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-2 1.5-2 3"/>
    <circle cx="12" cy="16.5" r=".5" fill="currentColor" stroke="none"/>
  </svg>
);

export default OtherAllergyIcon;
