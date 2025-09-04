import React, { useState } from "react";
import { useSelector } from 'react-redux';
import {
  useGetHospitalsQuery,
  useDeleteHospitalMutation,
} from "../store/slices/hospitalApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  BuildingOffice2Icon,
} from "@heroicons/react/24/solid";
import HospitalCreate from "./HospitalCreate";
import HospitalDetail from "./HospitalDetail";
import HospitalUpdate from "./HospitalUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

// Component to display a list of hospitals with search, filter, and CRUD operations
const HospitalList = () => {
  // Get user role at top level to follow Rules of Hooks
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();

  // Fetch hospitals data
  const { data: hospitals, isLoading, error } = useGetHospitalsQuery();
  const [deleteHospital] = useDeleteHospitalMutation();

  // State for modals and selected hospital
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Search and filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    // Handle paginated response - extract results array
    hospitals?.results || hospitals || [],
    ['name', 'address', 'phone', 'website', 'description', 'created_at', 'updated_at', 'email']
  );

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  // Handle hospital deletion
  const handleDelete = (hospital) => {
    openDeleteConfirmation({
      title: "Delete Hospital",
      message: "Are you sure you want to delete this hospital? This action cannot be undone.",
      itemName: hospital.name || "Unnamed Hospital",
      confirmText: "Delete Hospital",
      cancelText: "Cancel",
      loadingMessage: "Deleting hospital…",
      successMessage: "Hospital deleted successfully.",
      errorMessage: "Failed to delete hospital.",
      onDelete: () => deleteHospital(hospital.id).unwrap(),
    });
  };

  // Format date with error handling
  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return "Invalid Date";
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading hospitals...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load hospitals</h3>
          <p className="text-gray-600">Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <BuildingOffice2Icon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Hospitals</h1>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {/* Search Box */}
            <div className="relative min-w-0 sm:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search hospitals, addresses, phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button - Only accessible to admins and employees */}
            {(userRole === 'admin' || userRole === 'employee') && (
              <button
                onClick={() => setCreateOpen(true)}
                className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create Hospital"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Hospital</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <HospitalCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <HospitalDetail
          hospital={selectedHospital}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <HospitalUpdate
          hospital={selectedHospital}
          closeModal={() => setUpdateOpen(false)}
        />
      )}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        {...deleteConfig}
      />

      {/* Table Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Hospital
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Address
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Website
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filteredData?.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12">
                    <div className="text-center">
                      <BuildingOffice2Icon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">No hospitals found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new hospital.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-emerald inline-flex items-center gap-2 text-sm"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Hospital
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData?.map((hospital) => (
                  <tr key={hospital.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            {hospital.name?.charAt(0)?.toUpperCase() || 'H'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-900 font-light capitalize">
                          {hospital.name || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600 max-w-xs">
                        <span className="truncate capitalize" title={hospital.address}>
                          {hospital.address || 'No address provided'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {hospital.phone ? (
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                            <span>{hospital.phone}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No phone provided</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                      {hospital.email ? (
                        <a
                          href={`mailto:${hospital.email}`}
                          className="text-emerald-600 hover:text-emerald-800 underline truncate block max-w-xs"
                          title={hospital.email}
                        >
                          {hospital.email}
                        </a>
                      ) : (
                        <span className="text-gray-500 italic">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600 max-w-xs">
                        {hospital.website ? (
                          <a
                            href={hospital.website.startsWith('http') ? hospital.website : `https://${hospital.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 hover:text-emerald-800 underline truncate block"
                            title={hospital.website}
                          >
                            {hospital.website}
                          </a>
                        ) : (
                          <span className="text-gray-500 italic">No website provided</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600 max-w-xs">
                        <span className="truncate" title={hospital.description}>
                          {hospital.description 
                            ? (hospital.description.length > 50 
                                ? hospital.description.charAt(0).toUpperCase() + hospital.description.substring(1, 20) + "..." 
                                : hospital.description.charAt(0).toUpperCase() + hospital.description.slice(1))
                            : 'No description provided'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedHospital(hospital);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          aria-label="View Hospital"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        {/* Edit/Delete buttons - only accessible to admins and employees */}
                        {(userRole === 'admin' || userRole === 'employee') && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedHospital(hospital);
                                setUpdateOpen(true);
                              }}
                              className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                              aria-label="Edit Hospital"
                              title="Edit Hospital"
                            >
                              <PencilSquareIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(hospital)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                              aria-label="Delete Hospital"
                              title="Delete Hospital"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HospitalList;