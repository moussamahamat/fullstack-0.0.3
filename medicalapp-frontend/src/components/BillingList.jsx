import React, { useState, useMemo, memo, useCallback } from "react";
import { useSelector } from "react-redux";
import {
  useGetBillingsQuery,
  useDeleteBillingMutation,
} from "../store/slices/billingApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  BanknotesIcon,
  ChevronUpDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";
import BillingCreate from "./BillingCreate";
import BillingUpdate from "./BillingUpdate";
import BillingDetail from "./BillingDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";

// Constants
const SEARCH_FIELDS = [
  "patient_name",
  "insurance_provider_name",
  "status",
  "amount",
  "description",
  "bill_number",
  "due_date",
  "hospital.name",
  "appointment_details.service",
];

const TABLE_HEADERS = [
  { key: "patient_name", label: "Patient & Invoice", sortable: true },
  { key: "amount", label: "Amount", sortable: true },
  { key: "due_date", label: "Date", sortable: true },
  { key: "status", label: "Status", sortable: true },
  { key: "insurance_provider_name", label: "Provider", sortable: true },
  { key: "bill_number", label: "Bill Number", sortable: true },
  { key: "actions", label: "Actions", sortable: false },
];

const STATUS_COLORS = {
  paid: { background: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-400" },
  pending: { background: "bg-amber-50", text: "text-amber-600", dot: "bg-amber-400" },
  overdue: { background: "bg-red-50", text: "text-red-600", dot: "bg-red-400" },
  cancelled: { background: "bg-gray-50", text: "text-gray-500", dot: "bg-gray-400" },
  default: { background: "bg-gray-50", text: "text-gray-500", dot: "bg-gray-400" },
};

const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Utility Functions
const formatAmount = (amount) => {
  if (!amount) return "N/A";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (dateStr) => {
  if (!dateStr) return "N/A";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(dateStr));
};

const getStatusColors = (status) => {
  const statusKey = status?.toLowerCase();
  return STATUS_COLORS[statusKey] || STATUS_COLORS.default;
};

const capitalizeFirst = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

const sortData = (data, sortKey, sortDirection) => {
  if (!sortKey) return data;

  return [...data].sort((a, b) => {
    let valueA = sortKey.includes(".")
      ? sortKey.split(".").reduce((obj, key) => obj?.[key], a)
      : a[sortKey];
    let valueB = sortKey.includes(".")
      ? sortKey.split(".").reduce((obj, key) => obj?.[key], b)
      : b[sortKey];

    if (sortKey === "amount") {
      valueA = parseFloat(valueA) || 0;
      valueB = parseFloat(valueB) || 0;
    } else if (sortKey === "due_date") {
      valueA = new Date(valueA).getTime();
      valueB = new Date(valueB).getTime();
    } else {
      valueA = (valueA || "").toString().toLowerCase();
      valueB = (valueB || "").toString().toLowerCase();
    }

    if (sortDirection === "asc") {
      return valueA > valueB ? 1 : -1;
    }
    return valueA < valueB ? 1 : -1;
  });
};

// Memoized Components
const BillingRow = memo(({ billing, onView, onEdit, onDelete, userRole }) => {
  const { background, text, dot } = getStatusColors(billing.status);

  return (
    <tr className="hover:bg-gray-25 transition-colors duration-150">
      <td className="px-4 py-3">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center mr-3">
            <span className="text-white font-medium text-sm">
              {capitalizeFirst(billing.patient_name)?.[0] || "P"}
            </span>
          </div>
          <div className="text-sm font-normal text-gray-700 capitalize">
            {(() => {
              const patientName = billing.patient_name || 
                (billing.patient ? `${billing.patient.first_name || ''} ${billing.patient.last_name || ''}`.trim() : null);
              return patientName || (
                <span className="text-gray-400 italic">No patient</span>
              );
            })()}
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center text-sm text-gray-700">
          {billing.amount ? (
            <>
              <BanknotesIcon className="h-4 w-4 text-emerald-500 mr-2" />
              <span className="font-medium">{formatAmount(billing.amount)}</span>
            </>
          ) : (
            <span className="text-gray-400 italic font-light">No amount</span>
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="text-sm text-gray-600">
          {formatDate(billing.due_date)}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${background} ${text}`}>
          <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dot}`} />
          {capitalizeFirst(billing.status) || "Unknown"}
        </span>
      </td>
      <td className="px-4 py-3">
        {billing.insurance_provider_name || billing.insurance_provider?.insurance_company ? (
          <div className="text-sm text-gray-700">
            <div className="font-medium">
              {billing.insurance_provider_name || 
               billing.insurance_provider?.insurance_company || 
               'Unknown Provider'}
            </div>
            {billing.insurance_provider?.policy_number && (
              <div className="text-xs text-gray-500">
                Policy: {billing.insurance_provider.policy_number}
              </div>
            )}
          </div>
        ) : (
          <span className="text-gray-400 italic text-sm">Self-Pay</span>
        )}
      </td>
      <td className="px-4 py-3">
        <span className="text-sm text-gray-600">{billing.bill_number}</span>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end space-x-1">
          <button
            onClick={onView}
            className="p-1.5 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-md transition-all duration-200"
            aria-label="View billing record"
            title="View Details"
          >
            <EyeIcon className="h-4 w-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1.5 text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-md transition-all duration-200"
            aria-label="Edit billing record"
            title="Edit Record"
          >
            <PencilSquareIcon className="h-4 w-4" />
          </button>
          {/* Delete button - hidden from secretaries */}
          {userRole !== 'secretary' && (
            <button
              onClick={onDelete}
              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all duration-200"
              aria-label="Delete billing record"
              title="Delete Record"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
});

const LoadingState = () => (
  <div className="min-h-64 flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
      <p className="text-sm font-light text-gray-500">Loading billing records...</p>
    </div>
  </div>
);

const ErrorState = () => (
  <div className="min-h-64 flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
        <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-sm font-medium text-gray-800 mb-1">Failed to load records</h3>
      <p className="text-sm font-light text-gray-500">Please try again later.</p>
    </div>
  </div>
);

const EmptyState = ({ searchTerm, onCreateClick }) => (
  <tr>
    <td colSpan={8} className="px-4 py-12 text-center">
      <span className="mx-auto h-12 w-12 text-gray-300 mb-4 flex items-center justify-center text-2xl font-bold">#</span>
      <h3 className="text-base font-medium text-gray-700 mb-2">No records found</h3>
      <p className="text-sm font-light text-gray-500 mb-4">
        {searchTerm ? "Try adjusting your search terms." : "Create your first billing record to get started."}
      </p>
      {!searchTerm && (
        <button
          onClick={onCreateClick}
          className="btn-emerald inline-flex items-center gap-1.5 text-sm"
        >
          <PlusIcon className="h-4 w-4" />
          Add Billing Record
        </button>
      )}
    </td>
  </tr>
);

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  onItemsPerPageChange,
  totalItems,
  startItem,
  endItem
}) => {
  const pageNumbers = [];
  const maxVisiblePages = 5;

  // Calculate the range of pages to show
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

  // Adjust if we're at the start or end
  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-white border-t border-gray-100">
      <div className="flex-1 flex items-center justify-between sm:justify-start gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-700">
            Showing <span className="font-medium">{startItem}</span> to <span className="font-medium">{endItem}</span> of{' '}
            <span className="font-medium">{totalItems}</span> results
          </span>

          <select
            value={itemsPerPage}
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            className="text-sm border-gray-200 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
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
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`px-3 py-1 rounded-md ${currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'}`}
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>

        {startPage > 1 && (
          <>
            <button
              onClick={() => onPageChange(1)}
              className={`px-3 py-1 rounded-md ${currentPage === 1 ? 'bg-emerald-50 text-emerald-600 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
            >
              1
            </button>
            {startPage > 2 && <span className="px-2 text-gray-500">...</span>}
          </>
        )}

        {pageNumbers.map((number) => (
          <button
            key={number}
            onClick={() => onPageChange(number)}
            className={`px-3 py-1 rounded-md ${currentPage === number ? 'bg-emerald-50 text-emerald-600 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            {number}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="px-2 text-gray-500">...</span>}
            <button
              onClick={() => onPageChange(totalPages)}
              className={`px-3 py-1 rounded-md ${currentPage === totalPages ? 'bg-emerald-50 text-emerald-600 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`px-3 py-1 rounded-md ${currentPage === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'}`}
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

const BillingList = () => {
  // Get user role for access control
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  const { data: billings, isLoading, error } = useGetBillingsQuery();
  const [deleteBilling] = useDeleteBillingMutation();
  const [selectedBilling, setSelectedBilling] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    // Handle paginated response - extract results array
    billings?.results || billings || [],
    SEARCH_FIELDS
  );

  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = useCallback(
    (billing) => {
      openDeleteConfirmation({
        title: "Delete Billing Record",
        message: "Are you sure you want to delete this billing record? This action cannot be undone.",
        itemName: billing.patient_name,
        confirmText: "Delete",
        cancelText: "Cancel",
        loadingMessage: "Deleting record...",
        successMessage: "Billing record deleted successfully.",
        errorMessage: "Failed to delete billing record.",
        onDelete: () => deleteBilling(billing.id).unwrap(),
      });
    },
    [deleteBilling, openDeleteConfirmation]
  );

  const handleView = useCallback((billing) => {
    setSelectedBilling(billing);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((billing) => {
    setSelectedBilling(billing);
    setUpdateOpen(true);
  }, []);

  const handleCreateOpen = useCallback(() => {
    setCreateOpen(true);
  }, []);

  const handleSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const filteredBillings = useMemo(() => {
    return sortData(filteredData || [], sortConfig.key, sortConfig.direction);
  }, [filteredData, sortConfig]);

  // Pagination logic
  const totalItems = filteredBillings.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const currentItems = useMemo(() => {
    return filteredBillings.slice(startItem - 1, endItem);
  }, [filteredBillings, startItem, endItem]);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page when items per page changes
  }, []);

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState />;

  return (
    <div className="space-y-2">
      {/* Header Section */}
      <div className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <span className="h-5 w-5 text-white flex items-center justify-center text-sm font-bold">#</span>
            </div>
            <h1 className="text-xl font-semibold text-gray-800">Billing Records</h1>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by patient, provider, status, bill number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-light text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm"
              />
            </div>
            <button
              onClick={handleCreateOpen}
              className="btn-emerald inline-flex items-center justify-center gap-2 text-sm"
              aria-label="Create new billing record"
            >
              <PlusIcon className="h-4 w-4" />
              Add Billing
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <BillingCreate closeModal={() => setCreateOpen(false)} />}
      {isDetailOpen && (
        <BillingDetail
          billing={selectedBilling}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <BillingUpdate
          billing={selectedBilling}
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
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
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
                          onClick={() => handleSort(header.key)}
                          className="ml-1 focus:outline-none"
                        >
                          <ChevronUpDownIcon className="h-4 w-4 text-gray-400" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredBillings.length === 0 ? (
                <EmptyState
                  searchTerm={searchTerm}
                  onCreateClick={handleCreateOpen}
                />
              ) : (
                currentItems.map((billing) => (
                  <BillingRow
                    key={billing.id}
                    billing={billing}
                    onView={() => handleView(billing)}
                    onEdit={() => handleEdit(billing)}
                    onDelete={() => handleDelete(billing)}
                    userRole={userRole}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredBillings.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={handleItemsPerPageChange}
            totalItems={totalItems}
            startItem={startItem}
            endItem={endItem}
          />
        )}
      </div>
    </div>
  );
};

BillingRow.displayName = "BillingRow";

export default BillingList;