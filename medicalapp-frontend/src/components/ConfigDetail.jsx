import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  GlobeAltIcon,
  CheckCircleIcon,
  XCircleIcon,
  CalendarIcon,
  CalendarDaysIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";

const ConfigDetail = ({ config, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!config) return null;

  const formatTime = (timeString) => {
    if (!timeString) return "N/A";
    try {
      const timeParts = timeString.split(":");
      const hours = parseInt(timeParts[0]);
      const minutes = timeParts[1];
      const period = hours >= 12 ? "PM" : "AM";
      const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
      return `${displayHours}:${minutes} ${period}`;
    } catch {
      return timeString;
    }
  };

  const formatDuration = (minutes) => {
    if (!minutes || isNaN(minutes)) return "N/A";
    try {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      if (hours > 0) {
        return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
      }
      return `${minutes}m`;
    } catch {
      return "Invalid";
    }
  };

  const formatDateTime = (date) => {
    if (!date) return "N/A";
    try {
      return new Date(date).toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Invalid date";
    }
  };

  const getBooleanBadge = (value) => {
    if (value === true) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircleIcon className="h-3 w-3 mr-1" />
          Yes
        </span>
      );
    } else if (value === false) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
          <XCircleIcon className="h-3 w-3 mr-1" />
          No
        </span>
      );
    }
    return <span className="text-gray-400 italic">Not set</span>;
  };

  const DetailItem = ({ icon: Icon, label, value, children }) => (
    <div className="group flex items-center gap-4 p-4 rounded-xl transition-all duration-200 hover:bg-gray-50">
      <div className="flex-shrink-0">
        <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
          <Icon className="h-5 w-5 text-emerald-600" />
        </div>
      </div>
      <div className="flex-1 flex items-center justify-between min-w-0">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          {label}
        </label>
        {children || (
          <div className="text-sm text-gray-700">
            {value || <span className="text-gray-400 italic">Not specified</span>}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm px-4 pt-8 pb-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl max-h-[calc(100vh-4rem)] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white text-gray-900 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-teal-50 rounded-lg">
                <ClipboardDocumentListIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
                  Configuration Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gray-100 text-xs font-medium">
                    {config.id || "N/A"} Config ID
                  </span>
                  <span className="flex items-center">
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(config.created_at)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close configuration details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Slot Duration</div>
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">{formatDuration(config.slot_duration)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Lead Time</div>
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900">{formatDuration(config.lead_time)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Finish Time</div>
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900">{formatTime(config.finish_time)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Details Card */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Configuration Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <ClockIcon className="h-3 w-3 mr-1 text-green-500" />
                        {formatDuration(config.slot_duration)} slot • {formatDuration(config.appointment_buffer_time)} buffer
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Buffer Time</div>
                    <div className="text-sm text-gray-700">{formatDuration(config.appointment_buffer_time)}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Website Name</div>
                    <div className="text-sm text-gray-700">{config.website_name || <span className="text-gray-400 italic">Not specified</span>}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Offered By Label</div>
                    <div className="text-sm text-gray-700">{config.app_offered_by_label || <span className="text-gray-400 italic">Not specified</span>}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Reschedule Limit</div>
                    <div className="text-sm text-gray-700">{config.default_reschedule_limit ? `${config.default_reschedule_limit} times` : "Unlimited"}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Allow Staff Change</div>
                    <div className="text-sm text-gray-700">{getBooleanBadge(config.allow_staff_change_on_reschedule)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* System Information */}
          <div className="mt-6 bg-teal-50 rounded-xl p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CalendarDaysIcon className="h-5 w-5 text-green-500" />
              System Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center">
                <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(config.created_at)}</span>
                </div>
              </div>
              <div className="flex items-center">
                <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(config.updated_at)}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ClipboardDocumentListIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Configuration ID:</span>
                  <span className="ml-1.5 text-gray-900 font-mono">{config.id || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Config ID:</span> {config.id || "N/A"}
              <span className="mx-2">•</span>
              <span className="font-medium">Created:</span> {formatDateTime(config.created_at)}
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

export default ConfigDetail;
