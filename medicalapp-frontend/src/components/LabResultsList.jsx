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
  UserIcon,
  UserGroupIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import LabResultCreate from "./LabResultCreate";
import LabResultUpdate from "./LabResultUpdate";
import LabResultDetail from "./LabResultDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

const LabResultsList = () => {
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

  // Search state
  const [searchTerm, setSearchTerm] = useState("");

  // Search and Filter functionality
  const filteredData = useMemo(() => {
    // Handle paginated response - access results array
    const labResultsList = labResults?.results || labResults || [];
    if (!Array.isArray(labResultsList)) return [];

    if (!searchTerm.trim()) return labResultsList;

    const searchLower = searchTerm.toLowerCase().trim();

    return labResultsList.filter((result) => {
      // Search in main result fields
      const mainFields = [
        result.patient_name,
        result.doctor_name,
        result.test_code,
        result.created_at,
        result.updated_at,
      ].filter(Boolean); // Remove null/undefined values

      // Check if any main field matches
      const mainMatch = mainFields.some((field) =>
        String(field).toLowerCase().includes(searchLower)
      );

      // Search in lab_result_items if they exist
      let itemsMatch = false;
      if (result.lab_result_items && Array.isArray(result.lab_result_items)) {
        itemsMatch = result.lab_result_items.some((item) => {
          const itemFields = [
            item.test_name,
            item.result,
            item.status,
            item.test_category,
            item.priority,
            item.unit,
            item.reference_range,
            item.notes,
            item.technician_notes,
            item.created_at,
            item.updated_at,
          ].filter(Boolean); // Remove null/undefined values

          return itemFields.some((field) =>
            String(field).toLowerCase().includes(searchLower)
          );
        });
      }

      return mainMatch || itemsMatch;
    });
  }, [labResults, searchTerm]);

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
      itemName: result.test_code, // Use test_code as the identifier
      confirmText: "Delete Lab Result",
      cancelText: "Cancel",
      loadingMessage: "Deleting lab result…",
      successMessage: "Lab result deleted successfully.",
      errorMessage: "Failed to delete lab result.",
      onDelete: () => deleteLabResult(result.id).unwrap(),
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "completed":
      case "normal":
      case "negative":
        return "bg-green-100 text-green-800";
      case "pending":
      case "in_progress":
      case "processing":
        return "bg-yellow-100 text-yellow-800";
      case "abnormal":
      case "positive":
      case "critical":
        return "bg-red-100 text-red-800";
      case "cancelled":
      case "inconclusive":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case "completed":
      case "normal":
      case "negative":
        return <CheckCircleIcon className="h-3 w-3 text-green-500" />;
      case "pending":
      case "in_progress":
      case "processing":
        return <ClockIcon className="h-3 w-3 text-yellow-500" />;
      case "abnormal":
      case "positive":
      case "critical":
        return <XCircleIcon className="h-3 w-3 text-red-500" />;
      default:
        return <div className="w-2 h-2 bg-gray-400 rounded-full"></div>;
    }
  };

  const getResultColor = (result, status) => {
    if (!result) return "text-gray-500";

    switch (status?.toLowerCase()) {
      case "abnormal":
      case "positive":
      case "critical":
        return "text-red-600 font-semibold";
      case "normal":
      case "negative":
        return "text-green-600 font-semibold";
      default:
        return "text-gray-900";
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (value) => {
    setItemsPerPage(Number(value));
    setCurrentPage(1); // Reset to first page when items per page changes
  };

  // Clear search function
  const clearSearch = () => {
    setSearchTerm("");
    setCurrentPage(1); // Reset to first page when search is cleared
  };

  // Reset page when search changes
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page when search changes
  };

  // Helper to get the primary test item (e.g., highest priority or first item)
  const getPrimaryTestItem = (labResult) => {
    if (!labResult?.lab_result_items || !Array.isArray(labResult.lab_result_items) || labResult.lab_result_items.length === 0) {
      return null;
    }
    // Prioritize "high" priority items, otherwise take the first
    return (
      labResult.lab_result_items.find((item) => item.priority === "high") ||
      labResult.lab_result_items[0]
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm animate-pulse">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
              <div className="h-6 bg-gray-200 rounded w-32"></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 bg-gray-200 rounded w-80"></div>
              <div className="h-10 bg-gray-200 rounded w-32"></div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {["Patient", "Test Code", "Status", "Priority", "Doctor", "Date", "Actions"].map((header, index) => (
                    <th key={index} className="px-4 py-3">
                      <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    {Array.from({ length: 7 }).map((_, colIndex) => (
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

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Failed to load lab results
          </h3>
          <p className="text-gray-600">Please try again later</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 md:p-6 border border-gray-50 shadow-sm">
        <div className="flex flex-col space-y-2 lg:space-y-0 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <BeakerIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-normal text-gray-600">Laboratory Results</h3>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {/* Search Box */}
            <div className="relative min-w-0 sm:min-w-[280px] lg:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search tests, patients, doctors..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="block w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
              {searchTerm && (
                <button
                  onClick={clearSearch}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                  title="Clear search"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Create Button - Hidden for patients, nurses and secretaries */}
            {!isPatient && (userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 whitespace-nowrap"
                aria-label="Create Lab Result"
              >
                <PlusIcon className="h-5 w-5" />
                <span className="hidden sm:inline">Add Lab Result</span>
                <span className="sm:hidden">Add</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <LabResultCreate closeModal={() => setCreateOpen(false)} />}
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

      {/* Table Section - Mobile Cards for small screens, Table for larger screens */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Mobile Card View */}
        <div className="block lg:hidden">
          {currentItems.length === 0 ? (
            <div className="px-4 py-12">
              <div className="text-center">
                <BeakerIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">
                  No lab results found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchTerm
                    ? "Try adjusting your search terms."
                    : "Get started by creating a new lab result."}
                </p>
                {!searchTerm && !isPatient && (userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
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
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {currentItems.map((result) => {
                const primaryTest = getPrimaryTestItem(result);
                return (
                  <div key={result.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                          <BeakerIcon className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{result.test_code}</div>
                          <div className="text-sm text-gray-500">
                            {result.lab_result_items?.length || 0} test{(result.lab_result_items?.length || 0) === 1 ? "" : "s"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            setSelectedResult(result);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          aria-label="View Lab Result"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        {/* Edit/Delete buttons - accessible to doctors, admins, and employees */}
                        {(userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedResult(result);
                                setUpdateOpen(true);
                              }}
                              className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                              aria-label="Edit Lab Result"
                            >
                              <PencilSquareIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(result)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                              aria-label="Delete Lab Result"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <UserIcon className="h-4 w-4 text-blue-500" />
                        <span className="text-gray-600">Patient:</span>
                        <span className="text-gray-900 capitalize">
                          {result.patient_name || "No patient assigned"}
                        </span>
                      </div>

                      {result.doctor_name && (
                        <div className="flex items-center gap-2">
                          <UserGroupIcon className="h-4 w-4 text-green-500" />
                          <span className="text-gray-600">Doctor:</span>
                          <span className="text-gray-900 capitalize">{result.doctor_name}</span>
                        </div>
                      )}

                      {primaryTest && (
                        <>
                          <div className="flex items-center gap-2">
                            <BeakerIcon className="h-4 w-4 text-purple-500" />
                            <span className="text-gray-600">Primary Test:</span>
                            <span className="text-gray-900 capitalize">{primaryTest.test_name}</span>
                          </div>

                          {primaryTest.result && (
                            <div className="flex items-center gap-2">
                              <span className="text-gray-600">Result:</span>
                              <span className={`capitalize ${getResultColor(primaryTest.result, primaryTest.status)}`}>
                                {primaryTest.result}
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <span className="text-gray-600">Status:</span>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(primaryTest.status)}`}>
                              {getStatusIcon(primaryTest.status)}
                              <span className="ml-1 capitalize">{primaryTest.status}</span>
                            </span>
                          </div>
                        </>
                      )}

                      <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Date:</span>
                        <span className="text-gray-900">{formatDate(result.created_at)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[140px]">
                        Test Code
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[180px]">
                        Patient
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[160px]">
                        Doctor
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[120px]">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[80px]">
                        Total Tests
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[140px]">
                        Date
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider min-w-[120px]">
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
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">
                        {searchTerm ? "No matching results found" : "No lab results found"}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm
                          ? `No results match "${searchTerm}". Try adjusting your search terms.`
                          : "Get started by creating a new lab result."}
                      </p>
                      {searchTerm ? (
                        <div className="mt-6">
                          <button
                            onClick={clearSearch}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <XMarkIcon className="h-4 w-4" />
                            Clear Search
                          </button>
                        </div>
                      ) : (
                        !isPatient && (userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
                          <div className="mt-6">
                            <button
                              onClick={() => setCreateOpen(true)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                            >
                              <PlusIcon className="h-4 w-4" />
                              Add Lab Result
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((result) => {
                  const primaryTest = getPrimaryTestItem(result);
                  return (
                    <tr
                      key={result.id}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center">
                          <div className="w-6 h-6 flex items-center justify-center mr-3">
                            <BeakerIcon className="h-4 w-4 text-green-700" />
                          </div>
                          <div className="text-sm text-gray-900">
                            {result.test_code}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm text-gray-900">
                          {result.patient_name ? (
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                              <span className="capitalize truncate">
                                {result.patient_name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-500 italic">
                              No patient assigned
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm text-gray-900">
                          {result.doctor_name ? (
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                              <span className="capitalize truncate">
                                {result.doctor_name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-500 italic">
                              No doctor assigned
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center">
                          {primaryTest && primaryTest.status ? (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                                primaryTest.status
                              )}`}
                            >
                              {getStatusIcon(primaryTest.status)}
                              <span className="ml-1 capitalize">
                                {primaryTest.status}
                              </span>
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
                          {result.lab_result_items?.length || 0}{" "}
                          {(result.lab_result_items?.length || 0) === 1
                            ? "test"
                            : "tests"}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm text-gray-900">
                          {result.created_at ? (
                            <div className="flex items-center">
                              <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
                              <span className="truncate">{formatDate(result.created_at)}</span>
                            </div>
                          ) : (
                            <span className="text-gray-500 italic">
                              No date available
                            </span>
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
                          {/* Edit/Delete buttons - hidden from nurses and secretaries */}
                          {(userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
                            <>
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
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-white border-t border-gray-200 space-y-3 sm:space-y-0">
            <div className="flex flex-col sm:flex-row items-center justify-between sm:justify-start gap-4 w-full sm:w-auto">
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <span>
                  Showing <span className="font-medium">{startItem}</span> to{" "}
                  <span className="font-medium">{endItem}</span> of{" "}
                  <span className="font-medium">{totalItems}</span> results
                </span>
              </div>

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

            <div className="flex items-center space-x-1">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-3 py-1 rounded-md ${
                  currentPage === 1
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-1 rounded-md ${
                      currentPage === page
                        ? "bg-green-50 text-green-600 font-medium"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {page}
                  </button>
                )
              )}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-3 py-1 rounded-md ${
                  currentPage === totalPages
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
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

export default LabResultsList;