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
  AcademicCapIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/solid";
import GenericUserCreate from "./GenericUserCreate";
import NurseDetail from "./NurseDetail";
import NurseUpdate from "./NurseUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";

// Constants
const SEARCH_FIELDS = [
  "first_name",
  "last_name",
  "phone_number",
  "role",
  "description",
  "date_of_birth",
  "gender",
  "email",
  "department_name",
  "specialization",
  "certification_level",
  "nursing_license_number",
  "created_at",
  "updated_at",
];

const GENDER_COLORS = {
  male: "bg-blue-50 text-blue-600",
  female: "bg-pink-50 text-pink-600",
  default: "bg-gray-50 text-gray-600",
};

const ROLE_COLORS = {
  nurse: "bg-green-50 text-green-600",
  doctor: "bg-blue-50 text-blue-600",
  admin: "bg-purple-50 text-purple-600",
  secretary: "bg-yellow-50 text-yellow-600",
  patient: "bg-gray-50 text-gray-600",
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
      <p className="text-gray-500 font-normal">Loading nurses...</p>
    </div>
  </div>
);

const ErrorMessage = ({ error }) => (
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
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load nurses</h3>
      <p className="text-gray-500">
        {error?.message || error?.data?.message || "Please try again later"}
      </p>
    </div>
  </div>
);

const TableHeader = () => (
  <thead className="bg-gray-50">
    <tr>
      {["Nurse", "Email", "Phone", "Department", "Gender", "Date of Birth", "Role", "Actions"].map(
        (header, index) => (
          <th
            key={header}
            className={`px-2 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider ${
              index === 7 ? "text-right" : ""
            }`}
          >
            {header}
          </th>
        )
      )}
    </tr>
  </thead>
);

const EmptyState = ({ searchTerm, onCreateClick, userRole }) => (
  <tr>
    <td colSpan="8" className="px-2 py-12">
      <div className="text-center">
        <AcademicCapIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-600">No nurses found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm ? "Try adjusting your search terms." : "Get started by creating a new nurse."}
        </p>
        {!searchTerm && (userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="btn-emerald inline-flex items-center gap-2 text-sm"
            >
              <PlusIcon className="h-4 w-4" />
              Add Nurse
            </button>
          </div>
        )}
      </div>
    </td>
  </tr>
);

const NurseRow = React.memo(({ nurse, onView, onEdit, onDelete, userRole, currentUserId }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-2 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {nurse.first_name?.charAt(0)?.toUpperCase() || "N"}
          </span>
        </div>
        <div>
          <div className="text-sm text-gray-600 font-normal capitalize">
            {nurse.first_name} {nurse.last_name}
          </div>
          {nurse.specialization && (
            <div className="text-xs text-gray-400 capitalize">
              {nurse.specialization}
            </div>
          )}
        </div>
      </div>
    </td>

    <td className="px-2 py-3">
      {nurse.email ? (
        <div className="flex items-center text-sm text-gray-700">
          <EnvelopeIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{nurse.email}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No email provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {nurse.phone_number ? (
        <div className="flex items-center text-sm text-gray-700">
          <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{nurse.phone_number}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No phone provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {nurse.department_name ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-normal ${
            getColorClass(nurse.department_name, DEPARTMENT_COLORS)
          }`}
        >
          <BuildingOfficeIcon className="w-3 h-3 mr-1" />
          {nurse.department_name}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No department</span>
      )}
    </td>

    <td className="px-2 py-3">
      {nurse.gender ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${
            getColorClass(nurse.gender, GENDER_COLORS)
          }`}
        >
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {nurse.gender.charAt(0).toUpperCase() + nurse.gender.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">Not specified</span>
      )}
    </td>

    <td className="px-2 py-3">
      {nurse.date_of_birth ? (
        <div className="flex items-center text-sm text-gray-700">
          <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
          <span>{formatDate(nurse.date_of_birth)}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No DOB provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {nurse.role ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${
            getColorClass(nurse.role, ROLE_COLORS)
          }`}
        >
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {nurse.role.charAt(0).toUpperCase() + nurse.role.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No role assigned</span>
      )}
    </td>

    <td className="px-2 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(nurse)}
          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
          aria-label="View Nurse"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        {/* Edit button - allow doctors, admins, employees, and nurses (own profile) */}
        {(userRole === 'admin' || userRole === 'doctor' || userRole === 'employee' || (userRole === 'nurse' && nurse.id === currentUserId)) && (
          <button
            onClick={() => onEdit(nurse)}
            className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
            aria-label="Edit Nurse"
            title="Edit Nurse"
          >
            <PencilSquareIcon className="h-4 w-4" />
          </button>
        )}
        {/* Delete button - only admins and employees can delete, nurses can delete own profile */}
        {(userRole === 'admin' || userRole === 'employee' || (userRole === 'nurse' && nurse.id === currentUserId)) && (
          <button
            onClick={() => onDelete(nurse)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
            aria-label="Delete Nurse"
            title="Delete Nurse"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </td>
  </tr>
));

const Pagination = ({ currentPage, totalPages, itemsPerPage, totalItems, onPageChange, onItemsPerPageChange }) => {
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const goToFirstPage = () => onPageChange(1);
  const goToPreviousPage = () => onPageChange(Math.max(1, currentPage - 1));
  const goToNextPage = () => onPageChange(Math.min(totalPages, currentPage + 1));
  const goToLastPage = () => onPageChange(totalPages);

  return (
    <div className="px-6 py-3 bg-white border-t border-gray-200 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-700">Show</span>
          <select
            value={itemsPerPage}
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            className="border border-gray-300 rounded px-2 py-1 text-sm"
          >
            {ITEMS_PER_PAGE_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <span className="text-sm text-gray-700">per page</span>
        </div>
        <div className="text-sm text-gray-700">
          Showing {startItem} to {endItem} of {totalItems} nurses
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={goToFirstPage}
          disabled={currentPage === 1}
          className="p-1 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronDoubleLeftIcon className="h-4 w-4" />
        </button>
        <button
          onClick={goToPreviousPage}
          disabled={currentPage === 1}
          className="p-1 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
        <span className="px-3 py-1 text-sm text-gray-700">
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={goToNextPage}
          disabled={currentPage === totalPages}
          className="p-1 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
        <button
          onClick={goToLastPage}
          disabled={currentPage === totalPages}
          className="p-1 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronDoubleRightIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

const NurseList = () => {
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();

  const { data: users, isLoading, error, refetch } = useGetUsersQuery();
  const [deleteUser] = useDeleteUserMutation();

  // Filter users to get only nurses with role-based access control
  const nurses = useMemo(() => {
    // Handle different possible API response structures
    let userData = users;
    if (users && typeof users === 'object') {
      if (users.data && Array.isArray(users.data)) {
        userData = users.data;
      } else if (users.users && Array.isArray(users.users)) {
        userData = users.users;
      } else if (users.results && Array.isArray(users.results)) {
        userData = users.results;
      }
    }

    if (!userData || !Array.isArray(userData)) {
      return [];
    }

    // First filter to get only nurses
    const allNurses = userData.filter((u) => u.role === 'nurse');

    // Apply role-based access control
    const currentUserRole = user?.role?.toLowerCase();
    const currentUserId = user?.id;

    // If current user is a nurse, only show their own profile
    if (currentUserRole === 'nurse') {
      return allNurses.filter((nurse) => nurse.id === currentUserId);
    }

    // If current user is doctor or admin, show all nurses
    if (currentUserRole === 'doctor' || currentUserRole === 'admin') {
      return allNurses;
    }

    // Default: return empty array for other roles (secretary, patient, etc.)
    return [];
  }, [users, user]);

  const [selectedNurse, setSelectedNurse] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Search and filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData: filteredNurses,
  } = useSearchAndFilter(nurses, SEARCH_FIELDS);

  // Delete confirmation hook
  const {
    showDeleteModal,
    itemToDelete,
    handleDeleteClick,
    handleDeleteCancel,
    handleDeleteConfirm,
  } = useDeleteConfirmation(deleteUser);

  // Calculate pagination
  const totalItems = filteredNurses.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedNurses = filteredNurses.slice(startIndex, startIndex + itemsPerPage);

  // Event handlers
  const handleCreateClick = useCallback(() => setCreateOpen(true), []);

  const handleCreateClose = useCallback(() => {
    setCreateOpen(false);
    refetch();
  }, [refetch]);

  const handleViewClick = useCallback((nurse) => {
    setSelectedNurse(nurse);
    setDetailOpen(true);
  }, []);

  const handleDetailClose = useCallback(() => {
    setDetailOpen(false);
    setSelectedNurse(null);
  }, []);

  const handleEditClick = useCallback((nurse) => {
    setSelectedNurse(nurse);
    setUpdateOpen(true);
  }, []);

  const handleUpdateClose = useCallback(() => {
    setUpdateOpen(false);
    setSelectedNurse(null);
  }, []);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  }, []);

  // Loading state
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // Error state
  if (error) {
    return <ErrorMessage error={error} />;
  }

  return (
    <div className="space-y-2">
      {/* Header Section (matched to DoctorList) */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <UserIcon className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-lg font-normal text-gray-600">Nurses</h1>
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
                placeholder="Search nurses by name, email, license number, or certification..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button - Accessible to doctors, admins, and employees */}
            {(userRole === 'admin' || userRole === 'doctor' || userRole === 'employee') && (
              <button
                onClick={handleCreateClick}
                className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create Nurse"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Nurse</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <GenericUserCreate initialRole="nurse" closeModal={handleCreateClose} />}

      {/* Table */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <TableHeader />
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedNurses.length === 0 ? (
                <EmptyState 
                  searchTerm={searchTerm} 
                  onCreateClick={handleCreateClick}
                  userRole={userRole}
                />
              ) : (
                paginatedNurses.map((nurse) => (
                  <NurseRow
                    key={nurse.id}
                    nurse={nurse}
                    onView={handleViewClick}
                    onEdit={handleEditClick}
                    onDelete={handleDeleteClick}
                    userRole={userRole}
                    currentUserId={user?.id}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {paginatedNurses.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        )}
      </div>

      {/* Additional Modals */}
      {isDetailOpen && selectedNurse && (
        <NurseDetail
          isOpen={isDetailOpen}
          onClose={handleDetailClose}
          nurse={selectedNurse}
        />
      )}

      {isUpdateOpen && selectedNurse && (
        <NurseUpdate
          isOpen={isUpdateOpen}
          onClose={handleUpdateClose}
          nurse={selectedNurse}
        />
      )}

      {showDeleteModal && (
        <DeleteConfirmation
          isOpen={showDeleteModal}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title="Delete Nurse"
          message="Are you sure you want to delete this nurse? This action cannot be undone."
        />
      )}
    </div>
  );
};

export default NurseList;