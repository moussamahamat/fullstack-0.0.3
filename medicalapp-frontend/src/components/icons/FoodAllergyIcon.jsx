import React from "react";

const FoodAllergyIcon = ({ className = "h-5 w-5", strokeWidth = 1.5, ...props }) => (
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
    {/* Apple-like shape */}
    <path d="M12 7c1.5-2 3.5-2 4-3-1 0-2 .5-3 1.5M8.5 10.5c-2 2-1.5 6 .5 7.5 1 .8 2 .9 3 .9s2-.1 3-.9c2-1.5 2.5-5.5.5-7.5-1-1-2.2-1.5-3.5-1.5s-2.5.5-3.5 1.5z"/>
    <path d="M9.5 10.5c.3.4.7.7 1.2.9M14.5 10.5c-.3.4-.7.7-1.2.9"/>
  </svg>
);

export default FoodAllergyIcon;
