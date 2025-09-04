import React, { useState, useMemo, useCallback } from "react";
import { useSelector } from 'react-redux';
import {
  useGetDoctorsQuery,
  useDeleteDoctorMutation,
} from "../store/slices/doctorApi";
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
import DoctorDetail from "./DoctorDetail";
import DoctorUpdate from "./DoctorUpdate";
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
  "created_at",
  "updated_at",
];

const GENDER_COLORS = {
  male: "bg-blue-50 text-blue-600",
  female: "bg-pink-50 text-pink-600",
  default: "bg-gray-50 text-gray-600",
};

const ROLE_COLORS = {
  doctor: "bg-green-50 text-green-600",
  physician: "bg-green-50 text-green-600",
  surgeon: "bg-red-50 text-red-600",
  specialist: "bg-purple-50 text-purple-600",
  consultant: "bg-blue-50 text-blue-600",
  resident: "bg-yellow-50 text-yellow-600",
  admin: "bg-gray-50 text-gray-600",
  patient: "bg-indigo-50 text-indigo-600",
  employee: "bg-orange-50 text-orange-600",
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
      <p className="text-gray-500 font-normal">Loading doctors...</p>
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
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load doctors</h3>
      <p className="text-gray-500">Please try again later</p>
    </div>
  </div>
);

const TableHeader = () => (
  <thead className="bg-gray-50">
    <tr>
      {["Doctor", "Email", "Phone", "Department", "Gender", "Date of Birth", "Role", "Actions"].map(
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
        <h3 className="mt-2 text-sm font-medium text-gray-600">No doctors found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm ? "Try adjusting your search terms." : "Get started by creating a new doctor."}
        </p>
        {!searchTerm && userRole !== 'secretary' && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="btn-emerald inline-flex items-center gap-2 text-sm"
            >
              <PlusIcon className="h-4 w-4" />
              Add Doctor
            </button>
          </div>
        )}
      </div>
    </td>
  </tr>
);

const DoctorRow = React.memo(({ doctor, onView, onEdit, onDelete, userRole }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-2 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {doctor.first_name?.charAt(0)?.toUpperCase() || "D"}
          </span>
        </div>
        <div>
          <div className="text-sm text-gray-600 font-normal capitalize">
            Dr. {doctor.first_name} {doctor.last_name}
          </div>
          {doctor.specialization && (
            <div className="text-xs text-gray-400 capitalize">
              {doctor.specialization}
            </div>
          )}
        </div>
      </div>
    </td>

    <td className="px-2 py-3">
      {doctor.email ? (
        <div className="flex items-center text-sm text-gray-700">
          <EnvelopeIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{doctor.email}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No email provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {doctor.phone_number ? (
        <div className="flex items-center text-sm text-gray-700">
          <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{doctor.phone_number}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No phone provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {doctor.department_name ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-normal ${getColorClass(
            doctor.department_name,
            DEPARTMENT_COLORS
          )}`}
        >
          <BuildingOfficeIcon className="w-3 h-3 mr-1" />
          {doctor.department_name}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No department</span>
      )}
    </td>

    <td className="px-2 py-3">
      {doctor.gender ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(
            doctor.gender,
            GENDER_COLORS
          )}`}
        >
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {doctor.gender.charAt(0).toUpperCase() + doctor.gender.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">Not specified</span>
      )}
    </td>

    <td className="px-2 py-3">
      {doctor.date_of_birth ? (
        <div className="flex items-center text-sm text-gray-700">
          <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
          <span>{formatDate(doctor.date_of_birth)}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No DOB provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {doctor.role ? (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(
            doctor.role,
            ROLE_COLORS
          )}`}
        >
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {doctor.role.charAt(0).toUpperCase() + doctor.role.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No role assigned</span>
      )}
    </td>

    <td className="px-2 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(doctor)}
          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
          aria-label="View Doctor"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        {/* Edit/Delete buttons - hidden from nurses and secretaries */}
        {userRole !== 'nurse' && userRole !== 'secretary' && (
          <>
            <button
              onClick={() => onEdit(doctor)}
              className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
              aria-label="Edit Doctor"
              title="Edit Doctor"
            >
              <PencilSquareIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(doctor)}
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
              aria-label="Delete Doctor"
              title="Delete Doctor"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </td>
  </tr>
));

const DoctorList = () => {
  // Get user role at top level to follow Rules of Hooks
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();

  const { data: doctors, isLoading, error } = useGetDoctorsQuery();
  const [deleteDoctor] = useDeleteDoctorMutation();

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Ensure doctor data is always an array
  const doctorList = useMemo(() => {
    // Handle paginated response - extract results array
    const doctorsData = doctors?.results || doctors || [];
    return Array.isArray(doctorsData) ? doctorsData : [];
  }, [doctors]);

  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    doctorList,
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
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleView = useCallback((doctor) => {
    setSelectedDoctor(doctor);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((doctor) => {
    setSelectedDoctor(doctor);
    setUpdateOpen(true);
  }, []);

  const handleDelete = useCallback((doctor) => {
    openDeleteConfirmation({
      title: "Delete Doctor",
      message: "Are you sure you want to delete this doctor? This action cannot be undone.",
      itemName: `Dr. ${doctor.first_name} ${doctor.last_name}`,
      confirmText: "Delete Doctor",
      cancelText: "Cancel",
      loadingMessage: "Deleting doctor…",
      successMessage: "Doctor deleted successfully.",
      errorMessage: "Failed to delete doctor.",
      onDelete: () => deleteDoctor(doctor.id).unwrap(),
    });
  }, [deleteDoctor, openDeleteConfirmation]);

  const handleCreateOpen = useCallback(() => setCreateOpen(true), []);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage />;

  return (
    <div className="space-y-2">
      {/* Header Section (matched to PatientList) */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <AcademicCapIcon className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-lg font-normal text-gray-600">Doctors</h1>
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
                placeholder="Search doctors, email, phone, role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button - Hidden for secretary users */}
            {userRole !== 'secretary' && (
              <button
                onClick={handleCreateOpen}
                className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create Doctor"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Doctor</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && <GenericUserCreate initialRole="doctor" closeModal={() => setCreateOpen(false)} />}
      {isDetailOpen && <DoctorDetail doctor={selectedDoctor} onClose={() => setDetailOpen(false)} />}
      {isUpdateOpen && <DoctorUpdate doctorId={selectedDoctor?.id} closeModal={() => setUpdateOpen(false)} />}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        {...deleteConfig}
      />

      {/* Table Section */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <TableHeader />
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData?.length === 0 ? (
                <EmptyState searchTerm={searchTerm} onCreateClick={handleCreateOpen} userRole={userRole} />
              ) : (
                paginatedData.map((doctor) => (
                  <DoctorRow
                    key={doctor.id}
                    doctor={doctor}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    userRole={userRole}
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

export default DoctorList;
