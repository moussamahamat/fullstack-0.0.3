import React from 'react';
import { ExclamationCircleIcon, ArrowPathIcon } from '@heroicons/react/24/solid';

// Improved loading spinner with better UX
export const LoadingSpinner = ({ size = "md", text = "Loading..." }) => {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-8 w-8", 
    lg: "h-12 w-12"
  };

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className={`animate-spin rounded-full border-2 border-gray-200 border-t-emerald-600 ${sizeClasses[size]} mb-3`}></div>
      <p className="text-gray-600 text-sm font-medium">{text}</p>
    </div>
  );
};

// Inline loading for buttons
export const ButtonLoading = ({ text = "Loading..." }) => (
  <div className="flex items-center gap-2">
    <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-200 border-t-white"></div>
    <span>{text}</span>
  </div>
);

// Empty state component
export const EmptyState = ({ 
  icon: Icon, 
  title, 
  description, 
  action, 
  actionText = "Add New" 
}) => (
  <div className="text-center py-12">
    {Icon && <Icon className="mx-auto h-12 w-12 text-gray-400 mb-4" />}
    <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-500 mb-6">{description}</p>
    {action && (
      <button
        onClick={action}
        className="inline-flex items-center px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors duration-200"
      >
        {actionText}
      </button>
    )}
  </div>
);

// Error state with retry
export const ErrorState = ({ 
  message = "Something went wrong", 
  onRetry, 
  showRetry = true 
}) => (
  <div className="text-center py-12">
    <ExclamationCircleIcon className="mx-auto h-12 w-12 text-red-500 mb-4" />
    <h3 className="text-lg font-medium text-gray-900 mb-2">Error</h3>
    <p className="text-gray-500 mb-6">{message}</p>
    {showRetry && onRetry && (
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors duration-200"
      >
        <ArrowPathIcon className="h-4 w-4" />
        Try Again
      </button>
    )}
  </div>
);

// Page loading overlay (non-blocking)
export const PageLoadingOverlay = ({ isVisible, text = "Loading..." }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 transition-opacity duration-200">
      <div className="bg-white rounded-lg p-6 shadow-xl">
        <LoadingSpinner text={text} />
      </div>
    </div>
  );
};

// Compact loading for small components
export const CompactLoading = ({ text = "Loading..." }) => (
  <div className="flex items-center justify-center gap-3 py-4">
    <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-200 border-t-emerald-600"></div>
    <span className="text-sm text-gray-600">{text}</span>
  </div>
);