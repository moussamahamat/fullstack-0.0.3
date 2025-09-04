import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  UserIcon,
  ClockIcon,
  ArrowPathIcon,
  TagIcon,
} from "@heroicons/react/24/outline";

const ChronicConditionDetail = ({ record, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!record) return null;

  const formatDate = (date, includeTime = false) => {
    if (!date) return "N/A";
    try {
      const options = includeTime
        ? { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
        : { year: "numeric", month: "long", day: "numeric" };
      return new Date(date).toLocaleString("en-US", options);
    } catch {
      return "Invalid date";
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case "severe":
        return "bg-red-100 text-red-800";
      case "moderate":
        return "bg-orange-100 text-orange-800";
      case "mild":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "bg-yellow-100 text-yellow-800";
      case "well managed":
        return "bg-green-100 text-green-800";
      case "resolved":
        return "bg-blue-100 text-blue-800";
      case "inactive":
        return "bg-gray-100 text-gray-600";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const SectionHeader = ({ icon: Icon, title }) => (
    <div className="px-6 py-4 flex items-center gap-3 bg-green-50">
      <Icon className="h-6 w-6 text-green-600" aria-hidden="true" />
      <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">{title}</h2>
    </div>
  );

  const InfoItem = ({ label, value }) => (
    <div className="mb-4">
      <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
      <div className="text-sm text-gray-800 capitalize">{value || "N/A"}</div>
    </div>
  );

  const ConditionItem = ({ item, index, isLast }) => (
    <div className="space-y-4">
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <InfoItem label="Condition Name" value={item.condition_name || "Unspecified"} />
          <InfoItem label="Diagnosis Date" value={formatDate(item.diagnosis_date)} />
          <InfoItem
            label="Severity"
            value={
              <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${getSeverityColor(item.severity)}`}>
                {(item.severity || "Unknown").toUpperCase()}
              </span>
            }
          />
          <InfoItem
            label="Status"
            value={
              <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${getStatusColor(item.status)}`}>
                {(item.status || "Unknown").toUpperCase()}
              </span>
            }
          />
        </div>
      </div>
      <div className="border-l-2 border-green-300 pl-4 bg-white">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">Detailed Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <InfoItem label="Managing Doctor" value={item.managing_doctor || "Not specified"} />
          <InfoItem label="Last Review Date" value={formatDate(item.last_review_date)} />
          <InfoItem label="Next Review Date" value={formatDate(item.next_review_date)} />
          <InfoItem label="Record Created" value={formatDate(item.created_at, true)} />
          <InfoItem label="Last Updated" value={formatDate(item.updated_at, true)} />
          <div className="sm:col-span-2">
            <InfoItem label="Current Treatment" value={item.current_treatment || "Not specified"} />
          </div>
          {item.notes && (
            <div className="sm:col-span-2">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Clinical Notes</span>
              <div className="mt-2 rounded  text-sm text-gray-800 whitespace-pre-line">{item.notes}</div>
            </div>
          )}
        </div>
      </div>
      {!isLast && <hr className="border-gray-200 my-6" />}
    </div>
  );

  const SummaryStat = ({ count, label, color }) => (
    <div className={`text-center p-3 rounded ${color}`}>
      <div className="text-xl font-bold text-gray-800">{count}</div>
      <div className="text-xs text-gray-600 uppercase tracking-wide">{label}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl rounded-2xl shadow-sm max-h-[90vh] flex flex-col"
        role="dialog"
        aria-labelledby="modal-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-white px-6 py-4 rounded-t-lg relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200"
            aria-label="Close modal"
          >
            <XMarkIcon className="h-5 w-5 text-green-600" />
          </button>
          <h1 id="modal-title" className="text-sm font-semibold text-gray-900">
            Paitient chronic condition
          </h1>
          <p className="text-xs text-gray-600 mt-1">Chronic Condition Information</p>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-4 bg-white-50">
          {/* Patient Information */}
          <div className="bg-white rounded-lg mb-4 shadow-sm">
            <SectionHeader icon={InformationCircleIcon} title="Patient Information" />
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <InfoItem label="Patient Name" value={record.patient_name || "Unknown Patient"} />
              <InfoItem label="Primary Doctor" value={record.doctor_name || "Not assigned"} />
              <InfoItem label="Record Date" value={formatDate(record.created_at)} />
              <InfoItem label="Total Conditions" value={`${record.items?.length || 0} documented`} />
            </div>
          </div>

          {/* Conditions */}
          {record.items && record.items.length > 0 && (
            <div className="bg-white rounded-lg mb-4 shadow-sm">
              <SectionHeader icon={ClipboardDocumentListIcon} title="Chronic Conditions" />
              <div className="p-6 space-y-6">
                {record.items.map((item, index) => (
                  <ConditionItem
                    key={item.id || index}
                    item={item}
                    index={index}
                    isLast={index === record.items.length - 1}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Summary Statistics */}
          {record.items && record.items.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm">
              <SectionHeader icon={TagIcon} title="Condition Summary" />
              <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <SummaryStat
                  count={record.items.filter((item) => item.severity === "severe").length}
                  label="Severe"
                  color="bg-red-50"
                />
                <SummaryStat
                  count={record.items.filter((item) => item.severity === "moderate").length}
                  label="Moderate"
                  color="bg-orange-50"
                />
                <SummaryStat
                  count={record.items.filter((item) => item.severity === "mild").length}
                  label="Mild"
                  color="bg-yellow-50"
                />
                <SummaryStat
                  count={record.items.filter((item) => item.status === "active").length}
                  label="Active"
                  color="bg-yellow-50"
                />
                <SummaryStat
                  count={record.items.filter((item) => item.status === "well managed").length}
                  label="Well Managed"
                  color="bg-green-50"
                />
                <SummaryStat
                  count={record.items.filter((item) => item.status === "resolved").length}
                  label="Resolved"
                  color="bg-blue-50"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-100 px-6 py-4 rounded-b-lg">
          <div className="flex justify-between items-center text-sm text-gray-600">
            <div>
              <span className="font-medium">Record ID:</span> {record.id} |{" "}
              <span className="font-medium">Prepared:</span> {formatDate(record.created_at)}
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors duration-200 font-medium shadow-sm w-full sm:w-auto"
            >
              Close Record
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChronicConditionDetail;
