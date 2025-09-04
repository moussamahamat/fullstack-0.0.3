import React, { useState } from "react";
import { useSelector } from 'react-redux';
import {
  useGetDepartmentsQuery,
  useDeleteDepartmentMutation,
} from "../store/slices/departmentApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  BuildingOffice2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  UserIcon,
} from "@heroicons/react/24/solid";
import DepartmentCreate from "./DepartmentCreate";
import DepartmentUpdate from "./DepartmentUpdate";
import DepartmentDetail from "./DepartmentDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

const DepartmentList = () => {
  // Get user role at top level to follow Rules of Hooks
  const user = useSelector((state) => state.auth.user);
  const userRole = ((user?.role || user?.user_type || '') + '').toLowerCase();

  const { data: departments, isLoading, error } = useGetDepartmentsQuery();
  const [deleteDepartment] = useDeleteDepartmentMutation();

  // State for modals and selected department
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Search and filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    // Handle paginated response - extract results array
    departments?.results || departments || [],
    ['name', 'hospital_name', 'created_at', 'updated_at', 'description', 'head_of_department_name']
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

  const handleDelete = (dept) => {
    openDeleteConfirmation({
      title: "Delete Department",
      message: "Are you sure you want to delete this department? This action cannot be undone.",
      itemName: dept.name || "Unnamed Department",
      confirmText: "Delete Department",
      cancelText: "Cancel",
      loadingMessage: "Deleting department…",
      successMessage: "Department deleted successfully.",
      errorMessage: "Failed to delete department.",
      onDelete: () => deleteDepartment(dept.id).unwrap(),
    });
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return "Invalid Date";
    }
  };

  // Helper function to truncate text
  const truncateText = (text, maxLength = 30) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-600 font-medium">Loading departments...</p>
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
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load departments</h3>
          <p className="text-gray-600">Please try again later.</p>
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
              <BuildingOffice2Icon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Departments</h1>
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
                placeholder="Search departments, hospitals, heads..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button - Hidden for secretary and nurse users */}
            {userRole !== 'secretary' && userRole !== 'nurse' && (
              <button
                onClick={() => setCreateOpen(true)}
                className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
                aria-label="Create Department"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Department</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <DepartmentCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <DepartmentDetail
          department={selectedDepartment}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <DepartmentUpdate
          department={selectedDepartment}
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
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Hospital
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Head of Department
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Updated
                </th>
                <th className="px-2 py-3 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {currentItems?.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-2 py-12">
                    <div className="text-center">
                      <BuildingOffice2Icon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">No departments found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new department.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-emerald inline-flex items-center gap-2 text-sm"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Department
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems?.map((dept) => (
                  <tr key={dept.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-2 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            {dept.name?.charAt(0)?.toUpperCase() || 'D'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-900 font-light">
                          <span
                            className="truncate capitalize"
                            title={dept.name}
                          >
                            {truncateText(dept.name, 25) || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600 max-w-xs">
                        <span
                          className="block truncate"
                          title={dept.description}
                        >
                          {truncateText(dept.description, 20) || 'No description provided'}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {dept.hospital_name ? (
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-green-400 rounded-full mr-2 flex-shrink-0"></div>
                            <span
                              className="capitalize truncate"
                              title={dept.hospital_name}
                            >
                              {truncateText(dept.hospital_name, 20)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No hospital assigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {dept.head_of_department_name ? (
                          <div className="flex items-center">
                            <div className="w-4 h-4  rounded-full flex items-center justify-center mr-2 flex-shrink-0">
                              <UserIcon className="h-3 w-3 text-green-600" />
                            </div>
                            <span
                              className="capitalize truncate"
                              title={dept.head_of_department_name}
                            >
                              {truncateText(dept.head_of_department_name, 18)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center text-gray-400">
                            <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center mr-2 flex-shrink-0">
                              <UserIcon className="h-3 w-3 text-gray-400" />
                            </div>
                            <span className="italic text-xs">No head assigned</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatDate(dept.created_at)}
                    </td>
                    <td className="px-2 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatDate(dept.updated_at)}
                    </td>
                    <td className="px-2 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedDepartment(dept);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          aria-label="View Department"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        {/* Edit/Delete buttons - hidden from nurses and secretaries */}
                        {userRole !== 'nurse' && userRole !== 'secretary' && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedDepartment(dept);
                                setUpdateOpen(true);
                              }}
                              className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                              aria-label="Edit Department"
                              title="Edit Department"
                            >
                              <PencilSquareIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(dept)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                              aria-label="Delete Department"
                              title="Delete Department"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </>
                        )}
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
          <div className="flex flex-col sm:flex-row items-center justify-between px-2 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-sm text-gray-600">Items per page:</span>
              <select
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
                className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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

export default DepartmentList;
