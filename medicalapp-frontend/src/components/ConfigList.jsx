import React, { useState } from "react";
import {
  useGetConfigsQuery,
  useDeleteConfigMutation,
} from "../store/slices/configApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  Cog6ToothIcon,
  ClockIcon,
  GlobeAltIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";

import ConfigCreate from "./ConfigCreate";
import ConfigUpdate from "./ConfigUpdate";
import ConfigDetail from "./ConfigDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

const ConfigList = () => {
  const { data: configs = [], isLoading, error } = useGetConfigsQuery();
  const [deleteConfigMutation] = useDeleteConfigMutation();

  const [selectedConfig, setSelectedConfig] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Search and Filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    configs || [],
    ['slot_duration', 'lead_time', 'finish_time', 'website_name', 'app_offered_by_label', 'created_at', 'updated_at']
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

  const handleDelete = (config) => {
    openDeleteConfirmation({
      title: "Delete Configuration",
      message: "Are you sure you want to delete this configuration? This action cannot be undone.",
      itemName: config.website_name || `Config #${config.id}`,
      confirmText: "Delete Configuration",
      cancelText: "Cancel",
      loadingMessage: "Deleting configuration…",
      successMessage: "Configuration deleted successfully.",
      errorMessage: "Failed to delete configuration.",
      onDelete: () => deleteConfigMutation(config.id).unwrap(),
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    try {
      // Handle both HH:MM and HH:MM:SS formats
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

  const getBooleanBadge = (value) => {
    if (value === true) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircleIcon className="h-3 w-3 mr-1" />
          Yes
        </span>
      );
    } else if (value === false) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <XCircleIcon className="h-3 w-3 mr-1" />
          No
        </span>
      );
    }
    return <span className="text-gray-500 italic">Not set</span>;
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading configurations...</p>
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
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Failed to load configurations</h3>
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
              <Cog6ToothIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-600">System Configurations</h1>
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
                placeholder="Search configurations, website, duration..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Configuration"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Config</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <ConfigCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <ConfigDetail
          config={selectedConfig}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <ConfigUpdate
          configRecord={selectedConfig}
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
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Configuration
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Slot Duration
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Lead Time
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Finish Time
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Buffer Time
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Website
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Reschedule Limit
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Staff Change
                </th>
                <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filteredData?.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-12">
                    <div className="text-center">
                      <Cog6ToothIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-600">No configurations found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new configuration.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Config
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData?.map((config, index) => (
                  <tr key={config.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            #{config.id}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">
                            Config #{config.id}
                          </div>
                          <div className="text-xs text-gray-500">
                            {config.app_offered_by_label || 'System Configuration'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {config.slot_duration ? (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 text-blue-500 mr-2" />
                            <span>{formatDuration(config.slot_duration)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {config.lead_time ? (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                            <span>{formatTime(config.lead_time)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {config.finish_time ? (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 text-purple-500 mr-2" />
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-md text-xs font-medium">
                              {formatTime(config.finish_time)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {config.appointment_buffer_time ? (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 text-orange-500 mr-2" />
                            <span>{formatDuration(config.appointment_buffer_time)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {config.website_name ? (
                          <div className="flex items-center">
                            <GlobeAltIcon className="h-4 w-4 text-indigo-500 mr-2" />
                            <span className="truncate max-w-xs" title={config.website_name}>
                              {config.website_name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {config.default_reschedule_limit ? (
                          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-md text-xs font-medium">
                            {config.default_reschedule_limit} times
                          </span>
                        ) : (
                          <span className="text-gray-500 italic">Unlimited</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        {getBooleanBadge(config.allow_staff_change_on_reschedule)}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedConfig(config);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          aria-label="View Configuration"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedConfig(config);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Configuration"
                          title="Edit Configuration"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(config)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Configuration"
                          title="Delete Configuration"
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
      </div>
    </div>
  );
};

export default ConfigList;
