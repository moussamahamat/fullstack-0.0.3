import React from "react";

const EnvironmentalAllergyIcon = ({ className = "h-5 w-5", strokeWidth = 1.5, ...props }) => (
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
    {/* Leaf */}
    <path d="M4 14c4-6 10-8 16-8-1 6-3 12-9 14-3 .8-5-1-7-3 0 0 4-1 6-5"/>
  </svg>
);

export default EnvironmentalAllergyIcon;
