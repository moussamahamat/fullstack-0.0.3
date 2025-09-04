import React from "react";

const DrugAllergyIcon = ({ className = "h-5 w-5", strokeWidth = 1.5, ...props }) => (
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
    {/* Capsule */}
    <rect x="4" y="9" width="16" height="6" rx="3"/>
    <path d="M12 9v6"/>
  </svg>
);

export default DrugAllergyIcon;
