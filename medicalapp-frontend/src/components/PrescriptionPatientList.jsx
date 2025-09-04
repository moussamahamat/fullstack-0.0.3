import React, { useState, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  useGetPrescriptionsQuery,
  useDeletePrescriptionMutation,
} from "../store/slices/prescriptionApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CalendarDaysIcon,
  BeakerIcon,
  ExclamationCircleIcon,
  DocumentTextIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import PrescriptionCreate from "./PrescriptionCreate";
import PrescriptionDetail from "./PrescriptionDetail";
import PrescriptionUpdate from "./PrescriptionUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import { format } from "date-fns";

// Constants
const SEARCH_FIELDS = [
  "patientName",
  "doctorName",
  "prescription_number",
  "medications.medication",
  "medications.dosage",
  "medications.instructions",
  "createdAt",
];

const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Utility functions
const capitalizeFirst = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const getMedicationTypeColor = (medication) => {
  const med = medication.toLowerCase();
  if (med.includes("antibiotic") || med.includes("penicillin") || med.includes("amoxicillin")) {
    return "bg-red-100 text-red-800 border-red-200";
  } else if (med.includes("pain") || med.includes("ibuprofen") || med.includes("acetaminophen")) {
    return "bg-amber-100 text-amber-800 border-amber-200";
  } else if (med.includes("vitamin") || med.includes("supplement")) {
    return "bg-green-100 text-green-800 border-green-200";
  }
  return "bg-blue-100 text-blue-800 border-blue-200";
};

const getFrequencyIcon = (frequency) => {
  const freq = frequency.toLowerCase();
  if (freq.includes("daily") || freq.includes("once")) return "1x";
  if (freq.includes("twice") || freq.includes("2")) return "2x";
  if (freq.includes("three") || freq.includes("3")) return "3x";
  return freq.charAt(0).toUpperCase();
};

const getDurationStatus = (days) => {
  if (days <= 7) return { color: "bg-green-100 text-green-800 border-green-200", label: "Short-term" };
  if (days <= 30) return { color: "bg-amber-100 text-amber-800 border-amber-200", label: "Medium-term" };
  return { color: "bg-red-100 text-red-800 border-red-200", label: "Long-term" };
};

const PrescriptionPatientList = () => {
  const { data: prescriptions, isLoading, error } = useGetPrescriptionsQuery();
  const { data: users = [], isLoading: isLoadingUsers } = useGetUsersQuery();
  const [deletePrescription] = useDeletePrescriptionMutation();

  // Get user role for permissions
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  const isPatient = userRole === 'patient';

  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Map users to names
  const getUserName = useCallback(
    (userId) => {
      const user = users.find((u) => u.id === userId);
      return user ? `${user.first_name} ${user.last_name}` : "Unknown";
    },
    [users]
  );

  // Format date utility
  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), "MMM dd, yyyy");
    } catch {
      return "Invalid Date";
    }
  };

  // Enhance prescriptions for search
  const enhancedPrescriptions = useMemo(() => {
    if (!prescriptions) return [];
    return prescriptions.map((prescription) => ({
      ...prescription,
      patientName: getUserName(prescription.patient),
      doctorName: getUserName(prescription.doctor),
      createdAt: formatDate(prescription.created_at),
    }));
  }, [prescriptions, getUserName]);

  // Search and Filter
  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    enhancedPrescriptions,
    SEARCH_FIELDS
  );

  // Pagination logic
  const totalItems = filteredData?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const currentItems = useMemo(() => {
    return filteredData?.slice(startItem - 1, endItem) || [];
  }, [filteredData, startItem, endItem]);

  // Delete confirmation
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  // Handlers
  const handleDelete = useCallback(
    (prescription) => {
      openDeleteConfirmation({
        title: "Delete Prescription",
        message: "Are you sure you want to delete this prescription? This action cannot be undone.",
        itemName: `Prescription ${prescription.prescription_number} for ${getUserName(prescription.patient)}`,
        confirmText: "Delete",
        cancelText: "Cancel",
        loadingMessage: "Deleting prescription...",
        successMessage: "Prescription deleted successfully",
        errorMessage: "Failed to delete prescription",
        onDelete: () => deletePrescription(prescription.id).unwrap(),
      });
    },
    [deletePrescription, openDeleteConfirmation, getUserName]
  );

  const handleViewDetail = useCallback((prescription) => {
    setSelectedPrescription(prescription);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((prescription) => {
    setSelectedPrescription(prescription);
    setUpdateOpen(true);
  }, []);

  const closeModals = useCallback(() => {
    setCreateOpen(false);
    setDetailOpen(false);
    setUpdateOpen(false);
    setSelectedPrescription(null);
  }, []);

  const toggleRowExpansion = useCallback((prescriptionId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [prescriptionId]: !prev[prescriptionId],
    }));
  }, []);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleItemsPerPageChange = useCallback((value) => {
    setItemsPerPage(Number(value));
    setCurrentPage(1); // Reset to first page when items per page changes
  }, []);

  // Medication Card Component
  const MedicationCard = ({ medication, index }) => {
    const durationStatus = getDurationStatus(medication.duration_days);
    const typeColor = getMedicationTypeColor(medication.medication);
    const frequencyIcon = getFrequencyIcon(medication.frequency);

    return (
      <div className="bg-white rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors duration-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center">
                <BeakerIcon className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${typeColor}`}>
                  {medication.medication}
                </span>
                <p className="text-xs text-gray-500 mt-1">Medication #{index + 1}</p>
              </div>
            </div>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${durationStatus.color}`}>
              {durationStatus.label}
            </span>
          </div>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Dosage</p>
            <p className="text-sm font-medium text-gray-600">{medication.dosage || "Not specified"}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Frequency</p>
            <p className="text-sm font-medium text-gray-600">
              {medication.frequency} ({frequencyIcon})
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Duration</p>
            <p className="text-sm font-medium text-gray-600">{medication.duration_days} days</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Status</p>
            <p className="text-sm font-medium text-green-600">{medication.is_expired ? "Expired" : "Active"}</p>
          </div>
        </div>
        {medication.instructions && (
          <div className="p-4 border-t border-gray-100">
            <div className="flex items-start gap-2">
              <ExclamationCircleIcon className="h-4 w-4 text-green-600 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Instructions</p>
                <p className="text-sm text-gray-600 capitalize">{medication.instructions}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Cell Components
  const PrescriptionNumberCell = ({ prescription }) => (
    <div className="flex items-center gap-3">
      <div className="w-6 h-6 to-emerald-700 rounded-xl flex items-center justify-center">
        <DocumentTextIcon className="h-8 w-8 text-green-700" />
      </div>
      <div>
        <p className="text-sm font-medium text-gray-600 font-mono">{prescription.prescription_number}</p>
        <p className="text-xs text-gray-500">Prescription ID</p>
      </div>
    </div>
  );

  const PatientCell = ({ prescription }) => {
    const patientName = getUserName(prescription.patient);
    return (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
          <span className="text-white font-medium text-sm">
            {capitalizeFirst(patientName)?.[0] || "P"}
          </span>
        </div>
        <p className="text-sm font-medium text-gray-600 capitalize">{patientName}</p>
      </div>
    );
  };

  const DoctorCell = ({ prescription }) => (
    <div className="flex items-center gap-3">
      {prescription.doctor ? (
        <div className="flex items-center">
          <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
          <div>
            <p className="text-sm font-medium text-gray-600 capitalize">{getUserName(prescription.doctor)}</p>
            <p className="text-xs text-gray-500">Prescribing Doctor</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500 italic">No doctor assigned</p>
      )}
    </div>
  );

  const CreatedAtCell = ({ prescription }) => (
    <div className="flex items-center gap-3">
      <CalendarDaysIcon className="h-4 w-4 text-green-600" />
      <div>
        <p className="text-sm font-medium text-gray-600">{formatDate(prescription.created_at)}</p>
        <p className="text-xs text-gray-500">Created</p>
      </div>
    </div>
  );

  const MedicationsCell = ({ prescription }) => (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <BeakerIcon className="h-4 w-4 text-green-600" />
        <div>
          <p className="text-sm font-medium text-gray-600">
            {prescription.medications?.length || 0} Medication{prescription.medications?.length !== 1 ? "s" : ""}
          </p>
          <p className="text-xs text-gray-500">{prescription.medications?.length > 0 ? "View details" : "No medications"}</p>
        </div>
      </div>
      {prescription.medications?.length > 0 && (
        <button
          onClick={() => toggleRowExpansion(prescription.id)}
          className="flex items-center gap-1 px-2 py-1 text-sm text-green-600 hover:bg-green-50 rounded-md"
          aria-label={expandedRows[prescription.id] ? "Hide medications" : "Show medications"}
        >
          {expandedRows[prescription.id] ? (
            <>
              <ChevronUpIcon className="h-4 w-4" />
              <span>Hide</span>
            </>
          ) : (
            <>
              <ChevronDownIcon className="h-4 w-4" />
              <span>Show</span>
            </>
          )}
        </button>
      )}
    </div>
  );

  const ActionButtons = ({ prescription }) => (
    <div className="flex items-center justify-end gap-2">
      <button
        onClick={() => handleViewDetail(prescription)}
        className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-md"
        aria-label="View prescription details"
        title="View Details"
      >
        <EyeIcon className="h-4 w-4" />
      </button>
      <button
        onClick={() => handleEdit(prescription)}
        className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-md"
        aria-label="Edit prescription"
        title="Edit Prescription"
      >
        <PencilSquareIcon className="h-4 w-4" />
      </button>
      <button
        onClick={() => handleDelete(prescription)}
        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md"
        aria-label="Delete prescription"
        title="Delete Prescription"
      >
        <TrashIcon className="h-4 w-4" />
      </button>
    </div>
  );

  // Loading State
  if (isLoading || isLoadingUsers) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-green-600 mb-4"></div>
          <p className="text-gray-600 font-medium">Loading prescriptions...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl p-6 shadow-2xl border border-gray-100 text-center">
          <ExclamationCircleIcon className="h-4 w-4 text-red-600 mx-auto mb-2" />
          <p className="text-gray-600 font-medium mb-2">Failed to load prescriptions</p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center">
              <ClipboardDocumentListIcon className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-600">Prescription Management</h1>
              <p className="text-sm text-gray-600">Manage patient prescriptions and medications</p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <MagnifyingGlassIcon className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by patient, doctor, prescription number, or medication..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm text-gray-600"
                aria-label="Search prescriptions"
              />
            </div>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 shadow-sm hover:shadow-md"
              aria-label="Create new prescription"
            >
              <PlusIcon className="h-5 w-5" />
              Add Prescription
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <PrescriptionCreate closeModal={closeModals} />}
      {isDetailOpen && <PrescriptionDetail prescription={selectedPrescription} onClose={closeModals} />}
      {isUpdateOpen && <PrescriptionUpdate prescription={selectedPrescription} closeModal={closeModals} />}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        {...deleteConfig}
      />

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Patient</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Prescription Number</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Doctor</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Created At</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Medications</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {currentItems.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center">
                  <ClipboardDocumentListIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600 font-medium mb-2">
                    {searchTerm ? "No matching prescriptions found" : "No prescriptions available"}
                  </p>
                  {!searchTerm && !isPatient && (
                    <button
                      onClick={() => setCreateOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-lg hover:from-emerald-700 hover:to-emerald-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200"
                    >
                      <PlusIcon className="h-5 w-5" />
                      Create Prescription
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              currentItems.map((prescription) => (
                <React.Fragment key={prescription.id}>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4"><PatientCell prescription={prescription} /></td>
                    <td className="px-6 py-4"><PrescriptionNumberCell prescription={prescription} /></td>
                    <td className="px-6 py-4"><DoctorCell prescription={prescription} /></td>
                    <td className="px-6 py-4"><CreatedAtCell prescription={prescription} /></td>
                    <td className="px-6 py-4"><MedicationsCell prescription={prescription} /></td>
                    <td className="px-6 py-4"><ActionButtons prescription={prescription} /></td>
                  </tr>
                  {expandedRows[prescription.id] && prescription.medications?.length > 0 && (
                    <tr>
                      <td colSpan="6" className="px-6 py-4 bg-gray-50">
                        <div className="space-y-4">
                          {prescription.medications.map((medication, index) => (
                            <MedicationCard key={medication.id} medication={medication} index={index} />
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-white border-t border-gray-100">
            <div className="flex-1 flex items-center justify-between sm:justify-start gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-700">
                  Showing <span className="font-medium">{startItem}</span> to <span className="font-medium">{endItem}</span> of{' '}
                  <span className="font-medium">{totalItems}</span> results
                </span>

                <select
                  value={itemsPerPage}
                  onChange={(e) => handleItemsPerPageChange(e.target.value)}
                  className="text-sm border-gray-200 rounded-md focus:ring-green-500 focus:border-green-500"
                >
                  {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option} per page
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-3 py-1 rounded-md ${currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'}`}
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1 rounded-md ${currentPage === page ? 'bg-green-50 text-green-600 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-3 py-1 rounded-md ${currentPage === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'}`}
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrescriptionPatientList;
