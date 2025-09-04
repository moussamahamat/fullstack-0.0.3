import React, { useState, useMemo } from "react";
import {
  useGetSurgeriesQuery,
  useDeleteSurgeryMutation,
} from "../store/slices/surgeriesApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ScissorsIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";
import SurgicalHistoryCreate from "./SurgicalHistoryCreate";
import SurgicalHistoryUpdate from "./SurgicalHistoryUpdate";
import SurgicalHistoryDetail from "./SurgicalHistoryDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

// Helper functions defined outside the component or at the top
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

const getDaysFromProcedure = (procedureDate) => {
  if (!procedureDate) return null;
  try {
    const today = new Date();
    const procedure = new Date(procedureDate);
    const diffTime = today - procedure;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  } catch {
    return null;
  }
};

const getProcedureSummary = (surgery) => {
  if (!surgery.items || surgery.items.length === 0) {
    return "No procedures recorded";
  }

  if (surgery.items.length === 1) {
    return "1 procedure";
  }

  return `${surgery.items.length} procedures`;
};

const SurgicalHistoryList = () => {
  const { data: surgicalHistories, isLoading, error } = useGetSurgeriesQuery();
  const [deleteSurgery] = useDeleteSurgeryMutation();

  const [selectedSurgicalHistory, setSelectedSurgicalHistory] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  // Process and flatten the surgical histories data for display
  const processedData = useMemo(() => {
    if (!Array.isArray(surgicalHistories)) return [];

    return surgicalHistories.map(surgery => {
      // Get the most recent item (assuming items are sorted by date or we want the first one)
      const mostRecentItem = surgery.items && surgery.items.length > 0
        ? surgery.items.reduce((latest, current) => {
            const latestDate = new Date(latest.procedure_date || '1900-01-01');
            const currentDate = new Date(current.procedure_date || '1900-01-01');
            return currentDate > latestDate ? current : latest;
          })
        : null;

      return {
        ...surgery,
        // Add most recent item data to the main object for easy access
        mostRecentItem,
        procedure_date: mostRecentItem?.procedure_date || null,
        hospital: mostRecentItem?.hospital || null,
        surgeon: mostRecentItem?.surgeon || null,
        indication: mostRecentItem?.indication || null,
        complications: mostRecentItem?.complications || null,
        outcome: mostRecentItem?.outcome || null,
        notes: mostRecentItem?.notes || null,
        totalProcedures: surgery.items?.length || 0,
      };
    });
  }, [surgicalHistories]);

  // Enhanced search functionality
  const filteredData = useMemo(() => {
    if (!searchTerm) return processedData;

    const lowercaseSearch = searchTerm.toLowerCase();

    return processedData.filter(surgery => {
      // Search in main fields
      const mainFieldsMatch = [
        surgery.patient_name,
        surgery.doctor_name,
        formatDate(surgery.created_at),
        formatDate(surgery.updated_at),
      ].some(field => field?.toLowerCase().includes(lowercaseSearch));

      // Search in all items
      const itemsMatch = surgery.items?.some(item => [
        formatDate(item.procedure_date),
        item.hospital,
        item.surgeon,
        item.indication,
        item.complications,
        item.outcome,
        item.notes,
      ].some(field => field?.toLowerCase().includes(lowercaseSearch)));

      return mainFieldsMatch || itemsMatch;
    });
  }, [processedData, searchTerm]);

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

  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = (surgery) => {
    openDeleteConfirmation({
      title: "Delete Surgical History",
      message: `Are you sure you want to delete this surgical history record? This will delete all ${surgery.totalProcedures} procedure(s) for this patient. This action cannot be undone.`,
      itemName: surgery.patient_name ? `${surgery.patient_name} - ${surgery.totalProcedures} procedure(s)` : "Unnamed Patient",
      confirmText: "Delete Surgical History",
      cancelText: "Cancel",
      loadingMessage: "Deleting surgical history…",
      successMessage: "Surgical history deleted successfully.",
      errorMessage: "Failed to delete surgical history.",
      onDelete: () => deleteSurgery(surgery.id).unwrap(),
    });
  };

  const handleViewDetails = (surgery) => {
    setSelectedSurgicalHistory(surgery);
    setDetailOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading surgical histories...</p>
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
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load surgical histories</h3>
          <p className="text-gray-600">Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <ScissorsIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Surgical History</h1>
              <p className="text-xs text-gray-500 mt-1">
                {filteredData?.length || 0} patient records • {processedData.reduce((sum, s) => sum + s.totalProcedures, 0)} total procedures
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="relative min-w-0 sm:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search patients, procedures, hospitals, surgeons..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center text-sm justify-center gap-2 px-2 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Add Surgical History"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Surgery</span>
            </button>
          </div>
        </div>
      </div>

      {isCreateOpen && (
        <SurgicalHistoryCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && selectedSurgicalHistory && (
        <SurgicalHistoryDetail
          surgery={selectedSurgicalHistory}
          onClose={() => {
            setDetailOpen(false);
            setSelectedSurgicalHistory(null);
          }}
        />
      )}
      {isUpdateOpen && selectedSurgicalHistory && (
        <SurgicalHistoryUpdate
          surgicalHistory={selectedSurgicalHistory}
          closeModal={() => {
            setUpdateOpen(false);
            setSelectedSurgicalHistory(null);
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

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Doctor
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Procedures
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Latest Procedure
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Hospital
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Surgeon
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Latest Outcome
                </th>
                <th className="px-2 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wider">
                  Days Ago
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
                      <ScissorsIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-900">No surgical histories found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new surgical history record.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Surgery
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((surgery) => (
                  <tr key={surgery.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-2 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            {surgery.patient_name?.charAt(0)?.toUpperCase() || 'P'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-900 font-light capitalize">
                          {surgery.patient_name || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600 capitalize">
                        {surgery.doctor_name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="flex items-center">
                        <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                          <span className="text-blue-600 font-semibold text-xs">
                            {surgery.totalProcedures}
                          </span>
                        </div>
                        <span className="text-sm text-gray-600">
                          {getProcedureSummary(surgery)}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.procedure_date ? (
                          <div className="flex items-center">
                            <ScissorsIcon className="h-4 w-4 text-blue-500 mr-2" />
                            <span>{formatDate(surgery.procedure_date)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No date provided</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.hospital ? (
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                            <span className="capitalize">{truncateText(surgery.hospital, 30)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">No hospital specified</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.surgeon ? (
                          <span className="capitalize">{truncateText(surgery.surgeon, 25)}</span>
                        ) : (
                          <span className="text-gray-500 italic">No surgeon specified</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.outcome ? (
                          <span title={surgery.outcome}>{truncateText(surgery.outcome, 30)}</span>
                        ) : (
                          <span className="text-gray-500 italic">No outcome recorded</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-4">
                      <div className="text-sm text-gray-600">
                        {(() => {
                          const daysAgo = getDaysFromProcedure(surgery.procedure_date);
                          if (daysAgo === null) return <span className="text-gray-500 italic">N/A</span>;

                          let colorClass = 'text-gray-600';
                          if (daysAgo <= 30) colorClass = 'text-red-600 font-medium';
                          else if (daysAgo <= 180) colorClass = 'text-orange-600';
                          else if (daysAgo <= 365) colorClass = 'text-blue-600';

                          return (
                            <span className={colorClass}>
                              {daysAgo} days
                            </span>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-2 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(surgery)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                          aria-label="View Surgical History Details"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSurgicalHistory(surgery);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Surgical History"
                          title="Edit Surgery"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(surgery)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Surgical History"
                          title="Delete Surgery"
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

export default SurgicalHistoryList;