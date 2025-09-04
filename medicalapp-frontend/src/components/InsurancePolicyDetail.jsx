import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  IdentificationIcon,
  BuildingOfficeIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon,
  ClockIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
} from "@heroicons/react/24/outline";

const InsurancePolicyDetail = ({ record, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!record) return null;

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

  const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
      return "N/A";
    }
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? "N/A" : `$${num.toFixed(2)}`;
  };

  const isActive = () => {
    if (!record.valid_from || !record.valid_until) return false;
    const now = new Date();
    return new Date(record.valid_from) <= now && now <= new Date(record.valid_until);
  };

  // Capitalize first letter of patient name
  const capitalizePatientName = (patientName) => {
    if (!patientName) return patientName;
    return patientName.charAt(0).toUpperCase() + patientName.slice(1);
  };

  // Status badge component
  const StatusBadge = ({ status }) => {
    const getStatusConfig = (status) => {
      switch (status?.toLowerCase()) {
        case "active":
          return {
            color: "text-green-600",
            bgColor: "bg-green-50",
            icon: ShieldCheckIcon
          };
        case "inactive":
          return {
            color: "text-red-600",
            bgColor: "bg-red-50",
            icon: XMarkIcon
          };
        default:
          return {
            color: "text-gray-600",
            bgColor: "bg-gray-50",
            icon: ClockIcon
          };
      }
    };

    const config = getStatusConfig(status);

    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${config.color} ${config.bgColor}`}>
        <config.icon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
        {status || "N/A"}
      </span>
    );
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
                <ClipboardDocumentListIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
                  Insurance Policy Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarDaysIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(record.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close policy details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Policy Holder Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Patient</div>
                <div className="flex items-center">
                  <UserIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">{capitalizePatientName(record.patient_name)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Insurance Company</div>
                <div className="flex items-center">
                  <BuildingOfficeIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900">{record.insurance_company || "Not specified"}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Policy Number</div>
                <div className="flex items-center">
                  <IdentificationIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900">{record.policy_number || "Not specified"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Policy Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Policy Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <ShieldCheckIcon className="h-3 w-3 mr-1 text-green-500" />
                        {isActive() ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <StatusBadge status={isActive() ? "Active" : "Inactive"} />
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Coverage Period</div>
                    <div className="text-sm text-gray-700">
                      From: {formatDateTime(record.valid_from).short}<br />
                      Until: {formatDateTime(record.valid_until).short}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Coverage Percentage</div>
                    <div className="text-sm text-gray-700">{record.coverage_percentage ? `${record.coverage_percentage}%` : "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Max Coverage Amount</div>
                    <div className="text-sm text-gray-700">{formatCurrency(record.max_coverage_amount)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Policy Overview */}
          {(record.notes || record.description) && (
            <div className="mt-6 bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-5 w-5 text-green-500" />
                Policy Overview
              </h4>
              <div className="text-sm text-gray-700">
                {record.notes || record.description}
              </div>
            </div>
          )}

          {/* System Information */}
          <div className="mt-6 bg-teal-50 rounded-xl p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-green-500" />
              System Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center">
                <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(record.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(record.updated_at).short}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Created:</span> {formatDateTime(record.created_at).short}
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

export default InsurancePolicyDetail;
