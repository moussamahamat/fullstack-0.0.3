import React, { useState } from "react";
import {
  useGetDayOffsQuery,
  useDeleteDayOffMutation,
} from "../store/slices/dayOffApi";

import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
  UserIcon,
  ClockIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";

import DayOffCreate from "./DayOffCreate";
import DayOffUpdate from "./DayOffUpdate";
import DayOffDetail from "./DayOffDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

const DayOffList = () => {
  const {
    data: dayOffs,
    isLoading,
    error,
  } = useGetDayOffsQuery();

  const [deleteDayOff] = useDeleteDayOffMutation();
  const [selectedDayOff, setSelectedDayOff] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Search and Filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    // Handle paginated response - extract results array
    dayOffs?.results || dayOffs || [],
    ['doctor_name', 'start_date', 'end_date', 'description', 'created_at', 'updated_at']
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

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData?.slice(indexOfFirstItem, indexOfLastItem) || [];
  const totalPages = Math.ceil(filteredData?.length / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  const handleDelete = (dayoff) => {
    openDeleteConfirmation({
      title: "Delete Day Off",
      message: "Are you sure you want to delete this day off record? This action cannot be undone.",
      itemName: `${dayoff.doctor_name} - ${formatDate(dayoff.start_date)}`,
      confirmText: "Delete Day Off",
      cancelText: "Cancel",
      loadingMessage: "Deleting day off…",
      successMessage: "Day off deleted successfully.",
      errorMessage: "Failed to delete day off.",
      onDelete: () => deleteDayOff(dayoff.id).unwrap(),
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateDuration = (startDate, endDate) => {
    if (!startDate || !endDate) return null;
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end days
      return diffDays;
    } catch {
      return null;
    }
  };

  const getStatusBadge = (startDate, endDate) => {
    if (!startDate || !endDate) return null;

    const today = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Reset time to compare dates only
    today.setHours(0, 0, 0, 0);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    if (today < start) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          <ClockIcon className="h-3 w-3 mr-1" />
          Upcoming
        </span>
      );
    } else if (today >= start && today <= end) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <CalendarDaysIcon className="h-3 w-3 mr-1" />
          Active
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          <CalendarDaysIcon className="h-3 w-3 mr-1" />
          Completed
        </span>
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading day off records...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Failed to load day off records</h3>
          <p className="text-gray-600">Please try again later</p>
        </div>
      </div>
    );
  }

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
              <h1 className="text-lg font-normal text-gray-600">Day Off Records</h1>
            </div>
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
                placeholder="Search doctors, dates, descriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Day Off"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Day Off</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <DayOffCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <DayOffDetail
          dayOff={selectedDayOff}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <DayOffUpdate
          dayOff={selectedDayOff}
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
      <div className="bg-white rounded-xl border border-gray-50 shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Doctor
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Start Date
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  End Date
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {currentItems?.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12">
                    <div className="text-center">
                      <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-600">No day off records found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new day off record.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Day Off
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems?.map((dayoff, index) => (
                  <tr key={dayoff.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-white text-sm font-medium">
                            {(() => {
                              const doctorName = dayoff.doctor_name || 
                                (dayoff.doctor ? `${dayoff.doctor.first_name || ''} ${dayoff.doctor.last_name || ''}`.trim() : null);
                              return doctorName ? doctorName.charAt(0).toUpperCase() : 'D';
                            })()}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 font-normal capitalize">
                          {(() => {
                            if (dayoff.doctor_name) {
                              return `Dr. ${dayoff.doctor_name}`;
                            } else if (dayoff.doctor) {
                              const fullName = `${dayoff.doctor.first_name || ''} ${dayoff.doctor.last_name || ''}`.trim();
                              return fullName ? `Dr. ${fullName}` : 'Unknown Doctor';
                            } else {
                              return 'Unknown Doctor';
                            }
                          })()}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {dayoff.start_date ? (
                          <div className="flex items-center">
                            <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
                            <span className="font-medium">{formatDate(dayoff.start_date)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {dayoff.end_date ? (
                          <div className="flex items-center">
                            <CalendarDaysIcon className="h-4 w-4 text-red-500 mr-2" />
                            <span className="font-medium">{formatDate(dayoff.end_date)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {(() => {
                          const duration = calculateDuration(dayoff.start_date, dayoff.end_date);
                          return duration ? (
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-md text-xs font-medium">
                              {duration} {duration === 1 ? 'day' : 'days'}
                            </span>
                          ) : (
                            <span className="text-gray-500 italic">Cannot calculate</span>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        {getStatusBadge(dayoff.start_date, dayoff.end_date) || (
                          <span className="text-gray-500 italic">Unknown status</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600 max-w-xs">
                        <div className="truncate capitalize" title={dayoff.description}>
                          {dayoff.description || 'No description provided'}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedDayOff(dayoff);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          aria-label="View Day Off"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedDayOff(dayoff);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Day Off"
                          title="Edit Day Off"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(dayoff)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Day Off"
                          title="Delete Day Off"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredData?.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-sm text-gray-600">Items per page:</span>
              <select
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
                className="text-sm border border-gray-300 rounded-md px-6 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(indexOfLastItem, filteredData.length)}
                </span>{' '}
                of <span className="font-medium">{filteredData.length}</span> results
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-1 rounded-md ${currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1 rounded-md text-sm ${currentPage === page ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-200'}`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`p-1 rounded-md ${currentPage === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DayOffList;
