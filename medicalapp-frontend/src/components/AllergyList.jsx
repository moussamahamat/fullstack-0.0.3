import React, { useState, useMemo } from "react";
import {
  useGetAllergiesQuery,
  useDeleteAllergyMutation,
} from "../store/slices/allergiesApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";
import AllergyCreate from "./AllergyCreate";
import AllergyUpdate from "./AllergyUpdate";
import AllergyDetail from "./AllergyDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

const AllergiesList = () => {
  const { data: allergies, isLoading: allergiesLoading, error: allergiesError } = useGetAllergiesQuery();
  const { data: users = [], isLoading: usersLoading } = useGetUsersQuery();
  const [deleteAllergy] = useDeleteAllergyMutation();

  // State for modals and selected allergy
  const [selectedAllergy, setSelectedAllergy] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  // Create a lookup object for users
  const usersLookup = useMemo(() => {
    // Handle paginated response - access results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return {};
    
    const lookup = {};
    usersList.forEach(user => {
      lookup[user.id] = user;
    });
    return lookup;
  }, [users]);

  // Process and keep allergies as single records with summary information
  const processedAllergies = useMemo(() => {
    const usersList = users?.results || users || [];
    // Handle paginated response for allergies
    const allergiesList = allergies?.results || allergies || [];
    if (!Array.isArray(allergiesList) || !Array.isArray(usersList) || !usersList.length) return [];

    return allergiesList.map(allergy => {
      const patient = usersLookup[allergy.patient];
      const doctor = usersLookup[allergy.doctor];

      // Get the most recent allergy item (or first one if no dates available)
      const mostRecentItem = allergy.allergy_items && allergy.allergy_items.length > 0
        ? allergy.allergy_items.reduce((latest, current) => {
            const latestDate = new Date(latest.date_discovered || '1900-01-01');
            const currentDate = new Date(current.date_discovered || '1900-01-01');
            return currentDate > latestDate ? current : latest;
          })
        : null;

      return {
        ...allergy,
        patient_name: patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient',
        doctor_name: doctor ? `${doctor.first_name} ${doctor.last_name}` : 'Unknown Doctor',
        // Add most recent item data for easy access
        mostRecentItem,
        allergy_name: mostRecentItem?.allergy_name || null,
        allergy_type: mostRecentItem?.allergy_type || null,
        severity: mostRecentItem?.severity || null,
        reaction_description: mostRecentItem?.reaction_description || null,
        date_discovered: mostRecentItem?.date_discovered || null,
        is_active: mostRecentItem?.is_active || false,
        notes: mostRecentItem?.notes || null,
        totalAllergies: allergy.allergy_items?.length || 0,
      };
    });
  }, [allergies, usersLookup]);

  // Enhanced search functionality
  const filteredData = useMemo(() => {
    if (!searchTerm) return processedAllergies;

    const lowercaseSearch = searchTerm.toLowerCase();

    return processedAllergies.filter(allergy => {
      // Search in main fields
      const mainFieldsMatch = [
        allergy.patient_name,
        allergy.doctor_name,
        formatDate(allergy.created_at),
        formatDate(allergy.updated_at),
      ].some(field => field?.toLowerCase().includes(lowercaseSearch));

      // Search in all allergy items
      const itemsMatch = allergy.allergy_items?.some(item => [
        item.allergy_name,
        item.allergy_type,
        item.severity,
        item.reaction_description,
        formatDate(item.date_discovered),
        item.notes,
      ].some(field => field?.toLowerCase().includes(lowercaseSearch)));

      return mainFieldsMatch || itemsMatch;
    });
  }, [processedAllergies, searchTerm]);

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

  const handleDelete = (allergy) => {
    openDeleteConfirmation({
      title: "Delete Allergy",
      message: `Are you sure you want to delete this allergy record? This will delete all ${allergy.totalAllergies} allergy item(s) for this patient. This action cannot be undone.`,
      itemName: allergy.patient_name ? `${allergy.patient_name} - ${allergy.totalAllergies} allergy item(s)` : "Unnamed Patient",
      confirmText: "Delete Allergy",
      cancelText: "Cancel",
      loadingMessage: "Deleting allergy...",
      successMessage: "Allergy deleted successfully.",
      errorMessage: "Failed to delete allergy.",
      onDelete: () => deleteAllergy(allergy.id).unwrap(),
    });
  };

  const handleViewDetails = (allergy) => {
    setSelectedAllergy(allergy);
    setDetailOpen(true);
  };

  const handleEdit = (allergy) => {
    setSelectedAllergy(allergy);
    setUpdateOpen(true);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const truncateText = (text, maxLength = 50) => {
    if (!text) return 'N/A';
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };

  const getSeverityBadge = (severity) => {
    const severityConfig = {
      mild: { bg: 'bg-green-100', text: 'text-green-800', dot: 'bg-green-400' },
      moderate: { bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-400' },
      severe: { bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-red-400' },
    };

    const config = severityConfig[severity] || severityConfig.mild;
    const displayText = severity?.toUpperCase() || 'UNKNOWN';

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        <div className={`w-2 h-2 ${config.dot} rounded-full mr-1`}></div>
        {displayText}
      </span>
    );
  };

  const getTypeBadge = (type) => {
    const typeConfig = {
      drug: { bg: 'bg-blue-100', text: 'text-blue-800' },
      food: { bg: 'bg-green-100', text: 'text-green-800' },
      environmental: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      other: { bg: 'bg-gray-100', text: 'text-gray-800' },
    };

    const config = typeConfig[type] || typeConfig.other;
    const displayText = type?.toUpperCase() || 'OTHER';

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {displayText}
      </span>
    );
  };

  const getAllergySummary = (allergy) => {
    if (!allergy.allergy_items || allergy.allergy_items.length === 0) {
      return "No allergies recorded";
    }

    if (allergy.allergy_items.length === 1) {
      return "1 allergy";
    }

    return `${allergy.allergy_items.length} allergies`;
  };

  const getDaysFromDiscovery = (discoveryDate) => {
    if (!discoveryDate) return null;
    try {
      const today = new Date();
      const discovery = new Date(discoveryDate);
      const diffTime = today - discovery;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch {
      return null;
    }
  };

  const isLoading = allergiesLoading || usersLoading;
  const error = allergiesError;

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          <p className="text-gray-600 font-medium">Loading allergies...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load allergies</h3>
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
            <div className="w-8 h-8 bg-gradient-to-r from-green-600 to-green-700 rounded-xl flex items-center justify-center">
              <ExclamationTriangleIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-normal text-gray-600">Patient Allergies</h1>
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
                placeholder="Search patients, allergies, type, severity..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
              aria-label="Add Allergy"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Allergy</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <AllergyCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && selectedAllergy && (
        <AllergyDetail
          record={selectedAllergy}
          onClose={() => {
            setDetailOpen(false);
            setSelectedAllergy(null);
          }}
        />
      )}
      {isUpdateOpen && selectedAllergy && (
        <AllergyUpdate
          allergy={selectedAllergy}
          closeModal={() => {
            setUpdateOpen(false);
            setSelectedAllergy(null);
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

      {/* Table Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-48 sm:w-56">
                  Patient
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-40 hidden md:table-cell">
                  Doctor
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-28 hidden sm:table-cell">
                  Allergies
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-56 hidden sm:table-cell">
                  Latest Allergy
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-32 hidden sm:table-cell">
                  Type
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-32 hidden md:table-cell">
                  Severity
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-72 hidden lg:table-cell">
                  Latest Reaction
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider w-32 hidden md:table-cell">
                  Status
                </th>
                <th className="px-2 py-3 text-right text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {currentItems?.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-2 py-12">
                    <div className="text-center">
                      <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">No allergies found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new allergy record.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-emerald inline-flex items-center gap-2"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Allergy
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems?.map((allergy) => (
                  <tr key={allergy.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-2 py-4">
                      <div className="flex items-center min-w-0">
                        <div className="w-8 h-8 bg-gradient-to-r from-green-600 to-green-700 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-white font-semibold text-sm">
                            {allergy.patient_name?.charAt(0)?.toUpperCase() || 'P'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-900 font-medium capitalize truncate max-w-[120px] sm:max-w-[200px] md:max-w-[260px]">
                          {allergy.patient_name || 'Unknown Patient'}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-4 hidden md:table-cell">
                      <div className="text-sm text-gray-600 capitalize truncate max-w-[160px]">
                        {allergy.doctor_name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-2 py-4 hidden sm:table-cell">
                      <div className="flex items-center">
                        <span className="text-sm text-gray-600">
                          {getAllergySummary(allergy)}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-4 hidden sm:table-cell">
                      <div className="text-sm text-gray-600 truncate max-w-[220px]">
                        {allergy.allergy_name ? (
                          <div className="flex items-center min-w-0">
                            <ExclamationTriangleIcon className="h-4 w-4 text-orange-500 mr-2" />
                            <span className="truncate" title={allergy.allergy_name}>{truncateText(allergy.allergy_name, 25)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No allergy name</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4 hidden sm:table-cell">
                      {allergy.allergy_type ? getTypeBadge(allergy.allergy_type) : (
                        <span className="text-gray-500 italic text-sm">N/A</span>
                      )}
                    </td>
                    <td className="px-2 py-4 hidden md:table-cell">
                      {allergy.severity ? getSeverityBadge(allergy.severity) : (
                        <span className="text-gray-500 italic text-sm">N/A</span>
                      )}
                    </td>
                    <td className="px-2 py-4 hidden lg:table-cell">
                      <div className="text-sm text-gray-600 max-w-[280px] truncate">
                        {allergy.reaction_description ? (
                          <span title={allergy.reaction_description} className="block truncate">
                            {truncateText(allergy.reaction_description, 30)}
                          </span>
                        ) : (
                          <span className="text-gray-500 italic">No reaction described</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4 hidden md:table-cell">
                      <div className="flex items-center">
                        {allergy.is_active ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <div className="w-2 h-2 bg-green-400 rounded-full mr-1"></div>
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <div className="w-2 h-2 bg-gray-400 rounded-full mr-1"></div>
                            Inactive
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(allergy)}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          aria-label="View Allergy Details"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(allergy)}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Allergy"
                          title="Edit Allergy"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(allergy)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Allergy"
                          title="Delete Allergy"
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
                className="text-sm pr-8 border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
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

            <div className="flex items-center space-x-1">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-2 rounded-md ${currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>

              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let page;
                if (totalPages <= 5) {
                  page = i + 1;
                } else if (currentPage <= 3) {
                  page = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i;
                } else {
                  page = currentPage - 2 + i;
                }

                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-1 rounded-md text-sm ${currentPage === page ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-200'}`}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`p-2 rounded-md ${currentPage === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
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

export default AllergiesList;
