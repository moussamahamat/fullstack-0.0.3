import React, { useState } from "react";
import {
  useGetBreakTimesQuery,
  useDeleteBreakTimeMutation,
} from "../store/slices/breakTimeApi";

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

import BreakTimeCreate from "./BreakTimeCreate";
import BreakTimeUpdate from "./BreakTimeUpdate";
import BreakTimeDetail from "./BreakTimeDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

const getDayName = (dayNum) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days[dayNum] || 'Unknown';
};

// Helper function to get all days for a break time
const getAllDaysForBreakTime = (breaktime) => {
  if (breaktime.uses_items && breaktime.items && breaktime.items.length > 0) {
    // New structure: get all days from items
    const days = breaktime.items.map(item => ({
      day_of_week: item.day_of_week,
      day_name: getDayName(item.day_of_week),
      start_time: item.start_time,
      end_time: item.end_time
    }));
    return days.sort((a, b) => a.day_of_week - b.day_of_week);
  } else {
    // Legacy structure: single day
    return [{
      day_of_week: breaktime.day_of_week,
      day_name: breaktime.day_of_week_display || getDayName(breaktime.day_of_week),
      start_time: breaktime.start_time,
      end_time: breaktime.end_time
    }];
  }
};

// Helper function to format day names list
const formatDaysList = (days) => {
  if (days.length === 1) {
    return days[0].day_name;
  } else if (days.length <= 3) {
    return days.map(d => d.day_name).join(', ');
  } else {
    return `${days[0].day_name}, ${days[1].day_name} +${days.length - 2} more`;
  }
};

// Helper function to organize break times by doctor and create weekly view
const organizeBreakTimesByDoctor = (breakTimes) => {
  const doctorBreakTimes = new Map();
  
  // Handle paginated response - access results array
  const breakTimesList = breakTimes?.results || breakTimes || [];
  if (!Array.isArray(breakTimesList)) return [];
  
  breakTimesList.forEach(breaktime => {
    const doctorKey = breaktime.doctor || 'unknown';
    const doctorName = breaktime.doctor_name || 'Unknown Doctor';
    
    if (!doctorBreakTimes.has(doctorKey)) {
      doctorBreakTimes.set(doctorKey, {
        doctor_id: doctorKey,
        doctor_name: doctorName,
        break_time_id: breaktime.id,
        weeklySchedule: new Array(7).fill(null), // Mon-Sun
        original_breaktime: breaktime
      });
    }
    
    const doctorData = doctorBreakTimes.get(doctorKey);
    const allDays = getAllDaysForBreakTime(breaktime);
    
    allDays.forEach(day => {
      if (day.day_of_week >= 0 && day.day_of_week <= 6) {
        doctorData.weeklySchedule[day.day_of_week] = {
          start_time: day.start_time,
          end_time: day.end_time,
          status: breaktime.is_active ? 'Active' : 'Inactive'
        };
      }
    });
  });
  
  return Array.from(doctorBreakTimes.values());
};

const BreakTimeList = () => {
  const {
    data: breakTimes,
    isLoading,
    error,
  } = useGetBreakTimesQuery();

  const [deleteBreakTime] = useDeleteBreakTimeMutation();
  const [selectBreakTime, setSelectBreakTime] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Enhanced search function that includes all days for each break time
  const enhanceBreakTimesForSearch = (breakTimes) => {
    return (breakTimes || []).map(breaktime => {
      const allDays = getAllDaysForBreakTime(breaktime);
      const allDayNames = allDays.map(d => d.day_name).join(' ');
      const allStartTimes = allDays.map(d => d.start_time).join(' ');
      const allEndTimes = allDays.map(d => d.end_time).join(' ');
      
      return {
        ...breaktime,
        searchable_days: allDayNames,
        searchable_start_times: allStartTimes,
        searchable_end_times: allEndTimes,
        all_days: allDays
      };
    });
  };

  // Organize data for weekly view
  const weeklyData = organizeBreakTimesByDoctor(breakTimes);

  // Search and Filter functionality for weekly view
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    weeklyData,
    ["doctor_name"]
  );

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData?.slice(indexOfFirstItem, indexOfLastItem) || [];
  const totalPages = Math.ceil(filteredData?.length / itemsPerPage) || 1;

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = (doctorWeeklyData) => {
    const breaktime = doctorWeeklyData.original_breaktime;
    const allDays = getAllDaysForBreakTime(breaktime);
    const daysList = formatDaysList(allDays);
    const doctorName = doctorWeeklyData.doctor_name;
    
    openDeleteConfirmation({
      title: "Delete Break Time",
      message: "Are you sure you want to delete this break time? This action cannot be undone.",
      itemName: `${doctorName} - ${daysList}`,
      confirmText: "Delete Break Time",
      cancelText: "Cancel",
      loadingMessage: "Deleting break time…",
      successMessage: "Break time deleted successfully.",
      errorMessage: "Failed to delete break time.",
      onDelete: () => deleteBreakTime(breaktime.id).unwrap(),
    });
  };

  // Helper function to format status display
  const getStatusDisplay = (isActive) => {
    return isActive ? "Active" : "Inactive";
  };

  // Helper function to get status badge styling
  const getStatusBadgeClass = (isActive) => {
    return isActive
      ? "inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800"
      : "inline-flex px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800";
  };

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <CalendarDaysIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-600">Break Times</h1>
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
                placeholder="Search doctors, days, times..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
              aria-label="Create Break Time"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Break Time</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <BreakTimeCreate 
          closeModal={() => {
            setCreateOpen(false);
          }}
        />
      )}
      {isDetailOpen && (
        <BreakTimeDetail
          breakTime={selectBreakTime}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <BreakTimeUpdate
          breakTime={selectBreakTime}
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

      {/* Weekly Schedule Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-gray-700 text-left">
              <tr>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider sticky left-0 bg-gray-50 z-10">
                  Doctor
                </th>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                  <th key={day} className="px-3 py-4 text-xs font-semibold uppercase tracking-wider text-center min-w-[120px]">
                    <div className="flex flex-col items-center">
                      <span className="text-gray-600">{day}</span>
                      <span className="text-xs text-gray-400 font-normal capitalize mt-1">
                        {day.slice(0, 3)}
                      </span>
                    </div>
                  </th>
                ))}
                <th className="px-4 py-4 text-right text-xs font-semibold uppercase tracking-wider sticky right-0 bg-gray-50 z-10">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan="9" className="px-4 py-12 text-center text-gray-500">
                    Loading break times...
                  </td>
                </tr>
              ) : currentItems?.length > 0 ? (
                currentItems.map((doctorData) => (
                  <tr key={`${doctorData.doctor_id}-${doctorData.break_time_id}`} className="hover:bg-gray-50 transition-colors duration-150">
                    {/* Doctor Column */}
                    <td className="px-4 py-6 sticky left-0 bg-white z-10 border-r border-gray-100">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-white text-sm font-medium">
                            {doctorData.doctor_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 font-normal">
                          {doctorData.doctor_name.startsWith('Dr.') 
                            ? doctorData.doctor_name 
                            : `Dr. ${doctorData.doctor_name}`}
                        </div>
                      </div>
                    </td>
                    
                    {/* Days of Week Columns */}
                    {doctorData.weeklySchedule.map((dayData, dayIndex) => (
                      <td key={dayIndex} className="px-3 py-6 text-center">
                        {dayData ? (
                          <div className="space-y-1">
                            {/* Time Range */}
                            <div className="flex flex-col items-center space-y-1">
                              <div className="flex items-center text-xs text-gray-700">
                                <ClockIcon className="h-3 w-3 mr-1 text-amber-600" />
                                <span className="font-medium">{dayData.start_time}</span>
                              </div>
                              <div className="text-xs text-gray-500">to</div>
                              <div className="flex items-center text-xs text-gray-700">
                                <ClockIcon className="h-3 w-3 mr-1 text-amber-600" />
                                <span className="font-medium">{dayData.end_time}</span>
                              </div>
                            </div>
                            
                            {/* Status Badge */}
                            <div className="mt-2">
                              <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
                                dayData.status === 'Active'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                <div className={`w-1.5 h-1.5 rounded-full mr-1 ${
                                  dayData.status === 'Active' ? 'bg-green-600' : 'bg-red-600'
                                }`}></div>
                                {dayData.status}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-gray-300 py-4">
                            <div className="w-6 h-6 mx-auto border-2 border-dashed border-gray-200 rounded-lg"></div>
                            <span className="text-xs mt-1 block">No break</span>
                          </div>
                        )}
                      </td>
                    ))}
                    
                    {/* Actions Column */}
                    <td className="px-4 py-6 text-right sticky right-0 bg-white z-10 border-l border-gray-100">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectBreakTime(doctorData.original_breaktime);
                            setDetailOpen(true);
                          }}
                          aria-label="View Break Time Details"
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectBreakTime(doctorData.original_breaktime);
                            setUpdateOpen(true);
                          }}
                          aria-label="Edit Break Time"
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          title="Edit"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(doctorData)}
                          aria-label="Delete Break Time"
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          title="Delete"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-600">No break times found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm
                          ? "Try adjusting your search terms."
                          : "Get started by creating a new break time."}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-emerald inline-flex items-center gap-2 text-sm"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Break Time
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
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

export default BreakTimeList;
