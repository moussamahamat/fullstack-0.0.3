import React, { useRef } from "react";
import { useSelector } from "react-redux";
import {
  XMarkIcon,
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  UserIcon,
  MapPinIcon,
  CalendarIcon,
  LockClosedIcon,
  ExclamationTriangleIcon,
  CalendarDaysIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  IdentificationIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";

// Mock hook for demonstration
const useClickOutside = (ref, callback) => {
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        callback();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [ref, callback]);
};

// Sample patient data for demonstration
const samplePatient = {
  first_name: "Sarah",
  last_name: "Johnson",
  email: "sarah.johnson@email.com",
  phone_number: "5551234567",
  role: "Patient",
  gender: "Female",
  date_of_birth: "1985-03-15",
  address: "123 Oak Street, Springfield, IL 62701",
  social_security_number: "123456789",
  emergency_contact: "John Johnson - (555) 987-6543",
  is_staff: false,
  is_superuser: false,
  created_at: "2023-01-15T10:30:00Z",
  updated_at: "2024-11-20T14:45:00Z",
};

const PatientDetail = ({ patient = samplePatient, onClose = () => {} }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  // Get current user role
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  const isDoctor = userRole === 'doctor' || userRole === 'admin';
  const isPatient = userRole === 'patient';

  if (!patient) return null;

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

  const formatSSN = (ssn) => ssn && ssn !== "N/A" ? `***-**-${ssn.slice(-4)}` : "N/A";

  const formatPhone = (phone) =>
    phone && phone !== "N/A" ? phone.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3") : "N/A";

  // Capitalize first letter of names
  const capitalizeName = (name) => {
    if (!name) return name;
    return name.charAt(0).toUpperCase() + name.slice(1);
  };

  // Status badge component
  const StatusBadge = ({ value, isActive, variant }) => {
    const getStatusConfig = (value, variant) => {
      if (variant === "role") {
        switch (value?.toLowerCase()) {
          case "patient":
            return { color: "text-blue-600", bgColor: "bg-blue-50", icon: UserCircleIcon, label: value };
          case "staff":
            return { color: "text-green-600", bgColor: "bg-green-50", icon: ShieldCheckIcon, label: value };
          case "admin":
            return { color: "text-purple-600", bgColor: "bg-purple-50", icon: ShieldCheckIcon, label: value };
          default:
            return { color: "text-gray-600", bgColor: "bg-gray-50", icon: UserCircleIcon, label: "N/A" };
        }
      }
      return isActive
        ? {
            color: "text-green-600",
            bgColor: "bg-green-50",
            icon: ShieldCheckIcon,
            label: value,
          }
        : {
            color: "text-red-600",
            bgColor: "bg-red-50",
            icon: XCircleIcon,
            label: value,
          };
    };

    const config = getStatusConfig(value, variant);

    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${config.color} ${config.bgColor}`}>
        <config.icon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
        {config.label}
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
        <div className="bg-white text-gray-900 px-6 py-8 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-teal-50 rounded-lg">
                <UserCircleIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
                  Patient Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(patient.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close patient details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Personal Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Full Name</div>
                <div className="flex items-center">
                  <IdentificationIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">
                    {capitalizeName(patient.first_name)} {capitalizeName(patient.last_name)}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Gender</div>
                <div className="flex items-center">
                  <UserCircleIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-medium text-gray-700">{patient.gender || "N/A"}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Role</div>
                <div className="flex items-center">
                  <StatusBadge value={patient.role || "Patient"} variant="role" />
                </div>
              </div>
            </div>
          </div>

          {/* Personal Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Personal Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <IdentificationIcon className="h-3 w-3 mr-1 text-green-500" />
                        {capitalizeName(patient.first_name)} {capitalizeName(patient.last_name)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Date of Birth</div>
                    <div className="text-sm text-gray-700">{formatDateTime(patient.date_of_birth).short}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Emergency Contact</div>
                    <div className="text-sm text-gray-700">{patient.emergency_contact || "N/A"}</div>
                  </div>
                  {isDoctor && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Primary Care Physician</div>
                      <div className="text-sm text-gray-700">{patient.primary_care_physician_name || "Not assigned"}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="mt-6 bg-gray-50 rounded-xl p-4">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <EnvelopeIcon className="h-5 w-5 text-green-500" />
              Contact Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Email Address</div>
                <div className="flex items-center">
                  <EnvelopeIcon className="h-4 w-4 text-green-500 mr-2" />
                  {patient.email ? (
                    <a
                      href={`mailto:${patient.email}`}
                      className="text-sm text-gray-700 hover:text-gray-900 font-medium hover:underline transition-colors"
                    >
                      {patient.email}
                    </a>
                  ) : (
                    <span className="text-sm text-gray-700">N/A</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Phone Number</div>
                <div className="flex items-center">
                  <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
                  {patient.phone_number ? (
                    <a
                      href={`tel:${patient.phone_number}`}
                      className="text-sm text-gray-700 hover:text-gray-900 font-medium hover:underline transition-colors"
                    >
                      {formatPhone(patient.phone_number)}
                    </a>
                  ) : (
                    <span className="text-sm text-gray-700">N/A</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Address</div>
                <div className="flex items-center">
                  <MapPinIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm text-gray-700">{patient.address || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Security & Privacy */}
          <div className="mt-6 bg-gray-50 rounded-xl p-4">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <LockClosedIcon className="h-5 w-5 text-green-500" />
              Security & Privacy
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Social Security Number</div>
                <div className="flex items-center gap-2">
                  <LockClosedIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm text-gray-700 font-mono">{formatSSN(patient.social_security_number)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Staff Access</div>
                <div className="flex items-center">
                  <ShieldCheckIcon className="h-4 w-4 text-green-500 mr-2" />
                  <StatusBadge value={patient.is_staff ? "Staff Member" : "Regular User"} isActive={patient.is_staff} />
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Administrator</div>
                <div className="flex items-center">
                  <ShieldCheckIcon className="h-4 w-4 text-green-500 mr-2" />
                  <StatusBadge value={patient.is_superuser ? "Super Admin" : "Standard User"} isActive={patient.is_superuser} />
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
                  <span className="ml-1.5 text-gray-900">{formatDateTime(patient.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(patient.updated_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <IdentificationIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Patient ID:</span>
                  <span className="ml-1.5 text-gray-900 font-mono">{patient.id || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Patient ID:</span> {patient.id || "N/A"}
              <span className="mx-2">•</span>
              <span className="font-medium">Created:</span> {formatDateTime(patient.created_at).short}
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

export default PatientDetail;
