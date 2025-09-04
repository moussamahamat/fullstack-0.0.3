import React, { useState } from "react";
import {
  useGetAppointmentStatusesQuery,
  useDeleteAppointmentStatusMutation,
} from "../store/slices/appointmentStatusApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";
import AppointmentStatusCreate from "./AppointmentStatusCreate";
import AppointmentStatusUpdate from "./AppointmentStatusUpdate";
import AppointmentStatusDetail from "./AppointmentStatusDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

const AppointmentStatusList = () => {
  const {
    data: appointmentStatuses,
    isLoading,
    error,
  } = useGetAppointmentStatusesQuery();

  const [deleteAppointmentStatus] = useDeleteAppointmentStatusMutation();
  const [selectedAppointmentStatus, setSelectedAppointmentStatus] = useState(null);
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
    appointmentStatuses?.results || appointmentStatuses || [],
    ["name", "description"]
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
    setCurrentPage(1);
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

  const handleDelete = (status) => {
    openDeleteConfirmation({
      title: "Delete Appointment Status",
      message: "Are you sure you want to delete this appointment status? This action cannot be undone.",
      itemName: status.name,
      confirmText: "Delete Status",
      cancelText: "Cancel",
      loadingMessage: "Deleting appointment status…",
      successMessage: "Appointment status deleted successfully.",
      errorMessage: "Failed to delete appointment status.",
      onDelete: () => deleteAppointmentStatus(status.id).unwrap(),
    });
  };

  // Helper function to format status display
  const getStatusDisplay = (isActive) => {
    return isActive ? "Active" : "Inactive";
  };

  // Helper function to format dates
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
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
              <h1 className="text-lg font-bold text-gray-600">Appointment Statuses</h1>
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
                placeholder="Search statuses, descriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Appointment Status"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Status</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <AppointmentStatusCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <AppointmentStatusDetail
          appointmentStatus={selectedAppointmentStatus}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <AppointmentStatusUpdate
          appointmentStatus={selectedAppointmentStatus}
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
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-gray-700 text-left">
              <tr>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Status Name</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Color</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Display Order</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Created At</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Updated At</th>
                <th className="px-4 py-4 text-right text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center text-gray-500">
                    Loading appointment statuses...
                  </td>
                </tr>
              ) : currentItems?.length > 0 ? (
                currentItems.map((status) => (
                  <tr key={status.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4 capitalize" title={status.name || "N/A"}>
                      <div className="text-sm text-gray-600">
                        {status.get_name_display || status.name || "N/A"}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div
                          className="w-4 h-4 rounded-full mr-2"
                          style={{ backgroundColor: status.color_code || "#007bff" }}
                        ></div>
                        <span>{status.color_code || "#007bff"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">{status.order || 0}</td>
                    <td className="px-4 py-4" title={getStatusDisplay(status.is_active)}>
                      <span
                        className="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                        style={{
                          backgroundColor: status.is_active ? "rgba(34, 197, 94, 0.1)" : "rgba(239, 68, 68, 0.1)",
                          color: status.is_active ? "#15803d" : "#b91c1c",
                        }}
                      >
                        {getStatusDisplay(status.is_active)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600" title={status.created_at}>
                      {formatDate(status.created_at)}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600" title={status.updated_at}>
                      {formatDate(status.updated_at)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedAppointmentStatus(status);
                            setDetailOpen(true);
                          }}
                          aria-label="View Appointment Status Details"
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedAppointmentStatus(status);
                            setUpdateOpen(true);
                          }}
                          aria-label="Edit Appointment Status"
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          title="Edit"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(status)}
                          aria-label="Delete Appointment Status"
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
                  <td colSpan="7" className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-600">No appointment statuses found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm
                          ? "Try adjusting your search terms."
                          : "Get started by creating a new appointment status."}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Status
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
                Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{" "}
                <span className="font-medium">
                  {Math.min(indexOfLastItem, filteredData.length)}
                </span>{" "}
                of <span className="font-medium">{filteredData.length}</span> results
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-1 rounded-md ${
                  currentPage === 1 ? "text-gray-400 cursor-not-allowed" : "text-gray-600 hover:bg-gray-200"
                }`}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1 rounded-md text-sm ${
                    currentPage === page ? "bg-emerald-600 text-white" : "text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`p-1 rounded-md ${
                  currentPage === totalPages ? "text-gray-400 cursor-not-allowed" : "text-gray-600 hover:bg-gray-200"
                }`}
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

export default AppointmentStatusList;
