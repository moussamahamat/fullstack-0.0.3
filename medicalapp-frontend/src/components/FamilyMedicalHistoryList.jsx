import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  useGetFamilyHistoriesQuery,
  useDeleteFamilyHistoryMutation,
} from "../store/slices/familyHistoriesApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/solid";
import FamilyMedicalHistoryCreate from "./FamilyMedicalHistoryCreate";
import FamilyMedicalHistoryDetail from "./FamilyMedicalHistoryDetail";
import FamilyMedicalHistoryUpdate from "./FamilyMedicalHistoryUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

// Constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

const RELATIONSHIP_COLORS = {
  parent: 'bg-blue-50 text-blue-600',
  mother: 'bg-blue-50 text-blue-600',
  father: 'bg-blue-50 text-blue-600',
  sibling: 'bg-green-50 text-green-600',
  sister: 'bg-green-50 text-green-600',
  brother: 'bg-green-50 text-green-600',
  grandparent: 'bg-purple-50 text-purple-600',
  grandmother: 'bg-purple-50 text-purple-600',
  grandfather: 'bg-purple-50 text-purple-600',
  aunt: 'bg-yellow-50 text-yellow-600',
  uncle: 'bg-yellow-50 text-yellow-600',
  cousin: 'bg-indigo-50 text-indigo-600',
  other: 'bg-gray-50 text-gray-600',
  default: 'bg-gray-50 text-gray-600'
};

const STATUS_COLORS = {
  true: 'bg-red-50 text-red-600',
  false: 'bg-green-50 text-green-600',
  default: 'bg-gray-50 text-gray-600'
};

// Utility functions
const capitalizeFirst = (str) => {
  if (!str) return "N/A";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric'
  });
};

const truncateText = (text, maxLength = 50) => {
  if (!text) return 'N/A';
  return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
};

const getColorClass = (value, colorMap) => {
  if (value === null || value === undefined) return colorMap.default;
  return colorMap[value.toString().toLowerCase()] || colorMap.default;
};

// Loading component
const LoadingSpinner = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      <p className="text-gray-500 font-normal">Loading family histories...</p>
    </div>
  </div>
);

// Error component
const ErrorMessage = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load family histories</h3>
      <p className="text-gray-500">Please try again later</p>
    </div>
  </div>
);

// Table header component
const TableHeader = () => (
  <thead className="bg-gray-50">
    <tr>
      {[
        'Patient',
        'Doctor',
        'Family Members',
        'Latest Condition',
        'Relationship',
        'Status',
        'Age',
        'Cause of Death',
        'Updated',
        'Actions'
      ].map((header, index) => (
        <th
          key={header}
          className={`px-2 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider ${
            index === 9 ? 'text-right' : ''
          }`}
        >
          {header}
        </th>
      ))}
    </tr>
  </thead>
);

// Empty state component
const EmptyState = ({ searchTerm, onCreateClick }) => (
  <tr>
    <td colSpan="10" className="px-2 py-12">
      <div className="text-center">
        <ClipboardDocumentListIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-600">No family histories found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new family history.'}
        </p>
        {!searchTerm && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-normal rounded-lg transition-colors"
            >
              <PlusIcon className="h-4 w-4" />
              Add Family History
            </button>
          </div>
        )}
      </div>
    </td>
  </tr>
);

// History row component
const HistoryRow = React.memo(({ history, onView, onEdit, onDelete, getUserName }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-2 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {history.patient_name?.charAt(0)?.toUpperCase() || 'U'}
          </span>
        </div>
        <div className="text-sm text-gray-600 font-normal capitalize">
          {history.patient_name || 'Unknown Patient'}
        </div>
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="text-sm text-gray-600 capitalize">
        {history.doctor_name || 'N/A'}
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center">
        <span className="text-sm text-gray-600">
          {history.totalFamilyMembers === 1 ? '1 family member' : `${history.totalFamilyMembers} family members`}
        </span>
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center text-sm text-gray-700">
        <ExclamationCircleIcon className="h-4 w-4 text-green-500 mr-2" />
        <span className="capitalize">{truncateText(history.condition, 25) || 'Not specified'}</span>
      </div>
    </td>

    <td className="px-2 py-3">
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(history.relationship, RELATIONSHIP_COLORS)}`}>
        <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
        {capitalizeFirst(history.relationship)}
      </span>
    </td>

    <td className="px-2 py-3">
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(history.is_deceased, STATUS_COLORS)}`}>
        <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
        {history.is_deceased ? 'Deceased' : 'Alive'}
      </span>
    </td>

    <td className="px-2 py-3">
      <div className="text-sm text-gray-700">
        {history.age_of_onset ? (
          <span>{history.age_of_onset}</span>
        ) : (
          <span className="text-gray-400 italic">Not specified</span>
        )}
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="text-sm text-gray-700">
        {history.cause_of_death ? (
          <span title={history.cause_of_death}>{truncateText(history.cause_of_death, 30)}</span>
        ) : (
          <span className="text-gray-400 italic">Not specified</span>
        )}
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="text-sm text-gray-700">
        {formatDate(history.updated_at)}
      </div>
    </td>

    <td className="px-2 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(history)}
          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
          aria-label="View Family History"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => onEdit(history)}
          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
          aria-label="Edit Family History"
          title="Edit Family History"
        >
          <PencilSquareIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => onDelete(history)}
          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
          aria-label="Delete Family History"
          title="Delete Family History"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </td>
  </tr>
));

const FamilyMedicalHistoryList = () => {
  const { data: familyHistories, isLoading, error } = useGetFamilyHistoriesQuery();
  // TEMP: Skip fetching users due to backend 500 on /api/users/
  // Switch back to: useGetUsersQuery() after backend fix
  const { data: users = [], isLoading: isLoadingUsers } = useGetUsersQuery(undefined, { skip: true });
  const [deleteFamilyHistory] = useDeleteFamilyHistoryMutation();

  const [selectedHistory, setSelectedHistory] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [searchTerm, setSearchTerm] = useState("");

  // Map users to names
  const getUserName = useCallback(
    (userId) => {
      const user = users.find((u) => u.id === userId);
      return user ? `${user.first_name} ${user.last_name}` : "Unknown";
    },
    [users]
  );

  // Process and keep family histories as single records with summary information
  const processedFamilyHistories = useMemo(() => {
    // Handle paginated response - access results array
    const historiesList = familyHistories?.results || familyHistories || [];
    if (!Array.isArray(historiesList)) return [];

    return historiesList.map(history => {
      // Get the most recent family member item (or first one if no dates available)
      const mostRecentItem = history.items && history.items.length > 0
        ? history.items.reduce((latest, current) => {
            // If there's no date comparison available, just return the first item
            return latest;
          })
        : null;

      return {
        ...history,
        patient_name: history.patient_name || getUserName(history.patient),
        doctor_name: history.doctor_name || getUserName(history.doctor),
        // Add most recent item data for easy access
        mostRecentItem,
        relationship: mostRecentItem?.relationship || null,
        condition: mostRecentItem?.condition || null,
        age_of_onset: mostRecentItem?.age_of_onset || null,
        cause_of_death: mostRecentItem?.cause_of_death || null,
        is_deceased: mostRecentItem?.is_deceased || false,
        notes: mostRecentItem?.notes || null,
        totalFamilyMembers: history.items?.length || 0,
      };
    });
  }, [familyHistories, getUserName]);

  // Enhanced search functionality
  const filteredData = useMemo(() => {
    if (!searchTerm) return processedFamilyHistories;

    const lowercaseSearch = searchTerm.toLowerCase();

    return processedFamilyHistories.filter(history => {
      // Search in main fields
      const mainFieldsMatch = [
        history.patient_name,
        history.doctor_name,
        formatDate(history.created_at),
        formatDate(history.updated_at),
      ].some(field => field?.toLowerCase().includes(lowercaseSearch));

      // Search in all family history items
      const itemsMatch = history.items?.some(item => [
        item.relationship,
        item.condition,
        item.age_of_onset?.toString(),
        item.cause_of_death,
        item.notes,
      ].some(field => field?.toLowerCase().includes(lowercaseSearch)));

      return mainFieldsMatch || itemsMatch;
    });
  }, [processedFamilyHistories, searchTerm]);

  // Pagination calculations
  const totalItems = filteredData?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Adjust current page if out of bounds
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData?.slice(startIndex, startIndex + itemsPerPage) || [];
  }, [filteredData, currentPage, itemsPerPage]);

  const handleItemsPerPageChange = (e) => {
    const newItemsPerPage = Number(e.target.value);
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(totalPages);
  const goToPrevPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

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
  const handleView = useCallback((history) => {
    setSelectedHistory(history);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((history) => {
    setSelectedHistory(history);
    setUpdateOpen(true);
  }, []);

  const handleDelete = useCallback(
    (history) => {
      openDeleteConfirmation({
        title: "Delete Family History",
        message: `Are you sure you want to delete this family medical history record? This will delete all ${history.totalFamilyMembers} family member record(s) for this patient. This action cannot be undone.`,
        itemName: history.patient_name ? `${history.patient_name} - ${history.totalFamilyMembers} family member(s)` : "Unnamed Patient",
        confirmText: "Delete Family History",
        cancelText: "Cancel",
        loadingMessage: "Deleting family history...",
        successMessage: "Family history deleted successfully",
        errorMessage: "Failed to delete family history",
        onDelete: () => deleteFamilyHistory(history.id).unwrap(),
      });
    },
    [deleteFamilyHistory, openDeleteConfirmation]
  );

  const handleCreateOpen = useCallback(() => setCreateOpen(true), []);

  if (isLoading || isLoadingUsers) return <LoadingSpinner />;
  if (error) return <ErrorMessage />;

  return (
    <div className="space-y-2">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <ClipboardDocumentListIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-normal text-gray-600">Family Medical Histories</h1>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="relative min-w-0 sm:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by patient, relationship, condition, or cause of death..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            <button
              onClick={handleCreateOpen}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Family History"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Family History</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <FamilyMedicalHistoryCreate closeModal={() => setCreateOpen(false)} />}
      {isDetailOpen && (
        <FamilyMedicalHistoryDetail
          familyMedicalHistory={selectedHistory}
          onClose={() => {
            setDetailOpen(false);
            setSelectedHistory(null);
          }}
        />
      )}
      {isUpdateOpen && (
        <FamilyMedicalHistoryUpdate
          initialData={selectedHistory}
          closeModal={() => {
            setUpdateOpen(false);
            setSelectedHistory(null);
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
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <TableHeader />
            <tbody className="divide-y divide-gray-200 bg-white">
              {paginatedData.length === 0 ? (
                <EmptyState searchTerm={searchTerm} onCreateClick={handleCreateOpen} />
              ) : (
                paginatedData.map((history) => (
                  <HistoryRow
                    key={history.id}
                    history={history}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    getUserName={getUserName}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredData?.length > 0 && (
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
                onChange={handleItemsPerPageChange}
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
    </div>
  );
};

export default FamilyMedicalHistoryList;
