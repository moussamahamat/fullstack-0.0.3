import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  ArrowPathIcon,
  HeartIcon,
  TagIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const FamilyMedicalHistoryDetail = ({ familyMedicalHistory, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!familyMedicalHistory) return null;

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

  const DetailItem = ({ icon: Icon = InformationCircleIcon, label, value, children, isImportant = false }) => (
    <div className="flex items-start gap-4 p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200">
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
          <Icon className={`h-4 w-4 ${isImportant ? 'text-emerald-700' : 'text-emerald-600'}`} aria-hidden="true" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <span className="text-xs text-gray-500 uppercase tracking-wider font-medium block mb-1">{label}</span>
        <div className={`text-sm font-medium capitalize ${isImportant ? 'text-emerald-700' : 'text-gray-700'}`}>
          {children || (value || <span className="text-gray-400 italic">Not specified</span>)}
        </div>
      </div>
    </div>
  );

  const SectionCard = ({ title, icon: Icon, children }) => (
    <div className="bg-white rounded-xl">
      <div className="px-6 py-4 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center">
          <Icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      </div>
      <div className="px-6 pb-6">{children}</div>
    </div>
  );

  const FamilyMemberCard = ({ member, index, isLast }) => {
    const getStatusBadge = (isDeceased) => (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
          isDeceased ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
        }`}
      >
        <div className={`w-1.5 h-1.5 rounded-full mr-1 ${isDeceased ? "bg-red-400" : "bg-green-400"}`}></div>
        {isDeceased ? "Deceased" : "Living"}
      </span>
    );

    const getRelationshipBadge = (relationship) => {
      const colors = {
        mother: "bg-blue-100 text-blue-800",
        father: "bg-blue-100 text-blue-800",
        sister: "bg-green-100 text-green-800",
        brother: "bg-green-100 text-green-800",
        maternal_grandmother: "bg-purple-100 text-purple-800",
        maternal_grandfather: "bg-purple-100 text-purple-800",
        paternal_grandmother: "bg-purple-100 text-purple-800",
        paternal_grandfather: "bg-purple-100 text-purple-800",
        aunt: "bg-yellow-100 text-yellow-800",
        uncle: "bg-yellow-100 text-yellow-800",
        cousin: "bg-indigo-100 text-indigo-800",
        other: "bg-gray-100 text-gray-800",
      };

      const colorClass = colors[relationship?.toLowerCase()] || colors.other;

      return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
          {relationship ? relationship.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase()) : "Other"}
        </span>
      );
    };

    return (
      <div className="bg-white-50 rounded-md p-4 space-y-2 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              Family Member #{index + 1}
            </span>
            {getRelationshipBadge(member.relationship)}
          </div>
          {getStatusBadge(member.is_deceased)}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <DetailItem
            icon={ExclamationCircleIcon}
            label="Medical Condition"
            value={member.condition}
            isImportant={true}
          />
          <DetailItem
            icon={ClockIcon}
            label="Age of Onset"
            value={member.age_of_onset ? `${member.age_of_onset} years old` : null}
          />
          {member.is_deceased && (
            <DetailItem
              icon={HeartIcon}
              label="Cause of Death"
              value={member.cause_of_death}
              isImportant={true}
            />
          )}
          <DetailItem icon={ClockIcon} label="Record Date" value={formatDate(member.created_at)} />
        </div>

        {member.notes && (
          <div className="bg-white rounded-xl p-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 rounded-lg bg-green-100 flex items-center justify-center">
                <ClipboardDocumentListIcon className="h-4 w-4 text-green-600" />
              </div>
              <span className="text-sm font-medium text-gray-900">Clinical Notes</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed pl-8">{member.notes}</p>
          </div>
        )}

        {!isLast && <div className="h-6"></div>}
      </div>
    );
  };

  const SummaryStat = ({ count, label, color }) => (
    <div className={`text-center p-2 rounded-lg ${color}`}>
      <div className="text-lg font-semibold text-gray-800">{count}</div>
      <div className="text-xs text-gray-600 uppercase tracking-wide mt-1">{label}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl rounded-xl max-h-[90vh] flex flex-col"
        role="dialog"
        aria-labelledby="modal-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="relative bg-white px-8 py-4 rounded-t-xl shadow-sm">
          <button
            onClick={onClose}
            className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors duration-200"
            aria-label="Close modal"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
          <div className="flex items-start gap-2">
            <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center">
              <HeartIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <div>
              <h1 id="modal-title" className="text-sm font-semibold text-gray-900 mb-1">
                Family Medical History
              </h1>
              <p className="text-gray-600 mb-2 text-xs">Comprehensive genetic and health records</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 px-8 py-6  space-y-4">
          {/* Patient Information */}
          <SectionCard title="Patient Information" icon={UserIcon}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <DetailItem
                icon={UserIcon}
                label="Patient Full Name"
                value={familyMedicalHistory.patient_name || "Unknown Patient"}
              />
              <DetailItem
                icon={UserIcon}
                label="Attending Doctor"
                value={familyMedicalHistory.doctor_name || "Not assigned"}
              />
              <DetailItem
                icon={InformationCircleIcon}
                label="Total Family Members"
                value={`${familyMedicalHistory.items?.length || 0} recorded`}
              />
            </div>
          </SectionCard>

          {/* Family Members */}
          {familyMedicalHistory.items && familyMedicalHistory.items.length > 0 && (
            <SectionCard title="Family Medical Records" icon={ClipboardDocumentListIcon}>
              <div className="space-y-4">
                {familyMedicalHistory.items.map((member, index) => (
                  <FamilyMemberCard
                    key={member.id || index}
                    member={member}
                    index={index}
                    isLast={index === familyMedicalHistory.items.length - 1}
                  />
                ))}
              </div>
            </SectionCard>
          )}

          {/* Medical Summary */}
          {familyMedicalHistory.items && familyMedicalHistory.items.length > 0 && (
            <SectionCard title="Medical Summary" icon={ExclamationCircleIcon}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryStat
                  count={familyMedicalHistory.items.filter((item) => item.condition).length}
                  label="Total Conditions"
                  color="bg-blue-50"
                />
                <SummaryStat
                  count={familyMedicalHistory.items.filter((item) => !item.is_deceased).length}
                  label="Living Members"
                  color="bg-green-50"
                />
                <SummaryStat
                  count={familyMedicalHistory.items.filter((item) => item.is_deceased).length}
                  label="Deceased Members"
                  color="bg-red-50"
                />
              </div>
            </SectionCard>
          )}

          {/* Record Information */}
          <SectionCard title="Record Information" icon={ClockIcon}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <DetailItem
                icon={ClockIcon}
                label="Created"
                value={formatDate(familyMedicalHistory.created_at, true)}
              />
              <DetailItem
                icon={ArrowPathIcon}
                label="Last Updated"
                value={formatDate(familyMedicalHistory.updated_at, true)}
              />
              <DetailItem
                icon={TagIcon}
                label="Record ID"
                value={
                  <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                    {familyMedicalHistory.id}
                  </span>
                }
              />
            </div>
          </SectionCard>

          {/* Medical Safety Guidelines */}
          <SectionCard title="Family History Clinical Guidelines" icon={InformationCircleIcon}>
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h5 className="font-semibold text-blue-900 mb-4 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <ClipboardDocumentListIcon className="h-5 w-5 text-blue-600" />
                    </div>
                    Risk Assessment Protocol
                  </h5>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Evaluate genetic predisposition patterns across generations</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Identify familial disease clustering and inheritance patterns</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Recommend preventive screening based on family history</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Develop early intervention and monitoring strategies</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h5 className="font-semibold text-blue-900 mb-4 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <HeartIcon className="h-5 w-5 text-blue-600" />
                    </div>
                    Ongoing Health Management
                  </h5>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Maintain updated family health documentation</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Provide targeted lifestyle modification guidance</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Ensure awareness of hereditary condition risks</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0"></div>
                      <span className="text-gray-700">Coordinate genetic counseling when indicated</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Footer */}
        <div className="bg-white px-6 py-4 rounded-b-xl">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <InformationCircleIcon className="h-4 w-4" aria-hidden="true" />
              <span>Medical information is confidential and HIPAA protected</span>
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors duration-200 font-medium"
            >
              Close Record
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FamilyMedicalHistoryDetail;
