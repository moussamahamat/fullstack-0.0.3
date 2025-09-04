import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  useGetChronicConditionsQuery,
  useDeleteChronicConditionMutation,
} from "../store/slices/chronicConditionApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/solid";
import ChronicConditionCreate from "./ChronicConditionCreate";
import ChronicConditionDetail from "./ChronicConditionDetail";
import ChronicConditionUpdate from "./ChronicConditionUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { format } from "date-fns";

// Constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

const SEVERITY_COLORS = {
  severe: 'bg-red-50 text-red-600',
  moderate: 'bg-yellow-50 text-yellow-600',
  mild: 'bg-green-50 text-green-600',
  default: 'bg-gray-50 text-gray-600'
};

const STATUS_COLORS = {
  active: 'bg-yellow-50 text-yellow-600',
  'well managed': 'bg-green-50 text-green-600',
  resolved: 'bg-blue-50 text-blue-600',
  inactive: 'bg-gray-50 text-gray-600',
  default: 'bg-gray-50 text-gray-600'
};

// Utility functions
const capitalizeFirst = (str) => {
  if (!str) return "N/A";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const getColorClass = (value, colorMap) => {
  if (value === null || value === undefined) return colorMap.default;
  return colorMap[value.toLowerCase()] || colorMap.default;
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    return format(new Date(dateString), "MMM dd, yyyy");
  } catch {
    return "N/A";
  }
};

const truncateText = (text, maxLength = 30) => {
  if (!text) return 'N/A';
  return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
};

// Loading component
const LoadingSpinner = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      <p className="text-gray-500 font-normal">Loading conditions...</p>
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
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load conditions</h3>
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
        'Conditions',
        'Latest Condition',
        'Severity',
        'Status',
        'Managing Doctor',
        'Last Review',
        'Next Review',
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
        <h3 className="mt-2 text-sm font-medium text-gray-600">No conditions found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new condition.'}
        </p>
        {!searchTerm && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="inline-flex items-center gap-2 px-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-normal rounded-lg transition-colors"
            >
              <PlusIcon className="h-4 w-4" />
              Add Condition
            </button>
          </div>
        )}
      </div>
    </td>
  </tr>
);

// Condition row component
const ConditionRow = React.memo(({ condition, onView, onEdit, onDelete }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-2 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {condition.patient_name?.charAt(0)?.toUpperCase() || 'U'}
          </span>
        </div>
        <div className="text-sm text-gray-600 font-normal capitalize">
          {condition.patient_name || 'Unknown Patient'}
        </div>
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="text-sm text-gray-600 capitalize">
        {condition.doctor_name || 'N/A'}
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center">
        <span className="text-sm text-gray-600">
          {condition.totalConditions === 1 ? '1 condition' : `${condition.totalConditions} conditions`}
        </span>
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center text-sm text-gray-700">
        <DocumentTextIcon className="h-4 w-4 text-green-500 mr-2" />
        <span className="capitalize truncate">{truncateText(condition.condition_name) || 'Not specified'}</span>
      </div>
    </td>

    <td className="px-2 py-3">
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(condition.severity, SEVERITY_COLORS)}`}>
        <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
        {capitalizeFirst(condition.severity)}
      </span>
    </td>

    <td className="px-2 py-3">
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(condition.status, STATUS_COLORS)}`}>
        <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
        {capitalizeFirst(condition.status)}
      </span>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center text-sm text-gray-700">
        {condition.managing_doctor ? (
          <>
            <div className="w-4 h-4 bg-green-500 rounded-full mr-2"></div>
            <span className="capitalize">{condition.managing_doctor}</span>
          </>
        ) : (
          <span className="text-gray-400 italic">No doctor assigned</span>
        )}
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center text-sm text-gray-700">
        <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
        <span>{formatDate(condition.last_review_date)}</span>
      </div>
    </td>

    <td className="px-2 py-3">
      <div className="flex items-center text-sm text-gray-700">
        <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
        <span>{formatDate(condition.next_review_date)}</span>
      </div>
    </td>

    <td className="px-2 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(condition)}
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
          aria-label="View Condition"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => onEdit(condition)}
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
          aria-label="Edit Condition"
          title="Edit Condition"
        >
          <PencilSquareIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => onDelete(condition)}
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
          aria-label="Delete Condition"
          title="Delete Condition"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </td>
  </tr>
));

const ChronicConditionList = () => {
  const { data: conditions, isLoading, error } = useGetChronicConditionsQuery();
  const [deleteCondition] = useDeleteChronicConditionMutation();

  const [selectedCondition, setSelectedCondition] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [searchTerm, setSearchTerm] = useState("");

  // Process and keep chronic conditions as single records with summary information
  const processedConditions = useMemo(() => {
    // Handle paginated response - access results array
    const conditionsList = conditions?.results || conditions || [];
    if (!Array.isArray(conditionsList)) return [];

    return conditionsList.map(patientRecord => {
      // Get the most recent condition item (or first one if no dates available)
      const mostRecentItem = patientRecord.items && patientRecord.items.length > 0
        ? patientRecord.items.reduce((latest, current) => {
            // Compare by last_review_date or created_at, fallback to first item
            const latestDate = new Date(latest.last_review_date || latest.created_at || 0);
            const currentDate = new Date(current.last_review_date || current.created_at || 0);
            return currentDate > latestDate ? current : latest;
          })
        : null;

      return {
        ...patientRecord,
        // Add most recent item data for easy access
        mostRecentItem,
        condition_name: mostRecentItem?.condition_name || null,
        severity: mostRecentItem?.severity || null,
        status: mostRecentItem?.status || null,
        managing_doctor: mostRecentItem?.managing_doctor || null,
        diagnosis_date: mostRecentItem?.diagnosis_date || null,
        last_review_date: mostRecentItem?.last_review_date || null,
        next_review_date: mostRecentItem?.next_review_date || null,
        current_treatment: mostRecentItem?.current_treatment || null,
        notes: mostRecentItem?.notes || null,
        totalConditions: patientRecord.items?.length || 0,
      };
    });
  }, [conditions]);

  // Enhanced search functionality
  const filteredData = useMemo(() => {
    if (!searchTerm) return processedConditions;

    const lowercaseSearch = searchTerm.toLowerCase();

    return processedConditions.filter(condition => {
      // Search in main fields
      const mainFieldsMatch = [
        condition.patient_name,
        condition.doctor_name,
        formatDate(condition.created_at),
        formatDate(condition.updated_at),
      ].some(field => field?.toLowerCase().includes(lowercaseSearch));

      // Search in all condition items
      const itemsMatch = condition.items?.some(item => [
        item.condition_name,
        item.severity,
        item.status,
        item.managing_doctor,
        item.current_treatment,
        item.notes,
      ].some(field => field?.toLowerCase().includes(lowercaseSearch)));

      return mainFieldsMatch || itemsMatch;
    });
  }, [processedConditions, searchTerm]);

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
  const handleView = useCallback((condition) => {
    // Find the full record with items array from the original data
    const fullRecord = (conditions?.results || conditions || []).find(c => c.id === condition.id);
    setSelectedCondition(fullRecord);
    setDetailOpen(true);
  }, [conditions]);

  const handleEdit = useCallback((condition) => {
    setSelectedCondition(condition);
    setUpdateOpen(true);
  }, []);

  const handleDelete = useCallback(
    (condition) => {
      openDeleteConfirmation({
        title: "Delete Chronic Condition Record",
        message: `Are you sure you want to delete this chronic condition record? This will delete all ${condition.totalConditions} condition record(s) for this patient. This action cannot be undone.`,
        itemName: condition.patient_name ? `${condition.patient_name} - ${condition.totalConditions} condition(s)` : "Unnamed Patient",
        confirmText: "Delete Record",
        cancelText: "Cancel",
        loadingMessage: "Deleting condition record...",
        successMessage: "Condition record deleted successfully",
        errorMessage: "Failed to delete condition record",
        onDelete: () => deleteCondition(condition.id).unwrap(),
      });
    },
    [deleteCondition, openDeleteConfirmation]
  );

  const handleCreateOpen = useCallback(() => setCreateOpen(true), []);

  if (isLoading) return <LoadingSpinner />;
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
              <h1 className="text-lg font-normal text-gray-600">Chronic Conditions</h1>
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
                placeholder="Search by patient, condition, severity, status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            <button
              onClick={handleCreateOpen}
              className="inline-flex items-center text-sm justify-center gap-2 px-2 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Condition"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Condition</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <ChronicConditionCreate closeModal={() => setCreateOpen(false)} />}
      {isDetailOpen && selectedCondition && (
        <ChronicConditionDetail
          record={selectedCondition}
          onClose={() => {
            setDetailOpen(false);
            setSelectedCondition(null);
          }}
        />
      )}
      {isUpdateOpen && (
        <ChronicConditionUpdate
          condition={selectedCondition}
          closeModal={() => {
            setUpdateOpen(false);
            setSelectedCondition(null);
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
                paginatedData.map((condition) => (
                  <ConditionRow
                    key={condition.id}
                    condition={condition}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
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
                className="p-1 rounded-md border border-gray-300 bg-white text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="First page"
              >
                <ChevronDoubleLeftIcon className="h-4 w-4" />
              </button>
              <button
                onClick={goToPrevPage}
                disabled={currentPage === 1}
                className="p-1 rounded-md border border-gray-300 bg-white text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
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
                          : 'border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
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
                    className={`px-3 py-1 text-sm rounded-md border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50`}
                  >
                    {totalPages}
                  </button>
                )}
              </div>

              <button
                onClick={goToNextPage}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-1 rounded-md border border-gray-300 bg-white text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Next page"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
              <button
                onClick={goToLastPage}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-1 rounded-md border border-gray-300 bg-white text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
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

export default ChronicConditionList;
