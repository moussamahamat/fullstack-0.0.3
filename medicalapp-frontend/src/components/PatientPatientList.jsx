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
      <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load patients</h3>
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
        'Email',
        'Phone',
        'Gender',
        'Date of Birth',
        'Role',
        'Actions'
      ].map((header, index) => (
        <th
          key={header}
          className={`px-2 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider ${
            index === 6 ? 'text-right' : ''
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
    <td colSpan="7" className="px-4 py-12">
      <div className="text-center">
        <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No patients found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new patient.'}
        </p>
        {!searchTerm && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-normal rounded-lg transition-colors"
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
const PatientRow = React.memo(({ patient, onView, onEdit, onDelete }) => (
  <tr className="hover:bg-gray-50 transition-colors duration-150">
    <td className="px-2 py-3">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
          <span className="text-white text-sm font-medium">
            {patient.first_name?.charAt(0)?.toUpperCase() || 'P'}
          </span>
        </div>
        <div className="text-sm text-gray-900 font-normal capitalize">
          {patient.first_name} {patient.last_name}
        </div>
      </div>
    </td>

    <td className="px-2 py-3">
      {patient.email ? (
        <div className="flex items-center text-sm text-gray-700">
          <EnvelopeIcon className="h-4 w-4 text-blue-500 mr-2" />
          <span>{patient.email}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No email provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {patient.phone_number ? (
        <div className="flex items-center text-sm text-gray-700">
          <PhoneIcon className="h-4 w-4 text-green-500 mr-2" />
          <span>{patient.phone_number}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No phone provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {patient.gender ? (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(patient.gender, GENDER_COLORS)}`}>
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">Not specified</span>
      )}
    </td>

    <td className="px-2 py-3">
      {patient.date_of_birth ? (
        <div className="flex items-center text-sm text-gray-700">
          <CalendarDaysIcon className="h-4 w-4 text-gray-500 mr-2" />
          <span>{formatDate(patient.date_of_birth)}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-sm">No DOB provided</span>
      )}
    </td>

    <td className="px-2 py-3">
      {patient.role ? (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getColorClass(patient.role, ROLE_COLORS)}`}>
          <div className="w-2 h-2 rounded-full mr-1 bg-current opacity-60"></div>
          {patient.role.charAt(0).toUpperCase() + patient.role.slice(1)}
        </span>
      ) : (
        <span className="text-gray-400 italic text-sm">No role assigned</span>
      )}
    </td>

    <td className="px-2 py-3 text-right">
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={() => onView(patient)}
          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
          aria-label="View Patient"
          title="View Details"
        >
          <EyeIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => onEdit(patient)}
          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
          aria-label="Edit Patient"
          title="Edit Patient"
        >
          <PencilSquareIcon className="h-4 w-4" />
        </button>
        <button
          onClick={() => onDelete(patient)}
          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
          aria-label="Delete Patient"
          title="Delete Patient"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </td>
  </tr>
));

const PatientPatientList = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const { data: patients, isLoading, error } = useGetPatientsQuery();
  const [deletePatient] = useDeletePatientMutation();
  const [logoutMutation] = useLogoutMutation();

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Memoize patients with full name to avoid recalculation
  const patientsWithFullName = useMemo(() =>
    (patients || []).map(patient => ({
      ...patient,
      full_name: `${patient.first_name} ${patient.last_name}`,
    })), [patients]
  );

  // Search and Filter functionality
  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    patientsWithFullName,
    SEARCH_FIELDS
  );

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
            <h1 className="text-lg font-semibold text-gray-900">Patients</h1>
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
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={handleCreateOpen}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Patient"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Patient</span>
            </button>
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
          patient={selectedPatient}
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
            <TableHeader />
            <tbody className="divide-y divide-gray-200 bg-white">
              {filteredData?.length === 0 ? (
                <EmptyState searchTerm={searchTerm} onCreateClick={handleCreateOpen} />
              ) : (
                filteredData?.map((patient) => (
                  <PatientRow
                    key={patient.id}
                    patient={patient}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PatientPatientList;
