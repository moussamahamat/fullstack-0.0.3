import React, { useState, useMemo, memo, useCallback } from "react";
import { useSelector } from "react-redux";
import {
  useGetPaymentsQuery,
  useDeletePaymentMutation,
} from "../store/slices/paymentApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CreditCardIcon,
  BanknotesIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";
import PaymentCreate from "./PaymentCreate";
import PaymentUpdate from "./PaymentUpdate";
import PaymentDetail from "./PaymentDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

// Constants
const STATUS_COLORS = {
  completed: { background: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-400" },
  paid: { background: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-400" },
  success: { background: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-400" },
  pending: { background: "bg-amber-50", text: "text-amber-600", dot: "bg-amber-400" },
  processing: { background: "bg-amber-50", text: "text-amber-600", dot: "bg-amber-400" },
  failed: { background: "bg-red-50", text: "text-red-600", dot: "bg-red-400" },
  declined: { background: "bg-red-50", text: "text-red-600", dot: "bg-red-400" },
  error: { background: "bg-red-50", text: "text-red-600", dot: "bg-red-400" },
  cancelled: { background: "bg-gray-50", text: "text-gray-500", dot: "bg-gray-400" },
  refunded: { background: "bg-gray-50", text: "text-gray-500", dot: "bg-gray-400" },
  default: { background: "bg-gray-50", text: "text-gray-500", dot: "bg-gray-400" }
};

const PAYMENT_METHODS = {
  'credit card': { icon: CreditCardIcon, color: 'text-blue-500' },
  'debit card': { icon: CreditCardIcon, color: 'text-blue-500' },
  'card': { icon: CreditCardIcon, color: 'text-blue-500' },
  'cash': { icon: BanknotesIcon, color: 'text-emerald-500' },
  default: { icon: CreditCardIcon, color: 'text-gray-500' }
};

const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

const TABLE_HEADERS = [
  "Patient Name",
  "Amount",
  "Method",
  "Status",
  "Processed By",
  "Description",
  "Created At",
  "Actions"
];

// Utility Functions
const formatAmount = (amount) => {
  if (!amount) return "N/A";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const getStatusColors = (status) => {
  const statusKey = status?.toLowerCase();
  return STATUS_COLORS[statusKey] || STATUS_COLORS.default;
};

const getStatusIcon = (status) => {
  const statusKey = status?.toLowerCase();
  if (['completed', 'paid', 'success'].includes(statusKey)) {
    return <CheckCircleIcon className="h-3 w-3 text-emerald-500" />;
  }
  if (['pending', 'processing'].includes(statusKey)) {
    return <ClockIcon className="h-3 w-3 text-amber-500" />;
  }
  if (['failed', 'declined', 'error'].includes(statusKey)) {
    return <XCircleIcon className="h-3 w-3 text-red-500" />;
  }
  return <div className="w-2 h-2 bg-gray-400 rounded-full" />;
};

const getPaymentMethodIcon = (method) => {
  const methodKey = method?.toLowerCase();
  const methodConfig = PAYMENT_METHODS[methodKey] || PAYMENT_METHODS.default;
  const Icon = methodConfig.icon;
  return <Icon className={`h-4 w-4 ${methodConfig.color}`} />;
};

const capitalizeFirst = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

// Components
const PaymentRow = memo(({ payment, onView, onEdit, onDelete, userRole }) => {
  const { background, text, dot } = getStatusColors(payment.status);

  return (
    <tr className="hover:bg-gray-25 transition-colors duration-150">
      <td className="px-4 py-3">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center mr-3">
            <span className="text-white font-medium text-sm">
              {payment.billing_patient_name ? payment.billing_patient_name.charAt(0).toUpperCase() : 'P'}
            </span>
          </div>
          <div className="text-sm font-normal text-gray-700 capitalize">
            {payment.billing_patient_name || (
              <span className="text-gray-400 italic">No patient</span>
            )}
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <div className="text-sm font-medium text-gray-700">
          {formatAmount(payment.amount)}
        </div>
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center text-sm text-gray-700">
          {payment.payment_method ? (
            <>
              {getPaymentMethodIcon(payment.payment_method)}
              <span className="ml-2 capitalize font-light">
                {payment.payment_method}
              </span>
            </>
          ) : (
            <span className="text-gray-400 italic font-light">No method</span>
          )}
        </div>
      </td>

      <td className="px-4 py-3">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${background} ${text}`}>
          {getStatusIcon(payment.status)}
          <span className="ml-1.5 capitalize">
            {capitalizeFirst(payment.status) || "Unknown"}
          </span>
        </span>
      </td>

      <td className="px-4 py-3">
        <div className="text-sm font-normal text-gray-700">
          {payment.processed_by_name || (
            <span className="text-gray-400 italic">No processor</span>
          )}
        </div>
      </td>

      <td className="px-4 py-3">
        <div className="text-sm font-light text-gray-600 max-w-xs truncate">
          {payment.notes || (
            <span className="text-gray-400 italic">No description</span>
          )}
        </div>
      </td>

      <td className="px-4 py-3">
        <div className="text-sm font-light text-gray-600">
          {formatDate(payment.created_at)}
        </div>
      </td>

      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end space-x-1">
          <button
            onClick={onView}
            className="p-1.5 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-md transition-all duration-200"
            aria-label="View payment record"
            title="View Details"
          >
            <EyeIcon className="h-4 w-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1.5 text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-md transition-all duration-200"
            aria-label="Edit payment record"
            title="Edit Record"
          >
            <PencilSquareIcon className="h-4 w-4" />
          </button>
          {/* Delete button - hidden from secretaries */}
          {userRole !== 'secretary' && (
            <button
              onClick={onDelete}
              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all duration-200"
              aria-label="Delete payment record"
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
      <p className="text-sm font-light text-gray-500">Loading payment records...</p>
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
        {searchTerm ? "Try adjusting your search terms." : "Create your first payment record to get started."}
      </p>
      {!searchTerm && (
        <button
          onClick={onCreateClick}
          className="btn-emerald inline-flex items-center gap-1.5 text-sm"
        >
          <PlusIcon className="h-4 w-4" />
          Add Payment Record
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

  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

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

const PaymentList = () => {
  // Get user role for access control
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  
  const { data: payments, isLoading, error } = useGetPaymentsQuery();
  const [deletePayment] = useDeletePaymentMutation();
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [searchTerm, setSearchTerm] = useState("");

  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete
  } = useDeleteConfirmation();

  const filteredPayments = useMemo(() => {
    // Handle paginated response - access results array
    const paymentsList = payments?.results || payments || [];
    if (!Array.isArray(paymentsList)) return [];
    
    if (!searchTerm) return paymentsList;

    const term = searchTerm.toLowerCase();
    return paymentsList.filter(payment => {
      const patientName = payment.billing_patient_name?.toLowerCase() || '';
      const processedByName = payment.processed_by_name?.toLowerCase() || '';
      const paymentMethod = payment.payment_method?.toLowerCase() || '';
      const status = payment.status?.toLowerCase() || '';
      const notes = payment.notes?.toLowerCase() || '';
      const createdAt = payment.created_at?.toLowerCase() || '';
      const amount = String(payment.amount || '');

      return (
        patientName.includes(term) ||
        processedByName.includes(term) ||
        paymentMethod.includes(term) ||
        status.includes(term) ||
        notes.includes(term) ||
        createdAt.includes(term) ||
        amount.includes(term)
      );
    });
  }, [payments, searchTerm]);

  const totalItems = filteredPayments.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const currentItems = useMemo(() => {
    return filteredPayments.slice(startItem - 1, endItem);
  }, [filteredPayments, startItem, endItem]);

  const handleDelete = useCallback((payment) => {
    openDeleteConfirmation({
      title: "Delete Payment Record",
      message: "Are you sure you want to delete this payment record? This action cannot be undone.",
      itemName: `Payment of ${formatAmount(payment.amount)}`,
      confirmText: "Delete",
      cancelText: "Cancel",
      loadingMessage: "Deleting record...",
      successMessage: "Payment record deleted successfully.",
      errorMessage: "Failed to delete payment record.",
      onDelete: () => deletePayment(payment.id).unwrap(),
    });
  }, [deletePayment, openDeleteConfirmation]);

  const handleView = useCallback((payment) => {
    setSelectedPayment(payment);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((payment) => {
    setSelectedPayment(payment);
    setUpdateOpen(true);
  }, []);

  const handleCreateOpen = useCallback(() => {
    setCreateOpen(true);
  }, []);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  }, []);

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState />;

  return (
    <div className="space-y-2">
      <div className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <span className="h-5 w-5 text-white flex items-center justify-center text-sm font-bold">#</span>
            </div>
            <h1 className="text-xl text-gray-800">Payment Records</h1>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative min-w-0 sm:min-w-[320px]">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by patient, amount, method, status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-light text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm"
              />
            </div>
            <button
              onClick={handleCreateOpen}
              className="btn-emerald inline-flex items-center justify-center gap-2 text-sm"
              aria-label="Create new payment record"
            >
              <PlusIcon className="h-4 w-4" />
              Add Payment
            </button>
          </div>
        </div>
      </div>

      {isCreateOpen && <PaymentCreate closeModal={() => setCreateOpen(false)} />}
      {isDetailOpen && (
        <PaymentDetail
          payment={selectedPayment}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <PaymentUpdate
          payment={selectedPayment}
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

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50">
              <tr>
                {TABLE_HEADERS.map((header) => (
                  <th
                    key={header}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredPayments.length === 0 ? (
                <EmptyState
                  searchTerm={searchTerm}
                  onCreateClick={handleCreateOpen}
                />
              ) : (
                currentItems.map((payment) => (
                  <PaymentRow
                    key={payment.id}
                    payment={payment}
                    onView={() => handleView(payment)}
                    onEdit={() => handleEdit(payment)}
                    onDelete={() => handleDelete(payment)}
                    userRole={userRole}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredPayments.length > 0 && (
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

PaymentRow.displayName = "PaymentRow";

export default PaymentList;