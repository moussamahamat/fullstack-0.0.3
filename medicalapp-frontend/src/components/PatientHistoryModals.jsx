import React, { useRef, useEffect, useState } from "react";
import {
  XMarkIcon,
  UserIcon,
  CpuChipIcon,
  BeakerIcon,
  CalendarDaysIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  ScissorsIcon,
  HeartIcon,
  ShieldExclamationIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  UserCircleIcon,
  DocumentArrowDownIcon,
} from "@heroicons/react/24/solid";
import { exportPatientHistoryToPDF } from '../utils/pdfExport';

// Shared modal hook
const useModalHandlers = (onClose) => {
  const modalRef = useRef();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onClose();
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return modalRef;
};

// Utility functions
const formatDate = (dateString) =>
  dateString
    ? new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

const formatTime = (timeString) => {
  if (!timeString) return "—";
  return new Date(`2000-01-01T${timeString}`).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const calculateAge = (dob) => {
  if (!dob) return "—";
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const calculateBMI = (weight, height) => {
  if (!weight || !height) return "—";
  const weightNum = parseFloat(weight);
  const heightNum = parseFloat(height);
  if (weightNum && heightNum) {
    const bmi = weightNum / Math.pow(heightNum / 100, 2);
    return bmi.toFixed(1);
  }
  return "—";
};

// Patient Modal
export const PatientModal = ({ patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  
  if (!patient) return null;

  // PDF Export handler
  const handleExportPDF = async () => {
    try {
      setIsExportingPDF(true);
      const success = await exportPatientHistoryToPDF(patient);
      if (!success) {
        console.error('Failed to generate PDF');
        alert('Error generating PDF. Please try again.');
      }
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <UserIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">PATIENT INFORMATION REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: PI-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString())}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportPDF}
                disabled={isExportingPDF}
                className="p-2 hover:bg-blue-100 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Export patient history to PDF"
              >
                {isExportingPDF ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                ) : (
                  <DocumentArrowDownIcon className="w-5 h-5 text-blue-600" />
                )}
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                aria-label="Close modal"
              >
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* <div className="bg-white p-6 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div className="text-center flex-1">
                <h1 className="text-2xl font-bold text-green-700 mb-1">CARE HOSPITAL</h1>
                <p className="text-sm font-semibold text-gray-700 mb-2">PATIENT SERVICES DEPARTMENT</p>
                <p className="text-sm text-gray-600 mb-2">101 Rue Auguste Lepere</p>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Tel: 0753435835</span>
                  <span>Email: carehospital@gmail.com</span>
                </div>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600">
                  <span className="font-medium">JCAHO Accredited</span>
                  <span className="font-medium">AMA Certified</span>
                </div>
              </div>
            </div>
          </div> */}

          {/* Patient Details */}
          <div className="p-6 space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-20 px-6 py-2 border-b border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <div className="h-8 w-8 rounded-full bg-green-200 flex items-center justify-center">
                      <UserIcon className="h-4 w-4 text-green-600" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 capitalize">
                      {patient.first_name} {patient.last_name}
                    </h3>
                    <p className="text-xs text-gray-600 capitalize">
                      Patient
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-5">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Personal Information */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Personal Information</h4>
                    <div className="space-y-3">
                      <div>
                        <dt className="text-sm text-gray-500">Full Name</dt>
                        <dd className="text-sm text-gray-900 mt-1 capitalize">
                          {patient.first_name} {patient.last_name}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">Age</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {calculateAge(patient.date_of_birth)} years
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">Date of Birth</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {formatDate(patient.date_of_birth)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">Gender</dt>
                        <dd className="text-sm text-gray-900 mt-1 capitalize">
                          {patient.gender || '—'}
                        </dd>
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Contact Information</h4>
                    <div className="space-y-3">
                      <div>
                        <dt className="text-sm text-gray-500">Phone Number</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {patient.phone_number || '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">Address</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {patient.address || '—'}
                        </dd>
                      </div>
                    </div>
                  </div>

                  {/* Health Information */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Health Information</h4>
                    <div className="space-y-3">
                      <div>
                        <dt className="text-sm text-gray-500">Blood Type</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {patient.blood_type || 'Not specified'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">Weight</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {patient.weight ? `${patient.weight} kg` : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">Height</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {patient.height ? `${patient.height} cm` : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-gray-500">BMI</dt>
                        <dd className="text-sm text-gray-900 mt-1">
                          {calculateBMI(patient.weight, patient.height)}
                        </dd>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Prescription History Modal
export const PrescriptionHistoryModal = ({ prescriptions, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!prescriptions) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <CpuChipIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">PRESCRIPTION REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: PR-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString())}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Hospital Header */}
          {/* <div className="bg-white p-6 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div className="text-center flex-1">
                <h1 className="text-2xl font-bold text-green-700 mb-1">
                  {prescriptions?.[0]?.hospital_name || 'CARE HOSPITAL'}
                </h1>
                <p className="text-sm font-semibold text-gray-700 mb-2">PHARMACY DEPARTMENT</p>
                <p className="text-sm text-gray-600 mb-2">
                  {prescriptions?.[0]?.hospital_address || '101 Rue Auguste Lepere'}
                </p>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Tel: {prescriptions?.[0]?.hospital_phone || '0753435835'}</span>
                  <span>Email: {prescriptions?.[0]?.hospital_email || 'carehospital@gmail.com'}</span>
                </div>
              </div>
            </div>
          </div> */}

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {prescriptions?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {prescriptions[0].hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Department</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">Pharmacy</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {prescriptions[0].hospital_address || '101 Rue Auguste Lepere'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {prescriptions[0].hospital_phone ? `Tel: ${prescriptions[0].hospital_phone}` : 'Tel: 0753435835'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {prescriptions[0].hospital_email || 'carehospital@gmail.com'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Prescription Records */}
          <div className="p-6 space-y-6">
            {prescriptions.length === 0 ? (
              <div className="text-center py-8">
                <CpuChipIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">
                  No prescriptions found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  This patient has no prescription history.
                </p>
              </div>
            ) : (
              prescriptions.map((prescription, index) => (
                <div key={prescription.id || index} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          PRESCRIPTION RECORD: <span className="font-normal">#{index + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Prescribed: {formatDate(prescription.prescription_date)}</p>
                          <p className="text-sm">Prescribed by: {prescription.doctor_name || 'Unknown'}</p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-medium ${
                          prescription.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {prescription.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <div className="p-4">
                    {prescription.medications?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Medication</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Dosage</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Frequency</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Days Remaining</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Type</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {prescription.medications.map((medication, medIndex) => (
                              <tr key={medication.id || medIndex}>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className="font-medium">{medication.medication}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {medication.dosage || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {medication.frequency || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {medication.duration_days ? `${medication.duration_days} days` : '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {medication.days_remaining || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                      medication.is_chronic
                                        ? "bg-orange-100 text-orange-800"
                                        : "bg-blue-100 text-blue-800"
                                    }`}
                                  >
                                    {medication.is_chronic ? "Chronic" : "Acute"}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                      medication.is_expired
                                        ? "bg-red-100 text-red-800"
                                        : "bg-green-100 text-green-800"
                                    }`}
                                  >
                                    {medication.is_expired ? "Expired" : "Active"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {prescription.instructions && (
                          <div className="mt-6 p-3 bg-green-50 rounded-lg">
                            <h4 className="text-sm font-semibold text-green-700 uppercase mb-2">Prescription Instructions</h4>
                            <p className="text-sm text-green-600">{prescription.instructions}</p>
                          </div>
                        )}

                        {prescription.medications.some(med => med.instructions) && (
                          <div className="mt-6 p-3 bg-blue-50 rounded-lg">
                            <h4 className="text-sm font-semibold text-blue-700 uppercase mb-2">Medication Instructions</h4>
                            {prescription.medications
                              .filter(med => med.instructions)
                              .map((med, idx) => (
                                <div key={idx} className="mb-2 last:mb-0">
                                  <p className="text-sm font-medium text-blue-700">{med.medication}:</p>
                                  <p className="text-sm text-blue-600 mt-1">{med.instructions}</p>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">No medications in this prescription.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Lab Results History Modal
export const LabResultsHistoryModal = ({ labResults, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!labResults) return null;

  const primaryDoctor = patient?.doctors?.[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <BeakerIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">LABORATORY REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: LR-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString(), 'MMM dd, yyyy hh:mm a')}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>


        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
        {/* <div className="bg-white p-6 border-b border-gray-100">
          <div className="flex items-start justify-between">
            <div className="text-center flex-1">
              <h1 className="text-2xl font-bold text-green-700 mb-1">
                {labResults?.[0]?.hospital_name || 'CARE HOSPITAL'}
              </h1>
              <p className="text-sm font-semibold text-gray-700 mb-2">CLINICAL PATHOLOGY DEPARTMENT</p>
              <p className="text-sm text-gray-600 mb-2">
                {labResults?.[0]?.hospital_address || '101 Rue Auguste Lepere'}
              </p>
              <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                <span>Tel: {labResults?.[0]?.hospital_phone || '0753435835'}</span>
                <span>Email: {labResults?.[0]?.hospital_email || 'carehospital@gmail.com'}</span>
              </div>
              <div className="flex justify-center items-center gap-6 text-sm text-gray-600">
                <span className="font-medium">ISO 15189:2012 Certified</span>
                <span className="font-medium">CAP Accredited</span>
              </div>
            </div>
          </div>
        </div> */}
          {/* Patient & Laboratory Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Laboratory Card */}
              {labResults?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Laboratory Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {labResults?.[0]?.hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">{labResults?.[0]?.hospital_address || '101 Rue Auguste Lepere'}</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {labResults?.[0]?.hospital_phone ? (
                          <a href={`tel:${labResults[0].hospital_phone}`} className="text-green-700 hover:text-green-800 underline">
                            Tel: {labResults[0].hospital_phone}
                          </a>
                        ) : (
                          <a href={`tel:0753435835`} className="text-green-700 hover:text-green-800 underline">
                            Tel: 0753435835
                          </a>
                        )}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {labResults?.[0]?.hospital_email ? (
                          <a href={`mailto:${labResults[0].hospital_email}`} className="text-green-700 hover:text-green-800 underline">
                            {labResults[0].hospital_email}
                          </a>
                        ) : (
                          <a href={`mailto:carehospital@gmail.com`} className="text-green-700 hover:text-green-800 underline">
                            carehospital@gmail.com
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Lab Results */}
          <div className="p-6 space-y-6">
            {labResults.length === 0 ? (
              <div className="text-center py-8">
                <BeakerIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No lab results found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no laboratory results.</p>
              </div>
            ) : (
              labResults.map((labResult, index) => (
                <div key={labResult.id || index} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          TEST CODE: <span className="font-normal">{labResult.test_code || `Test #${index + 1}`}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Collected: {formatDate(labResult.created_at, 'MMM dd, yyyy hh:mm a')}</p>
                          <p className="text-sm">Ordered by: {labResult.doctor_name || 'Unknown'}</p>
                          <p className="text-sm"> License: {labResult.doctor_license_number || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    {labResult.lab_result_items?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Lab Number</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Test Name</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Result</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Reference Range</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Units</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {labResult.lab_result_items.map((item, itemIndex) => (
                              <tr key={item.id || itemIndex}>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {item.lab_number || 'N/A'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {item.test_name}
                                  <div className="text-sm text-gray-500 capitalize">{item.test_category}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className={item.is_abnormal ? 'text-red-600 font-semibold' : ''}>
                                    {item.result}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {item.reference_range}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {item.unit}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                    item.status === 'completed' ? 'bg-green-100 text-green-800' :
                                    item.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                    item.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {item.status?.charAt(0).toUpperCase() + item.status?.slice(1) || 'Unknown'}
                                  </span>
                                  {item.is_abnormal && (
                                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-sm font-medium bg-red-100 text-red-800">
                                      <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                                      Abnormal
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                                  <span className={item.priority ? 'text-red-600 font-semibold' : ''}>
                                    {item.priority || 'Routine'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        <div className="mt-6 space-y-4">
                          {labResult.lab_result_items.some(item => item.notes) && (
                            <div className="p-3 rounded-lg">
                              <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Test Notes</h4>
                              {labResult.lab_result_items
                                .filter(item => item.notes)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm text-gray-700">{item.test_name}:</p>
                                    <p className="text-sm text-gray-600 mt-1">{item.notes}</p>
                                  </div>
                                ))}
                            </div>
                          )}

                          {labResult.lab_result_items.some(item => item.technician_notes) && (
                            <div className="p-3 rounded-lg">
                              <h4 className="text-sm font-semibold text-blue-700 uppercase mb-2">Technician Remarks</h4>
                              {labResult.lab_result_items
                                .filter(item => item.technician_notes)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm font-medium text-blue-700">{item.test_name}:</p>
                                    <p className="text-sm text-blue-600 mt-1">{item.technician_notes}</p>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">No test results available for this lab request.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Appointment History Modal
export const AppointmentHistoryModal = ({ appointments, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!appointments) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <CalendarDaysIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">APPOINTMENT HISTORY REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: AH-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString())}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Hospital Header */}
          {/* <div className="bg-white p-6 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div className="text-center flex-1">
                <h1 className="text-2xl font-bold text-green-700 mb-1">
                  {appointments?.[0]?.hospital_name || 'CARE HOSPITAL'}
                </h1>
                <p className="text-sm font-semibold text-gray-700 mb-2">SERVICES DEPARTMENT</p>
                <p className="text-sm text-gray-600 mb-2">
                  {appointments?.[0]?.hospital_address || '101 Rue Auguste Lepere'}
                </p>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Tel: {appointments?.[0]?.hospital_phone || '0753435835'}</span>
                  <span>Email: {appointments?.[0]?.hospital_email || 'carehospital@gmail.com'}</span>
                </div>
              </div>
            </div>
          </div> */}

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {appointments?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {appointments[0].hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {appointments[0].hospital_address || '101 Rue Auguste Lepere'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {appointments[0].hospital_phone ? `Tel: ${appointments[0].hospital_phone}` : 'Tel: 0753435835'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {appointments[0].hospital_email || 'carehospital@gmail.com'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Appointment Records */}
          <div className="p-6 space-y-6">
            {appointments.length === 0 ? (
              <div className="text-center py-8">
                <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No appointments found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no appointment history.</p>
              </div>
            ) : (
              appointments.map((appointment, index) => (
                <div key={appointment.id || index} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          APPOINTMENT RECORD: <span className="font-normal">#{index + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Scheduled: {formatDate(appointment.date)}</p>
                          <p className="text-sm">Doctor: {appointment.doctor_name || 'Unknown'}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-medium ${
                            appointment.status_display === 'Confirmed' ? 'bg-green-100 text-green-800' :
                            appointment.status_display === 'Rescheduled' ? 'bg-yellow-100 text-yellow-800' :
                            appointment.status_display === 'Cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {appointment.status_display}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-medium ${
                            appointment.paid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {appointment.paid ? 'Paid' : 'Unpaid'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Service Type</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Time</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Payment Type</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          <tr>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {appointment.service_type_name || 'Medical Appointment'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {formatDate(appointment.date)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {formatTime(appointment.start_time)} - {formatTime(appointment.end_time)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {appointment.duration_minutes} minutes
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                              {appointment.priority || 'Routine'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                              {appointment.payment_type || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              ${appointment.amount_to_pay || '—'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      {appointment.additional_info && (
                        <div className="mt-6 p-3 bg-blue-50 rounded-lg">
                          <h4 className="text-sm font-semibold text-blue-700 uppercase mb-2">Additional Information</h4>
                          <p className="text-sm text-blue-600">{appointment.additional_info}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Allergy History Modal - Updated with Lab Result Modal Design
export const AllergyHistoryModal = ({ allergies, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!allergies) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <ShieldExclamationIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">ALLERGY & IMMUNOLOGY REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: AR-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString(), 'MMM dd, yyyy hh:mm a')}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* <div className="bg-white p-6 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div className="text-center flex-1">
                <h1 className="text-2xl font-bold text-green-700 mb-1">
                  {allergies?.[0]?.hospital_name || 'CARE HOSPITAL'}
                </h1>
                <p className="text-sm font-semibold text-gray-700 mb-2">ALLERGY & IMMUNOLOGY DEPARTMENT</p>
                <p className="text-sm text-gray-600 mb-2">
                  {allergies?.[0]?.hospital_address || '101 Rue Auguste Lepere'}
                </p>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Tel: {allergies?.[0]?.hospital_phone || '0753435835'}</span>
                  <span>Email: {allergies?.[0]?.hospital_email || 'carehospital@gmail.com'}</span>
                </div>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600">
                  <span className="font-medium">AAAAI Certified</span>
                  <span className="font-medium">CAP Accredited</span>
                </div>
              </div>
            </div>
          </div> */}

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {allergies?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {allergies[0].hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Department</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">Allergy & Immunology</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">{allergies[0].hospital_address || '101 Rue Auguste Lepere'}</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {allergies[0].hospital_phone ? `Tel: ${allergies[0].hospital_phone}` : 'Tel: 0753435835'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {allergies[0].hospital_email || 'carehospital@gmail.com'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Allergy Records */}
          <div className="p-6 space-y-6">
            {allergies.length === 0 ? (
              <div className="text-center py-8">
                <ShieldExclamationIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No allergies found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no recorded allergies.</p>
              </div>
            ) : (
              allergies.map((allergyGroup, groupIndex) => (
                <div key={allergyGroup.id || groupIndex} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          ALLERGY RECORD: <span className="font-normal">#{groupIndex + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Recorded: {formatDate(allergyGroup.created_at, 'MMM dd, yyyy hh:mm a')}</p>
                          <p className="text-sm">Documented by: {allergyGroup.doctor_name || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    {allergyGroup.allergy_items?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Allergy Name</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Type</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Date Discovered</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Reaction</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {allergyGroup.allergy_items.map((allergy, itemIndex) => (
                              <tr key={allergy.id || itemIndex}>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className="font-medium">{allergy.allergy_name}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                                  {allergy.allergy_type || 'Unknown'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                    allergy.severity === 'severe' ? 'bg-red-100 text-red-800' :
                                    allergy.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                                    allergy.severity === 'mild' ? 'bg-green-100 text-green-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {allergy.severity?.charAt(0).toUpperCase() + allergy.severity?.slice(1) || 'Unknown'}
                                  </span>
                                  {allergy.severity === 'severe' && (
                                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-sm font-medium bg-red-100 text-red-800">
                                      <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                                      Critical
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {formatDate(allergy.date_discovered)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                    allergy.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                  }`}>
                                    {allergy.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-900">
                                  <div className="max-w-xs">
                                    <p className="truncate" title={allergy.reaction_description}>
                                      {allergy.reaction_description || '—'}
                                    </p>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        <div className="mt-6 space-y-4">
                          {allergyGroup.allergy_items.some(item => item.notes) && (
                            <div className="p-3 rounded-lg">
                              <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Clinical Notes</h4>
                              {allergyGroup.allergy_items
                                .filter(item => item.notes)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm text-gray-700 font-medium">{item.allergy_name}:</p>
                                    <p className="text-sm text-gray-600 mt-1">{item.notes}</p>
                                  </div>
                                ))}
                            </div>
                          )}

                          {allergyGroup.allergy_items.some(item => item.reaction_description) && (
                            <div className="p-3 rounded-lg">
                              <h4 className="text-sm font-semibold text-orange-700 uppercase mb-2">Detailed Reactions</h4>
                              {allergyGroup.allergy_items
                                .filter(item => item.reaction_description)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm font-medium text-orange-700">{item.allergy_name}:</p>
                                    <p className="text-sm text-orange-600 mt-1">{item.reaction_description}</p>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">No allergy items available for this record.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Insurance Modal
export const InsuranceModal = ({ insurance, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!insurance) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-2xl rounded-xl shadow-2xl">
        <div className="bg-gradient-to-r from-blue-50 to-white rounded-t-xl p-6 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheckIcon className="w-6 h-6 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Insurance Information</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <XMarkIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Insurance Company</label>
              <p className="text-sm text-gray-900 mt-1">{insurance.insurance_company}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Policy Number</label>
              <p className="text-sm text-gray-900 mt-1 font-mono">{insurance.policy_number}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Valid From</label>
              <p className="text-sm text-gray-900 mt-1">{formatDate(insurance.valid_from)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Valid Until</label>
              <p className="text-sm text-gray-900 mt-1">{formatDate(insurance.valid_until)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Coverage Percentage</label>
              <p className="text-sm text-gray-900 mt-1">{insurance.coverage_percentage}%</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Status</label>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-medium mt-1 ${
                insurance.is_valid_now ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {insurance.is_valid_now ? 'Active' : 'Expired'}
              </span>
            </div>
            <div className="col-span-2">
              <label className="text-sm font-medium text-gray-500 uppercase tracking-wider">Max Coverage Amount</label>
              <p className="text-sm text-gray-900 mt-1">{insurance.max_coverage_amount || "Unlimited"}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Family History Modal
export const FamilyHistoryModal = ({ familyHistory, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!familyHistory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <UserGroupIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">FAMILY MEDICAL HISTORY REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: FH-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString(), 'MMM dd, yyyy hh:mm a')}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* <div className="bg-white p-6 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div className="text-center flex-1">
                <h1 className="text-2xl font-bold text-green-700 mb-1">
                  {familyHistory?.[0]?.hospital_name || 'CARE HOSPITAL'}
                </h1>
                <p className="text-sm font-semibold text-gray-700 mb-2">GENETICS & FAMILY MEDICINE DEPARTMENT</p>
                <p className="text-sm text-gray-600 mb-2">
                  {familyHistory?.[0]?.hospital_address || '101 Rue Auguste Lepere'}
                </p>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Tel: {familyHistory?.[0]?.hospital_phone || '0753435835'}</span>
                  <span>Email: {familyHistory?.[0]?.hospital_email || 'carehospital@gmail.com'}</span>
                </div>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600">
                  <span className="font-medium">AMA Certified</span>
                  <span className="font-medium">JCAHO Accredited</span>
                </div>
              </div>
            </div>
          </div> */}

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {familyHistory?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {familyHistory[0].hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Department</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">Genetics & Family Medicine</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">{familyHistory[0].hospital_address || '101 Rue Auguste Lepere'}</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {familyHistory[0].hospital_phone ? `Tel: ${familyHistory[0].hospital_phone}` : 'Tel: 0753435835'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {familyHistory[0].hospital_email || 'carehospital@gmail.com'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Family History Records */}
          <div className="p-6 space-y-6">
            {familyHistory.length === 0 ? (
              <div className="text-center py-8">
                <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No family history found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no recorded family medical history.</p>
              </div>
            ) : (
              familyHistory.map((historyGroup, groupIndex) => (
                <div key={historyGroup.id || groupIndex} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          FAMILY HISTORY RECORD: <span className="font-normal">#{groupIndex + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Recorded: {formatDate(historyGroup.created_at, 'MMM dd, yyyy hh:mm a')}</p>
                          <p className="text-sm">Documented by: {historyGroup.doctor_name || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    {historyGroup.items?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Relationship</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Condition</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Age of Onset</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Cause of Death</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {historyGroup.items.map((member, itemIndex) => (
                              <tr key={member.id || itemIndex}>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                                  {member.relationship?.replace("_", " ") || 'Unknown'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {member.condition || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {member.age_of_onset ? `${member.age_of_onset} years` : '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                    member.is_deceased ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                                  }`}>
                                    {member.is_deceased ? 'Deceased' : 'Living'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-900">
                                  <div className="max-w-xs">
                                    <p className="truncate" title={member.cause_of_death}>
                                      {member.cause_of_death || '—'}
                                    </p>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {historyGroup.items.some(item => item.notes) && (
                          <div className="mt-6 p-3 rounded-lg">
                            <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Clinical Notes</h4>
                            {historyGroup.items
                              .filter(item => item.notes)
                              .map((item, idx) => (
                                <div key={idx} className="mb-2 last:mb-0">
                                  <p className="text-sm text-gray-700 font-medium">{item.relationship?.replace("_", " ") || 'Unknown'} - {item.condition}:</p>
                                  <p className="text-sm text-gray-600 mt-1">{item.notes}</p>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">No family members in this record.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Surgical History Modal - Updated with Lab Result Modal Design
export const SurgicalHistoryModal = ({ surgicalHistory, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!surgicalHistory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-red-100 p-2 rounded-lg">
                <ScissorsIcon className="w-6 h-6 text-red-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">SURGICAL HISTORY REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: SH-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString(), 'MMM dd, yyyy hh:mm a')}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* <div className="bg-white p-6 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div className="text-center flex-1">
                <h1 className="text-2xl font-bold text-green-700 mb-1">
                  {surgicalHistory?.[0]?.hospital_name || 'CARE HOSPITAL'}
                </h1>
                <p className="text-sm font-semibold text-gray-700 mb-2">SURGICAL DEPARTMENT</p>
                <p className="text-sm text-gray-600 mb-2">
                  {surgicalHistory?.[0]?.hospital_address || '101 Rue Auguste Lepere'}
                </p>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Tel: {surgicalHistory?.[0]?.hospital_phone || '0753435835'}</span>
                  <span>Email: {surgicalHistory?.[0]?.hospital_email || 'carehospital@gmail.com'}</span>
                </div>
                <div className="flex justify-center items-center gap-6 text-sm text-gray-600">
                  <span className="font-medium">ACS Certified</span>
                  <span className="font-medium">JCAHO Accredited</span>
                </div>
              </div>
            </div>
          </div> */}

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {surgicalHistory?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {surgicalHistory[0].hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Department</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">Surgical</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">{surgicalHistory[0].hospital_address || '101 Rue Auguste Lepere'}</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {surgicalHistory[0].hospital_phone ? `Tel: ${surgicalHistory[0].hospital_phone}` : 'Tel: 0753435835'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {surgicalHistory[0].hospital_email || 'carehospital@gmail.com'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Surgical Records */}
          <div className="p-6 space-y-6">
            {surgicalHistory.length === 0 ? (
              <div className="text-center py-8">
                <ScissorsIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No surgical history found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no recorded surgical procedures.</p>
              </div>
            ) : (
              surgicalHistory.map((surgeryGroup, groupIndex) => (
                <div key={surgeryGroup.id || groupIndex} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          SURGICAL RECORD: <span className="font-normal">#{groupIndex + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Recorded: {formatDate(surgeryGroup.created_at, 'MMM dd, yyyy hh:mm a')}</p>
                          <p className="text-sm">Documented by: {surgeryGroup.doctor_name || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    {surgeryGroup.items?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Date</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Hospital</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Surgeon</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Complications</th>

                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {surgeryGroup.items.map((surgery, itemIndex) => (
                              <tr key={surgery.id || itemIndex}>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {formatDate(surgery.procedure_date)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {surgery.hospital || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {surgery.surgeon || '—'}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-900">
                                  <div className="max-w-xs">
                                    <p className="truncate" title={surgery.complications}>
                                      {surgery.complications || '—'}
                                    </p>
                                  </div>
                                </td>

                              </tr>
                            ))}
                          </tbody>
                        </table>

                        <div className="mt-6 space-y-4">
                          {/* Indication Section */}
                          {surgeryGroup.items.some(item => item.indication) && (
                            <div className="p-3 bg-blue-50 rounded-lg">
                              <h4 className="text-sm font-semibold text-blue-700 uppercase mb-2">Surgical Indications</h4>
                              {surgeryGroup.items
                                .filter(item => item.indication)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm font-medium text-blue-700">{item.procedure_name}</p>
                                    <p className="text-sm text-blue-600 mt-1">{item.indication}</p>
                                  </div>
                                ))}
                            </div>
                          )}

                          {/* Outcome Section */}
                          {surgeryGroup.items.some(item => item.outcome) && (
                            <div className="p-3 bg-green-50 rounded-lg">
                              <h4 className="text-sm font-semibold text-green-700 uppercase mb-2">Surgical Outcomes</h4>
                              {surgeryGroup.items
                                .filter(item => item.outcome)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm font-medium text-green-700">{item.procedure_name}</p>
                                    <p className="text-sm text-green-600 mt-1">{item.outcome}</p>
                                  </div>
                                ))}
                            </div>
                          )}

                          {/* Notes Section */}
                          {surgeryGroup.items.some(item => item.notes) && (
                            <div className="p-3 bg-gray-50 rounded-lg">
                              <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Clinical Notes</h4>
                              {surgeryGroup.items
                                .filter(item => item.notes)
                                .map((item, idx) => (
                                  <div key={idx} className="mb-2 last:mb-0">
                                    <p className="text-sm font-medium text-gray-700">{item.procedure_name}</p>
                                    <p className="text-sm text-gray-600 mt-1">{item.notes}</p>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">No surgical procedures in this record.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
// Vital Signs Modal - Updated with Lab Result Modal Design
export const VitalSignsModal = ({ vitalSigns, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!vitalSigns) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <HeartIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">VITAL SIGNS REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: VS-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString(), 'MMM dd, yyyy hh:mm a')}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {vitalSigns?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {vitalSigns?.[0]?.hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">{vitalSigns?.[0]?.hospital_address || '101 Rue Auguste Lepere'}</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {vitalSigns?.[0]?.hospital_phone ? (
                          <a href={`tel:${vitalSigns[0].hospital_phone}`} className="text-green-700 hover:text-green-800 underline">
                            Tel: {vitalSigns[0].hospital_phone}
                          </a>
                        ) : (
                          <a href={`tel:0753435835`} className="text-green-700 hover:text-green-800 underline">
                            Tel: 0753435835
                          </a>
                        )}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {vitalSigns?.[0]?.hospital_email ? (
                          <a href={`mailto:${vitalSigns[0].hospital_email}`} className="text-green-700 hover:text-green-800 underline">
                            {vitalSigns[0].hospital_email}
                          </a>
                        ) : (
                          <a href={`mailto:carehospital@gmail.com`} className="text-green-700 hover:text-green-800 underline">
                            carehospital@gmail.com
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Vital Signs Records */}
          <div className="p-6 space-y-6">
            {vitalSigns.length === 0 ? (
              <div className="text-center py-8">
                <HeartIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No vital signs found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no recorded vital signs.</p>
              </div>
            ) : (
              vitalSigns.map((vital, index) => (
                <div key={vital.id || index} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          VITAL SIGNS RECORD: <span className="font-normal">#{index + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Measured: {formatDate(vital.measurement_date, 'MMM dd, yyyy hh:mm a')}</p>
                          <p className="text-sm">Recorded by: {vital.recorded_by_name || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Temperature (°C)</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Blood Pressure</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Heart Rate (bpm)</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Respiratory Rate (/min)</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">O2 Saturation (%)</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Weight (kg)</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Height (cm)</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">BMI</th>
                            <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          <tr>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.temperature || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.blood_pressure_systolic && vital.blood_pressure_diastolic ? `${vital.blood_pressure_systolic}/${vital.blood_pressure_diastolic}` : '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.heart_rate || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.respiratory_rate || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.oxygen_saturation || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.weight || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.height || '—'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {calculateBMI(vital.weight, vital.height)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                vital.is_abnormal ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                              }`}>
                                {vital.is_abnormal ? 'Abnormal' : 'Normal'}
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      {vital.notes && (
                        <div className="mt-6 p-3 rounded-lg">
                          <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Clinical Notes</h4>
                          <p className="text-sm text-gray-600">{vital.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Chronic Conditions Modal - Updated with Lab Result Modal Design
export const ChronicConditionsModal = ({ chronicConditions, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!chronicConditions) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <ShieldExclamationIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">CHRONIC CONDITIONS REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: CC-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString(), 'MMM dd, yyyy hh:mm a')}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          

          {/* Hospital & Patient Information */}
          <div className="p-6 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Medical Center Card */}
              {chronicConditions?.[0] && (
                <div className="bg-white rounded-lg border border-gray-100 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className="w-5 h-5 text-gray-600" />
                    <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Medical Center Information</h2>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Name</p>
                      </div>
                      <p className="text-sm text-gray-900 flex-1">
                        {chronicConditions?.[0]?.hospital_name || 'Care Hospital'}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Address</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">{chronicConditions?.[0]?.hospital_address || '101 Rue Auguste Lepere'}</p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Contact</p>
                      </div>
                      <p className="text-sm text-gray-800 flex-1">
                        {chronicConditions?.[0]?.hospital_phone ? (
                          <a href={`tel:${chronicConditions[0].hospital_phone}`} className="text-green-700 hover:text-green-800 underline">
                            Tel: {chronicConditions[0].hospital_phone}
                          </a>
                        ) : (
                          <a href={`tel:0753435835`} className="text-green-700 hover:text-green-800 underline">
                            Tel: 0753435835
                          </a>
                        )}
                      </p>
                    </div>
                    <div className="flex items-start">
                      <div className="w-32 shrink-0">
                        <p className="text-sm text-gray-600 uppercase">Email</p>
                      </div>
                      <div className="flex-1 text-sm text-gray-800">
                        {chronicConditions?.[0]?.hospital_email ? (
                          <a href={`mailto:${chronicConditions[0].hospital_email}`} className="text-green-700 hover:text-green-800 underline">
                            {chronicConditions[0].hospital_email}
                          </a>
                        ) : (
                          <a href={`mailto:carehospital@gmail.com`} className="text-green-700 hover:text-green-800 underline">
                            carehospital@gmail.com
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Patient Card */}
              <div className="bg-white rounded-lg border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-2">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                  <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">Patient Information</h2>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Name</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.first_name || 'N/A'} {patient?.last_name || ''}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Address</p>
                    </div>
                    <p className="text-sm text-gray-900 flex-1 capitalize">
                      {patient?.address || 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Demographics</p>
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {patient?.date_of_birth && (
                          <p className="text-sm text-gray-800">({calculateAge(patient.date_of_birth)} yrs)</p>
                        )}
                        <p className="text-sm text-gray-800 capitalize">{patient?.gender || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <div className="w-32 shrink-0">
                      <p className="text-sm text-gray-600 uppercase">Contact</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{patient?.phone_number || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Chronic Conditions Records */}
          <div className="p-6 space-y-6">
            {chronicConditions.length === 0 ? (
              <div className="text-center py-8">
                <ShieldExclamationIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No chronic conditions found</h3>
                <p className="mt-1 text-sm text-gray-500">This patient has no recorded chronic conditions.</p>
              </div>
            ) : (
              chronicConditions.map((conditionGroup, groupIndex) => (
                <div key={conditionGroup.id || groupIndex} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          CHRONIC CONDITION RECORD: <span className="font-normal">#{groupIndex + 1}</span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                          <p className="text-sm">Recorded: {formatDate(conditionGroup.created_at, 'MMM dd, yyyy hh:mm a')}</p>
                          <p className="text-sm">Documented by: {conditionGroup.doctor_name || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    {conditionGroup.items?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Condition Name</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Diagnosis Date</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Last Review Date</th>
                              <th scope="col" className="px-4 py-2 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Managing Doctor</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {conditionGroup.items.map((condition, itemIndex) => (
                              <tr key={condition.id || itemIndex}>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {condition.condition_name || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                    condition.severity === 'severe' ? 'bg-red-100 text-red-800' :
                                    condition.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-green-100 text-green-800'
                                  }`}>
                                    {condition.severity || 'Mild'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-medium ${
                                    condition.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                  }`}>
                                    {condition.status || 'Active'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {formatDate(condition.diagnosis_date)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {formatDate(condition.last_review_date)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                  {condition.managing_doctor || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {conditionGroup.items.some(item => item.current_treatment) && (
                          <div className="mt-6 p-3 rounded-lg">
                            <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Current Treatments</h4>
                            {conditionGroup.items
                              .filter(item => item.current_treatment)
                              .map((item, idx) => (
                                <div key={idx} className="mb-2 last:mb-0">
                                  <p className="text-sm text-gray-700 font-medium">{item.condition_name}:</p>
                                  <p className="text-sm text-gray-600 mt-1">{item.current_treatment}</p>
                                </div>
                              ))}
                          </div>
                        )}

                        {conditionGroup.items.some(item => item.notes) && (
                          <div className="mt-6 p-3 rounded-lg">
                            <h4 className="text-sm font-semibold text-gray-700 uppercase mb-2">Clinical Notes</h4>
                            {conditionGroup.items
                              .filter(item => item.notes)
                              .map((item, idx) => (
                                <div key={idx} className="mb-2 last:mb-0">
                                  <p className="text-sm text-gray-700 font-medium">{item.condition_name}:</p>
                                  <p className="text-sm text-gray-600 mt-1">{item.notes}</p>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-sm text-gray-500">No condition items in this record.</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
// Doctor Modal
export const DoctorModal = ({ doctors, patient, onClose }) => {
  const modalRef = useModalHandlers(onClose);
  if (!doctors) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div ref={modalRef} className="bg-white w-full max-w-6xl rounded-xl shadow-2xl max-h-[90vh] my-6 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="bg-white p-6 border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <UserGroupIcon className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h1 className="text-sm font-semibold text-gray-900">DOCTOR INFORMATION REPORT</h1>
                <div className="flex gap-3 text-sm text-gray-600">
                  <p className="text-sm">Report ID: DI-{new Date().getTime().toString().slice(-6)}</p>
                  <p className="text-sm">Generated: {formatDate(new Date().toISOString())}</p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
              aria-label="Close modal"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Doctor Information */}
          <div className="p-6 space-y-6">
            {doctors.length === 0 ? (
              <div className="text-center py-8">
                <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-semibold text-gray-900">No doctors found</h3>
                <p className="mt-1 text-sm text-gray-500">No doctor information is available.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {doctors.map((doctor, index) => (
                  <div key={doctor.id || index} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    {/* Doctor Header */}
                    <div className="bg-gray-20 px-6 py-2 border-b border-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            <div className="h-8 w-8 rounded-full bg-green-200 flex items-center justify-center">
                              <UserIcon className="h-4 w-4 text-green-600" />
                            </div>
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              Dr. {doctor.first_name} {doctor.last_name}
                            </h3>
                            <p className="text-sm text-gray-600 capitalize">
                              {doctor.specialty || doctor.specialization || 'General Medicine'}
                            </p>
                          </div>
                        </div>
                        {doctor.is_primary_doctor && (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                            Primary Doctor
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Doctor Details */}
                    <div className="px-6 py-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* Personal Information */}
                        <div className="space-y-4">
                          <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Personal Information</h4>
                          <div className="space-y-3">
                            <div>
                              <dt className="text-sm text-gray-500">Age</dt>
                              <dd className="text-sm text-gray-900 mt-1">
                                {doctor.date_of_birth ? calculateAge(doctor.date_of_birth) : doctor.age || '—'} years
                              </dd>
                            </div>
                            <div>
                              <dt className="text-sm text-gray-500">Years of Experience</dt>
                              <div className="text-sm text-gray-900 mt-1">
                                {doctor.years_of_experience } years
                              </div>
                            </div>
                            <div>
                              <dt className="text-sm text-gray-500">License Number</dt>
                              <dd className="text-sm text-gray-900 mt-1 font-mono">
                                {doctor.license_number || '—'}
                              </dd>
                            </div>
                          </div>
                        </div>

                        {/* Professional Information */}
                        <div className="space-y-4">
                          <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Professional Details</h4>
                          <div className="space-y-3">
                            <div>
                              <dt className="text-sm text-gray-500">Department</dt>
                              <dd className="text-sm text-gray-900 mt-1 capitalize">
                                {doctor.department_name || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-sm text-gray-500">Specialization</dt>
                              <dd className="text-sm text-gray-900 mt-1 capitalize">
                                {doctor.specialty || doctor.specialization || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-sm text-gray-500">Sub-specialization</dt>
                              <dd className="text-sm text-gray-900 mt-1 capitalize">
                                {doctor.specialization || '—'}
                              </dd>
                            </div>
                          </div>
                        </div>

                        {/* Contact Information */}
                        <div className="space-y-4">
                          <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Contact Information</h4>
                          <div className="space-y-3">
                            <div>
                              <dt className="text-sm text-gray-500">Phone</dt>
                              <dd className="text-sm text-gray-900 mt-1">
                                {doctor.phone_number || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-sm text-gray-500">Email</dt>
                              <dd className="text-sm text-gray-900 mt-1 break-all">
                                {doctor.email || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-sm text-gray-500">Address</dt>
                              <dd className="text-sm text-gray-900 mt-1">
                                {doctor.address || '—'}
                              </dd>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Additional Information */}
                      {(doctor.education || doctor.certifications || doctor.notes) && (
                        <div className="mt-6 pt-6 border-t border-gray-200">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {doctor.education && (
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider mb-2">Education</h4>
                                <p className="text-sm text-gray-700">{doctor.education}</p>
                              </div>
                            )}
                            {doctor.certifications && (
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider mb-2">Certifications</h4>
                                <p className="text-sm text-gray-700">{doctor.certifications}</p>
                              </div>
                            )}
                          </div>
                          {doctor.notes && (
                            <div className="mt-4">
                              <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider mb-2">Additional Notes</h4>
                              <p className="text-sm text-gray-700">{doctor.notes}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Working Hours */}
                      {(doctor.working_hours || doctor.consultation_hours) && (
                        <div className="mt-6 pt-6 border-t border-gray-200">
                          <h4 className="text-sm font-medium text-gray-900 uppercase tracking-wider mb-3">Working Hours</h4>
                          <div className="bg-gray-50 rounded-md p-3">
                            <p className="text-sm text-gray-700">
                              {doctor.working_hours || doctor.consultation_hours}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};