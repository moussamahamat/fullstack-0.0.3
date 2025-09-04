import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  InformationCircleIcon,
  CalendarIcon,
  ClockIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";

const BreakTimeDetail = ({ breakTime, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!breakTime) return null;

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

  const getDuration = (start, end) => {
    try {
      const startDate = new Date(`1970-01-01T${start}`);
      const endDate = new Date(`1970-01-01T${end}`);
      const diffMs = endDate - startDate;
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;
      if (hours > 0) {
        return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
      }
      return `${minutes}m`;
    } catch {
      return "Invalid";
    }
  };

  const getDayOfWeekDisplay = (dayNumber) => {
    const days = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ];
    return days[dayNumber] || "Unknown";
  };

  // Helper function to get all days for a break time (handles both legacy and new structure)
  const getAllDaysForBreakTime = (breaktime) => {
    if (breaktime.uses_items && breaktime.items && breaktime.items.length > 0) {
      // New structure: get all days from items
      const days = breaktime.items.map(item => ({
        day_of_week: item.day_of_week,
        day_name: getDayOfWeekDisplay(item.day_of_week),
        start_time: item.start_time,
        end_time: item.end_time
      }));
      return days.sort((a, b) => a.day_of_week - b.day_of_week);
    } else {
      // Legacy structure: single day
      return [{
        day_of_week: breaktime.day_of_week,
        day_name: breaktime.day_of_week_display || getDayOfWeekDisplay(breaktime.day_of_week),
        start_time: breaktime.start_time,
        end_time: breaktime.end_time
      }];
    }
  };

  // Get the break time data (first item or legacy data)
  const getBreakTimeData = (breaktime) => {
    const allDays = getAllDaysForBreakTime(breaktime);
    return allDays.length > 0 ? allDays[0] : null;
  };

  // Get break time data for display
  const breakTimeData = getBreakTimeData(breakTime);
  const allDays = getAllDaysForBreakTime(breakTime);

  // Capitalize first letter of doctor name
  const capitalizeDoctorName = (doctorName) => {
    if (!doctorName) return doctorName;
    return doctorName.charAt(0).toUpperCase() + doctorName.slice(1);
  };

  // Status badge component
  const StatusBadge = ({ status, isDay }) => {
    const getStatusConfig = (status, isDay) => {
      if (isDay) {
        switch (status?.toLowerCase()) {
          case "monday":
            return { color: "text-blue-600", bgColor: "bg-blue-50", icon: CalendarDaysIcon, label: status };
          case "tuesday":
            return { color: "text-green-600", bgColor: "bg-green-50", icon: CalendarDaysIcon, label: status };
          case "wednesday":
            return { color: "text-yellow-600", bgColor: "bg-yellow-50", icon: CalendarDaysIcon, label: status };
          case "thursday":
            return { color: "text-purple-600", bgColor: "bg-purple-50", icon: CalendarDaysIcon, label: status };
          case "friday":
            return { color: "text-pink-600", bgColor: "bg-pink-50", icon: CalendarDaysIcon, label: status };
          case "saturday":
            return { color: "text-orange-600", bgColor: "bg-orange-50", icon: CalendarDaysIcon, label: status };
          case "sunday":
            return { color: "text-red-600", bgColor: "bg-red-50", icon: CalendarDaysIcon, label: status };
          default:
            return { color: "text-gray-600", bgColor: "bg-gray-50", icon: CalendarDaysIcon, label: "N/A" };
        }
      }
      return status
        ? {
            color: "text-green-600",
            bgColor: "bg-green-50",
            icon: CheckCircleIcon,
            label: "Active",
          }
        : {
            color: "text-red-600",
            bgColor: "bg-red-50",
            icon: XCircleIcon,
            label: "Inactive",
          };
    };

    const config = getStatusConfig(status, isDay);

    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${config.color} ${config.bgColor}`}>
        <config.icon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
        {config.label}
      </span>
    );
  };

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
                  Break Time Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(breakTime.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close break time details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Break Time Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Doctor</div>
                <div className="flex items-center">
                  <UserIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">{capitalizeDoctorName(breakTime.doctor_name)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Day(s) of Week</div>
                <div className="flex flex-wrap gap-1">
                  {allDays.map((day, index) => (
                    <StatusBadge
                      key={index}
                      status={day.day_name}
                      isDay={true}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Status</div>
                <div className="flex items-center">
                  <StatusBadge status={breakTime.is_active} />
                </div>
              </div>
            </div>
          </div>

          {/* Break Time Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Break Time Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <ClockIcon className="h-3 w-3 mr-1 text-green-500" />
                        {allDays.length === 1 
                          ? `${formatTime(breakTimeData?.start_time)} - ${formatTime(breakTimeData?.end_time)}`
                          : `${allDays.length} day(s) scheduled`
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                {allDays.length === 1 ? (
                  // Single day view
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Start Time</div>
                      <div className="text-sm text-gray-700">{formatTime(breakTimeData?.start_time)}</div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">End Time</div>
                      <div className="text-sm text-gray-700">{formatTime(breakTimeData?.end_time)}</div>
                    </div>
                    {breakTimeData?.start_time && breakTimeData?.end_time && (
                      <div>
                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Duration</div>
                        <div className="text-sm text-gray-700">{getDuration(breakTimeData.start_time, breakTimeData.end_time)}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  // Multiple days view
                  <div className="space-y-4">
                    {allDays.map((day, index) => (
                      <div key={index} className="border-l-4 border-green-500 pl-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-semibold text-gray-800">{day.day_name}</span>
                          <StatusBadge status={day.day_name} isDay={true} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Start Time</div>
                            <div className="text-sm text-gray-700">{formatTime(day.start_time)}</div>
                          </div>
                          <div>
                            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">End Time</div>
                            <div className="text-sm text-gray-700">{formatTime(day.end_time)}</div>
                          </div>
                          {day.start_time && day.end_time && (
                            <div>
                              <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Duration</div>
                              <div className="text-sm text-gray-700">{getDuration(day.start_time, day.end_time)}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Break Time Overview */}
          {breakTime.description && (
            <div className="mt-6 bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <InformationCircleIcon className="h-5 w-5 text-green-500" />
                Break Time Overview
              </h4>
              <div className="text-sm text-gray-700">
                {breakTime.description}
              </div>
            </div>
          )}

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
                  <span className="ml-1.5 text-gray-900">{formatDateTime(breakTime.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(breakTime.updated_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ClipboardDocumentListIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Break Time ID:</span>
                  <span className="ml-1.5 text-gray-900 font-mono">{breakTime.id || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Break Time ID:</span> {breakTime.id || "N/A"}
              <span className="mx-2">•</span>
              <span className="font-medium">Created:</span> {formatDateTime(breakTime.created_at).short}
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

export default BreakTimeDetail;
