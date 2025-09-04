
import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  ClockIcon,
  ClipboardDocumentListIcon,
  BuildingOfficeIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  CalendarIcon,
  ArrowPathIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  UserCircleIcon,
  IdentificationIcon,
  ChartBarIcon,
} from "@heroicons/react/24/outline";
import {
  CheckCircleIcon as CheckCircleSolid,
  XCircleIcon as XCircleSolid,
  ClockIcon as ClockSolid,
  ExclamationTriangleIcon as ExclamationTriangleSolid,
} from "@heroicons/react/24/solid";

const AppointmentDetail = ({ appointment, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!appointment) return null;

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

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Invalid date";
    }
  };

  const StatusBadge = ({ status }) => {
    const s = status?.toLowerCase();
    let config = {
      color: "text-gray-600",
      bgColor: "bg-gray-50",
      Icon: ClockSolid,
      iconColor: "text-gray-500",
      label: status || "N/A",
      borderColor: "border-gray-100"
    };

    switch (s) {
      case "confirmed":
      case "completed":
        config = {
          ...config,
          color: "text-green-700",
          bgColor: "bg-green-50",
          Icon: CheckCircleSolid,
          iconColor: "text-green-600",
          borderColor: "border-green-200"
        };
        break;
      case "cancelled":
        config = {
          ...config,
          color: "text-red-700",
          bgColor: "bg-red-50",
          Icon: XCircleSolid,
          iconColor: "text-red-600",
          borderColor: "border-red-200"
        };
        break;
      case "pending":
      case "scheduled":
        config = {
          ...config,
          color: "text-yellow-700",
          bgColor: "bg-yellow-50",
          Icon: ClockSolid,
          iconColor: "text-yellow-600",
          borderColor: "border-yellow-200"
        };
        break;
      case "no-show":
        config = {
          ...config,
          color: "text-orange-700",
          bgColor: "bg-orange-50",
          Icon: ExclamationTriangleSolid,
          iconColor: "text-orange-600",
          borderColor: "border-orange-200"
        };
        break;
      case "rescheduled":
        config = {
          ...config,
          color: "text-blue-700",
          bgColor: "bg-blue-50",
          Icon: ArrowPathIcon,
          iconColor: "text-blue-600",
          borderColor: "border-blue-200"
        };
        break;
    }

    return (
      <div className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${config.color} ${config.bgColor} ${config.borderColor}`}>
        <config.Icon className={`h-3 w-3 mr-1 ${config.iconColor}`} />
        <span>{config.label}</span>
      </div>
    );
  };

  const DetailRow = ({ label, value, icon: Icon }) => (
    <div className="space-y-1">
      <div className="text-xs font-medium text-gray-500 uppercase">{label}</div>
      <div className="flex items-center space-x-2 text-sm text-gray-600">
        {Icon && <Icon className="h-4 w-4 text-gray-400 flex-shrink-0" />}
        <span>{value || "N/A"}</span>
      </div>
    </div>
  );

  const InfoCard = ({ title, children, icon: Icon }) => (
    <div className="bg-white border border-gray-100 rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-3 border-b border-gray-100">
        <div className="flex items-center space-x-2">
          {Icon && <Icon className="h-4 w-4 text-gray-600" />}
          <h3 className="text-sm font-medium text-gray-600">{title}</h3>
        </div>
      </div>
      <div className="p-4">
        {children}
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
        className="bg-white w-full max-w-5xl max-h-[calc(100vh-4rem)] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white text-gray-600 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-teal-50 rounded-lg">
                <ClipboardDocumentListIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-600">
                  Appointment Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDate(appointment.date)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close appointment details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-white">
          <div className="p-6 space-y-2">
            {/* Quick Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <div className="bg-white p-4 rounded-lg border border-gray-100">
                <div className="flex items-center space-x-3">
                  <UserCircleIcon className="h-8 w-8 text-gray-400" />
                  <div>
                    <div className="text-xs font-medium text-gray-500">Patient</div>
                    <div className="text-sm font-medium text-gray-600 truncate">{appointment.patient_name || "N/A"}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-gray-100">
                <div className="flex items-center space-x-3">
                  <UserIcon className="h-8 w-8 text-gray-400" />
                  <div>
                    <div className="text-xs font-medium text-gray-500">Doctor</div>
                    <div className="text-sm font-medium text-gray-600 truncate">{appointment.doctor_name || "N/A"}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 flex items-center justify-center">
                    <ClockIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500">Status</div>
                    <div className="mt-1">
                      <StatusBadge status={appointment.status_display} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-lg border border-gray-100">
                <div className="flex items-center space-x-3">
                  <CalendarIcon className="h-8 w-8 text-gray-400" />
                  <div>
                    <div className="text-xs font-medium text-gray-500">Date</div>
                    <div className="text-sm font-medium text-gray-600">{formatDate(appointment.date).split(',')[0]}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {/* Appointment Information */}
              <InfoCard title="Appointment Information" icon={CalendarDaysIcon}>
                <div className="grid grid-cols-2 gap-2">
                  <DetailRow 
                    label="Date" 
                    value={formatDate(appointment.date)} 
                    icon={CalendarDaysIcon} 
                  />
                  <DetailRow 
                    label="Service Type" 
                    value={appointment.service_type_name || "N/A"} 
                    icon={BuildingOfficeIcon} 
                  />
                  <DetailRow 
                    label="Start Time" 
                    value={formatTime(appointment.start_time)} 
                    icon={ClockIcon} 
                  />
                  <DetailRow 
                    label="End Time" 
                    value={formatTime(appointment.end_time)} 
                    icon={ClockIcon} 
                  />
                </div>

                {appointment.duration_minutes && (
                  <div className="mt-4">
                    <DetailRow 
                      label="Duration" 
                      value={`${appointment.duration_minutes} minutes`} 
                      icon={ClockIcon} 
                    />
                  </div>
                )}

                {appointment.additional_info && (
                  <div className="mt-4 p-3 bg-gray-50 rounded border border-gray-100">
                    <h4 className="text-xs font-medium text-gray-500 mb-2 flex items-center">
                      <DocumentTextIcon className="h-3 w-3 mr-1 text-gray-400" />
                      Additional Information
                    </h4>
                    <p className="text-xs text-gray-700">{appointment.additional_info}</p>
                  </div>
                )}
              </InfoCard>

              {/* Payment Information */}
              <InfoCard title="Payment Information" icon={CreditCardIcon}>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-2">
                    <DetailRow 
                      label="Payment Method" 
                      value={appointment.payment_type ? appointment.payment_type.charAt(0).toUpperCase() + appointment.payment_type.slice(1) : "N/A"} 
                      icon={CreditCardIcon} 
                    />

                    {appointment.amount_to_pay && (
                      <DetailRow 
                        label="Amount Due" 
                        value={appointment.amount_to_pay} 
                        icon={null} 
                      />
                    )}
                    
                    <div className="p-3 bg-gray-50 rounded border border-gray-100">
                      <div className="text-xs font-medium text-gray-500 mb-2">Payment Status</div>
                      <div className="flex items-center space-x-2">
                        {appointment.paid ? (
                          <>
                            <CheckCircleSolid className="h-4 w-4 text-green-600" />
                            <span className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded border border-green-200">
                              Payment Complete
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircleSolid className="h-4 w-4 text-red-600" />
                            <span className="text-xs text-red-700 bg-red-50 px-2 py-1 rounded border border-red-200">
                              Payment Pending
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Reminder Settings */}
                  <div className="p-3 bg-gray-50 rounded border border-gray-100">
                    <h4 className="text-xs font-medium text-gray-500 mb-3 flex items-center">
                      <InformationCircleIcon className="h-3 w-3 mr-1 text-gray-400" />
                      Reminder Settings
                    </h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-600">Wants Reminder:</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          appointment.want_reminder 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-100 text-gray-600 border border-gray-100'
                        }`}>
                          {appointment.want_reminder ? 'Yes' : 'No'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-600">Reminder Sent:</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          appointment.reminder_sent 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-100 text-gray-600 border border-gray-100'
                        }`}>
                          {appointment.reminder_sent ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </InfoCard>
            </div>

            {/* System Information */}
            <InfoCard title="System Information" icon={ChartBarIcon}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <DetailRow 
                  label="Created Date" 
                  value={formatDateTime(appointment.created_at).short} 
                  icon={CalendarIcon} 
                />
                <DetailRow 
                  label="Last Updated" 
                  value={formatDateTime(appointment.updated_at).short} 
                  icon={ArrowPathIcon} 
                />
                <DetailRow 
                  label="Appointment ID" 
                  value={appointment.id || "N/A"} 
                  icon={IdentificationIcon} 
                />
              </div>
              
              {(appointment.confirmed_at || appointment.cancelled_at) && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {appointment.confirmed_at && (
                    <DetailRow 
                      label="Confirmed At" 
                      value={formatDateTime(appointment.confirmed_at).short} 
                      icon={CheckCircleIcon} 
                    />
                  )}
                  {appointment.cancelled_at && (
                    <DetailRow 
                      label="Cancelled At" 
                      value={formatDateTime(appointment.cancelled_at).short} 
                      icon={XCircleIcon} 
                    />
                  )}
                </div>
              )}

              {appointment.cancellation_reason && (
                <div className="mt-4 p-3 bg-red-50 rounded border border-red-200">
                  <h4 className="text-xs font-medium text-red-700 mb-2 flex items-center">
                    <ExclamationTriangleIcon className="h-3 w-3 mr-1 text-red-600" />
                    Cancellation Reason
                  </h4>
                  <p className="text-xs text-red-700">{appointment.cancellation_reason}</p>
                </div>
              )}
            </InfoCard>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-gray-100 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <div className="flex items-center space-x-1">
                <IdentificationIcon className="h-3 w-3" />
                <span>ID: {appointment.id || "N/A"}</span>
              </div>
              {appointment.created_at && (
                <div className="flex items-center space-x-1">
                  <CalendarIcon className="h-3 w-3" />
                  <span>Created: {formatDateTime(appointment.created_at).short}</span>
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentDetail;
