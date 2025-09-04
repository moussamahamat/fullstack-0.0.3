
import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  CreditCardIcon,
  BanknotesIcon,
  ClockIcon,
  ArrowPathIcon,
  UserCircleIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const PaymentDetail = ({ payment, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!payment) return null;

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
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? "N/A" : num.toFixed(2);
  };

  // Get patient name from multiple possible sources
  const getPatientName = () => {
    if (payment.billing_patient_name) {
      return payment.billing_patient_name.charAt(0).toUpperCase() + payment.billing_patient_name.slice(1);
    }
    if (payment.billing_details?.patient_name) {
      return payment.billing_details.patient_name.charAt(0).toUpperCase() + payment.billing_details.patient_name.slice(1);
    }
    if (payment.billing?.patient_name) {
      return payment.billing.patient_name.charAt(0).toUpperCase() + payment.billing.patient_name.slice(1);
    }
    if (payment.patient_name) {
      return payment.patient_name.charAt(0).toUpperCase() + payment.patient_name.slice(1);
    }
    return "Unknown Patient";
  };

  // Get billing ID
  const getBillingId = () => {
    return payment.billing_id || payment.billing?.id || payment.bill_id || "N/A";
  };

  // Status badge component
  const StatusBadge = ({ status }) => {
    const getStatusConfig = (status) => {
      switch (status?.toLowerCase()) {
        case "success":
        case "completed":
        case "paid":
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: CheckCircleIcon
          };
        case "pending":
        case "processing":
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: ClockIcon
          };
        case "failed":
        case "rejected":
        case "cancelled":
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: ExclamationTriangleIcon
          };
        default:
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: InformationCircleIcon
          };
      }
    };

    const config = getStatusConfig(status);
    const IconComponent = config.icon;

    return (
      <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium border ${config.color} ${config.bgColor} ${config.borderColor}`}>
        <IconComponent className="h-4 w-4 mr-1.5 text-emerald-600" />
        {status || "Unknown"}
      </span>
    );
  };

  // Payment method icon
  const getPaymentMethodIcon = (method) => {
    switch (method?.toLowerCase()) {
      case "cash":
        return <BanknotesIcon className="h-4 w-4 text-emerald-600" />;
      case "card":
      case "credit_card":
      case "debit_card":
        return <CreditCardIcon className="h-4 w-4 text-emerald-600" />;
      default:
        return <span className="inline-block w-4 h-4 text-emerald-600 text-center font-bold">#</span>;
    }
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
        className="bg-white w-full max-w-5xl max-h-[calc(100vh-4rem)] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white text-gray-900 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-teal-50 rounded-lg">
                <CreditCardIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
                  Payment Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  {getBillingId() !== "N/A" && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gray-100 text-xs font-medium">
                      Billing #{getBillingId()}
                    </span>
                  )}
                  <span className="flex items-center">
                    <ClockIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(payment.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close payment details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Payment Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Patient</div>
                <div className="flex items-center">
                  <UserIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">{getPatientName()}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Payment Method</div>
                <div className="flex items-center">
                  {getPaymentMethodIcon(payment.payment_method)}
                  <span className="text-sm font-semibold text-gray-700 ml-2 capitalize">{payment.payment_method || "Not specified"}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Status</div>
                <div className="flex items-center">
                  <StatusBadge status={payment.status} />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Payment Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <CreditCardIcon className="h-3 w-3 mr-1 text-green-500" />
                        Amount: {formatCurrency(payment.amount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Amount</div>
                    <div className="text-sm text-gray-700">{formatCurrency(payment.amount)}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Billing ID</div>
                    <div className="text-sm text-gray-700">#{getBillingId()}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Processed By</div>
                    <div className="text-sm text-gray-700">{payment.processed_by_name || "System"}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Patient Information */}
          <div className="mt-6 bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gray-50">
              <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-green-500" />
                Patient Information
              </h4>
            </div>
            <div className="px-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Patient Name</div>
                  <div className="text-sm text-gray-700">{getPatientName()}</div>
                </div>
                {payment.billing_details?.patient_email && (
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Email</div>
                    <div className="text-sm text-gray-700">{payment.billing_details.patient_email}</div>
                  </div>
                )}
                {payment.billing_details?.patient_phone && (
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Phone</div>
                    <div className="text-sm text-gray-700">{payment.billing_details.patient_phone}</div>
                  </div>
                )}
              </div>
            </div>
          </div>


          {/* Payment Description/Notes */}
          {(payment.description || payment.notes) && (
            <div className="mt-6 bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-5 w-5 text-green-500" />
                payment notes
              </h4>
              <div className="text-sm text-gray-700">
                {payment.description || payment.notes}
              </div>
            </div>
          )}

          {/* System Information */}
          <div className="mt-6 bg-teal-50 rounded-xl p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <InformationCircleIcon className="h-5 w-5 text-green-500" />
              System Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center">
                <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(payment.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(payment.updated_at).short}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Created:</span> {formatDateTime(payment.created_at).short}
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

export default PaymentDetail;
