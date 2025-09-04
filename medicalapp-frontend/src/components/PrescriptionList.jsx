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

const PrescriptionList = () => {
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
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Map users to names
  const getUserName = useCallback(
    (userId) => {
      // Handle paginated response - access results array
      const usersList = users?.results || users || [];
      if (!Array.isArray(usersList)) return "Unknown";
      const user = usersList.find((u) => u.id === userId);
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
    // Handle paginated response - access results array
    const prescriptionsList = prescriptions?.results || prescriptions || [];
    if (!Array.isArray(prescriptionsList)) return [];
    return prescriptionsList.map((prescription) => ({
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

  // Removed handleViewAllPrescriptions

  const closeModals = useCallback(() => {
    setCreateOpen(false);
    setDetailOpen(false);
    setUpdateOpen(false);
    setSelectedPrescription(null);
  }, []);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleItemsPerPageChange = useCallback((value) => {
    setItemsPerPage(Number(value));
    setCurrentPage(1); // Reset to first page when items per page changes
  }, []);

  // Cell Components
  const PrescriptionNumberCell = ({ prescription }) => (
    <div className="flex items-center gap-3">
      <div className="w-6 h-6 to-emerald-700 rounded-xl flex items-center justify-center">
        <DocumentTextIcon className="h-8 w-8 text-green-700" />
      </div>
      <div>
        <p className="text-sm font-medium text-gray-600 font-mono">{prescription.prescription_number}</p>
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
            <p className="text-sm text-gray-600 capitalize">{getUserName(prescription.doctor)}</p>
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
        <p className="text-sm text-gray-600">{formatDate(prescription.created_at)}</p>
      </div>
    </div>
  );

  const MedicationsCell = ({ prescription }) => {
    const medicationCount = prescription.medications?.length || 0;
    return (
      <div className="flex items-center gap-3">
        <BeakerIcon className="h-4 w-4 text-green-600" />
        <div>
          <p className="text-sm text-gray-600">
            {medicationCount} Medication{medicationCount !== 1 ? "s" : ""}
          </p>
        </div>
      </div>
    );
  };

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
      {/* Edit/Delete buttons - accessible to doctors, admins, and employees */}
      {(userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
        <>
          <button
            onClick={() => handleEdit(prescription)}
            className="p-2 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-md"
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
        </>
      )}
    </div>
  );

  // Loading State - Show skeleton instead of full screen loading
  if (isLoading || isLoadingUsers) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm animate-pulse">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
              <div className="h-6 bg-gray-200 rounded w-48"></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 bg-gray-200 rounded w-64"></div>
              <div className="h-10 bg-gray-200 rounded w-32"></div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {["Patient", "Doctor", "Status", "Medications", "Date", "Actions"].map((header, index) => (
                    <th key={index} className="px-4 py-3">
                      <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    {Array.from({ length: 6 }).map((_, colIndex) => (
                      <td key={colIndex} className="px-4 py-4">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
              <h1 className="text-lg font-normal text-gray-600">Prescription Management</h1>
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
            {!isPatient && (userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
              <button
                onClick={() => setCreateOpen(true)}
                className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create new prescription"
              >
                <PlusIcon className="h-5 w-5" />
                Add Prescription
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <PrescriptionCreate closeModal={closeModals} />}
      {isDetailOpen && <PrescriptionDetail prescription={selectedPrescription} onClose={closeModals} />}
      {isUpdateOpen && <PrescriptionUpdate prescription={selectedPrescription} closeModal={closeModals} />}
      {/* Removed AllPatientPrescriptions modal */}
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
                  {!searchTerm && (
                    <button
                      onClick={() => setCreateOpen(true)}
                      className="btn-emerald inline-flex items-center gap-2 text-sm"
                    >
                      <PlusIcon className="h-5 w-5" />
                      Create Prescription
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              currentItems.map((prescription) => (
                <tr key={prescription.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4"><PatientCell prescription={prescription} /></td>
                  <td className="px-6 py-4"><PrescriptionNumberCell prescription={prescription} /></td>
                  <td className="px-6 py-4"><DoctorCell prescription={prescription} /></td>
                  <td className="px-6 py-4"><CreatedAtCell prescription={prescription} /></td>
                  <td className="px-6 py-4"><MedicationsCell prescription={prescription} /></td>
                  <td className="px-6 py-4"><ActionButtons prescription={prescription} /></td>
                </tr>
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

export default PrescriptionList;
