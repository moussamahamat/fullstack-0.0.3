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
  ShieldExclamationIcon,
  BeakerIcon,
} from "@heroicons/react/24/outline";

const AllergyDetail = ({ record, onClose }) => {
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
        return "bg-amber-100 text-amber-800";
      case "mild":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeIcon = (type) => {
    switch (type?.toLowerCase()) {
      case "drug":
        return "💊";
      case "food":
        return "🍎";
      case "environmental":
        return "🌿";
      default:
        return "⚠️";
    }
  };

  const DetailItem = ({ icon: Icon = InformationCircleIcon, label, value, children, isImportant = false }) => (
    <div className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200">
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center">
          <Icon className={`h-4 w-4 ${isImportant ? 'text-emerald-700' : 'text-emerald-600'}`} aria-hidden="true" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <span className="text-xs text-gray-500 uppercase tracking-wider font-medium block mb-1">{label}</span>
        <div className={`text-sm capitalize ${isImportant ? 'text-gray-600' : 'text-gray-500'}`}>
          {children || (value || <span className="text-gray-400 italic">Not specified</span>)}
        </div>
      </div>
    </div>
  );

  const SectionCard = ({ title, icon: Icon, children }) => (
    <div className="bg-white rounded-lg">
      <div className="px-3 py-2 flex items-center gap-2">
        <div className="w-6 h-6 rounded-lg bg-emerald-100 flex items-center justify-center">
          <Icon className="h-3 w-3 text-emerald-600" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-gray-500">{title}</h3>
      </div>
      <div className="px-3 pb-4">{children}</div>
    </div>
  );

  const AllergyItem = ({ item, index, isLast }) => (
    <div className="bg-white rounded-lg p-4 space-y-4 border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            Allergy type #{index + 1}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            {getTypeIcon(item.allergy_type)} {item.allergy_type || "Unknown Type"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getSeverityColor(item.severity)}`}>
            <div className="w-1 h-1 rounded-full mr-1 bg-current opacity-60"></div>
            {(item.severity || "Unknown").toUpperCase()}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              item.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
            }`}
          >
            <div className={`w-1 h-1 rounded-full mr-1 ${item.is_active ? "bg-green-400" : "bg-gray-400"}`}></div>
            {item.is_active ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-1">
        <DetailItem
          icon={ExclamationTriangleIcon}
          label="Allergy Name"
          value={item.allergy_name}
          isImportant={true}
        />
        <DetailItem
          icon={BeakerIcon}
          label="Reaction Description"
          value={item.reaction_description}
          isImportant={true}
        />
        <DetailItem
          icon={CalendarDaysIcon}
          label="Date Discovered"
          value={formatDate(item.date_discovered)}
        />
        <DetailItem
          icon={ClockIcon}
          label="Record Created"
          value={formatDate(item.created_at)}
        />
      </div>

      {item.notes && (
        <div className="bg-white rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-3">
            <div className="w-4 h-4 rounded-lg bg-green-100 flex items-center justify-center">
              <ClipboardDocumentListIcon className="h-2.5 w-2.5 text-green-600" />
            </div>
            <span className="text-xs font-medium text-gray-500">Clinical Notes</span>
          </div>
          <p className="text-sm text-gray-500 leading-relaxed">{item.notes}</p>
        </div>
      )}

      {!isLast && <div className="h-6"></div>}
    </div>
  );

  const SummaryStat = ({ count, label }) => (
    <div className="text-center p-3 rounded-lg bg-white border border-gray-100 shadow-sm">
      <div className="text-base font-semibold text-gray-800">{count}</div>
      <div className="text-xs text-gray-600 uppercase tracking-wide mt-1">{label}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl rounded-lg max-h-[85vh] flex flex-col"
        role="dialog"
        aria-labelledby="modal-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="relative bg-white px-6 py-3 rounded-t-lg shadow-sm border-b border-gray-100">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors duration-200"
            aria-label="Close modal"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            </div>
            <div>
              <h1 id="modal-title" className="text-base font-semibold text-gray-800 mb-1">
                Patient Allergy
              </h1>
              <p className="text-gray-600 text-xs">Comprehensive allergy and reaction documentation</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 px-6 py-6 space-y-4">
          {/* Patient Information */}
          <SectionCard title="Patient Information" icon={UserIcon}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <DetailItem
                icon={UserIcon}
                label="Patient Name"
                value={record.patient_name || "Unknown Patient"}
                isImportant={true}
              />
              <DetailItem
                icon={UserIcon}
                label="Attending Doctor"
                value={record.doctor_name || "Not assigned"}
              />
              <DetailItem
                icon={CalendarDaysIcon}
                label="Record Date"
                value={formatDate(record.created_at)}
              />
              <DetailItem
                icon={ExclamationTriangleIcon}
                label="Total Allergies"
                value={`${record.allergy_items?.length || 0} documented`}
              />
            </div>
          </SectionCard>

          {/* Allergies */}
          {record.allergy_items && record.allergy_items.length > 0 && (
            <SectionCard title="Allergy Details" icon={ExclamationTriangleIcon}>
              <div className="space-y-4">
                {record.allergy_items.map((item, index) => (
                  <AllergyItem
                    key={item.id || index}
                    item={item}
                    index={index}
                    isLast={index === record.allergy_items.length - 1}
                  />
                ))}
              </div>
            </SectionCard>
          )}

          {/* Summary Statistics */}
          {record.allergy_items && record.allergy_items.length > 0 && (
            <SectionCard title="Allergy Summary" icon={ClipboardDocumentListIcon}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <SummaryStat
                  count={record.allergy_items.filter((item) => item.severity === "severe").length}
                  label="Severe"
                />
                <SummaryStat
                  count={record.allergy_items.filter((item) => item.severity === "moderate").length}
                  label="Moderate"
                />
                <SummaryStat
                  count={record.allergy_items.filter((item) => item.severity === "mild").length}
                  label="Mild"
                />
                <SummaryStat
                  count={record.allergy_items.filter((item) => item.is_active).length}
                  label="Active"
                />
              </div>
            </SectionCard>
          )}

          {/* Record Information */}
          <SectionCard title="Record Information" icon={ClockIcon}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <DetailItem
                icon={ClockIcon}
                label="Record Created"
                value={formatDate(record.created_at, true)}
              />
              <DetailItem
                icon={ArrowPathIcon}
                label="Last Updated"
                value={formatDate(record.updated_at, true)}
              />
              <DetailItem
                icon={TagIcon}
                label="Record ID"
                value={
                  <span className="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded">
                    {record.id}
                  </span>
                }
              />
            </div>
          </SectionCard>

          {/* Allergy Management Guidelines */}
          <SectionCard title="Allergy Management Guidelines" icon={ShieldExclamationIcon}>
            <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                    <div className="w-6 h-6 bg-red-100 rounded-lg flex items-center justify-center">
                      <ExclamationTriangleIcon className="h-4 w-4 text-red-600" />
                    </div>
                    Emergency Response Protocol
                  </h5>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Verify all medications and treatments before administration</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Have epinephrine auto-injector readily available for severe reactions</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Monitor for delayed allergic reactions during treatment</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Ensure all staff are aware of patient's allergy status</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h5 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                    <div className="w-6 h-6 bg-red-100 rounded-lg flex items-center justify-center">
                      <ShieldExclamationIcon className="h-4 w-4 text-red-600" />
                    </div>
                    Prevention & Management
                  </h5>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Update allergy records with any new reactions or discoveries</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Provide patient education on allergen avoidance strategies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Consider allergy testing for comprehensive identification</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full mt-1 flex-shrink-0"></div>
                      <span className="text-gray-500">Coordinate with allergist/immunologist when necessary</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Footer */}
        <div className="bg-white px-6 py-4 rounded-b-lg border-t border-gray-100">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 rounded-lg flex items-center justify-center">
                <InformationCircleIcon className="h-2.5 w-2.5 text-green-600" />
              </div>
              <div className="text-sm text-gray-600">
                <span className="font-medium">Record ID:</span>
                <span className="font-mono ml-1">{record.id}</span>
                <span className="mx-1.5">•</span>
                <span>Created: {formatDate(record.created_at)}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-sm"
            >
              Close Record
            </button>
          </div>
          <div className="mt-3 pt-3 text-xs text-gray-500 flex items-center gap-1.5 border-t border-gray-100">
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
            <span>Critical allergy information - verify before any medical intervention</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllergyDetail;
