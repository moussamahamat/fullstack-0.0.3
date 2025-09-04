import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  useGetLabResultsQuery,
  useDeleteLabResultMutation,
} from "../store/slices/labResultsApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  BeakerIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";
import LabResultCreate from "./LabResultCreate";
import LabResultUpdate from "./LabResultUpdate";
import LabResultDetail from "./LabResultDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

const LabResultPatientList = () => {
  const { data: labResults, isLoading, error } = useGetLabResultsQuery();
  const [deleteLabResult] = useDeleteLabResultMutation();

  // Get user role for permissions
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  const isPatient = userRole === 'patient';

  const [selectedResult, setSelectedResult] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Search and Filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    labResults || [],
    ['patient_name', 'doctor_name', 'result', 'test_name', 'status', 'created_at', 'updated_at']
  );

  // Pagination logic
  const totalItems = filteredData?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const currentItems = useMemo(() => {
    return filteredData?.slice(startItem - 1, endItem) || [];
  }, [filteredData, startItem, endItem]);

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = (result) => {
    openDeleteConfirmation({
      title: "Delete Lab Result",
      message: "Are you sure you want to delete this lab result? This action cannot be undone.",
      itemName: result.test_name,
      confirmText: "Delete Lab Result",
      cancelText: "Cancel",
      loadingMessage: "Deleting lab result…",
      successMessage: "Lab result deleted successfully.",
      errorMessage: "Failed to delete lab result.",
      onDelete: () => deleteLabResult(result.id).unwrap(),
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'normal':
      case 'negative':
        return 'bg-green-100 text-green-800';
      case 'pending':
      case 'in progress':
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'abnormal':
      case 'positive':
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
      case 'inconclusive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'normal':
      case 'negative':
        return <CheckCircleIcon className="h-3 w-3 text-green-500" />;
      case 'pending':
      case 'in progress':
      case 'processing':
        return <ClockIcon className="h-3 w-3 text-yellow-500" />;
      case 'abnormal':
      case 'positive':
      case 'critical':
        return <XCircleIcon className="h-3 w-3 text-red-500" />;
      default:
        return <div className="w-2 h-2 bg-gray-400 rounded-full"></div>;
    }
  };

  const getResultColor = (result, status) => {
    if (!result) return 'text-gray-500';

    switch (status?.toLowerCase()) {
      case 'abnormal':
      case 'positive':
      case 'critical':
        return 'text-red-600 font-semibold';
      case 'normal':
      case 'negative':
        return 'text-green-600 font-semibold';
      default:
        return 'text-gray-900';
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (value) => {
    setItemsPerPage(Number(value));
    setCurrentPage(1); // Reset to first page when items per page changes
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading lab results...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load lab results</h3>
          <p className="text-gray-600">Please try again later</p>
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
              <BeakerIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-lg text-gray-900">Laboratory Results</h3>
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
                placeholder="Search tests, patients, doctors, results..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            {!isPatient && (
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                aria-label="Create Lab Result"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Lab Result</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <LabResultCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <LabResultDetail
          labResult={selectedResult}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <LabResultUpdate
          labResult={selectedResult}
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
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Test Name
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Doctor
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Result
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-4 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12">
                    <div className="text-center">
                      <BeakerIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">No lab results found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new lab result.'}
                      </p>
                      {!searchTerm && !isPatient && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Lab Result
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((result) => (
                  <tr key={result.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-6 h-6 flex items-center justify-center mr-4">
                          <BeakerIcon className="h-4 w-4 text-green-700" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-900 capitalize">
                            {result.test_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-900">
                        {result.patient_name ? (
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                            <span className="capitalize">{result.patient_name}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No patient assigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-900">
                        {result.doctor_name ? (
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                            <span className="capitalize">{result.doctor_name}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No doctor assigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm max-w-xs">
                        <div className={`truncate capitalize ${getResultColor(result.result, result.status)}`} title={result.result}>
                          {result.result || 'No result available'}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        {result.status ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(result.status)}`}>
                            {getStatusIcon(result.status)}
                            <span className="ml-1 capitalize">{result.status}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <div className="w-2 h-2 bg-gray-400 rounded-full mr-1"></div>
                            Unknown
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-900">
                        {result.created_at ? (
                          <div className="flex items-center">
                            <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
                            <span>{formatDate(result.created_at)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No date available</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedResult(result);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          aria-label="View Lab Result"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedResult(result);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Lab Result"
                          title="Edit Result"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(result)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Lab Result"
                          title="Delete Result"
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

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-white border-t border-gray-200">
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

            <div className="flex items-center space-x-1 mt-3 sm:mt-0">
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

export default LabResultPatientList;
