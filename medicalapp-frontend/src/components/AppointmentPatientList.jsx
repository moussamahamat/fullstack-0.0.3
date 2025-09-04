import React, { useState, useMemo } from "react";
import {
  useGetAppointmentsQuery,
  useDeleteAppointmentMutation,
  useCancelAppointmentMutation,
  useRescheduleAppointmentMutation,
} from "../store/slices/appointmentApi";

import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
  ClockIcon,
  UserIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  HeartIcon,
  ArrowPathIcon as RefreshIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from "@heroicons/react/24/solid";

import AppointmentCreate from "./AppointmentCreate";
import AppointmentUpdate from "./AppointmentUpdate";
import AppointmentDetail from "./AppointmentDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import CancellationModal from "./CancellationModal";
import RescheduleModal from "./RescheduleModal";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { showSuccess, showError } from "../utils/toast";

// Constants
const SERVICE_TYPE_COLORS = [
  'bg-indigo-100 text-indigo-800',
  'bg-teal-100 text-teal-800',
  'bg-cyan-100 text-cyan-800',
  'bg-emerald-100 text-emerald-800',
  'bg-lime-100 text-lime-800',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-800',
  'bg-violet-100 text-violet-800',
];

const SEARCH_FIELDS = [
  'patient_name',
  'doctor_name',
  'doctor_full_name',
  'service_type_name',
  'status_display',
  'date',
  'formatted_date',
  'start_time',
  'end_time',
  'formatted_start_time',
  'formatted_end_time',
  'time_range',
  'created_at',
  'updated_at'
];

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Utility functions
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateString;
  }
};

const formatTime = (timeString) => {
  if (!timeString) return 'N/A';
  try {
    const timeParts = timeString.split(':');
    const hours = parseInt(timeParts[0]);
    const minutes = timeParts[1];
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    return `${displayHours}:${minutes} ${period}`;
  } catch {
    return timeString;
  }
};

const getStatusColor = (status) => {
  const statusMap = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    checked_in: 'bg-indigo-100 text-indigo-800',
    in_progress: 'bg-purple-100 text-purple-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    no_show: 'bg-orange-100 text-orange-800',
    rescheduled: 'bg-cyan-100 text-cyan-800',
  };
  return statusMap[status?.toLowerCase()] || 'bg-gray-100 text-gray-800';
};

const getStatusIcon = (status) => {
  const iconMap = {
    pending: <ClockIcon className="h-3 w-3 text-yellow-500" />,
    confirmed: <CalendarDaysIcon className="h-3 w-3 text-blue-500" />,
    checked_in: <UserIcon className="h-3 w-3 text-indigo-500" />,
    in_progress: <HeartIcon className="h-3 w-3 text-purple-500" />,
    completed: <CheckCircleIcon className="h-3 w-3 text-green-500" />,
    cancelled: <XCircleIcon className="h-3 w-3 text-red-500" />,
    no_show: <ExclamationTriangleIcon className="h-3 w-3 text-orange-500" />,
    rescheduled: <RefreshIcon className="h-3 w-3 text-cyan-500" />,
  };
  return iconMap[status?.toLowerCase()] || <div className="w-2 h-2 bg-gray-400 rounded-full"></div>;
};

const getServiceTypeColor = (serviceType) => {
  if (!serviceType) return SERVICE_TYPE_COLORS[0];

  const hash = serviceType.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);

  return SERVICE_TYPE_COLORS[Math.abs(hash) % SERVICE_TYPE_COLORS.length];
};

// Date validation utility functions
const isAppointmentInPastOrToday = (appointmentDate) => {
  if (!appointmentDate) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0); // Reset time to start of day

  const appointmentDateObj = new Date(appointmentDate);
  appointmentDateObj.setHours(0, 0, 0, 0); // Reset time to start of day

  return appointmentDateObj <= today;
};

const canCancelAppointment = (appointment) => {
  const status = appointment.status_display?.toLowerCase();
  const isInPastOrToday = isAppointmentInPastOrToday(appointment.date);

  // Cannot cancel if:
  // 1. Already cancelled
  // 2. Completed
  // 3. No show
  // 4. Appointment is today or in the past
  const prohibitedStatuses = ['cancelled', 'completed', 'no_show'];

  return !prohibitedStatuses.includes(status) && !isInPastOrToday;
};

const canRescheduleAppointment = (appointment) => {
  const status = appointment.status_display?.toLowerCase();
  const isInPastOrToday = isAppointmentInPastOrToday(appointment.date);

  // Cannot reschedule if:
  // 1. Already cancelled
  // 2. Completed
  // 3. No show
  // 4. Appointment is today or in the past
  // 5. Reached maximum reschedule attempts (default 3)
  const prohibitedStatuses = ['cancelled', 'completed', 'no_show'];
  const maxRescheduleAttempts = 3; // This could be fetched from config
  const rescheduleAttempts = appointment.reschedule_attempts || 0;

  return !prohibitedStatuses.includes(status) && 
         !isInPastOrToday && 
         rescheduleAttempts < maxRescheduleAttempts;
};

// Components
const LoadingSpinner = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      <p className="text-gray-500 font-normal">Loading appointments...</p>
    </div>
  </div>
);

const ErrorState = () => (
  <div className="min-h-96 flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load appointments</h3>
      <p className="text-gray-500">Please try again later</p>
    </div>
  </div>
);

const EmptyState = ({ searchTerm, onCreateClick }) => (
  <tr>
    <td colSpan="7" className="px-4 py-12">
      <div className="text-center">
        <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-600">No appointments found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchTerm
            ? 'Try adjusting your search terms.'
            : 'Get started by creating a new appointment.'}
        </p>
        {!searchTerm && (
          <div className="mt-6">
            <button
              onClick={onCreateClick}
              className="btn-primary inline-flex items-center gap-2 text-sm"
            >
              <PlusIcon className="h-4 w-4" />
              Add Appointment
            </button>
          </div>
        )}
      </div>
    </td>
  </tr>
);

const AppointmentRow = ({ appointment, onView, onEdit, onCancel, onReschedule, onDelete }) => {
  const canCancel = canCancelAppointment(appointment);
  const canReschedule = canRescheduleAppointment(appointment);
  const isInPastOrToday = isAppointmentInPastOrToday(appointment.date);

  return (
    <tr className="hover:bg-gray-50 transition-colors duration-150">
      <td className="px-4 py-4">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
            <span className="text-white font-medium text-sm">
              {appointment.patient_name?.charAt(0)?.toUpperCase() || 'P'}
            </span>
          </div>
          <div className="text-sm text-gray-600 font-normal capitalize">
            {appointment.patient_name || 'Unknown Patient'}
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="text-sm text-gray-600 font-normal">
          {appointment.doctor_name ? (
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
              <span className="capitalize">{appointment.doctor_name}</span>
            </div>
          ) : (
            <span className="text-gray-500 italic">No doctor assigned</span>
          )}
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="text-sm text-gray-600 font-normal">
          {appointment.date ? (
            <div className="flex items-center">
              <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
              <span className={isInPastOrToday ? 'text-gray-600 ' : ''}>
                {formatDate(appointment.date)}
              </span>
              {isInPastOrToday && (
                <span className="ml-2 text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">
                  Past
                </span>
              )}
            </div>
          ) : (
            <span className="text-gray-500 italic">No date set</span>
          )}
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="text-sm text-gray-600 font-normal">
          {appointment.start_time || appointment.end_time ? (
            <div className="flex items-center">
              <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
              <span>
                {formatTime(appointment.start_time)}
                {appointment.end_time && appointment.start_time && (
                  <span className="text-gray-500"> - {formatTime(appointment.end_time)}</span>
                )}
              </span>
            </div>
          ) : (
            <span className="text-gray-500 italic">No time set</span>
          )}
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="text-sm text-gray-600 font-normal">
          {appointment.service_type_name ? (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getServiceTypeColor(appointment.service_type_name)}`}>
              <HeartIcon className="h-3 w-3 mr-1" />
              {appointment.service_type_name}
            </span>
          ) : (
            <span className="text-gray-500 italic">No service specified</span>
          )}
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="flex items-center">
          {appointment.status_display ? (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal ${getStatusColor(appointment.status_display)}`}>
              {getStatusIcon(appointment.status_display)}
              <span className="ml-1 capitalize">{appointment.status_display}</span>
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-normal bg-gray-100 text-gray-800">
              <div className="w-2 h-2 bg-gray-400 rounded-full mr-1"></div>
              Unknown
            </span>
          )}
        </div>
      </td>

      <td className=" py-4 text-right">
        <div className="flex items-center justify-end space-x-2">
          {/* Detail Button - Always available */}
          <button
            onClick={() => onView(appointment)}
            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
            aria-label="View Appointment"
            title="View Details"
          >
            <EyeIcon className="h-4 w-4" />
          </button>

          {/* Edit Button - Always available */}
          <button
            onClick={() => onEdit(appointment)}
            className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
            aria-label="Edit Appointment"
            title="Edit Appointment"
          >
            <PencilSquareIcon className="h-4 w-4" />
          </button>

          {/* Cancel Button - Conditional based on date and status */}
          <button
            onClick={canCancel ? () => onCancel(appointment) : undefined}
            disabled={!canCancel}
            className={`p-2 rounded-lg transition-all duration-200 ${
              canCancel
                ? 'text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer'
                : 'text-gray-300 cursor-not-allowed'
            }`}
            aria-label={canCancel ? "Cancel Appointment" : "Cannot cancel appointment"}
            title={
              canCancel
                ? "Cancel Appointment"
                : isInPastOrToday
                ? "Cannot cancel past or current date appointments"
                : "Cannot cancel this appointment"
            }
          >
            <XCircleIcon className="h-4 w-4" />
          </button>

          {/* Reschedule Button - Conditional based on date and status */}
          <button
            onClick={canReschedule ? () => onReschedule(appointment) : undefined}
            disabled={!canReschedule}
            className={`p-2 rounded-lg transition-all duration-200 ${
              canReschedule
                ? 'text-gray-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer'
                : 'text-gray-300 cursor-not-allowed'
            }`}
            aria-label={canReschedule ? "Reschedule Appointment" : "Cannot reschedule appointment"}
            title={
              canReschedule
                ? "Reschedule Appointment"
                : isInPastOrToday
                ? "Cannot reschedule past or current date appointments"
                : (appointment.reschedule_attempts || 0) >= 3
                ? "Maximum reschedule attempts reached"
                : "Cannot reschedule this appointment"
            }
          >
            <RefreshIcon className="h-4 w-4" />
          </button>

          {/* Delete Button - Always available */}
          <button
            onClick={() => onDelete(appointment)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
            aria-label="Delete Appointment"
            title="Delete Appointment"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

const AppointmentPatientList = () => {
  const {
    data: appointments,
    isLoading,
    error,
  } = useGetAppointmentsQuery();

  const [deleteAppointment] = useDeleteAppointmentMutation();
  const [cancelAppointment] = useCancelAppointmentMutation();
  const [rescheduleAppointment] = useRescheduleAppointmentMutation();

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [isCancelOpen, setCancelOpen] = useState(false);
  const [isRescheduleOpen, setRescheduleOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  const enhancedAppointments = useMemo(() => {
    return (appointments || []).map(appointment => ({
      ...appointment,
      formatted_date: formatDate(appointment.date),
      formatted_start_time: formatTime(appointment.start_time),
      formatted_end_time: formatTime(appointment.end_time),
      time_range: `${formatTime(appointment.start_time)} - ${formatTime(appointment.end_time)}`,
      doctor_full_name: appointment.doctor_name ? `Dr. ${appointment.doctor_name}` : '',
    }));
  }, [appointments]);

  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    enhancedAppointments,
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

  const handleDelete = (appointment) => {
    openDeleteConfirmation({
      title: "Delete Appointment",
      message: "Are you sure you want to delete this appointment? This action cannot be undone.",
      itemName: `${appointment.patient_name} - ${formatDate(appointment.date)} ${formatTime(appointment.start_time)}`,
      confirmText: "Delete Appointment",
      cancelText: "Cancel",
      loadingMessage: "Deleting appointment...",
      successMessage: "Appointment deleted successfully.",
      errorMessage: "Failed to delete appointment.",
      onDelete: () => deleteAppointment(appointment.id).unwrap(),
    });
  };

  const handleView = (appointment) => {
    setSelectedAppointment(appointment);
    setDetailOpen(true);
  };

  const handleEdit = (appointment) => {
    setSelectedAppointment(appointment);
    setUpdateOpen(true);
  };

  const handleCancel = (appointment) => {
    // Double-check that cancellation is allowed
    if (canCancelAppointment(appointment)) {
      setSelectedAppointment(appointment);
      setCancelOpen(true);
    }
  };

  const handleReschedule = (appointment) => {
    // Double-check that rescheduling is allowed
    if (canRescheduleAppointment(appointment)) {
      setSelectedAppointment(appointment);
      setRescheduleOpen(true);
    }
  };

  const handleConfirmCancellation = async (reason) => {
    try {
      await cancelAppointment({
        id: selectedAppointment.id,
        reason
      }).unwrap();
      setCancelOpen(false);
    } catch (error) {
      console.error('Failed to cancel appointment:', error);
    }
  };

  const handleConfirmReschedule = async ({ date, start_time, end_time }) => {
    try {
      await rescheduleAppointment({
        id: selectedAppointment.id,
        date,
        start_time,
        end_time
      }).unwrap();
      showSuccess(`Appointment rescheduled to ${formatDate(date)} ${formatTime(start_time)} - ${formatTime(end_time)}`);
      setRescheduleOpen(false);
    } catch (error) {
      console.error('Failed to reschedule appointment:', error);
      let msg = 'Failed to reschedule appointment.';
      
      if (error?.data) {
        if (error.data.detail) {
          // Provide more user-friendly messages for common issues
          if (error.data.detail.includes('policy or attempts limit')) {
            msg = 'This appointment cannot be rescheduled. It may have reached the maximum number of reschedule attempts or is too close to the appointment time.';
          } else if (error.data.detail.includes('attempts limit')) {
            msg = 'This appointment has reached the maximum number of reschedule attempts allowed.';
          } else if (error.data.detail.includes('deadline passed')) {
            msg = 'This appointment is too close to the scheduled time to be rescheduled.';
          } else {
            msg = error.data.detail;
          }
        } else if (error.data.message) {
          msg = error.data.message;
        } else if (error.error) {
          msg = error.error;
        }
      }
      
      showError(msg);
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorState />;

  return (
    <div className="space-y-2">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <CalendarDaysIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold ">Appointments</h1>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {/* Search Box */}
            <div className="relative min-w-0 sm:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search patients, doctors, dates, times..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-sm font-normal placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  <XCircleIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="btn-primary inline-flex items-center text-sm justify-center gap-2"
              aria-label="Create Appointment"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Appointment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <AppointmentCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <AppointmentDetail
          appointment={selectedAppointment}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <AppointmentUpdate
          appointment={selectedAppointment}
          closeModal={() => setUpdateOpen(false)}
        />
      )}
      {isCancelOpen && (
        <CancellationModal
          appointment={selectedAppointment}
          onClose={() => setCancelOpen(false)}
          onConfirm={handleConfirmCancellation}
        />
      )}
      {isRescheduleOpen && (
        <RescheduleModal
          appointment={selectedAppointment}
          onClose={() => setRescheduleOpen(false)}
          onConfirm={handleConfirmReschedule}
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
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-4 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Doctor
                </th>
                <th className="px-4 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-4 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Service Type
                </th>
                <th className="px-4 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-4 text-right text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {paginatedData?.length === 0 ? (
                <EmptyState
                  searchTerm={searchTerm}
                  onCreateClick={() => setCreateOpen(true)}
                />
              ) : (
                paginatedData?.map((appointment) => (
                  <AppointmentRow
                    key={appointment.id}
                    appointment={appointment}
                    onView={handleView}
                    onEdit={handleEdit}
                    onCancel={handleCancel}
                    onReschedule={handleReschedule}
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

export default AppointmentPatientList;
