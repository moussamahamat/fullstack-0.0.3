import React from "react";
import { useSelector } from 'react-redux';
import { shouldShowRestrictedMedicalComponents } from '../utils/roleUtils';
import {
  ArrowsUpDownIcon,
  UserIcon,
  CalendarDaysIcon,
  BeakerIcon,
  CpuChipIcon,
  ShieldCheckIcon,
  HeartIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  DocumentTextIcon,
  PlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from "@heroicons/react/24/solid";

// Helper Functions (copied from PatientHistoryTable)
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateString));
  } catch {
    return "Invalid Date";
  }
};

const formatName = (firstName, lastName) => {
  const fullName = [firstName, lastName]
    .filter((name) => name && typeof name === "string")
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(" ");
  return fullName || "N/A";
};

const formatPrescriptionsCount = (prescriptions) => {
  if (!Array.isArray(prescriptions) || prescriptions.length === 0) return 0;
  return prescriptions.reduce((total, prescription) => {
    return total + (prescription.medications ? prescription.medications.length : 0);
  }, 0);
};

const formatAllergiesCount = (allergies) => {
  if (!Array.isArray(allergies) || allergies.length === 0) return 0;
  return allergies.reduce((total, group) => {
    return total + (group.allergy_items ? group.allergy_items.length : 0);
  }, 0);
};

const formatChronicConditionsCount = (chronic_conditions) => {
  if (!Array.isArray(chronic_conditions) || chronic_conditions.length === 0) return 0;
  return chronic_conditions.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const formatSurgicalHistoryCount = (surgical_history) => {
  if (!Array.isArray(surgical_history) || surgical_history.length === 0) return 0;
  return surgical_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const formatVitalSignsCount = (vital_signs) => {
  if (!Array.isArray(vital_signs) || vital_signs.length === 0) return 0;
  return vital_signs.length;
};

const formatFamilyHistoryCount = (family_history) => {
  if (!Array.isArray(family_history) || family_history.length === 0) return 0;
  return family_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const getLatestAppointmentDate = (appointments) => {
  if (!Array.isArray(appointments) || appointments.length === 0) return null;
  return appointments.reduce((latest, appt) => {
    const apptDate = new Date(appt.date);
    return !latest || apptDate > new Date(latest) ? appt.date : latest;
  }, null);
};

// Constants - will be filtered based on user role
const ALL_TABLE_HEADERS = [
  { key: "patient_name", label: "Patient", sortable: true, restricted: false },
  { key: "family_history_count", label: "Family History", sortable: true, restricted: true },
  { key: "latest_appointment_date", label: "Latest Visit", sortable: true, restricted: false },
  { key: "prescriptions_count", label: "Medications", sortable: true, restricted: true },
  { key: "lab_results_count", label: "Lab Count", sortable: true, restricted: true },
  { key: "vital_signs_count", label: "Vitals", sortable: true, restricted: true },
  { key: "allergies_count", label: "Allergies", sortable: true, restricted: true },
  { key: "chronic_conditions_count", label: "Chronic C", sortable: true, restricted: true },
  { key: "surgical_history_count", label: "Surgeries", sortable: true, restricted: true },
  { key: "actions", label: "Actions", sortable: false, restricted: false },
];

// Generate table headers based on user permissions
const getTableHeaders = (canAccessSensitiveData) => {
  return ALL_TABLE_HEADERS.filter(header => !header.restricted || canAccessSensitiveData);
};

const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];

// Helper function to render table cells based on permissions
const renderTableCell = (header, medical, canAccessSensitiveData, handlers) => {
  const { key } = header;
  
  // If data is restricted and user cannot access it, return empty cell
  if (header.restricted && !canAccessSensitiveData) {
    return (
      <td key={key} className="px-4 py-4">
        <div className="text-sm text-gray-400 italic">
          Access Restricted
        </div>
      </td>
    );
  }
  
  switch (key) {
    case "patient_name":
      return (
        <td
          key={key}
          className="px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors"
          onClick={() => handlers.onPatientClick(medical)}
          title="Click to view patient details"
        >
          <div className="flex items-center max-w-[150px] truncate">
            <div className="w-6 h-6 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center flex-shrink-0 mr-2">
              <span className="text-white font-semibold text-xs">
                {medical.first_name?.charAt(0)?.toUpperCase() || "N"}
              </span>
            </div>
            <div className="text-sm text-gray-900 font-light truncate">
              {formatName(medical.first_name, medical.last_name)}
            </div>
          </div>
        </td>
      );
      
    case "family_history_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onFamilyHistoryClick(medical.family_history, medical)}
          title={canAccessSensitiveData ? "Click to view family history details" : "Access restricted"}
        >
          <div className="flex items-center max-w-[120px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <UserGroupIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatFamilyHistoryCount(medical.family_history)}
            </div>
          </div>
        </td>
      );
      
    case "latest_appointment_date":
      return (
        <td
          key={key}
          className="px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors"
          onClick={() => handlers.onAppointmentClick(medical.appointments, medical)}
          title="Click to view appointments"
        >
          <div className="flex items-center max-w-[120px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <CalendarDaysIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatDate(getLatestAppointmentDate(medical.appointments))}
            </div>
          </div>
        </td>
      );
      
    case "prescriptions_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onPrescriptionClick(medical.prescriptions, medical)}
          title={canAccessSensitiveData ? "Click to view prescriptions" : "Access restricted"}
        >
          <div className="flex items-center max-w-[80px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <CpuChipIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatPrescriptionsCount(medical.prescriptions)}
            </div>
          </div>
        </td>
      );
      
    case "lab_results_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onLabClick(medical.lab_results, medical)}
          title={canAccessSensitiveData ? "Click to view lab results" : "Access restricted"}
        >
          <div className="flex items-center max-w-[80px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <BeakerIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {medical.lab_results?.length || 0}
            </div>
          </div>
        </td>
      );
      
    case "vital_signs_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onVitalSignsClick(medical.vital_signs, medical)}
          title={canAccessSensitiveData ? "Click to view vital signs" : "Access restricted"}
        >
          <div className="flex items-center max-w-[80px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <UserIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatVitalSignsCount(medical.vital_signs)}
            </div>
          </div>
        </td>
      );
      
    case "allergies_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onAllergyClick(medical.allergies, medical)}
          title={canAccessSensitiveData ? "Click to view allergies" : "Access restricted"}
        >
          <div className="flex items-center max-w-[80px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatAllergiesCount(medical.allergies)}
            </div>
          </div>
        </td>
      );
      
    case "chronic_conditions_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onChronicConditionsClick(medical.chronic_conditions, medical)}
          title={canAccessSensitiveData ? "Click to view chronic conditions" : "Access restricted"}
        >
          <div className="flex items-center max-w-[80px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <HeartIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatChronicConditionsCount(medical.chronic_conditions)}
            </div>
          </div>
        </td>
      );
      
    case "surgical_history_count":
      return (
        <td
          key={key}
          className={canAccessSensitiveData ? "px-4 py-4 cursor-pointer hover:bg-emerald-50 transition-colors" : "px-4 py-4"}
          onClick={() => canAccessSensitiveData && handlers.onSurgicalHistoryClick(medical.surgical_history, medical)}
          title={canAccessSensitiveData ? "Click to view surgical history" : "Access restricted"}
        >
          <div className="flex items-center max-w-[80px] truncate">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
              <ClipboardDocumentListIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-sm text-gray-600 truncate">
              {formatSurgicalHistoryCount(medical.surgical_history)}
            </div>
          </div>
        </td>
      );
      
    case "actions":
      return (
        <td key={key} className="px-4 py-4 text-right">
          <div className="flex items-center justify-end space-x-2">
            <button
              onClick={() => handlers.onView(medical)}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label="View Medical Record"
              title="View Medical Record"
            >
              <EyeIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => handlers.onEdit(medical)}
              disabled
              aria-disabled="true"
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:pointer-events-none"
              aria-label="Edit Medical Record"
              title="Edit disabled"
            >
              <PencilSquareIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => handlers.onDelete(medical)}
              disabled
              aria-disabled="true"
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:pointer-events-none"
              aria-label="Delete Medical Record"
              title="Delete disabled"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        </td>
      );
      
    default:
      return <td key={key} className="px-4 py-4">—</td>;
  }
};

// Main Table Component
export const MedicalRecordTable = ({
  records,
  sortConfig,
  searchTerm,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onSort,
  onPageChange,
  onItemsPerPageChange,
  onCreateNew,
  // Click handlers
  onPatientClick,
  onAppointmentClick,
  onPrescriptionClick,
  onLabClick,
  onAllergyClick,
  onChronicConditionsClick,
  onSurgicalHistoryClick,
  onVitalSignsClick,
  onFamilyHistoryClick,
  // Action handlers
  onView,
  onEdit,
  onDelete
}) => {
  // Get user role to determine access permissions
  const user = useSelector((state) => state.auth.user);
  const canAccessSensitiveData = shouldShowRestrictedMedicalComponents(user);
  
  // Get filtered table headers based on user permissions
  const TABLE_HEADERS = getTableHeaders(canAccessSensitiveData);
  const goToPage = (page) => {
    onPageChange(Math.max(1, Math.min(page, totalPages)));
  };

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(totalPages);
  const goToPrevPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 table-auto">
          <thead className="bg-gray-50">
            <tr>
              {TABLE_HEADERS.map((header) => (
                <th
                  key={header.key}
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
                >
                  <div className="flex items-center">
                    {header.label}
                    {header.sortable && (
                      <button
                        onClick={() => onSort(header.key)}
                        className="ml-1 focus:outline-none"
                      >
                        <ArrowsUpDownIcon className="h-4 w-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {records.length === 0 ? (
              <tr>
                <td colSpan={TABLE_HEADERS.length} className="px-4 py-12 text-center">
                  <div className="text-center">
                    <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-semibold text-gray-900">No medical records found</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {searchTerm ? "Try adjusting your search terms." : "Get started by creating a new medical record."}
                    </p>
                    {!searchTerm && (
                      <div className="mt-6">
                        <button
                          onClick={onCreateNew}
                          disabled
                          aria-disabled="true"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:pointer-events-none"
                          title="Add disabled"
                        >
                          <PlusIcon className="h-4 w-4" />
                          <span>Add Medical Record</span>
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              records.map((medical) => {
                const handlers = {
                  onPatientClick,
                  onAppointmentClick,
                  onPrescriptionClick,
                  onLabClick,
                  onAllergyClick,
                  onChronicConditionsClick,
                  onSurgicalHistoryClick,
                  onVitalSignsClick,
                  onFamilyHistoryClick,
                  onView,
                  onEdit,
                  onDelete
                };
                
                return (
                  <tr key={medical.id} className="hover:bg-gray-50 transition-colors duration-150">
                    {TABLE_HEADERS.map((header) => 
                      renderTableCell(header, medical, canAccessSensitiveData, handlers)
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {records.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-2 mb-4 sm:mb-0">
            <span className="text-sm text-gray-700">
              Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
              <span className="font-medium">
                {Math.min(currentPage * itemsPerPage, totalItems)}
              </span>{' '}
              of <span className="font-medium">{totalItems}</span> results
            </span>

            <select
              value={itemsPerPage}
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
              className="text-sm border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
            >
              {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option} per page
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={goToFirstPage}
              disabled={currentPage === 1}
              className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="First page"
            >
              <ChevronDoubleLeftIcon className="h-4 w-4" />
            </button>
            <button
              onClick={goToPrevPage}
              disabled={currentPage === 1}
              className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Previous page"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>

            <div className="flex items-center space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => goToPage(pageNum)}
                    className={`px-3 py-1 text-sm rounded-md ${
                      currentPage === pageNum
                        ? 'bg-emerald-600 text-white'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              {totalPages > 5 && currentPage < totalPages - 2 && (
                <span className="px-2 text-gray-500">...</span>
              )}

              {totalPages > 5 && currentPage < totalPages - 2 && (
                <button
                  onClick={() => goToPage(totalPages)}
                  className={`px-3 py-1 text-sm rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`}
                >
                  {totalPages}
                </button>
              )}
            </div>

            <button
              onClick={goToNextPage}
              disabled={currentPage === totalPages || totalPages === 0}
              className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Next page"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
            <button
              onClick={goToLastPage}
              disabled={currentPage === totalPages || totalPages === 0}
              className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Last page"
            >
              <ChevronDoubleRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};