import React, { useState, useMemo, useCallback } from "react";
import {
  useGetMedicalRecordsQuery,
} from "../store/slices/medicalRecordApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  ArrowsUpDownIcon,
  UserIcon,
  CalendarDaysIcon,
  BeakerIcon,
  CpuChipIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ShieldCheckIcon,
  HeartIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";
import MedicalRecordCreate from "./MedicalRecordCreate";
import MedicalRecordUpdate from "./MedicalRecordUpdate";
import MedicalRecordDetail from "./MedicalRecordDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import {
  PatientModal,
  PrescriptionHistoryModal,
  LabResultsHistoryModal,
  AppointmentHistoryModal,
  AllergyHistoryModal,
  InsuranceModal,
  FamilyHistoryModal,
  SurgicalHistoryModal,
  VitalSignsModal,
  ChronicConditionsModal,
  DoctorModal,
} from "./PatientHistoryModals";
import { MedicalRecordTable } from "./MedicalRecordTable";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

// Error Boundary Component
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="text-center p-4">
          <h3 className="text-lg font-semibold text-red-600">Something went wrong.</h3>
          <p className="text-gray-600 mb-4">{this.state.error?.message || "Please try again."}</p>
          <button
            onClick={this.handleReset}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Constants
const SEARCH_FIELDS = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "address",
  "insurance_provider",
  "doctors",
  "surgical_history",
];

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Helper Functions
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateString));
  } catch {
    return "Invalid Date";
  }
};

const formatName = (firstName, lastName) => {
  const fullName = [firstName, lastName]
    .filter((name) => name && typeof name === "string")
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(" ");
  return fullName || "N/A";
};

const formatPrescriptionsCount = (prescriptions) => {
  if (!Array.isArray(prescriptions) || prescriptions.length === 0) return 0;
  return prescriptions.reduce((total, prescription) => {
    return total + (prescription.medications ? prescription.medications.length : 0);
  }, 0);
};

const formatAllergiesCount = (allergies) => {
  if (!Array.isArray(allergies) || allergies.length === 0) return 0;
  return allergies.reduce((total, group) => {
    return total + (group.allergy_items ? group.allergy_items.length : 0);
  }, 0);
};

const formatChronicConditionsCount = (chronic_conditions) => {
  if (!Array.isArray(chronic_conditions) || chronic_conditions.length === 0) return 0;
  return chronic_conditions.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const formatSurgicalHistoryCount = (surgical_history) => {
  if (!Array.isArray(surgical_history) || surgical_history.length === 0) return 0;
  return surgical_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const formatFamilyHistoryCount = (family_history) => {
  if (!Array.isArray(family_history) || family_history.length === 0) return 0;
  return family_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const getLatestAppointmentDate = (appointments) => {
  if (!Array.isArray(appointments) || appointments.length === 0) return null;
  return appointments.reduce((latest, appt) => {
    const apptDate = new Date(appt.date);
    return !latest || apptDate > new Date(latest) ? appt.date : latest;
  }, null);
};

const MedicalRecordList = () => {
  // RTK Query hook
  const {
    data: medicalRecordsResponse,
    isLoading,
    isError,
    error,
  } = useGetMedicalRecordsQuery();

  // Extract records from response
  const medicalRecords = useMemo(() => {
    return medicalRecordsResponse
      ? Array.isArray(medicalRecordsResponse)
        ? medicalRecordsResponse
        : medicalRecordsResponse.results || []
      : [];
  }, [medicalRecordsResponse]);

  // State
  const [selectedMedicalRecord, setSelectedMedicalRecord] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  // History modal state
  const [modalState, setModalState] = useState({
    type: null,
    data: null,
    patient: null,
    isOpen: false
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Filter and Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({});
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // Deletion hook
  const { 
    isOpen: isDeleteOpen, 
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete
  } = useDeleteConfirmation();

  // Search and filter logic
  const filteredRecords = useMemo(() => {
    if (!Array.isArray(medicalRecords)) return [];
    
    let filtered = [...medicalRecords];
    
    // Apply search term filtering
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(record =>
        SEARCH_FIELDS.some(field => {
          const value = record[field];
          if (typeof value === 'string') {
            return value.toLowerCase().includes(searchLower);
          }
          return false;
        })
      );
    }
    
    return filtered;
  }, [medicalRecords, searchTerm]);

  // Pagination
  const totalResults = filteredRecords.length;
  const totalPages = Math.ceil(totalResults / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalResults);
  const paginatedRecords = filteredRecords.slice(startIndex, endIndex);

  // Handlers
  const handleView = (medicalRecord) => {
    setSelectedMedicalRecord(medicalRecord);
    setDetailOpen(true);
  };

  const handleEdit = (medicalRecord) => {
    setSelectedMedicalRecord(medicalRecord);
    setUpdateOpen(true);
  };

  const handleDelete = (medicalRecord) => {
    openDeleteConfirmation({
      id: medicalRecord.id,
      title: "Delete Medical Record",
      message: `Are you sure you want to delete the medical record for ${formatName(
        medicalRecord.first_name,
        medicalRecord.last_name
      )}?`,
      type: "medical-record",
    });
  };

  // Sorting
  const updateSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Pagination handlers
  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(totalPages);
  const goToPrevPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  // Modal handlers
  const openModal = useCallback((type, data, patient) => {
    setModalState({ type, data, patient, isOpen: true });
  }, []);

  const closeModal = useCallback(() => {
    setModalState({ type: null, data: null, patient: null, isOpen: false });
  }, []);

  // Cell click handlers
  const handlePatientClick = useCallback((patient) => {
    openModal('patient', patient, patient);
  }, [openModal]);

  const handlePrescriptionClick = useCallback((prescriptions, patient) => {
    openModal('prescription', prescriptions, patient);
  }, [openModal]);

  const handleLabClick = useCallback((labResults, patient) => {
    openModal('lab', labResults, patient);
  }, [openModal]);

  const handleAppointmentClick = useCallback((appointments, patient) => {
    openModal('appointment', appointments, patient);
  }, [openModal]);

  const handleAllergyClick = useCallback((allergies, patient) => {
    openModal('allergy', allergies, patient);
  }, [openModal]);

  const handleFamilyHistoryClick = useCallback((familyHistory, patient) => {
    openModal('familyHistory', familyHistory, patient);
  }, [openModal]);

  const handleSurgicalHistoryClick = useCallback((surgicalHistory, patient) => {
    openModal('surgicalHistory', surgicalHistory, patient);
  }, [openModal]);

  const handleVitalSignsClick = useCallback((vitalSigns, patient) => {
    openModal('vitalSigns', vitalSigns, patient);
  }, [openModal]);

  const handleChronicConditionsClick = useCallback((chronicConditions, patient) => {
    openModal('chronicConditions', chronicConditions, patient);
  }, [openModal]);

  // Loading State
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  // Error State
  if (isError) {
    return (
      <div className="text-center p-4">
        <h3 className="text-lg font-semibold text-red-600">Error Loading Medical Records</h3>
        <p className="text-gray-600 mb-4">
          {error?.data?.message || "Please try again later."}
        </p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="space-y-2 mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center">
                <DocumentTextIcon className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Medical Records</h1>
                <p className="text-sm text-gray-600">
                  {totalResults} records found
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Search Box */}
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 border border-gray-200">
                <MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search medical records..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-0 focus:ring-0 focus:outline-none text-sm text-gray-700 placeholder-gray-400 w-64"
                />
              </div>
              
              <button
                onClick={() => setCreateOpen(true)}
                disabled
                aria-disabled="true"
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:pointer-events-none"
                title="Add disabled"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Add Medical Record</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search section moved to header */}

        {/* Modals */}
        {isCreateOpen && (
          <MedicalRecordCreate
            isOpen={isCreateOpen}
            closeModal={() => setCreateOpen(false)}
          />
        )}

        {isDetailOpen && selectedMedicalRecord && (
          <MedicalRecordDetail
            isOpen={isDetailOpen}
            medicalRecord={selectedMedicalRecord}
            onClose={() => setDetailOpen(false)}
          />
        )}

        {isUpdateOpen && selectedMedicalRecord && (
          <MedicalRecordUpdate
            isOpen={isUpdateOpen}
            medicalRecord={selectedMedicalRecord}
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

        {/* History Modals */}
        {modalState.isOpen && modalState.type === 'patient' && (
          <PatientModal patient={modalState.data} onClose={closeModal} />
        )}
        {modalState.isOpen && modalState.type === 'prescription' && (
          <PrescriptionHistoryModal
            prescriptions={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'lab' && (
          <LabResultsHistoryModal
            labResults={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'appointment' && (
          <AppointmentHistoryModal
            appointments={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'allergy' && (
          <AllergyHistoryModal
            allergies={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'familyHistory' && (
          <FamilyHistoryModal
            familyHistory={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'surgicalHistory' && (
          <SurgicalHistoryModal
            surgicalHistory={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'vitalSigns' && (
          <VitalSignsModal
            vitalSigns={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'chronicConditions' && (
          <ChronicConditionsModal
            chronicConditions={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}
        {modalState.isOpen && modalState.type === 'doctor' && (
          <DoctorModal
            doctors={modalState.data}
            patient={modalState.patient}
            onClose={closeModal}
          />
        )}

        {/* Table Section - Using dedicated table component */}
        <MedicalRecordTable
          records={paginatedRecords}
          sortConfig={sortConfig}
          searchTerm={searchTerm}
          currentPage={currentPage}
          itemsPerPage={itemsPerPage}
          totalItems={totalResults}
          totalPages={totalPages}
          onSort={updateSort}
          onPageChange={goToPage}
          onItemsPerPageChange={handleItemsPerPageChange}
          onCreateNew={() => setCreateOpen(true)}
          onPatientClick={handlePatientClick}
          onAppointmentClick={handleAppointmentClick}
          onPrescriptionClick={handlePrescriptionClick}
          onLabClick={handleLabClick}
          onAllergyClick={handleAllergyClick}
          onChronicConditionsClick={handleChronicConditionsClick}
          onSurgicalHistoryClick={handleSurgicalHistoryClick}
          onVitalSignsClick={handleVitalSignsClick}
          onFamilyHistoryClick={handleFamilyHistoryClick}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

      </div>
    </ErrorBoundary>
  );
};

export default MedicalRecordList;