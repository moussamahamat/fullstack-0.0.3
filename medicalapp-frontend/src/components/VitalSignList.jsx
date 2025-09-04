import React, { useState } from "react";
import {
  useGetVitalSignsQuery,
  useDeleteVitalSignMutation,
} from "../store/slices/vitalSignsApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  HeartIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/solid";
import VitalSignCreate from "./VitalSignCreate";
import VitalSignUpdate from "./VitalSignUpdate";
import VitalSignDetail from "./VitalSignDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

const VitalSignList = () => {
  const { data: vitalSigns, isLoading, error } = useGetVitalSignsQuery();
  const [deleteVitalSign] = useDeleteVitalSignMutation();

  // State for modals and selected vital sign
  const [selectedVitalSign, setSelectedVitalSign] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Search and filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    // Handle paginated response - extract results array
    vitalSigns?.results || vitalSigns || [],
    ['patient_name', 'recorded_by_name', 'measurement_date', 'temperature', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'heart_rate', 'weight', 'height', 'respiratory_rate', 'oxygen_saturation', 'notes', 'created_at', 'updated_at']
  );

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData?.slice(indexOfFirstItem, indexOfLastItem) || [];
  const totalPages = Math.ceil(filteredData?.length / itemsPerPage) || 1;

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = (vitalSign) => {
    openDeleteConfirmation({
      title: "Delete Vital Sign",
      message: "Are you sure you want to delete this vital sign record? This action cannot be undone.",
      itemName: vitalSign.patient_name || "Unnamed Patient",
      confirmText: "Delete Vital Sign",
      cancelText: "Cancel",
      loadingMessage: "Deleting vital sign record…",
      successMessage: "Vital sign record deleted successfully.",
      errorMessage: "Failed to delete vital sign record.",
      onDelete: () => deleteVitalSign(vitalSign.id).unwrap(),
    });
  };

  const handleViewDetails = (vitalSign) => {
    setSelectedVitalSign(vitalSign);
    setDetailOpen(true);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatBloodPressure = (systolic, diastolic) => {
    if (!systolic && !diastolic) return 'N/A';
    if (!systolic) return `?/${diastolic}`;
    if (!diastolic) return `${systolic}/?`;
    return `${systolic}/${diastolic}`;
  };

  const formatTemperature = (temp) => {
    if (!temp) return 'N/A';
    return `${temp}°C`;
  };

  const formatWeight = (weight) => {
    if (!weight) return 'N/A';
    return `${weight} kg`;
  };

  const formatOxygenSaturation = (oxygen) => {
    if (!oxygen) return 'N/A';
    return `${oxygen}%`;
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700"></div>
          <p className="text-gray-600 font-medium">Loading vital signs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load vital signs</h3>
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
            <div className="w-8 h-8 bg-gradient-to-r from-green-700 to-green-800 rounded-xl flex items-center justify-center">
              <HeartIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Vital Signs</h1>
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
                placeholder="Search patients, temperature, BP, heart rate..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="btn-primary-professional inline-flex items-center text-sm justify-center gap-2"
              aria-label="Record Vital Signs"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Record Vitals</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <VitalSignCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && selectedVitalSign && (
        <VitalSignDetail
          record={selectedVitalSign}
          onClose={() => {
            setDetailOpen(false);
            setSelectedVitalSign(null);
          }}
        />
      )}
      {isUpdateOpen && selectedVitalSign && (
        <VitalSignUpdate
          vitalSign={selectedVitalSign}
          closeModal={() => {
            setUpdateOpen(false);
            setSelectedVitalSign(null);
          }}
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
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Measurement Date
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Temperature
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Blood Pressure
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Heart Rate
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Weight
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  O2 Saturation
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-2 py-3 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {currentItems?.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-2 py-12">
                    <div className="text-center">
                      <HeartIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">No vital signs found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by recording vital signs.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-primary-professional inline-flex items-center gap-2"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Record Vitals
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems?.map((vitalSign) => (
                  <tr key={vitalSign.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-2 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-green-700 to-green-800 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            {vitalSign.patient_name?.charAt(0)?.toUpperCase() || 'P'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-900 font-light capitalize">
                          {vitalSign.patient_name || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {vitalSign.measurement_date ? (
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                            <span>{formatDate(vitalSign.measurement_date)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No date recorded</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600 font-mono">
                        {formatTemperature(vitalSign.temperature)}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600 font-mono">
                        {formatBloodPressure(vitalSign.blood_pressure_systolic, vitalSign.blood_pressure_diastolic)}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {vitalSign.heart_rate ? (
                          <span>{vitalSign.heart_rate} bpm</span>
                        ) : (
                          <span className="text-gray-500 italic">N/A</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {formatWeight(vitalSign.weight)}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {formatOxygenSaturation(vitalSign.oxygen_saturation)}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="flex items-center">
                        {vitalSign.is_abnormal ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-200 text-green-900">
                            <ExclamationTriangleIcon className="w-3 h-3 mr-1" />
                            Abnormal
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <div className="w-2 h-2 bg-green-400 rounded-full mr-1"></div>
                            Normal
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(vitalSign)}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          aria-label="View Vital Sign Details"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedVitalSign(vitalSign);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Vital Sign"
                          title="Edit Vital Sign"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(vitalSign)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Vital Sign"
                          title="Delete Vital Sign"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredData?.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-sm text-gray-600">Items per page:</span>
              <select
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
                className="text-sm border border-gray-300 rounded-md px-6 py-1 focus:outline-none focus:ring-2 focus:ring-green-600"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(indexOfLastItem, filteredData.length)}
                </span>{' '}
                of <span className="font-medium">{filteredData.length}</span> results
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-1 rounded-md ${currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1 rounded-md text-sm ${currentPage === page ? 'bg-green-700 text-white' : 'text-gray-600 hover:bg-gray-200'}`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`p-1 rounded-md ${currentPage === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VitalSignList;
