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
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import { formatDateForDisplay } from "../utils/dateFormatUtils";

const SurgicalHistoryList = () => {
  const { data: surgeries, isLoading, error } = useGetSurgeriesQuery();
  const [deleteSurgery] = useDeleteSurgeryMutation();

  // State for modals and selected surgery
  const [selectedSurgery, setSelectedSurgery] = useState(null);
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
    // The API transform now returns the correct array structure
    surgeries || [],
    ['patient_name', 'doctor_name', 'total_surgeries', 'recent_surgery', 'created_at', 'updated_at']
  );

  // Process surgeries to flatten items for display
  const processedData = useMemo(() => {
    if (!Array.isArray(filteredData)) {
      return [];
    }
    
    const processed = filteredData.flatMap(surgeryRecord => {
      if (!surgeryRecord.items || surgeryRecord.items.length === 0) {
        // If no items, show the record itself with placeholder data
        return [{
          ...surgeryRecord,
          surgery_type: 'General Surgery',
          surgery_date: surgeryRecord.recent_surgery || surgeryRecord.created_at || 'N/A',
          surgeon_name: surgeryRecord.doctor_name || 'N/A',
          hospital_name: 'Not specified',
          status: 'completed',
          isParentRecord: true
        }];
      }
      
      // Show all items with correct field mapping from backend
      return surgeryRecord.items.map(item => ({
        ...surgeryRecord,
        ...item,
        parentId: surgeryRecord.id,
        itemId: item.id,
        // Map backend fields to frontend expected fields
        surgery_type: item.indication || 'General Surgery',
        surgery_date: item.procedure_date || 'N/A',
        surgeon_name: item.surgeon || surgeryRecord.doctor_name || 'N/A',
        hospital_name: item.hospital || 'Not specified',
        status: item.outcome ? 'completed' : 'completed', // Default to completed for now
        isParentRecord: false
      }));
    });
    return processed;
  }, [filteredData]);

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = processedData?.slice(indexOfFirstItem, indexOfLastItem) || [];
  const totalPages = Math.ceil(processedData?.length / itemsPerPage) || 1;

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

  const handleDelete = (surgery) => {
    openDeleteConfirmation({
      title: "Delete Surgical History",
      message: `Are you sure you want to delete the surgical history for ${surgery.patient_name}? This action cannot be undone.`,
      onDelete: async () => {
        try {
          await deleteSurgery(surgery.parentId || surgery.id).unwrap();
        } catch (error) {
          throw new Error("Failed to delete surgical history");
        }
      },
    });
  };

  const handleViewDetails = (surgery) => {
    setSelectedSurgery(surgery);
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
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <ScissorsIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-normal text-gray-600">Surgical History</h1>
              <p className="text-sm text-gray-500">Patient surgical procedures and operations</p>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {/* Search Box */}
            <div className="relative min-w-0 sm:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search patients, surgeon, surgery type, hospital..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <PlusIcon className="h-4 w-4" />
              Add Surgery
            </button>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-4 px-4 font-medium text-gray-900 text-sm">Patient</th>
                <th className="text-left py-4 px-4 font-medium text-gray-900 text-sm">Surgery Type</th>
                <th className="text-left py-4 px-4 font-medium text-gray-900 text-sm">Surgeon</th>
                <th className="text-left py-4 px-4 font-medium text-gray-900 text-sm">Hospital</th>
                <th className="text-left py-4 px-4 font-medium text-gray-900 text-sm">Date</th>
                <th className="text-left py-4 px-4 font-medium text-gray-900 text-sm">Status</th>
                <th className="text-right py-4 px-4 font-medium text-gray-900 text-sm">Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentItems?.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <ScissorsIcon className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No surgical histories found</h3>
                      <p className="text-gray-500 mb-6">Get started by adding the first surgical history record.</p>
                      <button
                        onClick={() => setCreateOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                      >
                        <PlusIcon className="h-4 w-4" />
                        Add Surgery
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems?.map((surgery) => (
                  <tr key={`${surgery.parentId || surgery.id}-${surgery.itemId || 'main'}`} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            {surgery.patient_name?.charAt(0)?.toUpperCase() || 'P'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-900 font-medium capitalize">
                          {surgery.patient_name || 'No patient assigned'}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.surgery_type || 'N/A'}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.surgeon_name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.hospital_name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {surgery.surgery_date ? formatDateForDisplay(surgery.surgery_date) : 'N/A'}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm">
                        {surgery.status === 'completed' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <div className="w-2 h-2 bg-green-400 rounded-full mr-1"></div>
                            Completed
                          </span>
                        ) : surgery.status === 'scheduled' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            <div className="w-2 h-2 bg-blue-400 rounded-full mr-1"></div>
                            Scheduled
                          </span>
                        ) : surgery.status === 'cancelled' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <div className="w-2 h-2 bg-red-400 rounded-full mr-1"></div>
                            Cancelled
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <div className="w-2 h-2 bg-gray-400 rounded-full mr-1"></div>
                            {surgery.status || 'Unknown'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(surgery)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                          aria-label="View Surgery Details"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSurgery(surgery);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Surgery"
                          title="Edit Surgery"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(surgery)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          aria-label="Delete Surgery"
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

        {/* Pagination Controls */}
        {processedData?.length > 0 && (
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
                  {Math.min(indexOfLastItem, processedData.length)}
                </span>{' '}
                of <span className="font-medium">{processedData.length}</span> results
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

      {/* Modals */}
      {isCreateOpen && (
        <SurgicalHistoryCreate
          onClose={() => setCreateOpen(false)}
        />
      )}

      {isUpdateOpen && selectedSurgery && (
        <SurgicalHistoryUpdate
          surgery={selectedSurgery}
          onClose={() => {
            setUpdateOpen(false);
            setSelectedSurgery(null);
          }}
        />
      )}

      {isDetailOpen && selectedSurgery && (
        <SurgicalHistoryDetail
          surgery={selectedSurgery}
          onClose={() => {
            setDetailOpen(false);
            setSelectedSurgery(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={handleConfirmDelete}
        title={deleteConfig.title}
        message={deleteConfig.message}
        isLoading={isDeleting}
      />
    </div>
  );
};

export default SurgicalHistoryList;