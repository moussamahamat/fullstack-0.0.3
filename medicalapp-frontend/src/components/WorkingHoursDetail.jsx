import React, { useRef } from "react";
import {
  XMarkIcon,
  BriefcaseIcon,
  ClockIcon,
  CalendarIcon,
  ClipboardDocumentListIcon,
  PauseCircleIcon,
  ExclamationTriangleIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import useClickOutside from "../hooks/useClickOutside";

const WorkingHoursDetail = ({ workingHours, onClose = () => {} }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!workingHours) return null;

  const formatDateTime = (date) => {
    if (!date) return { short: "N/A", full: "N/A", time: "N/A", relative: "N/A" };
    const dateObj = new Date(date);
    try {
      return {
        full: dateObj.toLocaleString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        short: dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        time: dateObj.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        relative: getRelativeTime(dateObj),
      };
    } catch {
      return { short: "Invalid date", full: "Invalid date", time: "Invalid date", relative: "Invalid date" };
    }
  };

  const getRelativeTime = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffDays > 0) return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
    if (diffMins > 0) return `${diffMins} minute${diffMins !== 1 ? "s" : ""} ago`;
    return "Just now";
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

  const formatBreakDuration = (startTime, endTime) => {
    try {
      const start = new Date(`1970-01-01T${startTime}`);
      const end = new Date(`1970-01-01T${endTime}`);
      const diffMs = end - start;
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;

      if (hours > 0) {
        return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
      }
      return `${minutes}m`;
    } catch {
      return 'Invalid';
    }
  };

  const calculateDuration = (item) => {
    if (!item || !item.start_time || !item.end_time) return 'Cannot calculate';
    try {
      const start = new Date(`1970-01-01T${item.start_time}`);
      const end = new Date(`1970-01-01T${item.end_time}`);
      const diffMs = end - start;
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return `${diffHours > 0 ? `${diffHours}h ` : ''}${diffMinutes > 0 ? `${diffMinutes}m` : ''}`.trim();
    } catch {
      return 'Invalid time';
    }
  };

  const getDayName = (dayNumber) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return days[dayNumber] || 'Unknown';
  };

  // Helper function to organize working hours items into weekly view
  const organizeWorkingHoursWeekly = (workingHours) => {
    const weeklySchedule = new Array(7).fill(null); // Mon-Sun
    
    if (workingHours.items && workingHours.items.length > 0) {
      workingHours.items.forEach(item => {
        if (item.day_of_week >= 0 && item.day_of_week <= 6) {
          weeklySchedule[item.day_of_week] = {
            start_time: item.start_time,
            end_time: item.end_time,
            description: item.description || workingHours.description || '',
            status: workingHours.is_active ? 'Active' : 'Inactive',
            duration: calculateDuration(item)
          };
        }
      });
    }
    
    return weeklySchedule;
  };

  // Get the first schedule item for display
  const scheduleItem = workingHours.items && workingHours.items.length > 0 ? workingHours.items[0] : null;

  const getLatestUpdateDate = (workingHours) => {
    if (workingHours.updated_at) {
      return workingHours.updated_at;
    }
    if (workingHours.break_times && workingHours.break_times.length > 0) {
      const breakUpdates = workingHours.break_times
        .map(bt => bt.updated_at)
        .filter(date => date)
        .sort((a, b) => new Date(b) - new Date(a));
      if (breakUpdates.length > 0) {
        return breakUpdates[0];
      }
    }
    if (workingHours.created_at) {
      return workingHours.created_at;
    }
    if (workingHours.break_times && workingHours.break_times.length > 0) {
      const breakCreated = workingHours.break_times
        .map(bt => bt.created_at)
        .filter(date => date)
        .sort((a, b) => new Date(b) - new Date(a));
      if (breakCreated.length > 0) {
        return breakCreated[0];
      }
    }
    return null;
  };

  // Capitalize first letter of doctor name
  const capitalizeDoctorName = (doctorName) => {
    if (!doctorName) return doctorName;
    return doctorName.charAt(0).toUpperCase() + doctorName.slice(1);
  };

  // Status badge component
  const StatusBadge = ({ status, isDay }) => {
    const getStatusConfig = (status, isDay) => {
      if (isDay) {
        return { color: "text-green-600", bgColor: "bg-green-50", icon: CalendarDaysIcon, label: status };
      }
      return status
        ? {
            color: "text-green-600",
            bgColor: "bg-green-50",
            icon: CheckCircleIcon,
            label: "Active",
          }
        : {
            color: "text-red-600",
            bgColor: "bg-red-50",
            icon: XCircleIcon,
            label: "Inactive",
          };
    };

    const config = getStatusConfig(status, isDay);

    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${config.color} ${config.bgColor}`}>
        <config.icon className="h-3.5 w-3.5 mr-1.5" />
        {config.label}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm px-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl max-h-[calc(100vh-2rem)] rounded-xl shadow-xl flex flex-col overflow-hidden mx-auto"
      >
        {/* Header */}
        <div className="bg-white text-gray-900 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-teal-50 rounded-lg">
                <ClipboardDocumentListIcon className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
                  Working Hours Details
                </h2>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <CalendarIcon className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                    {formatDateTime(workingHours.created_at).short}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-all"
                aria-label="Close working hours details"
              >
                <XMarkIcon className="h-5 w-5 text-green-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Working Hours Information */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Doctor</div>
                <div className="flex items-center">
                  <BriefcaseIcon className="h-4 w-4 text-green-500 mr-2" />
                  <span className="text-sm font-semibold text-gray-700">{workingHours.doctor_name || 'Unknown Doctor'}</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Schedule Days</div>
                <div className="flex flex-wrap gap-1">
                  {workingHours.items && workingHours.items.length > 0 ? (
                    workingHours.items.map((item, index) => (
                      <StatusBadge key={index} status={getDayName(item.day_of_week)} isDay={true} />
                    ))
                  ) : (
                    <span className="text-xs text-gray-500">No schedule</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Status</div>
                <div className="flex items-center">
                  <StatusBadge status={workingHours.is_active} />
                </div>
              </div>
            </div>
          </div>

          {/* Weekly Schedule Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700">Weekly Schedule Information</h3>
                    <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                      <span className="flex items-center">
                        <ClockIcon className="h-3 w-3 mr-1 text-green-500" />
                        {workingHours.items && workingHours.items.length > 0 ? `${workingHours.items.length} day(s) scheduled` : 'No schedule set'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Card Layout */}
              <div className="block lg:hidden">
                {(() => {
                  const weeklyData = organizeWorkingHoursWeekly(workingHours);
                  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                  
                  return (
                    <div className="p-4 space-y-4">
                      <div className="text-center p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-center mb-2">
                          <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
                            <span className="text-white text-sm font-medium">
                              {(workingHours.doctor_name || 'Unknown Doctor').charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="text-sm text-gray-700 font-medium">
                            {workingHours.doctor_name && workingHours.doctor_name.startsWith('Dr.') 
                              ? workingHours.doctor_name 
                              : `Dr. ${workingHours.doctor_name || 'Unknown Doctor'}`}
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 gap-2 sm:gap-3">
                        {daysOfWeek.map((day, dayIndex) => {
                          const dayData = weeklyData[dayIndex];
                          return (
                            <div key={day} className={`p-3 rounded-lg border ${
                              dayData ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-200'
                            }`}>
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="text-sm font-semibold text-gray-800">{day}</h4>
                                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                  {day.slice(0, 3)}
                                </span>
                              </div>
                              
                              {dayData ? (
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between text-sm">
                                    <div className="flex items-center text-gray-700">
                                      <ClockIcon className="h-3 w-3 mr-1 text-emerald-600" />
                                      <span className="font-medium">{formatTime(dayData.start_time)}</span>
                                    </div>
                                    <span className="text-xs text-gray-500">to</span>
                                    <div className="flex items-center text-gray-700">
                                      <ClockIcon className="h-3 w-3 mr-1 text-emerald-600" />
                                      <span className="font-medium">{formatTime(dayData.end_time)}</span>
                                    </div>
                                  </div>
                                  
                                  <div className="text-center">
                                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded font-medium">
                                      {dayData.duration}
                                    </span>
                                  </div>
                                  
                                  {dayData.description && (
                                    <div className="p-2 bg-gray-50 rounded text-xs text-gray-700">
                                      <div className="font-medium mb-1">Note:</div>
                                      <div className="line-clamp-2" title={dayData.description}>
                                        {dayData.description}
                                      </div>
                                    </div>
                                  )}
                                  
                                  <div className="flex justify-center">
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
                                <div className="text-center text-gray-400 py-4">
                                  <div className="w-6 h-6 mx-auto border-2 border-dashed border-gray-300 rounded-lg mb-2"></div>
                                  <span className="text-xs">No hours</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
              
              {/* Desktop Table Layout */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 text-gray-700 text-left">
                    <tr>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider sticky left-0 bg-gray-50 z-10">
                        Doctor
                      </th>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                        <th key={day} className="px-3 py-4 text-xs font-semibold uppercase tracking-wider text-center min-w-[140px]">
                          <div className="flex flex-col items-center">
                            <span className="text-gray-600">{day}</span>
                            <span className="text-xs text-gray-400 font-normal capitalize mt-1">
                              {day.slice(0, 3)}
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(() => {
                      const weeklyData = organizeWorkingHoursWeekly(workingHours);
                      const hasAnySchedule = weeklyData.some(day => day !== null);
                      
                      return (
                        <tr className="hover:bg-gray-50 transition-colors duration-150">
                          {/* Doctor Column */}
                          <td className="px-4 py-6 sticky left-0 bg-white z-10 border-r border-gray-100">
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
                                <span className="text-white text-sm font-medium">
                                  {(workingHours.doctor_name || 'Unknown Doctor').charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="text-sm text-gray-600 font-normal">
                                {workingHours.doctor_name && workingHours.doctor_name.startsWith('Dr.') 
                                  ? workingHours.doctor_name 
                                  : `Dr. ${workingHours.doctor_name || 'Unknown Doctor'}`}
                              </div>
                            </div>
                          </td>
                          
                          {/* Days of Week Columns */}
                          {weeklyData.map((dayData, dayIndex) => (
                            <td key={dayIndex} className="px-3 py-6 text-center">
                              {dayData ? (
                                <div className="space-y-2">
                                  {/* Time Range */}
                                  <div className="flex flex-col items-center space-y-1">
                                    <div className="flex items-center text-xs text-gray-700">
                                      <ClockIcon className="h-3 w-3 mr-1 text-emerald-600" />
                                      <span className="font-medium">{formatTime(dayData.start_time)}</span>
                                    </div>
                                    <div className="text-xs text-gray-500">to</div>
                                    <div className="flex items-center text-xs text-gray-700">
                                      <ClockIcon className="h-3 w-3 mr-1 text-emerald-600" />
                                      <span className="font-medium">{formatTime(dayData.end_time)}</span>
                                    </div>
                                  </div>
                                  
                                  {/* Duration */}
                                  <div className="text-xs text-gray-500">
                                    <span className="font-medium">{dayData.duration}</span>
                                  </div>

                                  {/* Description */}
                                  {dayData.description && (
                                    <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-700 text-left">
                                      <div className="font-medium mb-1">Note:</div>
                                      <div className="line-clamp-2" title={dayData.description}>
                                        {dayData.description}
                                      </div>
                                    </div>
                                  )}
                                  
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
                                <div className="text-gray-300 py-6">
                                  <div className="w-6 h-6 mx-auto border-2 border-dashed border-gray-200 rounded-lg"></div>
                                  <span className="text-xs mt-2 block">No hours</span>
                                </div>
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>

              {(!workingHours.items || workingHours.items.length === 0) && (
                <div className="p-8 text-center">
                  <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                  <h3 className="text-sm font-semibold text-gray-600 mb-1">No working hours scheduled</h3>
                  <p className="text-xs text-gray-500">This doctor doesn't have any working hours set up yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Break Times */}
          {workingHours.items && workingHours.items.some(item => item.break_times && item.break_times.length > 0) && (
            <div className="mt-6 bg-gray-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <PauseCircleIcon className="h-5 w-5 text-green-500" />
                Break Times
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {workingHours.items.map((item, itemIndex) => {
                  if (!item.break_times || item.break_times.length === 0) return null;
                  return (
                    <div key={item.id || itemIndex} className="border-l-4 border-green-500 pl-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-semibold text-gray-800">{getDayName(item.day_of_week)} Breaks</span>
                        <StatusBadge status={getDayName(item.day_of_week)} isDay={true} />
                      </div>
                      <div className="space-y-2">
                        {item.break_times.map((breakTime, index) => (
                          <div key={breakTime.id || index} className="bg-white p-3 rounded-lg border border-gray-200">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                              <div>
                                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Start Time</div>
                                <div className="text-sm text-gray-700">{formatTime(breakTime.start_time)}</div>
                              </div>
                              <div>
                                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">End Time</div>
                                <div className="text-sm text-gray-700">{formatTime(breakTime.end_time)}</div>
                              </div>
                              <div>
                                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Duration</div>
                                <div className="text-sm text-gray-700">{formatBreakDuration(breakTime.start_time, breakTime.end_time)}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }).filter(Boolean)}
              </div>
            </div>
          )}

          {/* System Information */}
          <div className="mt-6 bg-teal-50 rounded-xl p-6">
            <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CalendarDaysIcon className="h-5 w-5 text-green-500" />
              System Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center">
                <CalendarDaysIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(workingHours.created_at).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Last Updated:</span>
                  <span className="ml-1.5 text-gray-900">{formatDateTime(getLatestUpdateDate(workingHours)).short}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ClipboardDocumentListIcon className="h-4 w-4 text-green-500 mr-2" />
                <div>
                  <span className="font-medium text-gray-700">Working Hours ID:</span>
                  <span className="ml-1.5 text-gray-900 font-mono">{workingHours.id || "N/A"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              <span className="font-medium">Working Hours ID:</span> {workingHours.id || "N/A"}
              <span className="mx-2">•</span>
              <span className="font-medium">Created:</span> {formatDateTime(workingHours.created_at).short}
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2 text-sm text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-all border border-gray-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkingHoursDetail;
