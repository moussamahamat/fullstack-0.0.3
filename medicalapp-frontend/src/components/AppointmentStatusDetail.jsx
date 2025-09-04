import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  ClipboardDocumentListIcon,
  InformationCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  XCircleIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";

const AppointmentStatusDetail = ({ appointmentStatus, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!appointmentStatus) return null;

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

  // Status choices for display
  const STATUS_CHOICES = [
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "checked_in", label: "Checked In" },
    { value: "in_progress", label: "In Progress" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "no_show", label: "No Show" },
    { value: "rescheduled", label: "Rescheduled" },
  ];

  const getStatusDisplay = () => {
    const choice = STATUS_CHOICES.find((choice) => choice.value === appointmentStatus.name);
    return appointmentStatus.get_name_display || choice?.label || appointmentStatus.name || "N/A";
  };

  // Status badge component
  const StatusBadge = ({ status, isName }) => {
    const getStatusConfig = (status, isName) => {
      if (isName) {
        switch (status?.toLowerCase()) {
          case "pending":
            return { color: "text-yellow-600", bgColor: "bg-yellow-50", icon: CalendarIcon, label: status };
          case "confirmed":
            return { color: "text-green-600", bgColor: "bg-green-50", icon: CalendarIcon, label: status };
          case "checked_in":
            return { color: "text-blue-600", bgColor: "bg-blue-50", icon: CalendarIcon, label: status };
          case "in_progress":
            return { color: "text-purple-600", bgColor: "bg-purple-50", icon: CalendarIcon, label: status };
          case "completed":
            return { color: "text-teal-600", bgColor: "bg-teal-50", icon: CalendarIcon, label: status };
          case "cancelled":
            return { color: "text-red-600", bgColor: "bg-red-50", icon: CalendarIcon, label: status };
          case "no_show":
            return { color: "text-gray-600", bgColor: "bg-gray-50", icon: CalendarIcon, label: status };
          case "rescheduled":
            return { color: "text-orange-600", bgColor: "bg-orange-50", icon: CalendarIcon, label: status };
          default:
            return { color: "text-gray-600", bgColor: "bg-gray-50", icon: CalendarIcon, label: "N/A" };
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

    const config = getStatusConfig(status, isName);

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
                  Appointment Status Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(appointmentStatus.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close appointment status details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Status Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Status</div>
                <div className="flex items-center">
                  <StatusBadge status={getStatusDisplay()} isName={true} />
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Active</div>
                <div className="flex items-center">
                  <StatusBadge status={appointmentStatus.is_active} />
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Color</div>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block w-4 h-4 rounded-full"
                    style={{ backgroundColor: appointmentStatus.color_code || "#007bff" }}
                  ></span>
                  <span className="text-sm text-gray-700">{appointmentStatus.color_code || "#007bff"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Status Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <ClipboardDocumentListIcon className="h-3 w-3 mr-1 text-green-500" />
                        {getStatusDisplay()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Status Name</div>
                    <div className="text-sm text-gray-700">{getStatusDisplay()}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Display Order</div>
                    <div className="text-sm text-gray-700">
                      {appointmentStatus.order !== undefined ? appointmentStatus.order : "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Active</div>
                    <StatusBadge status={appointmentStatus.is_active} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Status Overview */}
          {appointmentStatus.description && (
            <div className="mt-6 bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <InformationCircleIcon className="h-5 w-5 text-green-500" />
                Status Overview
              </h4>
              <div className="text-sm text-gray-700">
                {appointmentStatus.description}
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
                  <span className="ml-1.5 text-gray-900">{formatDateTime(appointmentStatus.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(appointmentStatus.updated_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ClipboardDocumentListIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Status ID:</span>
                  <span className="ml-1.5 text-gray-900 font-mono">{appointmentStatus.id || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Status ID:</span> {appointmentStatus.id || "N/A"}
              <span className="mx-2">•</span>
              <span className="font-medium">Created:</span> {formatDateTime(appointmentStatus.created_at).short}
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

export default AppointmentStatusDetail;
