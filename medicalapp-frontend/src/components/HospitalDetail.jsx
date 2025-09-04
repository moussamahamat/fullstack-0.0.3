import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  PhoneIcon,
  GlobeAltIcon,
  CalendarDaysIcon,
  ArrowPathIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";

const HospitalDetail = ({ hospital, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!hospital) return null;

  const formatDateTime = (date) => {
    if (!date) return { short: "N/A", full: "N/A", time: "N/A", relative: "N/A" };
    const dateObj = new Date(date);
    try {
      return {
        full: dateObj.toLocaleString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        short: dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        time: dateObj.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        relative: getRelativeTime(dateObj),
      };
    } catch {
      return { short: "Invalid date", full: "Invalid date", time: "Invalid date", relative: "Invalid date" };
    }
  };

  const getRelativeTime = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffDays > 0) return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
    if (diffMins > 0) return `${diffMins} minute${diffMins !== 1 ? "s" : ""} ago`;
    return "Just now";
  };

  // Capitalize first letter of hospital name
  const capitalizeHospitalName = (hospitalName) => {
    if (!hospitalName) return hospitalName;
    return hospitalName.charAt(0).toUpperCase() + hospitalName.slice(1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm px-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl max-h-[calc(100vh-4rem)] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white text-gray-900 px-6 py-6 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-teal-50 rounded-lg">
                <BuildingOfficeIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
                  Hospital Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarDaysIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(hospital.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close hospital details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Hospital Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Hospital</div>
                <div className="flex items-center">
                  <BuildingOfficeIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">{capitalizeHospitalName(hospital.name)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Address</div>
                <div className="flex items-center">
                  <MapPinIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900">{hospital.address || "Not specified"}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Phone Number</div>
                <div className="flex items-center">
                  <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
                  <a
                    href={hospital.phone ? `tel:${hospital.phone}` : undefined}
                    className="text-sm font-medium text-gray-900 hover:underline"
                  >
                    {hospital.phone || "Not specified"}
                  </a>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Email Address</div>
                <div className="flex items-center">
                  <svg className="h-4 w-4 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <a
                    href={hospital.email ? `mailto:${hospital.email}` : undefined}
                    className="text-sm font-medium text-gray-900 hover:underline"
                  >
                    {hospital.email || "Not specified"}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Additional Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <GlobeAltIcon className="h-3 w-3 mr-1 text-green-500" />
                        Website
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Website</div>
                    <div className="text-sm text-gray-700">
                      {hospital.website ? (
                        <a
                          href={hospital.website.startsWith("http") ? hospital.website : `https://${hospital.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline break-all"
                        >
                          {hospital.website}
                        </a>
                      ) : (
                        "Not specified"
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Hospital Overview */}
          {hospital.description && (
            <div className="mt-6 bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-5 w-5 text-green-500" />
                Hospital overview
              </h4>
              <div className="text-sm text-gray-700">
                {hospital.description}
              </div>
            </div>
          )}

          {/* System Information */}
          <div className="mt-6 bg-teal-50 rounded-xl p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CalendarDaysIcon className="h-5 w-5 text-green-500" />
              System Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center">
                <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(hospital.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(hospital.updated_at).short}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Created:</span> {formatDateTime(hospital.created_at).short}
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2 text-sm text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-all border border-gray-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalDetail;
