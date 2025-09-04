import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  useGetMedicalRecordsQuery,
} from "../store/slices/medicalRecordApi";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/solid";
import MedicalRecordCreate from "./MedicalRecordCreate";
import MedicalRecordUpdate from "./MedicalRecordUpdate";
import MedicalRecordDetail from "./MedicalRecordDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

// Import the modal and table components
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

import { PatientHistoryTable } from "./PatientHistoryTable";

// Constants
const SEARCH_FIELDS = [
  "first_name",
  "last_name",
  "appointments",
  "prescriptions",
  "lab_results",
  "chronic_conditions",
  "allergies",
  "vital_signs",
  "doctors",
  "surgical_history",
];

const DEFAULT_ITEMS_PER_PAGE = 10;

// Error Boundary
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

// Utility Functions
const formatName = (firstName, lastName) => {
  const fullName = [firstName, lastName]
    .filter((name) => name && typeof name === "string")
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(" ");
  return fullName || "N/A";
};

const getLatestAppointmentDate = (appointments) => {
  if (!Array.isArray(appointments) || appointments.length === 0) return null;
  return appointments.reduce((latest, appt) => {
    const apptDate = new Date(appt.date);
    return !latest || apptDate > new Date(latest) ? appt.date : latest;
  }, null);
};

const getDoctorName = (doctors) => {
  if (!Array.isArray(doctors) || doctors.length === 0) return "N/A";
  const doctor = doctors[0];
  return formatName(doctor.first_name, doctor.last_name);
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

const formatVitalSignsCount = (vital_signs) => {
  if (!Array.isArray(vital_signs) || vital_signs.length === 0) return 0;
  return vital_signs.length;
};

const formatFamilyHistoryCount = (family_history) => {
  if (!Array.isArray(family_history) || family_history.length === 0) return 0;
  return family_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

// Sorting function
const sortData = (data, sortKey, sortDirection) => {
  if (!sortKey) return data;

  return [...data].sort((a, b) => {
    let valueA = null;
    let valueB = null;

    if (sortKey === "patient_name") {
      valueA = formatName(a.first_name, a.last_name).toLowerCase();
      valueB = formatName(b.first_name, b.last_name).toLowerCase();
    } else if (sortKey === "doctor_name") {
      valueA = getDoctorName(a.doctors).toLowerCase();
      valueB = getDoctorName(b.doctors).toLowerCase();
    } else if (sortKey === "latest_appointment_date") {
      valueA = getLatestAppointmentDate(a.appointments) ? new Date(getLatestAppointmentDate(a.appointments)).getTime() : 0;
      valueB = getLatestAppointmentDate(b.appointments) ? new Date(getLatestAppointmentDate(b.appointments)).getTime() : 0;
    } else if (sortKey === "prescriptions_count") {
      valueA = formatPrescriptionsCount(a.prescriptions);
      valueB = formatPrescriptionsCount(b.prescriptions);
    } else if (sortKey === "lab_results_count") {
      valueA = a.lab_results?.length || 0;
      valueB = b.lab_results?.length || 0;
    } else if (sortKey === "allergies_count") {
      valueA = formatAllergiesCount(a.allergies);
      valueB = formatAllergiesCount(b.allergies);
    } else if (sortKey === "chronic_conditions_count") {
      valueA = formatChronicConditionsCount(a.chronic_conditions);
      valueB = formatChronicConditionsCount(b.chronic_conditions);
    } else if (sortKey === "surgical_history_count") {
      valueA = formatSurgicalHistoryCount(a.surgical_history);
      valueB = formatSurgicalHistoryCount(b.surgical_history);
    } else if (sortKey === "vital_signs_count") {
      valueA = formatVitalSignsCount(a.vital_signs);
      valueB = formatVitalSignsCount(b.vital_signs);
    } else if (sortKey === "family_history_count") {
      valueA = formatFamilyHistoryCount(a.family_history);
      valueB = formatFamilyHistoryCount(b.family_history);
    }

    if (sortDirection === "asc") {
      return valueA > valueB ? 1 : -1;
    }
    return valueA < valueB ? 1 : -1;
  });
};

// Main Component
const PatientHistoryList = () => {
  // API Hooks
  const {
    data: medicalRecordsResponse,
    isLoading,
    error,
  } = useGetMedicalRecordsQuery();
  
  // Handle response - could be direct array or paginated with results
  const medicalRecords = Array.isArray(medicalRecordsResponse) 
    ? medicalRecordsResponse 
    : (medicalRecordsResponse?.results || []);

  // Modal states
  const [selectedMedicalRecord, setSelectedMedicalRecord] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // History modal state
  const [modalState, setModalState] = useState({
    type: null,
    data: null,
    patient: null,
    isOpen: false
  });

  // Table state
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Search and filter
  const { searchTerm, setSearchTerm, filteredData } = useSearchAndFilter(
    medicalRecords,
    SEARCH_FIELDS,
    (record, term) => {
      const termLower = term.toLowerCase();
      return SEARCH_FIELDS.some((field) => {
        if (field === "first_name" || field === "last_name") {
          const value = record[field];
          return value && typeof value === "string" && value.toLowerCase().includes(termLower);
        }
        if (field === "prescriptions") {
          return record[field]?.some((prescription) =>
            prescription.medications?.some(
              (med) =>
                med.medication?.toLowerCase().includes(termLower) ||
                med.instructions?.toLowerCase().includes(termLower)
            ) || prescription.instructions?.toLowerCase().includes(termLower)
          );
        }
        if (field === "appointments") {
          return record[field]?.some(
            (appt) =>
              appt.doctor_name?.toLowerCase().includes(termLower) ||
              appt.service_type_name?.toLowerCase().includes(termLower)
          );
        }
        if (field === "lab_results") {
          return record[field]?.some(
            (lab) =>
              lab.test_name?.toLowerCase().includes(termLower) ||
              lab.notes?.toLowerCase().includes(termLower)
          );
        }
        if (field === "chronic_conditions") {
          return record[field]?.some((group) =>
            group.items?.some(
              (condition) =>
                condition.condition_name?.toLowerCase().includes(termLower) ||
                condition.current_treatment?.toLowerCase().includes(termLower)
            )
          );
        }
        if (field === "allergies") {
          return record[field]?.some((group) =>
            group.allergy_items?.some(
              (allergy) =>
                allergy.allergy_name?.toLowerCase().includes(termLower) ||
                allergy.reaction_description?.toLowerCase().includes(termLower)
            )
          );
        }
        if (field === "vital_signs") {
          return record[field]?.some(
            (vital) => vital.notes?.toLowerCase().includes(termLower)
          );
        }
        if (field === "doctors") {
          return record[field]?.some(
            (doctor) =>
              formatName(doctor.first_name, doctor.last_name).toLowerCase().includes(termLower) ||
              doctor.specialization?.toLowerCase().includes(termLower)
          );
        }
        if (field === "surgical_history") {
          return record[field]?.some((group) =>
            group.items?.some(
              (surgery) =>
                surgery.procedure_name?.toLowerCase().includes(termLower) ||
                surgery.indication?.toLowerCase().includes(termLower)
            )
          );
        }
        return false;
      });
    }
  );

  // Delete confirmation
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  // Pagination calculations
  const filteredMedicalRecords = useMemo(() => {
    return sortData(filteredData || [], sortConfig.key, sortConfig.direction);
  }, [filteredData, sortConfig]);

  const totalItems = filteredMedicalRecords.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredMedicalRecords.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredMedicalRecords, currentPage, itemsPerPage]);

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

  const handleDoctorClick = useCallback((doctors, patient) => {
    openModal('doctor', doctors, patient);
  }, [openModal]);

  // Action handlers
  const handleDelete = useCallback(
    (medical) => {
      openDeleteConfirmation({
        title: "Delete Medical Record",
        message: "Deleting medical records is not supported at this time.",
        itemName: formatName(medical.first_name, medical.last_name),
        confirmText: "OK",
        cancelText: "Close",
        loadingMessage: "",
        successMessage: "",
        errorMessage: "",
        onDelete: () => Promise.reject(new Error('Delete not supported')),
      });
    },
    [openDeleteConfirmation]
  );

  const handleView = useCallback((medical) => {
    setSelectedMedicalRecord(medical);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((medical) => {
    setSelectedMedicalRecord(medical);
    setUpdateOpen(true);
  }, []);

  const handleSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // Loading and error states
  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading medical records...</p>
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
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load medical records</h3>
          <p className="text-gray-600">Please try again later.</p>
        </div>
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
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
                <DocumentTextIcon className="h-4 w-4 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-normal text-gray-600">Patient History Records</h1>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <div className="relative min-w-0 flex-1">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search records by patient, doctor, medication, etc."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
                />
              </div>
              <button
                onClick={() => setCreateOpen(true)}
                disabled
                aria-disabled="true"
                className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:pointer-events-none"
                aria-label="Add Medical Record"
                title="Add disabled"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Medical Record</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Table */}
        <PatientHistoryTable
          records={paginatedRecords}
          sortConfig={sortConfig}
          searchTerm={searchTerm}
          currentPage={currentPage}
          itemsPerPage={itemsPerPage}
          totalItems={totalItems}
          totalPages={totalPages}
          onSort={handleSort}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
          onCreateNew={() => setCreateOpen(true)}
          onPatientClick={handlePatientClick}
          onDoctorClick={handleDoctorClick}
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

        {/* Existing Modals */}
        {isCreateOpen && (
          <MedicalRecordCreate closeModal={() => setCreateOpen(false)} />
        )}
        {isDetailOpen && (
          <MedicalRecordDetail
            medicalRecord={selectedMedicalRecord}
            onClose={() => setDetailOpen(false)}
          />
        )}
        {isUpdateOpen && (
          <MedicalRecordUpdate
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
        {modalState.isOpen && modalState.type === 'insurance' && (
          <InsuranceModal insurance={modalState.data} onClose={closeModal} />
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
      </div>
    </ErrorBoundary>
  );
};

export default PatientHistoryList;