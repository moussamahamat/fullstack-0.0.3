import React, { useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import {
  useGetWorkingHoursQuery,
  useDeleteWorkingHourMutation,
  useGetWorkingHoursOverridesQuery,
  useCreateWorkingHoursOverrideMutation,
  useUpdateWorkingHoursOverrideMutation,
  useDeleteWorkingHoursOverrideMutation,
} from "../store/slices/workingHoursApi";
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
  ClockIcon,
  CalendarDaysIcon,
  UserIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/solid";

// Import role utilities
import {
  canEditWorkingHours,
  canOnlyViewWorkingHours,
  canDeleteWorkingHours,
  canManageOthersWorkingHours,
  isDoctor,
  isNurse,
  isSecretary,
  isAdmin,
  isEmployee,
} from "../utils/roleUtils";

import WorkingHoursCreate from "./WorkingHoursCreate";
import WorkingHoursUpdate from "./WorkingHoursUpdate";
import WorkingHoursDetail from "./WorkingHoursDetail";
import WorkingHoursDateOverride from "./WorkingHoursDateOverride";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Date utility functions for consistent local date handling
const getLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};


const createLocalDate = (year, month, day) => {
  return new Date(year, month, day);
};

const parseLocalDate = (dateString) => {
  if (!dateString) return null;
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const WorkingHoursList = () => {
  // Get current user from Redux store for role-based permissions
  const currentUser = useSelector((state) => state.auth.user);
  
  // Role-based permission checks
  const canEdit = canEditWorkingHours(currentUser);
  const canOnlyView = canOnlyViewWorkingHours(currentUser);
  const canDelete = canDeleteWorkingHours(currentUser); // Always false per requirements
  const canManageOthers = canManageOthersWorkingHours(currentUser);
  
  // API queries with improved error handling and loading states
  const { 
    data: workingHours = [], 
    isLoading: workingHoursLoading, 
    error: workingHoursError, 
    refetch: refetchWorkingHours,
    isFetching: workingHoursFetching
  } = useGetWorkingHoursQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true
  });
  
  const [deleteWorkingHour] = useDeleteWorkingHourMutation();
  
  // Import the new override API hooks
  const { 
    data: workingHoursOverrides = [], 
    isLoading: overridesLoading,
    error: overridesError,
    refetch: refetchOverrides
  } = useGetWorkingHoursOverridesQuery(undefined, {
    refetchOnMountOrArgChange: true
  });
  
  const [createWorkingHoursOverride] = useCreateWorkingHoursOverrideMutation();
  const [updateWorkingHoursOverride] = useUpdateWorkingHoursOverrideMutation();
  const [deleteWorkingHoursOverride] = useDeleteWorkingHoursOverrideMutation();
  
  // Import DayOff API hooks for integration
  const { 
    data: dayOffRecords = [], 
    isLoading: dayOffsLoading,
    error: dayOffsError,
    refetch: refetchDayOffs
  } = useGetDayOffsQuery(undefined, {
    refetchOnMountOrArgChange: true
  });
  
  const [deleteDayOff] = useDeleteDayOffMutation();

  // Combined loading and error states
  const isLoading = workingHoursLoading || overridesLoading || dayOffsLoading;
  const error = workingHoursError || overridesError || dayOffsError;
  const isFetching = workingHoursFetching;
  
  // Manual refetch function for all data
  const handleRefreshAll = async () => {
    try {
      await Promise.all([
        refetchWorkingHours(),
        refetchOverrides(), 
        refetchDayOffs()
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  };

  // Helper function to check if a date falls within any day-off period
  const isDateInDayOffPeriod = React.useCallback((doctorId, date) => {
    // Handle paginated response for day off records
    const dayOffsList = dayOffRecords?.results || dayOffRecords || [];
    return Array.isArray(dayOffsList) ? dayOffsList.some(dayOff => {
      if (Number(dayOff.doctor) !== Number(doctorId) || !dayOff.is_approved) {
        return false;
      }
      const dateStr = getLocalDateString(date);
      const startDate = dayOff.start_date;
      const endDate = dayOff.end_date;
      return dateStr >= startDate && dateStr <= endDate;
    }) : false;
  }, [dayOffRecords]);

  // Component state
  const [selectedWorkingHours, setSelectedWorkingHours] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [isDateOverrideOpen, setDateOverrideOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'weekly'
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Calculate days to Monday
    const monday = createLocalDate(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset);
    return monday;
  });
  const itemsPerPage = 10;

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  // Helper functions
  const getDayName = (dayNumber) => {
    return WEEKDAYS[dayNumber] || 'Unknown';
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const time = timeStr.slice(0, 5);
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return '';
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    const diffMs = end - start;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours === 0) return `${diffMinutes}min`;
    if (diffMinutes === 0) return `${diffHours}h`;
    return `${diffHours}h ${diffMinutes}m`;
  };

  // Weekly view helpers
  const getWeekDays = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = createLocalDate(
        currentWeekStart.getFullYear(),
        currentWeekStart.getMonth(),
        currentWeekStart.getDate() + i
      );
      days.push(day);
    }
    return days;
  };

  const formatWeekRange = () => {
    const weekDays = getWeekDays();
    const startDate = weekDays[0];
    const endDate = weekDays[6];
    
    if (startDate.getMonth() === endDate.getMonth()) {
      return `${startDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { day: 'numeric', year: 'numeric' })}`;
    } else {
      return `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
  };

  const goToPreviousWeek = () => {
    const newWeekStart = createLocalDate(
      currentWeekStart.getFullYear(),
      currentWeekStart.getMonth(),
      currentWeekStart.getDate() - 7
    );
    setCurrentWeekStart(newWeekStart);
  };

  const goToNextWeek = () => {
    const newWeekStart = createLocalDate(
      currentWeekStart.getFullYear(),
      currentWeekStart.getMonth(),
      currentWeekStart.getDate() + 7
    );
    setCurrentWeekStart(newWeekStart);
  };

  const goToCurrentWeek = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = createLocalDate(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + mondayOffset
    );
    setCurrentWeekStart(monday);
  };

  // Organize data for weekly view with overrides
  const getWeeklyScheduleData = (dataToProcess = processedTableData) => {
    if (!dataToProcess.length) return [];

    const doctorMap = new Map();
    const weekDays = getWeekDays();
    
    // Process all working hours data with override priority
    dataToProcess.forEach(item => {
      const doctorId = item.doctorId;
      const doctorKey = `${doctorId}-${item.doctorName}`; // Use composite key to avoid conflicts
      
      if (!doctorMap.has(doctorKey)) {
        doctorMap.set(doctorKey, {
          doctorId,
          doctorName: item.doctorName,
          doctorSpecialization: item.doctorSpecialization,
          isActive: item.isActive,
          schedule: new Array(7).fill(null).map(() => ({
            startTime: null,
            endTime: null,
            breakTimes: [],
            rawWorkingHour: null,
            isOverride: false,
            isDayOff: false
          })) // Monday to Sunday
        });
      }
      
      const doctor = doctorMap.get(doctorKey);
      if (item.dayOfWeek !== null && item.dayOfWeek >= 0 && item.dayOfWeek < 7) {
        const currentSlot = doctor.schedule[item.dayOfWeek];
        
        // Priority logic: overrides and day-offs always take precedence over regular hours
        const shouldReplace = !currentSlot.startTime || // No existing data
                              item.isOverride || item.isDayOff || // This is an override/day-off
                              (!currentSlot.isOverride && !currentSlot.isDayOff); // Current is regular, replace with anything
        
        if (shouldReplace) {
          doctor.schedule[item.dayOfWeek] = {
            startTime: item.startTime,
            endTime: item.endTime,
            breakTimes: item.breakTimes,
            rawWorkingHour: item.rawWorkingHour,
            isOverride: item.isOverride || false,
            isDayOff: item.isDayOff || false,
            reason: item.overrideReason || item.dayOffReason || '',
            overrideId: item.overrideId,
            overrideDate: item.overrideDate
          };
        }
      }
    });

    // Return the processed doctors data with proper override priority
    return Array.from(doctorMap.values());
  };

  // Process working hours data for display
  const processedData = React.useMemo(() => {
    // Handle paginated response - extract results array
    const workingHoursList = workingHours?.results || workingHours || [];
    if (!Array.isArray(workingHoursList)) {
      return [];
    }

    const processed = [];
    
    workingHoursList.forEach(wh => {
      if (wh.items && Array.isArray(wh.items) && wh.items.length > 0) {
        // Each item represents a day schedule
        wh.items.forEach(item => {
          processed.push({
            id: wh.id,
            itemId: item.id,
            doctorId: wh.doctor_id || wh.doctor?.id || wh.doctor || item.doctor,
            doctorName: wh.doctor_name || (wh.doctor ? `${wh.doctor.first_name} ${wh.doctor.last_name}` : 'Unknown Doctor'),
            doctorSpecialization: wh.doctor?.specialization || 'General',
            dayOfWeek: item.day_of_week,
            dayName: getDayName(item.day_of_week),
            startTime: formatTime(item.start_time),
            endTime: formatTime(item.end_time),
            isActive: wh.is_active,
            createdAt: wh.created_at,
            updatedAt: wh.updated_at,
            breakTimes: item.break_times || [],
            rawWorkingHour: wh,
          });
        });
      } else {
        // Working hour without items
        processed.push({
          id: wh.id,
          itemId: null,
          doctorId: wh.doctor_id || wh.doctor?.id || wh.doctor,
          doctorName: wh.doctor_name || (wh.doctor ? `${wh.doctor.first_name} ${wh.doctor.last_name}` : 'Unknown Doctor'),
          doctorSpecialization: wh.doctor?.specialization || 'General',
          dayOfWeek: null,
          dayName: 'Not specified',
          startTime: '',
          endTime: '',
          isActive: wh.is_active,
          createdAt: wh.created_at,
          updatedAt: wh.updated_at,
          breakTimes: [],
          rawWorkingHour: wh,
        });
      }
    });

    return processed;
  }, [workingHours]);

  // Filter data based on search
  const filteredData = React.useMemo(() => {
    if (!searchTerm) return processedData;
    
    const searchLower = searchTerm.toLowerCase();
    return processedData.filter(item => 
      item.doctorName?.toLowerCase().includes(searchLower) ||
      item.dayName?.toLowerCase().includes(searchLower) ||
      item.doctorSpecialization?.toLowerCase().includes(searchLower)
    );
  }, [processedData, searchTerm]);

  // Helper function to find current override for a doctor/day combination
  const findCurrentOverride = React.useCallback((doctorId, dayOfWeek) => {
    if (!workingHoursOverrides.length || dayOfWeek === null) return null;
    
    // Find overrides for this doctor
    const doctorOverrides = workingHoursOverrides.filter(override => 
      override.doctor === doctorId
    );
    
    if (!doctorOverrides.length) return null;
    
    // Get current date info
    const now = new Date();
    const currentWeekStart = new Date(now);
    const currentDayOfWeek = now.getDay();
    const mondayOffset = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    currentWeekStart.setDate(now.getDate() + mondayOffset);
    currentWeekStart.setHours(0, 0, 0, 0);
    
    // Calculate target dates for this day of week (current week and recent weeks)
    const targetDates = [];
    for (let weekOffset = -2; weekOffset <= 2; weekOffset++) {
      const targetDate = new Date(currentWeekStart);
      targetDate.setDate(currentWeekStart.getDate() + (weekOffset * 7) + dayOfWeek);
      targetDates.push(targetDate.toISOString().split('T')[0]);
    }
    
    // Find the most recent override for any of these dates
    const recentOverrides = doctorOverrides.filter(override => 
      targetDates.includes(override.date)
    );
    
    // Return the most recent one (assuming API returns them in date order)
    return recentOverrides.length > 0 ? recentOverrides[recentOverrides.length - 1] : null;
  }, [workingHoursOverrides]);

  // Create combined data with both regular working hours AND overrides as separate entries
  const processedTableData = React.useMemo(() => {
    const combinedData = [];
    
    // Add regular working hours entries
    filteredData.forEach(item => {
      combinedData.push({ ...item, isOverride: false, isDayOff: false });
    });
    
    // Add override entries as separate table rows
    // Handle paginated response - extract results array
    const overridesList = workingHoursOverrides?.results || workingHoursOverrides || [];
    
    if (overridesList.length > 0) {
      overridesList.forEach(override => {
        // Find doctor information for this override
        const doctorInfo = filteredData.find(item => Number(item.doctorId) === Number(override.doctor));
        const overrideDate = new Date(override.date + 'T12:00:00'); // Add time to avoid timezone issues
        const dayOfWeek = (overrideDate.getDay() + 6) % 7; // Convert Sunday=0 to Monday=0 format
        
        // Always add override entry, even if no doctor info found in regular working hours
        combinedData.push({
          id: `override-${override.id}`,
          itemId: override.id,
          doctorId: override.doctor,
          doctorName: doctorInfo?.doctorName || override.doctor_name || `Doctor ${override.doctor}`,
          doctorSpecialization: doctorInfo?.doctorSpecialization || 'General',
          dayOfWeek: dayOfWeek,
          dayName: getDayName(dayOfWeek),
          startTime: override.is_day_off ? '' : formatTime(override.start_time || ''),
          endTime: override.is_day_off ? '' : formatTime(override.end_time || ''),
          isActive: true,
          createdAt: override.created_at,
          updatedAt: override.updated_at,
          breakTimes: [],
          rawWorkingHour: null,
          // Override-specific fields
          isOverride: true,
          isDayOff: override.is_day_off,
          overrideReason: override.reason || '',
          overrideId: override.id,
          overrideDate: override.date,
          overrideStartTime: override.start_time,
          overrideEndTime: override.end_time
        });
      });
    }
    
    // Add day off entries as separate table rows
    // Handle paginated response - extract results array
    const dayOffsList = dayOffRecords?.results || dayOffRecords || [];
    if (dayOffsList.length > 0) {
      dayOffsList.forEach(dayOff => {
        // Find doctor information for this day off
        const doctorInfo = filteredData.find(item => Number(item.doctorId) === Number(dayOff.doctor));
        
        // Calculate how many days this day off period spans
        const startDate = new Date(dayOff.start_date);
        const endDate = new Date(dayOff.end_date);
        const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
        
        // Create entries for each day in the day off period
        for (let i = 0; i < daysDiff; i++) {
          const currentDate = new Date(startDate);
          currentDate.setDate(startDate.getDate() + i);
          const dayOfWeek = (currentDate.getDay() + 6) % 7; // Convert Sunday=0 to Monday=0 format
          
          combinedData.push({
            id: `dayoff-${dayOff.id}-${i}`,
            itemId: dayOff.id,
            doctorId: dayOff.doctor,
            doctorName: doctorInfo?.doctorName || dayOff.doctor_name || `Doctor ${dayOff.doctor}`,
            doctorSpecialization: doctorInfo?.doctorSpecialization || 'General',
            dayOfWeek: dayOfWeek,
            dayName: getDayName(dayOfWeek),
            startTime: '',
            endTime: '',
            isActive: true, // Show day offs regardless of approval status in table
            createdAt: dayOff.created_at,
            updatedAt: dayOff.updated_at,
            breakTimes: [],
            rawWorkingHour: null,
            // Day off specific fields
            isOverride: false,
            isDayOff: true,
            dayOffReason: dayOff.reason || dayOff.description || 'Day Off',
            dayOffId: dayOff.id,
            dayOffDate: currentDate.toISOString().split('T')[0],
            dayOffStartDate: dayOff.start_date,
            dayOffEndDate: dayOff.end_date,
            dayOffStatus: dayOff.is_approved ? 'Approved' : 'Pending'
          });
        }
      });
    }
    
    return combinedData;
  }, [filteredData, workingHoursOverrides, dayOffRecords, getDayName, formatTime]);

  // Memoize weekly schedule data with proper dependencies including overrides (after processedTableData)
  const weeklyScheduleData = React.useMemo(() => {
    return getWeeklyScheduleData(processedTableData);
  }, [processedTableData, workingHoursOverrides, dayOffRecords, currentWeekStart]);

  // Use processed table data for pagination instead of filteredData
  const totalItems = processedTableData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = processedTableData.slice(startIndex, startIndex + itemsPerPage);

  // Handle delete - different logic for different record types
  const handleDelete = (workingHourId) => {
    const item = processedTableData.find(item => item.id === workingHourId);
    if (!item) return;

    // Determine record type and use appropriate delete mutation
    if (item.isDayOff) {
      // Day-off record
      openDeleteConfirmation({
        title: "Delete Day Off",
        message: `Are you sure you want to delete the day off for ${item.doctorName} on ${item.dayName}?`,
        itemName: `${item.doctorName} - Day Off`,
        confirmText: "Delete Day Off",
        cancelText: "Cancel",
        loadingMessage: "Deleting day off...",
        successMessage: "Day off deleted successfully.",
        errorMessage: "Failed to delete day off.",
        onDelete: async () => {
          await deleteDayOff(item.dayOffId).unwrap();
          await handleRefreshAll();
        },
      });
    } else {
      // Regular working hours record
      openDeleteConfirmation({
        title: "Delete Working Hours",
        message: `Are you sure you want to delete the working hours for ${item.doctorName} on ${item.dayName}?`,
        itemName: `${item.doctorName} - ${item.dayName}`,
        confirmText: "Delete",
        cancelText: "Cancel",
        loadingMessage: "Deleting...",
        successMessage: "Working hours deleted successfully.",
        errorMessage: "Failed to delete working hours.",
        onDelete: async () => {
          await deleteWorkingHour(item.itemId).unwrap();
          await handleRefreshAll();
        },
      });
    }
  };

  // Handle modal close with refresh
  const handleModalClose = (shouldRefresh = false) => {
    setCreateOpen(false);
    setUpdateOpen(false);
    setDetailOpen(false);
    if (shouldRefresh) {
      handleRefreshAll();
      setCurrentPage(1);
      setSearchTerm('');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          <p className="text-gray-600 font-medium">Loading working hours...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <ExclamationTriangleIcon className="h-12 w-12 mx-auto text-red-500 mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Error loading working hours</h3>
          <p className="text-gray-600 mb-4">Please try refreshing the page</p>
          <button
            onClick={() => handleRefreshAll()}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl p-4  shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-green-600 to-green-700 rounded-lg flex items-center justify-center">
              <ClockIcon className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-lg font-bold text-gray-600">Working Hours</h1>
          </div>

          {/* Centered Search Bar */}
          <div className="relative max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-2  rounded-lg text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-gray-50 focus:bg-white transition-colors"
              placeholder="Search doctors..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <div className="text-gray-600">
                {viewMode === 'table' 
                  ? `${paginatedData.length} of ${processedTableData.length} records`
                  : `${weeklyScheduleData.length} doctors`
                }
              </div>
              {/* Override statistics */}
              {(() => {
                const overridesList = workingHoursOverrides?.results || workingHoursOverrides || [];
                const dayOffsList = dayOffRecords?.results || dayOffRecords || [];
                const overrideCount = overridesList.length;
                const dayOffCount = dayOffsList.length;
                
                if (overrideCount > 0 || dayOffCount > 0) {
                  return (
                    <div className="flex items-center gap-2">
                      <div className="w-px h-4 bg-gray-300"></div>
                      {overrideCount > 0 && (
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-purple-100 text-purple-600">
                          <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                          <span className="font-medium">{overrideCount} override{overrideCount !== 1 ? 's' : ''}</span>
                        </div>
                      )}
                      {dayOffCount > 0 && (
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-600">
                          <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                          <span className="font-medium">{dayOffCount} day off{dayOffCount !== 1 ? 's' : ''}</span>
                        </div>
                      )}
                    </div>
                  );
                }
                return null;
              })()}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefreshAll}
                disabled={isLoading || isFetching}
                className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-500 font-medium rounded-lg transition-colors text-sm disabled:opacity-50"
                title="Refresh all data"
              >
                <svg className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {isFetching ? 'Refreshing...' : 'Refresh'}
              </button>
              {canEdit && (
                <button
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors text-sm"
                >
                  <PlusIcon className="h-4 w-4" />
                  Add Hours
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Role-based Information Panel - All users now have edit access */}


        {(isAdmin(currentUser) || isEmployee(currentUser)) && (
          <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="flex items-center gap-3">
              <InformationCircleIcon className="h-5 w-5 text-purple-600 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-purple-800">
                  {isAdmin(currentUser) ? 'Administrator' : 'Employee'} Access
                </h3>
                <p className="text-sm text-purple-700 mt-1">
                  You can manage working hours for all staff members. Create and edit schedules as needed, but note that deleting working hours is restricted to maintain data integrity.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>


      {/* View Toggle and Navigation */}
      <div className="bg-white rounded-xl p-3  shadow-sm">
        <div className="flex items-center justify-between">
          {/* View Toggle */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-500">View Mode:</span>
            <div className="inline-flex rounded-lg  bg-gray-50 p-1">
              <button
                onClick={() => setViewMode('table')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-emerald-700 shadow-sm '
                    : 'text-gray-600 hover:text-gray-600'
                }`}
              >
                📋 Table View
              </button>
              <button
                onClick={() => setViewMode('weekly')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  viewMode === 'weekly'
                    ? 'bg-white text-emerald-700 shadow-sm '
                    : 'text-gray-600 hover:text-gray-600'
                }`}
              >
                📅 Weekly View
              </button>
            </div>
          </div>

          {/* Week Navigation (only show in weekly view) */}
          {viewMode === 'weekly' && (
            <div className="flex items-center gap-3">
              <button
                onClick={goToPreviousWeek}
                className="p-2 text-gray-500 hover:text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                title="Previous Week"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="text-center min-w-[200px]">
                <div className="text-sm font-semibold text-gray-600">{formatWeekRange()}</div>
              </div>
              <button
                onClick={goToNextWeek}
                className="p-2 text-gray-500 hover:text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                title="Next Week"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <button
                onClick={goToCurrentWeek}
                className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50  rounded-lg hover:bg-emerald-100 transition-colors"
              >
                Today
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <svg className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-red-800 mb-1">
                Error Loading Data
              </h4>
              <p className="text-sm text-red-700 mb-3">
                {error?.data?.message || error?.message || 'Failed to load working hours data. Please try refreshing.'}
              </p>
              <button
                onClick={handleRefreshAll}
                disabled={isLoading || isFetching}
                className="inline-flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                <svg className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {isFetching ? 'Retrying...' : 'Try Again'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content Area */}
      {viewMode === 'table' ? (
        /* Table View */
        <div className="bg-white rounded-xl shadow-sm  overflow-hidden">
          {paginatedData.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <ClockIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-semibold text-gray-600">No working hours found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating working hours.'}
              </p>
              {!searchTerm && canEdit && (
                <div className="mt-6">
                  <button
                    onClick={() => setCreateOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg"
                  >
                    <PlusIcon className="h-4 w-4" />
                    Add Working Hours
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-4 lg:px-6 py-4 text-left text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4 text-emerald-600" />
                          <span>Doctor Information</span>
                        </div>
                      </th>
                      <th className="px-4 py-4 text-left text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <CalendarDaysIcon className="h-4 w-4 text-emerald-600" />
                          <span>Day</span>
                        </div>
                      </th>
                      <th className="px-4 py-4 text-left text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <ClockIcon className="h-4 w-4 text-emerald-600" />
                          <span>Schedule</span>
                        </div>
                      </th>
                      <th className="px-4 py-4 text-center text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider">
                        <span>Status</span>
                      </th>
                      <th className="px-4 py-4 text-center text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider">
                        <span>Breaks</span>
                      </th>
                      <th className="px-4 lg:px-6 py-4 text-right text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider">
                        <span>Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {paginatedData.map((item, index) => (
                      <tr 
                        key={`${item.id}-${item.itemId || 'main'}`} 
                        className={`hover:bg-blue-50 transition-colors duration-150 ${
                          item.isOverride 
                            ? 'bg-purple-50/50 border-l-4 border-purple-400' 
                            : item.isDayOff 
                              ? 'bg-red-50/50 border-l-4 border-red-400'
                              : index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700 flex items-center justify-center shadow-sm mr-3">
                              <span className="text-white text-xs">
                                {item.doctorName?.split(' ')[1]?.charAt(0) || item.doctorName?.charAt(0) || 'D'}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm text-gray-600 truncate">
                                {item.doctorName?.startsWith('Dr.') ? item.doctorName : `Dr. ${item.doctorName}`}
                              </p>
                              <p className="text-xs text-gray-600 font-medium mt-0.5">
                                {item.doctorSpecialization}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full mr-1 ${
                              item.dayOfWeek !== null && item.dayOfWeek < 5 
                                ? 'bg-blue-500' 
                                : item.dayOfWeek !== null 
                                  ? 'bg-orange-500' 
                                  : 'bg-gray-400'
                            }`}></div>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-gray-600">{item.dayName}</span>
                              {item.isOverride && item.overrideDate && (
                                <span className="text-xs text-purple-600 font-medium">
                                  {new Date(item.overrideDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {item.isDayOff ? (
                            <div className="space-y-1">
                              <div className="inline-flex items-center px-3 py-1 rounded-md bg-red-100 border border-red-200">
                                <div className="w-2 h-2 rounded-full mr-2 bg-red-500"></div>
                                <div className="text-sm font-semibold text-red-600">Day Off</div>
                              </div>
                              {item.dayOffReason && (
                                <div className="text-xs text-red-600 italic">
                                  {item.dayOffReason}
                                </div>
                              )}
                            </div>
                          ) : item.startTime && item.endTime ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <div className="text-sm font-medium text-gray-600">
                                  {item.startTime}
                                </div>
                                <div className="text-xs text-gray-400">→</div>
                                <div className="text-sm font-medium text-gray-600">
                                  {item.endTime}
                                </div>
                              </div>
                              <div className="text-xs text-gray-500 font-medium">
                                Duration: {getDuration(item.startTime.split(' ')[0], item.endTime.split(' ')[0])}
                              </div>
                              {item.isOverride && item.overrideReason && (
                                <div className="text-xs text-purple-600 italic font-medium bg-purple-50 px-2 py-1 rounded">
                                  📝 {item.overrideReason}
                                </div>
                              )}
                              {item.isOverride && !item.overrideReason && (
                                <div className="text-xs text-purple-600 italic">
                                  ⚡ Schedule Override
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-sm text-gray-400 font-medium">Not specified</div>
                          )}
                        </td>
                        <td className="px-4 py-5 text-center">
                          {item.isOverride ? (
                            <div className="flex flex-col items-center gap-1">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200">
                                <div className="w-2 h-2 rounded-full mr-2 bg-purple-500"></div>
                                Override
                              </span>
                              {item.overrideDate && (
                                <span className="text-xs text-purple-600 font-medium">
                                  {new Date(item.overrideDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                              item.isActive 
                                ? 'bg-green-100 text-green-700 ' 
                                : 'bg-red-100 text-red-700 '
                            }`}>
                              <div className={`w-2 h-2 rounded-full mr-2 ${
                                item.isActive ? 'bg-green-500' : 'bg-red-500'
                              }`}></div>
                              {item.isActive ? 'Active' : 'Inactive'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-5 text-center">
                          <div className="inline-flex items-center">
                            {item.breakTimes?.length > 0 ? (
                              <div className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                                <span className="text-sm font-medium text-gray-500">
                                  {item.breakTimes.length}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                                <span className="text-sm text-gray-500">0</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                if (item.isOverride) {
                                  // For overrides, create a working hour object with available data
                                  const overrideData = {
                                    id: item.overrideId,
                                    doctor: item.doctorId,
                                    day_of_week: item.dayOfWeek,
                                    start_time: item.overrideStartTime,
                                    end_time: item.overrideEndTime,
                                    break_times: [],
                                    is_override: true,
                                    override_reason: item.overrideReason,
                                    override_date: item.overrideDate,
                                    is_day_off: item.isDayOff,
                                    doctor_details: {
                                      id: item.doctorId,
                                      full_name: item.doctorName,
                                      specialization: item.doctorSpecialization
                                    }
                                  };
                                  setSelectedWorkingHours(overrideData);
                                } else {
                                  setSelectedWorkingHours(item.rawWorkingHour);
                                }
                                setDetailOpen(true);
                              }}
                              className="inline-flex items-center justify-center w-8 h-8 text-blue-600 hover:text-white hover:bg-blue-600  rounded-lg transition-colors duration-200"
                              title={item.isOverride ? "View Override Details" : "View Details"}
                            >
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            {!item.isOverride ? (
                              <>
                                {canEdit && (
                                  <button
                                    onClick={() => {
                                      setSelectedWorkingHours(item.rawWorkingHour);
                                      setUpdateOpen(true);
                                    }}
                                    className="inline-flex items-center justify-center w-8 h-8 text-emerald-600 hover:text-white hover:bg-emerald-600  rounded-lg transition-colors duration-200"
                                    title="Edit"
                                  >
                                    <PencilSquareIcon className="h-4 w-4" />
                                  </button>
                                )}
                                {/* Delete button removed - no role can delete working hours */}
                              </>
                            ) : (
                              <>
                                {/* Override delete button removed - no role can delete working hours */}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalItems > 0 && (
                <div className="bg-white px-4 py-3 border-gray-200 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-4 py-2  text-sm font-medium rounded-md text-gray-500 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className="ml-3 relative inline-flex items-center px-4 py-2  text-sm font-medium rounded-md text-gray-500 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-500">
                          Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                          <span className="font-medium">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of{' '}
                          <span className="font-medium">{totalItems}</span> results
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                            const pageNum = i + 1;
                            return (
                              <button
                                key={pageNum}
                                onClick={() => setCurrentPage(pageNum)}
                                className={`relative inline-flex items-center px-4 py-2 text-sm font-medium ${
                                  currentPage === pageNum
                                    ? 'z-10 bg-emerald-50  text-emerald-600'
                                    : 'bg-white  text-gray-500 hover:bg-gray-50'
                                } ${pageNum === 1 ? 'rounded-l-md' : ''} ${
                                  pageNum === Math.min(totalPages, 5) ? 'rounded-r-md' : ''
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                        </nav>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* Weekly View */
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {(() => {
            const weekDays = getWeekDays();
            
            return weeklyScheduleData.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <ClockIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-600">No working hours found</h3>
                <p className="mt-1 text-sm text-gray-500">Get started by creating working hours for your doctors.</p>
                {canEdit && (
                  <div className="mt-6">
                    <button
                      onClick={() => setCreateOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg"
                    >
                      <PlusIcon className="h-4 w-4" />
                      Add Working Hours
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-4 lg:px-6 py-4 text-left text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider sticky left-0 bg-gradient-to-r from-gray-50 to-gray-100 z-10">
                        <div className="flex items-center gap-2">
                          <span>Doctor</span>
                        </div>
                      </th>
                      {weekDays.map((day, index) => {
                        const isToday = day.toDateString() === new Date().toDateString();
                        return (
                          <th key={`weekday-${index}-${day.toISOString().split('T')[0]}`} className={`px-4 py-4 text-center text-xs lg:text-sm font-semibold text-gray-400 uppercase tracking-wider min-w-[140px] ${isToday ? 'bg-blue-50' : ''}`}>
                            <div className="flex flex-col items-center gap-1">
                              <span className={`${isToday ? 'text-blue-700' : ''}`}>
                                {WEEKDAYS[index]}
                              </span>
                              <span className={`text-xs text-gray-500 normal-case ${isToday ? 'text-blue-700 font-bold' : 'text-gray-600'}`}>
                                {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {weeklyScheduleData.map((doctor, doctorIndex) => (
                      <tr key={`doctor-row-${doctor.doctorId}-${doctorIndex}`} className={`hover:bg-gray-50/80 transition-colors duration-150 ${doctorIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                        <td className={`px-6 py-4 sticky left-0 z-10 ${doctorIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                          <div className="flex items-center">
                            <div className="h-8 w-8 rounded-full bg-emerald-600 flex items-center justify-center shadow-sm mr-3">
                              <span className="text-white font-bold text-xs">
                                {doctor.doctorName?.split(' ')[1]?.charAt(0) || doctor.doctorName?.charAt(0) || 'D'}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-gray-600 truncate">
                                {doctor.doctorName?.startsWith('Dr.') ? doctor.doctorName : `Dr. ${doctor.doctorName}`}
                              </p>
                              <p className="text-xs text-gray-600 font-medium">
                                {doctor.doctorSpecialization}
                              </p>
                            </div>
                          </div>
                        </td>
                        {doctor.schedule.map((daySchedule, dayIndex) => {
                          const isToday = weekDays[dayIndex].toDateString() === new Date().toDateString();
                          return (
                            <td key={`schedule-${doctor.doctorId}-${dayIndex}-${weekDays[dayIndex].toISOString().split('T')[0]}`} className={`px-3 py-4 text-center ${isToday ? 'bg-blue-50' : ''}`}>
                              {daySchedule ? (
                                <div className="space-y-1">
                                  {daySchedule.isDayOff ? (
                                    /* Day Off */
                                    <div className="px-2 py-1 rounded-md bg-red-50 border border-red-200">
                                      <div className="flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                                        <div className="text-xs font-semibold text-red-600">
                                          Day Off
                                        </div>
                                      </div>
                                      {daySchedule.reason && (
                                        <div className="text-xs text-red-500 mt-1 italic">
                                          {daySchedule.reason}
                                        </div>
                                      )}
                                    </div>
                                  ) : daySchedule.startTime && daySchedule.endTime ? (
                                    /* Regular/Override Schedule */
                                    <div className={`px-2 py-1 rounded-md border ${
                                      daySchedule.isOverride 
                                        ? 'bg-purple-50 border-purple-200' 
                                        : 'bg-blue-50 border-blue-200'
                                    }`}>
                                      <div className="flex items-center gap-1">
                                        {daySchedule.isOverride && (
                                          <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                                        )}
                                        <div className={`text-xs font-semibold ${
                                          daySchedule.isOverride ? 'text-purple-600' : 'text-blue-600'
                                        }`}>
                                          {daySchedule.startTime} - {daySchedule.endTime}
                                        </div>
                                      </div>
                                      {daySchedule.breakTimes?.length > 0 && (
                                        <div className={`text-xs font-medium mt-1 ${
                                          daySchedule.isOverride ? 'text-purple-600' : 'text-blue-600'
                                        }`}>
                                          {daySchedule.breakTimes.length} break{daySchedule.breakTimes.length !== 1 ? 's' : ''}
                                        </div>
                                      )}
                                      {daySchedule.isOverride && (
                                        <div className="text-xs text-purple-600 mt-1 italic font-medium">
                                          ⚡ Override{daySchedule.reason ? ` - ${daySchedule.reason}` : ''}
                                        </div>
                                      )}
                                      {!daySchedule.isOverride && daySchedule.reason && (
                                        <div className="text-xs text-gray-600 mt-1">
                                          Note: {daySchedule.reason}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    /* No Schedule */
                                    <div className="text-xs text-gray-400">
                                      No hours set
                                    </div>
                                  )}
                                  
                                  <div className="flex items-center justify-center gap-1 mt-2">
                                    {(daySchedule.startTime && daySchedule.endTime && !daySchedule.isDayOff) && (
                                      <button
                                        onClick={() => {
                                          // For overrides, create a temporary working hour object with available data
                                          const workingHourData = daySchedule.rawWorkingHour || {
                                            id: daySchedule.overrideId || `temp-${doctor.doctorId}-${dayIndex}`,
                                            doctor: doctor.doctorId,
                                            day_of_week: dayIndex,
                                            start_time: daySchedule.startTime,
                                            end_time: daySchedule.endTime,
                                            break_times: daySchedule.breakTimes || [],
                                            is_override: daySchedule.isOverride || false,
                                            override_reason: daySchedule.reason || null,
                                            doctor_details: {
                                              id: doctor.doctorId,
                                              full_name: doctor.doctorName,
                                              specialization: doctor.doctorSpecialization
                                            }
                                          };
                                          setSelectedWorkingHours(workingHourData);
                                          setDetailOpen(true);
                                        }}
                                        className="inline-flex items-center justify-center w-6 h-6 text-blue-600 hover:text-white hover:bg-blue-600  rounded transition-colors"
                                        title={daySchedule.isOverride ? "View Override Details" : "View Working Hour Details"}
                                      >
                                        <EyeIcon className="h-3 w-3" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        const dateString = getLocalDateString(weekDays[dayIndex]);
                                        setSelectedDate(dateString);
                                        setSelectedDoctorId(doctor.doctorId);
                                        setSelectedWorkingHours(daySchedule.rawWorkingHour);
                                        setDateOverrideOpen(true);
                                      }}
                                      className="inline-flex items-center justify-center w-6 h-6 text-emerald-600 hover:text-white hover:bg-emerald-600  rounded transition-colors"
                                      title={daySchedule.isOverride ? "Edit Override" : "Create Override"}
                                    >
                                      <PencilSquareIcon className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={() => {
                                        const dateString = getLocalDateString(weekDays[dayIndex]);
                                        setSelectedDate(dateString);
                                        setSelectedDoctorId(doctor.doctorId);
                                        setSelectedWorkingHours(null);
                                        setDateOverrideOpen(true);
                                      }}
                                      className="inline-flex items-center justify-center w-6 h-6 text-green-600 hover:text-white hover:bg-green-600  rounded transition-colors"
                                      title="Add New Hours"
                                    >
                                      <PlusIcon className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <div className="text-xs text-gray-400 font-medium">No hours set</div>
                                  <div className="flex items-center justify-center gap-1 mt-2">
                                    <button
                                      onClick={() => {
                                        const dateString = getLocalDateString(weekDays[dayIndex]);
                                        setSelectedDate(dateString);
                                        setSelectedDoctorId(doctor.doctorId);
                                        setSelectedWorkingHours(null);
                                        setDateOverrideOpen(true);
                                      }}
                                      className="inline-flex items-center justify-center w-6 h-6 text-emerald-600 hover:text-white hover:bg-emerald-600  rounded transition-colors"
                                      title="Add Working Hours"
                                    >
                                      <PlusIcon className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      )}

      {/* Modals */}
      {isCreateOpen && (
        <WorkingHoursCreate closeModal={handleModalClose} />
      )}
      
      {isDetailOpen && (
        <WorkingHoursDetail
          workingHours={selectedWorkingHours}
          onClose={() => setDetailOpen(false)}
        />
      )}
      
      {isUpdateOpen && (
        <WorkingHoursUpdate
          workingHours={selectedWorkingHours}
          closeModal={handleModalClose}
        />
      )}
      
      {isDateOverrideOpen && (
        <WorkingHoursDateOverride
          workingHours={selectedWorkingHours}
          date={selectedDate}
          doctorId={selectedDoctorId}
          closeModal={() => {
            setDateOverrideOpen(false);
            setSelectedDate(null);
            setSelectedDoctorId(null);
            handleRefreshAll();
          }}
        />
      )}
      
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        {...deleteConfig}
      />
    </div>
  );
};

export default WorkingHoursList;