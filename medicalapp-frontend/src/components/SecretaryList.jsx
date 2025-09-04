import React, { useState, useMemo, useCallback } from "react";
import { useSelector } from 'react-redux';
import {
  useGetUsersQuery,
  useDeleteUserMutation,
} from "../store/slices/userApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  UserIcon,
  CalendarDaysIcon,
  PhoneIcon,
  EnvelopeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  UserGroupIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/solid";
import GenericUserCreate from "./GenericUserCreate";
import SecretaryDetail from "./SecretaryDetail";
import SecretaryUpdate from "./SecretaryUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import { showSuccess, showError } from "../utils/toast";

// Constants
const SEARCH_FIELDS = [
  "first_name",
  "last_name", 
  "phone_number",
  "email",
  "gender",
  "date_of_birth",
  "created_at",
  "updated_at",
];

const GENDER_COLORS = {
  male: "bg-blue-50 text-blue-600",
  female: "bg-pink-50 text-pink-600", 
  default: "bg-gray-50 text-gray-600",
};

const DEPARTMENT_COLORS = {
  cardiology: "bg-red-50 text-red-600",
  neurology: "bg-purple-50 text-purple-600",
  pediatrics: "bg-blue-50 text-blue-600",
  orthopedics: "bg-green-50 text-green-600",
  emergency: "bg-red-50 text-red-600",
  surgery: "bg-orange-50 text-orange-600",
  radiology: "bg-indigo-50 text-indigo-600",
  oncology: "bg-pink-50 text-pink-600",
  psychiatry: "bg-teal-50 text-teal-600",
  dermatology: "bg-yellow-50 text-yellow-600",
  default: "bg-gray-50 text-gray-600",
};

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Utility functions
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short", 
    day: "numeric",
  });
};

const getColorClass = (value, colorMap) => {
  return colorMap[value?.toLowerCase()] || colorMap.default;
};

const LoadingSpinner = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      <p className="text-gray-500 font-normal">Loading secretaries...</p>
    </div>
  </div>
);

const ErrorMessage = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
        <svg
          className="w-8 h-8 text-red-500"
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
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load secretaries</h3>
      <p className="text-gray-500 mb-4">There was an error loading secretary data.</p>
      <button className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors">
        Try Again
      </button>
    </div>
  </div>
);

const SecretaryRow = React.memo(({ secretary, onView, onEdit, onDelete, userRole }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-2 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {secretary.first_name?.charAt(0)?.toUpperCase() || "S"}
          </span>
        </div>
        <div>
          <div className="text-sm text-gray-600 font-normal capitalize">
            {secretary.first_name} {secretary.last_name}
          </div>
          <div className="text-xs text-gray-400 capitalize">
            Secretary
          </div>
        </div>
      </div>
    </td>

    <td className="px-2 py-3">
      {secretary.email ? (
        <div className="flex items-center text-sm text-gray-700">
          <EnvelopeIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{secretary.email}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No email provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {secretary.phone_number ? (
        <div className="flex items-center text-sm text-gray-700">
          <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{secretary.phone_number}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No phone provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {secretary.department_name ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-normal ${
            getColorClass(secretary.department_name, DEPARTMENT_COLORS)
          }`}
        >
          <BuildingOfficeIcon className="w-3 h-3 mr-1" />
          {secretary.department_name}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No department</span>
      )}
    </td>

    <td className="px-2 py-3">
      {secretary.gender ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(
            secretary.gender,
            GENDER_COLORS
          )}`}
        >
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {secretary.gender.charAt(0).toUpperCase() + secretary.gender.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">Not specified</span>
      )}
    </td>

    <td className="px-2 py-3">
      {secretary.date_of_birth ? (
        <div className="flex items-center text-sm text-gray-700">
          <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{formatDate(secretary.date_of_birth)}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No DOB provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal bg-green-50 text-green-600">
        <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
        Secretary
      </span>
    </td>

    <td className="px-2 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(secretary)}
          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
          aria-label="View Secretary"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        {/* Edit/Delete buttons - hidden from nurses and when functions are null */}
        {userRole !== 'nurse' && onEdit && (
          <button
            onClick={() => onEdit(secretary)}
            className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
            aria-label="Edit Secretary"
            title="Edit Secretary"
          >
            <PencilSquareIcon className="h-4 w-4" />
          </button>
        )}
        {userRole !== 'nurse' && onDelete && (
          <button
            onClick={() => onDelete(secretary)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
            aria-label="Delete Secretary"
            title="Delete Secretary"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </td>
  </tr>
));

const SecretaryList = () => {
  // Get user role at top level to follow Rules of Hooks
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();

  const { data: usersData, isLoading, error } = useGetUsersQuery();
  const [deleteUser] = useDeleteUserMutation();

  const [selectedSecretary, setSelectedSecretary] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Filter for secretary users only and ensure it's an array
  const secretaryList = useMemo(() => {
    const usersResults = usersData?.results || usersData || [];
    const secretaries = Array.isArray(usersResults) ? usersResults.filter(user => user.role === 'secretary') : [];
    return secretaries;
  }, [usersData]);

  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    secretaryList,
    SEARCH_FIELDS
  );

  // Pagination calculations
  const totalItems = filteredData?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Adjust current page if it's out of bounds after filtering
  React.useEffect(() => {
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
    setCurrentPage(1); // Reset to first page when items per page changes
  };

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(totalPages);
  const goToPrevPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleDelete: performDelete,
  } = useDeleteConfirmation();

  // Event handlers
  const openCreateModal = useCallback(() => setCreateOpen(true), []);
  const closeCreateModal = useCallback(() => setCreateOpen(false), []);

  const openDetailModal = useCallback((secretary) => {
    setSelectedSecretary(secretary);
    setDetailOpen(true);
  }, []);

  const closeDetailModal = useCallback(() => {
    setDetailOpen(false);
    setSelectedSecretary(null);
  }, []);

  const openUpdateModal = useCallback((secretary) => {
    setSelectedSecretary(secretary);
    setUpdateOpen(true);
  }, []);

  const closeUpdateModal = useCallback(() => {
    setUpdateOpen(false);
    setSelectedSecretary(null);
  }, []);

  const handleDeleteClick = useCallback((secretary) => {
    openDeleteConfirmation(
      () => performDeleteSecretary(secretary.id),
      {
        title: 'Delete Secretary',
        message: `Are you sure you want to delete ${secretary.first_name} ${secretary.last_name}? This action cannot be undone.`,
        confirmText: 'Delete Secretary',
        cancelText: 'Cancel'
      }
    );
  }, [openDeleteConfirmation]);

  const performDeleteSecretary = useCallback(async (secretaryId) => {
    try {
      await deleteUser(secretaryId).unwrap();
      showSuccess('Secretary deleted successfully!');
    } catch (error) {
      console.error('Delete error:', error);
      showError('Failed to delete secretary. Please try again.');
    }
  }, [deleteUser]);

  // Loading and error states
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage />;

  return (
    <div className="space-y-2">
      {/* Header Section (matched to DoctorList) */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <UserGroupIcon className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-lg font-normal text-gray-600">Secretaries</h1>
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
                placeholder="Search secretaries, email, phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button - Hidden for secretary users */}
            {userRole !== 'secretary' && (
              <button
                onClick={openCreateModal}
                className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create Secretary"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Secretary</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Secretary
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Gender
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Date of Birth
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData?.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12">
                    <div className="text-center">
                      <UserGroupIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-600 mb-2">No secretaries found</h3>
                      <p className="text-gray-500">
                        {searchTerm ? 'Try adjusting your search criteria.' : 'Get started by adding your first secretary.'}
                      </p>
                      {!searchTerm && userRole !== 'secretary' && (
                        <button
                          onClick={openCreateModal}
                          className="mt-4 inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                        >
                          <PlusIcon className="w-4 h-4 mr-2" />
                          Add Secretary
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData?.map((secretary) => (
                  <SecretaryRow
                    key={secretary.id}
                    secretary={secretary}
                    onView={openDetailModal}
                    onEdit={userRole === 'secretary' ? null : openUpdateModal}
                    onDelete={userRole === 'secretary' ? null : handleDeleteClick}
                    userRole={userRole}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Page <span className="font-medium">{currentPage}</span> of{' '}
                <span className="font-medium">{totalPages}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={goToFirstPage}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  title="First page"
                >
                  <ChevronDoubleLeftIcon className="w-4 h-4" />
                </button>
                
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  title="Previous page"
                >
                  <ChevronLeftIcon className="w-4 h-4" />
                </button>
                
                <span className="px-4 py-2 text-sm text-gray-700">
                  {Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)}-
                  {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems}
                </span>
                
                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  title="Next page"
                >
                  <ChevronRightIcon className="w-4 h-4" />
                </button>
                
                <button
                  onClick={goToLastPage}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  title="Last page"
                >
                  <ChevronDoubleRightIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Secretary Modal */}
      {isCreateOpen && (
        <GenericUserCreate initialRole="secretary" closeModal={closeCreateModal} />
      )}

      {/* Secretary Detail Modal */}
      {isDetailOpen && selectedSecretary && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <SecretaryDetail secretary={selectedSecretary} closeModal={closeDetailModal} />
          </div>
        </div>
      )}

      {/* Secretary Update Modal */}
      {isUpdateOpen && selectedSecretary && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <SecretaryUpdate secretary={selectedSecretary} closeModal={closeUpdateModal} />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        isLoading={isDeleting}
        onClose={closeDeleteConfirmation}
        onConfirm={performDelete}
        title={deleteConfig?.title}
        message={deleteConfig?.message}
        confirmText={deleteConfig?.confirmText}
        cancelText={deleteConfig?.cancelText}
      />
    </div>
  );
};

export default SecretaryList;