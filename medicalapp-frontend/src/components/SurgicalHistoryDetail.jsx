import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  CalendarIcon,
  BuildingOfficeIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ArrowPathIcon,
  ClipboardIcon,
  ClockIcon,
  DocumentTextIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";

const SurgicalHistoryDetail = React.memo(({ surgery, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!surgery || !surgery.items || surgery.items.length === 0) return null;

  const formatDate = (date, includeTime = false) => {
    if (!date) return "N/A";
    try {
      const options = includeTime
        ? { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
        : { year: "numeric", month: "long", day: "numeric" };
      return new Date(date).toLocaleString("en-US", options);
    } catch (error) {
      console.error("Date formatting error:", error);
      return "Invalid date";
    }
  };

  const DetailItem = ({ icon: Icon = InformationCircleIcon, label, value, children, isImportant = false, isFullWidth = false }) => (
    <div className={`flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200 ${isFullWidth ? 'col-span-full' : ''}`}>
      <div className="flex-shrink-0 mt-0.5">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-100`}>
          <Icon className={`h-5 w-5 ${isImportant ? "text-green-600" : "text-emerald-600"}`} aria-hidden="true" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <span className="text-xs text-gray-500 uppercase tracking-wider font-medium block mb-1">{label}</span>
        <div className={`text-sm ${isImportant ? "text-gray-700 font-medium" : "text-gray-700"}`}>
          {children || (value || <span className="text-gray-400 italic">Not recorded</span>)}
          {isImportant && value && (
            <ExclamationTriangleIcon className="inline-block w-4 h-4 ml-2 text-green-500" />
          )}
        </div>
      </div>
    </div>
  );

  const TextFieldItem = ({ icon: Icon, label, value, isImportant = false }) => (
    <div className="py-2 px-4">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-100`}>
          <Icon className={`h-5 w-5 ${isImportant ? "text-green-600" : "text-green-600"}`} aria-hidden="true" />
        </div>
        <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">{label}</span>
        {isImportant && value && (
          <ExclamationTriangleIcon className="w-4 h-4 text-green-500" />
        )}
      </div>
      <div className={`text-sm leading-relaxed whitespace-pre-line ${
        isImportant ? "text-gray-700" : "text-gray-600"
      }`}>
        {value || <span className="text-gray-400 italic">Not recorded</span>}
      </div>
    </div>
  );

  const SectionCard = ({ title, icon: Icon, children, className = "" }) => (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-50 overflow-hidden ${className}`}>
      <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-3 bg-gradient-to-r from-gray-50 to-white">
        <Icon className="h-5 w-5 text-emerald-600" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );

  const SurgeryItemCard = ({ item, index, isLast }) => {
    const hasComplications = item.complications && item.complications.trim() !== "";
    const hasOutcome = item.outcome && item.outcome.trim() !== "";
    const hasIndication = item.indication && item.indication.trim() !== "";

    return (
      <div className={`rounded-lg space-y-4 bg-white`}>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-600 bg-white px-3 py-1 rounded-full">
            Procedure #{index + 1}
          </span>
          {hasComplications && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
              <ExclamationTriangleIcon className="w-3.5 h-3.5 mr-1.5" />
              Complications Noted
            </span>
          )}
        </div>

        {/* Basic Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <DetailItem
            icon={CalendarIcon}
            label="Procedure Date"
            value={formatDate(item.procedure_date)}
            isImportant
          />
          <DetailItem icon={BuildingOfficeIcon} label="Hospital / Facility" value={item.hospital} />
          <DetailItem icon={UserIcon} label="Surgeon" value={item.surgeon} />
          <DetailItem icon={ClockIcon} label="Record Created" value={formatDate(item.created_at)} />
          <DetailItem icon={ArrowPathIcon} label="Last Updated" value={formatDate(item.updated_at)} />
          <DetailItem
            icon={ClipboardDocumentListIcon}
            label="Procedure ID"
            value={<span className="font-mono text-xs">{item.id}</span>}
          />
        </div>

        {/* Medical Information */}
        <div className="space-y-3">
          {hasIndication && (
            <TextFieldItem
              icon={ClipboardIcon}
              label="Indication"
              value={item.indication}
              isImportant
            />
          )}

          {hasComplications && (
            <TextFieldItem
              icon={ExclamationTriangleIcon}
              label="Complications"
              value={item.complications}
              isImportant
            />
          )}

          {hasOutcome && (
            <TextFieldItem
              icon={ClipboardIcon}
              label="Outcome"
              value={item.outcome}
              isImportant={hasComplications}
            />
          )}

          {item.notes && (
            <TextFieldItem
              icon={DocumentTextIcon}
              label="Additional Notes"
              value={item.notes}
            />
          )}
        </div>

        {!isLast && <hr className="border-gray-100 my-4" />}
      </div>
    );
  };

  const SummaryStat = ({ count, label, color, icon: Icon }) => {
    const bgColors = {
      emerald: "bg-emerald-50 border-emerald-100",
      green: "bg-gray-50 border-gray-100",
      blue: "bg-blue-50 border-blue-100",
      gray: "bg-gray-50 border-gray-100"
    };

    const textColors = {
      emerald: "text-emerald-600",
      green: "text-gray-600",
      blue: "text-blue-600",
      gray: "text-gray-600"
    };

    return (
      <div className={`p-3 rounded-lg border ${bgColors[color]} flex items-center gap-3`}>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg ${bgColors[color].replace("50", "100")} flex items-center justify-center`}>
            <Icon className={`h-5 w-5 ${textColors[color]}`} />
          </div>
        )}
        <div>
          <div className="text-lg font-bold text-gray-800">{count}</div>
          <div className="text-xs text-gray-600 uppercase tracking-wide mt-0.5">{label}</div>
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="surgical-history-title"
      >
        <motion.div
          ref={modalRef}
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white w-full max-w-6xl rounded-xl shadow-xl max-h-[90vh] flex flex-col overflow-hidden"
        >
        {/* Header */}
        <div className="relative bg-white px-6 py-4 shadow-sm">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-gray-600 hover:text-black hover:bg-gray-100 rounded-lg transition-colors duration-200"
            aria-label="Close modal"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <ClipboardDocumentListIcon className="h-6 w-6 text-green-700" aria-hidden="true" />
            </div>
            <div>
              <h3 id="surgical-history-title" className="text-sm font-semibold text-gray-900">
                Surgical History Records
              </h3>
              <p className="text-xs text-gray-700">
                Patient: {surgery.patient_name || "Unknown Patient"}
              </p>
            </div>
          </div>
        </div>
          {/* Content */}
          <div className="overflow-y-auto flex-1 p-6 space-y-6">
            {/* Patient Information */}
            <SectionCard title="Patient Information" icon={UserIcon}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 capitalize">
                <DetailItem
                  icon={UserIcon}
                  label="Patient Name"
                  value={surgery.patient_name || "Unknown Patient"}
                />
                <DetailItem
                  icon={UserIcon}
                  label="Attending Doctor"
                  value={surgery.doctor_name || "Not assigned"}
                />
                <DetailItem
                  icon={InformationCircleIcon}
                  label="Total Procedures"
                  value={`${surgery.items.length} recorded`}
                />
              </div>
            </SectionCard>

            {/* Surgical Procedures */}
            {surgery.items && surgery.items.length > 0 && (
              <SectionCard title="Surgical Procedures" icon={ClipboardDocumentListIcon} className="border-emerald-100">
                <div className="space-y-4">
                  {surgery.items.map((item, index) => (
                    <SurgeryItemCard
                      key={item.id || index}
                      item={item}
                      index={index}
                      isLast={index === surgery.items.length - 1}
                    />
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Summary Statistics */}
            {surgery.items && surgery.items.length > 0 && (
              <SectionCard title="Procedure Summary" icon={ExclamationCircleIcon}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <SummaryStat
                    count={surgery.items.length}
                    label="Total Procedures"
                    color="emerald"
                    icon={ClipboardDocumentListIcon}
                  />
                  <SummaryStat
                    count={surgery.items.filter((item) => item.complications && item.complications.trim() !== "").length}
                    label="With Complications"
                    color="green"
                    icon={ExclamationTriangleIcon}
                  />
                  <SummaryStat
                    count={surgery.items.filter((item) => item.outcome && item.outcome.trim() !== "").length}
                    label="With Outcome Records"
                    color="blue"
                    icon={ClipboardIcon}
                  />
                </div>
              </SectionCard>
            )}

            {/* Record Information */}
            <SectionCard title="Record Information" icon={ClockIcon}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <DetailItem
                  icon={ClockIcon}
                  label="Record Created"
                  value={formatDate(surgery.created_at, true)}
                />
                <DetailItem
                  icon={ArrowPathIcon}
                  label="Last Updated"
                  value={formatDate(surgery.updated_at, true)}
                />
                <DetailItem
                  icon={ClipboardDocumentListIcon}
                  label="Record ID"
                  value={<span className="font-mono text-xs">{surgery.id}</span>}
                />
              </div>
            </SectionCard>

            {/* Medical Safety Guidelines */}
            <SectionCard title="Medical Safety Guidelines" icon={InformationCircleIcon}>
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-700">
                  <div>
                    <h5 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                      <ClipboardIcon className="h-4 w-4" />
                      Pre-Operative Protocol
                    </h5>
                    <ul className="space-y-2 text-xs">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Patient identification verification</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Surgical site marking & confirmation</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Informed consent verification</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Anesthesia assessment & planning</span>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h5 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                      <ClockIcon className="h-4 w-4" />
                      Post-Operative Care
                    </h5>
                    <ul className="space-y-2 text-xs">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Continuous vital signs monitoring</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Pain assessment & management</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Surgical site evaluation</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                        <span>Recovery progress documentation</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-100">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <InformationCircleIcon className="h-4 w-4 text-gray-400" aria-hidden="true" />
                <span>Medical information is confidential and HIPAA protected</span>
              </div>
              <button
                onClick={onClose}
                className="px-6 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors duration-200 font-medium shadow-sm w-full sm:w-auto"
              >
                Close Records
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
});

SurgicalHistoryDetail.displayName = 'SurgicalHistoryDetail';

export default SurgicalHistoryDetail;
