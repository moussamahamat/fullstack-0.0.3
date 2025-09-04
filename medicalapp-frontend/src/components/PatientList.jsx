import React, { useState, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useGetPatientsQuery,
  useDeletePatientMutation,
} from "../store/slices/patientApi";
import { logout } from "../store/slices/authSlice";
import { useLogoutMutation } from "../store/slices/authApi";
import { useNavigate } from "react-router-dom";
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
} from "@heroicons/react/24/solid";
import GenericUserCreate from "./GenericUserCreate";
import PatientDetail from "./PatientDetail";
import PatientUpdate from "./PatientUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";

// Constants
const SEARCH_FIELDS = [
  'full_name',
  'phone_number',
  'role',
  'description',
  'date_of_birth',
  'gender',
  'email',
  'created_at',
  'updated_at'
];

const GENDER_COLORS = {
  male: 'bg-blue-50 text-blue-600',
  female: 'bg-pink-50 text-pink-600',
  default: 'bg-gray-50 text-gray-600'
};

const ROLE_COLORS = {
  patient: 'bg-green-50 text-green-600',
  vip: 'bg-purple-50 text-purple-600',
  emergency: 'bg-red-50 text-red-600',
  default: 'bg-gray-50 text-gray-600'
};

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Utility functions
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const getColorClass = (value, colorMap) => {
  return colorMap[value?.toLowerCase()] || colorMap.default;
};

// Loading component
const LoadingSpinner = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      <p className="text-gray-500 font-normal">Loading patients...</p>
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
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load patients</h3>
      <p className="text-gray-500">Please try again later</p>
    </div>
  </div>
);

// Table header component
const TableHeader = ({ isDoctor }) => (
  <thead className="bg-gray-50">
    <tr>
      {[
        'Patient',
        'Email',
        'Phone',
        'Gender',
        'Date of Birth',
        ...(isDoctor ? ['Primary Care Physician'] : []),
        'Role',
        'Actions'
      ].map((header, index) => (
        <th
          key={header}
          className={`px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider ${
            (isDoctor ? index === 7 : index === 6) ? 'text-right' : ''
          }`}
        >
          {header}
        </th>
      ))}
    </tr>
  </thead>
);

// Empty state component
const EmptyState = ({ searchTerm, onCreateClick, isDoctor }) => (
  <tr>
    <td colSpan={isDoctor ? "8" : "7"} className="px-4 py-12">
      <div className="text-center">
        <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-600">No patients found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new patient.'}
        </p>
        {!searchTerm && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="btn-primary-professional inline-flex items-center gap-2 text-sm"
            >
              <PlusIcon className="h-4 w-4" />
              Add Patient
            </button>
          </div>
        )}
      </div>
    </td>
  </tr>
);

// Patient row component
const PatientRow = React.memo(({ patient, onView, onEdit, onDelete, isDoctor, userRole }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-4 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {patient.first_name?.charAt(0)?.toUpperCase() || 'P'}
          </span>
        </div>
        <div className="text-sm text-gray-600 font-normal capitalize">
          {patient.first_name} {patient.last_name}
        </div>
      </div>
    </td>

    <td className="px-4 py-3">
      {patient.email ? (
        <div className="flex items-center text-sm text-gray-700">
          <EnvelopeIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{patient.email}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No email provided</span>
      )}
    </td>

    <td className="px-4 py-3">
      {patient.phone_number ? (
        <div className="flex items-center text-sm text-gray-700">
          <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{patient.phone_number}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No phone provided</span>
      )}
    </td>

    <td className="px-4 py-3">
      {patient.gender ? (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(patient.gender, GENDER_COLORS)}`}>
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">Not specified</span>
      )}
    </td>

    <td className="px-4 py-3">
      {patient.date_of_birth ? (
        <div className="flex items-center text-sm text-gray-700">
          <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
          <span>{formatDate(patient.date_of_birth)}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No DOB provided</span>
      )}
    </td>

    {isDoctor && (
      <td className="px-4 py-3">
        {patient.primary_care_physician_name ? (
          <div className="flex items-center text-sm text-gray-700">
            <UserIcon className="h-4 w-4 text-green-500 mr-2" />
            <span>{patient.primary_care_physician_name}</span>
          </div>
        ) : (
          <span className="text-gray-400 italic text-sm">Not assigned</span>
        )}
      </td>
    )}

    <td className="px-4 py-3">
      {patient.role ? (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(patient.role, ROLE_COLORS)}`}>
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {patient.role.charAt(0).toUpperCase() + patient.role.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No role assigned</span>
      )}
    </td>

    <td className="px-4 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(patient)}
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
          aria-label="View Patient"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        {/* Delete buttons - hidden from nurses and secretaries, Edit allowed for secretaries */}
        {userRole !== 'nurse' && (
          <>
            <button
              onClick={() => onEdit(patient)}
              className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
              aria-label="Edit Patient"
              title="Edit Patient"
            >
              <PencilSquareIcon className="h-4 w-4" />
            </button>
            {/* Delete button - hidden from secretaries */}
            {userRole !== 'secretary' && (
              <button
                onClick={() => onDelete(patient)}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                aria-label="Delete Patient"
                title="Delete Patient"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </div>
    </td>
  </tr>
));

const PatientList = () => {
  // Get current user role
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();
  const isDoctor = userRole === 'doctor' || userRole === 'admin';
  const isPatient = userRole === 'patient';

  const { data: patients, error, isLoading, refetch } = useGetPatientsQuery();

  // Handle error state
  if (error && !isLoading) {
    console.error('Error loading patients:', error);
  }
  const [deletePatient] = useDeletePatientMutation();
  const [logoutMutation] = useLogoutMutation();

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Memoize patients with full name to avoid recalculation
  const patientsWithFullName = useMemo(() => {
    // Handle paginated response - access results array
    const patientsArray = patients?.results || patients || [];
    if (!Array.isArray(patientsArray)) return [];
    return patientsArray.map(patient => ({
      ...patient,
      full_name: `${patient.first_name} ${patient.last_name}`,
    }));
  }, [patients]);

  // Search and Filter functionality
  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    patientsWithFullName,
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

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  // Event handlers
  const handleView = useCallback((patient) => {
    setSelectedPatient(patient);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((patient) => {
    setSelectedPatient(patient);
    setUpdateOpen(true);
  }, []);

  const handleDelete = useCallback((patient) => {
    // Check if patient is deleting themselves
    const isSelfDeletion = user?.id === patient.id;
    
    openDeleteConfirmation({
      title: "Delete Patient",
      message: `Are you sure you want to delete this patient? This action cannot be undone.${isSelfDeletion ? ' You will be automatically signed out after deletion.' : ''}`,
      itemName: `${patient.first_name} ${patient.last_name}`,
      confirmText: "Delete Patient",
      cancelText: "Cancel",
      loadingMessage: "Deleting patient…",
      successMessage: "Patient deleted successfully.",
      errorMessage: "Failed to delete patient.",
      onDelete: async () => {
        await deletePatient(patient.id).unwrap();
        
        // If patient deleted themselves, log them out
        if (isSelfDeletion) {
          try {
            await logoutMutation().unwrap();
          } catch (error) {
            console.error('Logout error after self-deletion:', error);
          } finally {
            dispatch(logout());
            navigate("/landing", { replace: true });
          }
        }
      },
    });
  }, [deletePatient, logoutMutation, dispatch, navigate, user?.id, openDeleteConfirmation]);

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
              <UserIcon className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-lg font-normal text-gray-600">Patients</h1>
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
                placeholder="Search patients, email, phone, role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button - Hidden for patients and nurses */}
            {!isPatient && userRole !== 'nurse' && (
              <button
                onClick={handleCreateOpen}
                className="btn-primary-professional inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create Patient"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Patient</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <GenericUserCreate initialRole="patient" closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <PatientDetail
          patient={selectedPatient}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <PatientUpdate
          patientId={selectedPatient?.id}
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
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <TableHeader isDoctor={isDoctor} />
            <tbody className="divide-y divide-gray-200 bg-white">
              {paginatedData?.length === 0 ? (
                <EmptyState searchTerm={searchTerm} onCreateClick={handleCreateOpen} isDoctor={isDoctor} />
              ) : (
                paginatedData?.map((patient) => (
                  <PatientRow
                    key={patient.id}
                    patient={patient}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    isDoctor={isDoctor}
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

export default PatientList;