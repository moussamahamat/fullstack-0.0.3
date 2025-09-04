import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { getInputClasses, getInputWithIconClasses } from '../../utils/formStyles';
import { ExclamationCircleIcon } from '@heroicons/react/24/outline';

const Input = forwardRef(({ 
  className, 
  type = "text", 
  label,
  error,
  helpText,
  touched,
  fieldName,
  icon: Icon,
  rightIcon: RightIcon,
  ...props 
}, ref) => {
  const hasIcon = Icon || props.icon;
  const hasRightIcon = RightIcon || props.rightIcon;

  const inputClasses = hasIcon 
    ? getInputWithIconClasses(fieldName, { [fieldName]: error }, { [fieldName]: touched })
    : getInputClasses(fieldName, { [fieldName]: error }, { [fieldName]: touched });

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-semibold text-gray-800">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        {hasIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {Icon && <Icon className="h-5 w-5 text-gray-400" />}
          </div>
        )}

        <input
          type={type}
          className={cn(inputClasses, className)}
          ref={ref}
          aria-invalid={error && touched ? 'true' : 'false'}
          aria-describedby={error && touched ? `${fieldName}-error` : undefined}
          {...props}
        />
        
        {hasRightIcon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            {RightIcon && <RightIcon className="h-5 w-5 text-gray-400" />}
          </div>
        )}
        
        {error && touched && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
          </div>
        )}
      </div>
      
      {error && touched && (
        <p className="flex items-center gap-2 text-sm text-red-600 font-medium">
          <ExclamationCircleIcon className="h-4 w-4" />
          {error}
        </p>
      )}
      
      {helpText && !error && (
        <p className="text-gray-500 text-sm">{helpText}</p>
      )}
    </div>
  );
});

Input.displayName = "Input";

const Textarea = React.forwardRef(({ 
 className, 
 label,
 error,
 helpText,
 rows = 4,
 ...props 
}, ref) => {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-semibold text-gray-800">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <textarea
        rows={rows}
        className={cn(
          "w-full max-w-full px-4 py-3.5 text-sm border border-gray-300 rounded-xl",
          "bg-white text-gray-900 placeholder-gray-400 resize-none",
          "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500",
          "hover:border-gray-400 transition-all duration-300",
          "shadow-sm hover:shadow-md",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "min-w-0",
          error && "border-red-300 focus:border-red-500 focus:ring-red-500",
          className
        )}
        ref={ref}
        {...props}
      />
      
      {error && (
        <p className="flex items-center gap-2 text-sm text-red-600 font-medium">
          <ExclamationCircleIcon className="h-4 w-4" />
          {error}
        </p>
      )}
      
      {helpText && !error && (
        <p className="text-gray-500 text-sm">{helpText}</p>
      )}
    </div>
  );
});

Textarea.displayName = "Textarea";

const Select = React.forwardRef(({ 
 className, 
 label,
 error,
 helpText,
 children,
 ...props 
}, ref) => {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-semibold text-gray-800">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <select
        className={cn(
          "w-full max-w-full px-4 py-3.5 text-sm border border-gray-300 rounded-xl",
          "bg-white text-gray-900",
          "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500",
          "hover:border-gray-400 transition-all duration-300",
          "shadow-sm hover:shadow-md",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "min-w-0",
          error && "border-red-300 focus:border-red-500 focus:ring-red-500",
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
      
      {error && (
        <p className="flex items-center gap-2 text-sm text-red-600 font-medium">
          <ExclamationCircleIcon className="h-4 w-4" />
          {error}
        </p>
      )}
      
      {helpText && !error && (
        <p className="text-gray-500 text-sm">{helpText}</p>
      )}
    </div>
  );
});

Select.displayName = "Select";

export { Input, Textarea, Select };