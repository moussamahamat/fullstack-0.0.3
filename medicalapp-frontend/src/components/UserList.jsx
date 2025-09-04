import React, { useState, useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  useGetUsersQuery,
  useDeleteUserMutation,
} from "../store/slices/userApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  UserIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  CalendarIcon,
} from "@heroicons/react/24/solid";
import { FunnelIcon, XMarkIcon } from "@heroicons/react/24/outline";
import GenericUserCreate from "./GenericUserCreate";
import UserDetail from "./UserDetail";
import UserUpdate from "./UserUpdate";
import DeleteConfirmation from "./DeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";

// Constants
const SEARCH_FIELDS = [
  'first_name',
  'last_name',
  'email',
  'role',
  'gender',
  'phone_number',
  'date_of_birth'
];

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Role colors for better visualization
const getRoleColor = (role) => {
  const roleColors = {
    admin: 'bg-red-100 text-red-800',
    doctor: 'bg-blue-100 text-blue-800',
    nurse: 'bg-green-100 text-green-800',
    secretary: 'bg-purple-100 text-purple-800',
    patient: 'bg-yellow-100 text-yellow-800',
    employee: 'bg-gray-100 text-gray-800',
  };
  return roleColors[role?.toLowerCase()] || 'bg-gray-100 text-gray-800';
};

const UserList = () => {
  // Get user role for permissions
  const currentUser = useSelector((state) => state.auth.user);
  const userRole = ((currentUser?.role || currentUser?.user_type || '') + '').toLowerCase();

  const { data: usersData, isLoading, error } = useGetUsersQuery();
  const [deleteUser] = useDeleteUserMutation();

  // Handle API response structure - users might be in results property for pagination
  const users = usersData?.results || usersData || [];

  // Enhanced search function with better filtering
  const customSearchFunction = (user, searchLower) => {
    const searchableFields = [
      user.first_name,
      user.last_name,
      user.email,
      user.role,
      user.gender,
      user.phone_number,
      user.date_of_birth,
      `${user.first_name} ${user.last_name}`, // Full name search
      user.id?.toString()
    ];

    return searchableFields.some(field => 
      field && field.toString().toLowerCase().includes(searchLower)
    );
  };

  // Enhanced filtering with multiple filters
  const [appliedFilters, setAppliedFilters] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  // Apply both search and filters
  const filteredData = useMemo(() => {
    let filtered = users;

    // Apply search if there's a search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(user => customSearchFunction(user, searchLower));
    }

    // Apply filters
    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value && value !== '' && value !== 'all') {
        filtered = filtered.filter(user => {
          const userValue = user[key];
          if (!userValue) return false;
          return userValue.toString().toLowerCase() === value.toLowerCase();
        });
      }
    });

    return filtered;
  }, [users, searchTerm, appliedFilters]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [tempFilters, setTempFilters] = useState({});

  // Pagination calculations
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredData.slice(startIndex, endIndex);

  // Delete confirmation hook
  const {
    showDeleteConfirmation,
    itemToDelete,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    confirmDelete
  } = useDeleteConfirmation();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const openCreateModal = () => setIsCreateModalOpen(true);
  const closeCreateModal = () => setIsCreateModalOpen(false);

  const openDetailModal = (user) => {
    setSelectedUser(user);
    setIsDetailModalOpen(true);
  };
  const closeDetailModal = () => {
    setSelectedUser(null);
    setIsDetailModalOpen(false);
  };

  const openUpdateModal = (user) => {
    setSelectedUser(user);
    setIsUpdateModalOpen(true);
  };
  const closeUpdateModal = () => {
    setSelectedUser(null);
    setIsUpdateModalOpen(false);
  };

  const handleDelete = async (user) => {
    openDeleteConfirmation(
      user,
      `Are you sure you want to delete ${user.first_name} ${user.last_name}?`,
      async () => {
        const toastId = showLoading("Deleting user...");
        try {
          await deleteUser(user.id).unwrap();
          toast.dismiss(toastId);
          showSuccess("User deleted successfully.");
        } catch (err) {
          toast.dismiss(toastId);
          showError("Failed to delete user.");
        }
      }
    );
  };

  // Pagination handlers
  const handlePageChange = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handleItemsPerPageChange = (items) => {
    setItemsPerPage(items);
    setCurrentPage(1);
  };

  // Filter handlers
  const openFilterModal = () => {
    setTempFilters({ ...appliedFilters });
    setShowFilterModal(true);
  };

  const closeFilterModal = () => {
    setShowFilterModal(false);
    setTempFilters({});
  };

  const applyFilters = () => {
    setAppliedFilters({ ...tempFilters });
    setCurrentPage(1);
    setShowFilterModal(false);
  };

  const clearAllFilters = () => {
    setAppliedFilters({});
    setTempFilters({});
    setCurrentPage(1);
    if (showFilterModal) {
      setShowFilterModal(false);
    }
  };

  // Reset page when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filteredData.length]);

  // Keyboard shortcut for search modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+K or Cmd+K to open search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearchModal(true);
      }
      // Escape to close modals
      if (e.key === 'Escape') {
        if (showSearchModal) setShowSearchModal(false);
        if (showFilterModal) closeFilterModal();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showSearchModal, showFilterModal]);

  // Get unique values for filters
  const getUniqueValues = (field) => {
    return [...new Set(users.map(user => user[field]).filter(Boolean))];
  };

  const uniqueRoles = getUniqueValues('role');
  const uniqueGenders = getUniqueValues('gender');

  // Active filters count
  const activeFiltersCount = Object.values(appliedFilters).filter(value => 
    value && value !== 'all' && value !== ''
  ).length;

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-500 font-normal">Loading users...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
            <UserIcon className="h-6 w-6 text-red-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to Load Users</h3>
          <p className="text-gray-500 mb-4">There was an error loading the users list. Please try again.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Enhanced Header with inline search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        {/* Header Section with inline search and filters */}
        <div className="flex items-center justify-between">
          {/* Left - User Management Info */}
          <div className="flex items-center space-x-4">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <UserIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-gray-900">User Management</h1>
              <p className="text-sm text-gray-500 mt-1">
                {filteredData.length} {filteredData.length === 1 ? 'user' : 'users'}
                {activeFiltersCount > 0 && ` • ${activeFiltersCount} filter${activeFiltersCount === 1 ? '' : 's'} applied`}
              </p>
            </div>
          </div>

          {/* Center - Search and Filter */}
          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                <MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 pl-10 pr-8 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-gray-50"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2"
                >
                  <XMarkIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
            </div>

            {/* Filter Button */}
            <button
              onClick={openFilterModal}
              className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeFiltersCount > 0
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-gray-100 text-gray-700 border-gray-300'
              } border hover:bg-gray-100`}
            >
              <FunnelIcon className="h-4 w-4" />
              {activeFiltersCount > 0 ? (
                <span className="bg-emerald-200 text-emerald-800 text-xs font-medium px-1.5 py-0.5 rounded-full">
                  {activeFiltersCount}
                </span>
              ) : (
                'Filters'
              )}
            </button>
          </div>

          {/* Right - Add User Button */}
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors"
          >
            <PlusIcon className="h-4 w-4" />
            Add New User
          </button>
        </div>
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <GenericUserCreate closeModal={closeCreateModal} />
      )}

      {/* Detail Modal */}
      {isDetailModalOpen && (
        <UserDetail user={selectedUser} onClose={closeDetailModal} />
      )}

      {/* Update Modal */}
      {isUpdateModalOpen && (
        <div className="w-full fixed inset-0 flex items-start justify-center bg-black bg-opacity-50 z-50 overflow-y-auto">
          <div className="bg-white mt-20 p-6 rounded-md shadow-md max-w-md w-full">
            <UserUpdate user={selectedUser} closeModal={closeUpdateModal} />
          </div>
        </div>
      )}

      {/* Enhanced Filter Modal - Positioned at Top */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-start justify-center min-h-screen pt-8 px-4 pb-20 text-center">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={closeFilterModal}></div>
            </div>

            <div className="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all w-full max-w-2xl">
              {/* Filter Modal Header */}
              <div className="bg-white px-6 pt-6 pb-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-100 rounded-lg">
                      <FunnelIcon className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">Advanced Filters</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Apply filters to narrow down the user list
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={closeFilterModal}
                    className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Filter Modal Body */}
              <div className="bg-white px-6 py-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Role Filter */}
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-700">
                      <UserIcon className="h-4 w-4 inline mr-2 text-gray-500" />
                      Filter by Role
                    </label>
                    <select
                      value={tempFilters.role || ''}
                      onChange={(e) => setTempFilters(prev => ({ ...prev, role: e.target.value }))}
                      className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                    >
                      <option value="">All Roles</option>
                      {uniqueRoles.map(role => (
                        <option key={role} value={role}>
                          {role.charAt(0).toUpperCase() + role.slice(1)}
                        </option>
                      ))}
                    </select>
                    {tempFilters.role && (
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${getRoleColor(tempFilters.role)}`}>
                          {tempFilters.role}
                        </span>
                        <button
                          onClick={() => setTempFilters(prev => ({ ...prev, role: '' }))}
                          className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
                        >
                          <XMarkIcon className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Gender Filter */}
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-700">
                      <UserIcon className="h-4 w-4 inline mr-2 text-gray-500" />
                      Filter by Gender
                    </label>
                    <select
                      value={tempFilters.gender || ''}
                      onChange={(e) => setTempFilters(prev => ({ ...prev, gender: e.target.value }))}
                      className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                    >
                      <option value="">All Genders</option>
                      {uniqueGenders.map(gender => (
                        <option key={gender} value={gender}>
                          {gender}
                        </option>
                      ))}
                    </select>
                    {tempFilters.gender && (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {tempFilters.gender}
                        </span>
                        <button
                          onClick={() => setTempFilters(prev => ({ ...prev, gender: '' }))}
                          className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
                        >
                          <XMarkIcon className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Active Filters Preview */}
                {Object.values(tempFilters).some(v => v && v !== '') && (
                  <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <h4 className="text-sm font-medium text-emerald-900 mb-3 flex items-center gap-2">
                      <FunnelIcon className="h-4 w-4" />
                      Active Filters Preview
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(tempFilters).map(([key, value]) => (
                        value && value !== '' && (
                          <span key={key} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <span className="capitalize">{key}:</span>
                            <span className="ml-1 font-semibold">{value}</span>
                            <button
                              onClick={() => setTempFilters(prev => ({ ...prev, [key]: '' }))}
                              className="ml-1.5 text-emerald-600 hover:text-emerald-800"
                            >
                              <XMarkIcon className="h-3 w-3" />
                            </button>
                          </span>
                        )
                      ))}
                    </div>
                  </div>
                )}

                {/* Filter Summary */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">{users.length}</span> total users • 
                    <span className="font-medium text-emerald-600 ml-1">
                      {Object.values(tempFilters).some(v => v && v !== '') 
                        ? 'Preview available after applying filters' 
                        : `${filteredData.length} users match current criteria`}
                    </span>
                  </p>
                </div>
              </div>

              {/* Filter Modal Footer */}
              <div className="bg-gray-50 px-6 py-4 flex justify-between">
                <button
                  onClick={clearAllFilters}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                >
                  Clear All
                </button>
                <div className="flex space-x-3">
                  <button
                    onClick={closeFilterModal}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={applyFilters}
                    className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 border border-transparent rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {currentItems.length === 0 ? (
          <div className="text-center py-16">
            <UserIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-500 mb-6">
              {searchTerm || activeFiltersCount > 0
                ? "Try adjusting your search or filters to find more users."
                : "Get started by adding your first user to the system."}
            </p>
            <div className="flex justify-center gap-3">
              {(searchTerm || activeFiltersCount > 0) && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    clearAllFilters();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors"
                >
                  Clear Search & Filters
                </button>
              )}
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors"
              >
                <PlusIcon className="h-4 w-4" />
                Add User
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Table Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-700 uppercase tracking-wider">
                <div className="col-span-1">Avatar</div>
                <div className="col-span-2">Name</div>
                <div className="col-span-2">Email</div>
                <div className="col-span-1">Role</div>
                <div className="col-span-1">Gender</div>
                <div className="col-span-2">Phone</div>
                <div className="col-span-2">Date of Birth</div>
                <div className="col-span-1">Actions</div>
              </div>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-gray-100">
              {currentItems.map((user) => (
                <div key={user.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="grid grid-cols-12 gap-4 items-center">
                    {/* Avatar */}
                    <div className="col-span-1">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                        <span className="text-sm font-medium text-emerald-700">
                          {(user.first_name || user.email || 'U').charAt(0).toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Name */}
                    <div className="col-span-2">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {user.first_name} {user.last_name}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        ID: {user.id}
                      </div>
                    </div>

                    {/* Email */}
                    <div className="col-span-2">
                      <div className="text-sm text-gray-900 truncate" title={user.email}>
                        {user.email}
                      </div>
                    </div>

                    {/* Role */}
                    <div className="col-span-1">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                        {user.role}
                      </span>
                    </div>

                    {/* Gender */}
                    <div className="col-span-1">
                      <span className="text-sm text-gray-900 capitalize">
                        {user.gender || 'N/A'}
                      </span>
                    </div>

                    {/* Phone */}
                    <div className="col-span-2">
                      <span className="text-sm text-gray-900">
                        {user.phone_number || 'N/A'}
                      </span>
                    </div>

                    {/* Date of Birth */}
                    <div className="col-span-2">
                      <span className="text-sm text-gray-900">
                        {user.date_of_birth || 'N/A'}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="col-span-1">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openDetailModal(user)}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-200 transition-colors"
                          title="View details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>

                        {/* Edit/Delete buttons - secretaries can only edit their own profile */}
                        {(userRole !== 'nurse' && (userRole !== 'secretary' || user.id === currentUser?.id)) && (
                          <>
                            <button
                              onClick={() => openUpdateModal(user)}
                              className="p-1 text-gray-400 hover:text-emerald-600 rounded hover:bg-gray-200 transition-colors"
                              title="Edit user"
                            >
                              <PencilSquareIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(user)}
                              className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-gray-200 transition-colors"
                              title="Delete user"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center text-sm text-gray-700">
                  <span>Showing</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                    className="mx-2 px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <span>
                    of {filteredData.length} results
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded hover:bg-gray-200 transition-colors"
                    title="First page"
                  >
                    <ChevronDoubleLeftIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-1.5 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded hover:bg-gray-200 transition-colors"
                    title="Previous page"
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                  </button>

                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else {
                        const start = Math.max(1, currentPage - 2);
                        const end = Math.min(totalPages, start + 4);
                        const adjustedStart = Math.max(1, end - 4);
                        pageNum = adjustedStart + i;
                      }

                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
                            currentPage === pageNum
                              ? 'bg-emerald-600 text-white'
                              : 'text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded hover:bg-gray-200 transition-colors"
                    title="Next page"
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded hover:bg-gray-200 transition-colors"
                    title="Last page"
                  >
                    <ChevronDoubleRightIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-start justify-center min-h-screen pt-16 px-4 pb-20 text-center">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-50" onClick={() => setShowSearchModal(false)}></div>
            </div>

            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all w-full max-w-lg">
              <div className="bg-white px-6 pt-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Search Users</h3>
                  <button
                    onClick={() => setShowSearchModal(false)}
                    className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search by name, email, role, phone, ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    autoFocus
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      <XMarkIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    </button>
                  )}
                </div>

                {/* Quick search suggestions */}
                <div className="mt-4">
                  <p className="text-xs font-medium text-gray-700 mb-2">Quick filters:</p>
                  <div className="flex flex-wrap gap-2">
                    {['admin', 'doctor', 'nurse', 'secretary', 'patient'].map(role => (
                      <button
                        key={role}
                        onClick={() => {
                          setSearchTerm(role);
                          setShowSearchModal(false);
                        }}
                        className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors capitalize"
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Real-time results count */}
                {searchTerm && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">
                      {filteredData.length} user{filteredData.length !== 1 ? 's' : ''} found for "{searchTerm}"
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 px-6 py-3 flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setShowSearchModal(false);
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                >
                  Clear
                </button>
                <button
                  onClick={() => setShowSearchModal(false)}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 border border-transparent rounded-md hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmation && (
        <DeleteConfirmation
          isOpen={showDeleteConfirmation}
          onClose={closeDeleteConfirmation}
          onConfirm={confirmDelete}
          title="Delete User"
          message={`Are you sure you want to delete ${itemToDelete?.first_name} ${itemToDelete?.last_name}? This action cannot be undone.`}
          confirmButtonText="Delete User"
        />
      )}
    </div>
  );
};

export default UserList;