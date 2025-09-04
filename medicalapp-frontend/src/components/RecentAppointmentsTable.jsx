import React, { useMemo, useState, useEffect } from 'react';
import {
  CalendarDaysIcon,
  ClockIcon,
  UserIcon,
  HeartIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';
import { useGetAppointmentsQuery } from '../store/slices/appointmentApi';
import { CalendarCheck, AlertCircle, RefreshCw } from 'lucide-react';


// Skeleton loader for table rows
const TableRowSkeleton = () => (
  <tr className="animate-pulse border-b border-gray-100">
    <td className="px-3 py-3">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 bg-gray-200 rounded-full"></div>
        <div className="h-4 w-24 bg-gray-200 rounded"></div>
      </div>
    </td>
    <td className="px-3 py-3">
      <div className="h-4 w-20 bg-gray-200 rounded"></div>
    </td>
    <td className="px-3 py-3">
      <div className="h-4 w-16 bg-gray-200 rounded"></div>
    </td>
    <td className="px-3 py-3">
      <div className="h-4 w-28 bg-gray-200 rounded"></div>
    </td>
    <td className="px-3 py-3">
      <div className="h-4 w-16 bg-gray-200 rounded-full"></div>
    </td>
  </tr>
);

const RecentAppointmentsTable = () => {
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;

  const {
    data: appointments,
    isLoading,
    error,
    refetch,
    isError
  } = useGetAppointmentsQuery(undefined, {
    pollingInterval: 0,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: false,
    refetchOnReconnect: true
  });

  // Auto-retry logic
  useEffect(() => {
    if (error && retryCount < maxRetries) {
      const retryTimeout = setTimeout(() => {
        console.log(`Retrying appointments fetch (attempt ${retryCount + 1}/${maxRetries})`);
        refetch();
        setRetryCount(prev => prev + 1);
      }, Math.pow(2, retryCount) * 1000);

      return () => clearTimeout(retryTimeout);
    }
  }, [error, retryCount, refetch]);

  const handleManualRetry = () => {
    setRetryCount(0);
    refetch();
  };


  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  // Process appointments and add pagination
  const { paginatedAppointments, totalPages, totalAppointments } = useMemo(() => {
    if (!appointments) return { paginatedAppointments: [], totalPages: 0, totalAppointments: 0 };

    const appointmentsArray = appointments.results || appointments || [];
    if (!Array.isArray(appointmentsArray)) return { paginatedAppointments: [], totalPages: 0, totalAppointments: 0 };

    const sortedAppointments = [...appointmentsArray].sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.start_time}`);
      const dateB = new Date(`${b.date}T${b.start_time}`);
      return dateB - dateA; // Most recent first
    });

    const totalAppointments = sortedAppointments.length;
    const totalPages = Math.ceil(totalAppointments / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedAppointments = sortedAppointments.slice(startIndex, endIndex);

    return { paginatedAppointments, totalPages, totalAppointments };
  }, [appointments, currentPage]);

  // Pagination handlers
  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  const handlePageClick = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  // Reset to page 1 when appointments change
  useEffect(() => {
    setCurrentPage(1);
  }, [appointments]);

  // Error retry
  useEffect(() => {
    if (isError) {
      toast.error('Failed to load appointments. Retrying...', { id: 'appointments-error' });
      const timer = setTimeout(() => refetch(), 3000);
      return () => clearTimeout(timer);
    }
  }, [isError, refetch]);

  // Format time
  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    try {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours);
      const period = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      return `${displayHour}:${minutes} ${period}`;
    } catch {
      return timeString;
    }
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Status styles
  const getStatusStyle = (status, statusDisplay) => {
    const raw = statusDisplay ?? status ?? '';
    const key = (typeof raw === 'string' ? raw : String(raw)).toLowerCase();
    switch (key) {
      case 'confirmed':
        return 'text-emerald-700 bg-emerald-100 border-emerald-200';
      case 'pending':
        return 'text-yellow-700 bg-yellow-100 border-yellow-200';
      case 'cancelled':
      case 'canceled':
        return 'text-red-700 bg-red-100 border-red-200';
      case 'completed':
        return 'text-blue-700 bg-blue-100 border-blue-200';
      case 'in progress':
        return 'text-purple-700 bg-purple-100 border-purple-200';
      default:
        return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  // Priority styles
  const getPriorityStyle = (priority) => {
    const key = (typeof priority === 'string' ? priority : String(priority ?? '')).toLowerCase();
    switch (key) {
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-emerald-600';
      default:
        return 'text-gray-600';
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mt-4 w-full">
        <h1 className="text-sm font-semibold text-gray-600 mb-4 flex items-center gap-2">
          <CalendarDaysIcon className="w-4 h-4 text-emerald-600" />
          Recent Appointments
        </h1>
        <div className="hidden md:block">
          <table className="w-full table-auto border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-gray-50 to-emerald-50 text-sm text-gray-600 font-semibold">
                <th className="text-left px-3 py-3 rounded-tl-lg">Patient</th>
                <th className="text-left px-3 py-3">Doctor</th>
                <th className="text-left px-3 py-3">Service</th>
                <th className="text-left px-3 py-3">Date & Time</th>
                <th className="text-left px-3 py-3 rounded-tr-lg">Status</th>
              </tr>
            </thead>
            <tbody>
              {Array(6).fill().map((_, index) => <TableRowSkeleton key={index} />)}
            </tbody>
          </table>
        </div>
        <div className="md:hidden">
          {Array(3).fill().map((_, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-3 mb-2 animate-pulse">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-1">
                <div className="h-3 w-20 bg-gray-200 rounded"></div>
                <div className="h-3 w-16 bg-gray-200 rounded"></div>
                <div className="h-3 w-28 bg-gray-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mt-4 w-full">
        <h1 className="text-sm font-semibold text-gray-600 mb-4 flex items-center gap-2">
          <CalendarDaysIcon className="w-4 h-4 text-emerald-600" />
          Recent Appointments
        </h1>
        <div className="text-center py-8">
          <AlertCircle className="h-12 w-12 text-red-500" />
          <p className="text-red-600 font-medium mb-4">Failed to load appointments</p>
          {retryCount < maxRetries ? (
            <div className="flex items-center justify-center gap-2 text-orange-600">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Retrying automatically...</span>
            </div>
          ) : (
            <button
              onClick={handleManualRetry}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }


  // No data state
  if (paginatedAppointments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mt-4 w-full">
        <h1 className="text-sm font-semibold text-gray-600 mb-4 flex items-center gap-2">
          <CalendarDaysIcon className="w-4 h-4 text-emerald-600" />
          Recent Appointments
        </h1>
        <div className="flex flex-col items-center gap-3 py-6">
          <CalendarDaysIcon className="w-8 h-8 text-gray-400" />
          <p className="text-sm text-gray-600 font-medium">No appointments found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow border border-gray-200 p-4 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <h1 className="text-sm font-semibold text-gray-600 flex items-center gap-2">
          <CalendarDaysIcon className="w-4 h-4 text-emerald-600" />
          Recent Appointments
        </h1>
        <div className="text-sm text-gray-500 bg-gray-50 px-3 py-1 rounded-full w-fit">
          {paginatedAppointments.length} of {totalAppointments}
        </div>
      </div>

      {/* Table Container */}
      <div className="w-full overflow-hidden">
        {/* Desktop Table View */}
        <div className="hidden md:block">
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-emerald-50 text-sm text-gray-600 font-semibold">
                  <th className="text-left px-3 py-3 rounded-tl-lg w-[25%]">Patient</th>
                  <th className="text-left px-3 py-3 w-[20%]">Doctor</th>
                  <th className="text-left px-3 py-3 w-[20%]">Service</th>
                  <th className="text-left px-3 py-3 w-[25%]">Date & Time</th>
                  <th className="text-left px-3 py-3 rounded-tr-lg w-[10%]">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm text-gray-600">
                {paginatedAppointments.map((appt, index) => (
                  <tr
                    key={appt.id}
                    className={`hover:bg-emerald-50/50 transition-all duration-150 ease-in-out border-b border-gray-100 ${
                      index === paginatedAppointments.length - 1 ? 'border-b-0' : ''
                    }`}
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-md flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                          {appt.patient_name?.charAt(0) || 'P'}
                        </div>
                        <div className="truncate capitalize">{appt.patient_name || 'Unknown Patient'}</div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <HeartIcon className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span className="truncate">{appt.doctor_name || 'Unknown'}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="min-w-0">
                        <div className="truncate">{appt.service_type_name || 'General'}</div>
                        <div className={`text-xs ${getPriorityStyle(appt.priority)} truncate`}>
                          {appt.priority || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="min-w-0">
                        <div className="truncate">{formatDate(appt.date)}</div>
                        <div className="text-xs flex items-center gap-1">
                          <ClockIcon className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                          <span className="truncate">
                            {formatTime(appt.start_time)} - {formatTime(appt.end_time)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block px-3 py-1 text-xs rounded-full border font-medium ${getStatusStyle(
                          appt.status,
                          appt.status_display
                        )}`}
                      >
                        {appt.status_display || 'Unknown'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tablet View */}
        <div className="hidden sm:block md:hidden">
          <div className="space-y-3">
            {paginatedAppointments.map((appt) => (
              <div
                key={appt.id}
                className="bg-gradient-to-r from-gray-50 to-emerald-50 rounded-lg p-4 border border-gray-200 hover:shadow-sm transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {appt.patient_name?.charAt(0) || 'P'}
                    </div>
                    <div className="font-semibold text-sm truncate">{appt.patient_name || 'Unknown Patient'}</div>
                  </div>
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full border ${getStatusStyle(
                      appt.status,
                      appt.status_display
                    )}`}
                  >
                    {appt.status_display || 'Unknown'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <HeartIcon className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{appt.doctor_name || 'Unknown'}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <UserIcon className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{appt.service_type_name || 'General'}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarDaysIcon className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{formatDate(appt.date)}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <ClockIcon className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">
                      {formatTime(appt.start_time)} - {formatTime(appt.end_time)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile View */}
        <div className="sm:hidden">
          <div className="space-y-3">
            {paginatedAppointments.map((appt) => (
              <div
                key={appt.id}
                className="bg-gradient-to-r from-gray-50 to-emerald-50 rounded-lg p-4 border border-gray-200"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {appt.patient_name?.charAt(0) || 'P'}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{appt.patient_name || 'Unknown Patient'}</div>
                      <div className="text-xs truncate">{appt.doctor_name || 'Unknown Doctor'}</div>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full border ml-2 ${getStatusStyle(
                      appt.status,
                      appt.status_display
                    )}`}
                  >
                    {appt.status_display || 'Unknown'}
                  </span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-emerald-600" />
                    <span className="truncate">{appt.service_type_name || 'General'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <CalendarDaysIcon className="w-4 h-4 text-emerald-600" />
                      <span className="truncate">{formatDate(appt.date)}</span>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <ClockIcon className="w-4 h-4 text-emerald-600" />
                      <span className="whitespace-nowrap">
                        {formatTime(appt.start_time)} - {formatTime(appt.end_time)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100">
          <div className="text-sm text-gray-500">
            Page {currentPage} of {totalPages} • {totalAppointments} total appointments
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className={`flex items-center gap-2 px-3 py-1 text-sm font-medium rounded-lg transition-all duration-200 ${
                currentPage === 1
                  ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                  : 'text-white bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800'
              }`}
              aria-label="Previous page"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <div className="flex items-center gap-1">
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
                    onClick={() => handlePageClick(pageNum)}
                    className={`w-8 h-8 text-sm font-medium rounded-lg transition-all duration-200 ${
                      currentPage === pageNum
                        ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white'
                        : 'text-gray-600 hover:bg-gradient-to-r hover:from-emerald-600/10 hover:to-emerald-700/10 hover:text-emerald-700'
                    }`}
                    aria-label={`Page ${pageNum}`}
                    aria-current={currentPage === pageNum ? 'page' : undefined}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className={`flex items-center gap-2 px-3 py-1 text-sm font-medium rounded-lg transition-all duration-200 ${
                currentPage === totalPages
                  ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                  : 'text-white bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800'
              }`}
              aria-label="Next page"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* View All Link */}
      {totalPages <= 1 && (
        <div className="mt-3 pt-2 border-t border-gray-100">
          <button
            onClick={() => console.log('View all appointments clicked')}
            className="text-emerald-600 hover:text-emerald-800 font-medium text-sm transition-colors duration-200 flex items-center gap-1"
          >
            <span>View All</span>
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default RecentAppointmentsTable;