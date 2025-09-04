
import React, { useState } from 'react';
import { 
  BuildingOffice2Icon, 
  PhoneIcon, 
  EnvelopeIcon, 
  GlobeAltIcon,
  MapPinIcon 
} from '@heroicons/react/24/outline';

const HospitalInfo = ({ hospital, className = "" }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  if (!hospital) {
    return (
      <div className={`bg-gray-50 border border-gray-200 rounded-lg p-4 ${className}`}>
        <p className="text-gray-500 text-sm">No hospital information available</p>
      </div>
    );
  }

  // Truncate description logic
  const maxLength = 150;
  const shouldTruncate = hospital.description && hospital.description.length > maxLength;
  const capitalizeFirst = (str) => {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  };
  const displayDescription = shouldTruncate && !isExpanded 
    ? capitalizeFirst(hospital.description.substring(0, maxLength)) + "..."
    : capitalizeFirst(hospital.description);

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-6 ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <BuildingOffice2Icon className="h-6 w-6 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">{hospital.name}</h3>
      </div>
      
      {hospital.description && (
        <div className="mb-4">
          <p className="text-gray-600 text-sm">
            {displayDescription}
          </p>
          {shouldTruncate && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-1 focus:outline-none"
            >
              {isExpanded ? 'Read less' : 'Read more'}
            </button>
          )}
        </div>
      )}
      
      <div className="space-y-3">
        {hospital.address && (
          <div className="flex items-start gap-3">
            <MapPinIcon className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
            <span className="text-sm text-gray-700">{hospital.address}</span>
          </div>
        )}
        
        {hospital.phone && (
          <div className="flex items-center gap-3">
            <PhoneIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
            <a 
              href={`tel:${hospital.phone}`}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {hospital.phone}
            </a>
          </div>
        )}
        
        {hospital.email && (
          <div className="flex items-center gap-3">
            <EnvelopeIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
            <a 
              href={`mailto:${hospital.email}`}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {hospital.email}
            </a>
          </div>
        )}
        
        {hospital.website && (
          <div className="flex items-center gap-3">
            <GlobeAltIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
            <a 
              href={hospital.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {hospital.website}
            </a>
          </div>
        )}
      </div>
      
      {hospital.created_at && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Hospital registered: {new Date(hospital.created_at).toLocaleDateString()}
          </p>
        </div>
      )}
    </div>
  );
};

export default HospitalInfo;
