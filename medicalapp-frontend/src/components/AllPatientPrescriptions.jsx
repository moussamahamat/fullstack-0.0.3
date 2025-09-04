import React, { useRef, useState, useMemo } from "react";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetUserPrescriptionsWithMedicationsQuery } from "../store/slices/prescriptionApi";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  PrinterIcon,
  DocumentArrowDownIcon,
  ClipboardDocumentListIcon,
} from "@heroicons/react/24/outline";

const AllPatientPrescriptions = ({ patientId, onClose, onEdit }) => {
  const printRef = useRef();
  const modalRef = useRef();
  const [isPrinting, setIsPrinting] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  useClickOutside(modalRef, onClose);

  // Early validation
  if (!patientId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
        <div className="bg-white p-6 rounded-lg max-w-md">
          <h3 className="text-lg font-medium text-red-600 mb-2">Invalid Patient ID</h3>
          <p className="text-sm text-gray-600 mb-4">
            No patient ID provided. Cannot load prescriptions.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  // API Data Fetching
  const { data: usersData = {}, isLoading: loadingUsers } = useGetUsersQuery();
  const { data: doctorsData = {}, isLoading: loadingDoctors } = useGetDoctorsQuery();

  // Fetch all prescriptions for the patient using the new dedicated endpoint
  const {
    data: prescriptionsResponse,
    isLoading: loadingPrescriptions,
    error: prescriptionError
  } = useGetUserPrescriptionsWithMedicationsQuery(patientId, {
    skip: !patientId, // Skip the query if no patient ID is provided
  });

  // Extract prescriptions from the response
  const patientPrescriptions = useMemo(() => {
    if (!prescriptionsResponse) return [];

    // Handle the response structure from the new endpoint
    if (prescriptionsResponse.prescriptions) {
      return prescriptionsResponse.prescriptions;
    }

    // Fallback for direct array response
    if (Array.isArray(prescriptionsResponse)) {
      return prescriptionsResponse;
    }

    return [];
  }, [prescriptionsResponse]);

  const users = useMemo(() => {
    if (Array.isArray(usersData)) return usersData;
    return usersData?.results || usersData?.data || [];
  }, [usersData]);

  const doctors = useMemo(() => {
    if (Array.isArray(doctorsData)) return doctorsData;
    return doctorsData?.results || doctorsData?.data || [];
  }, [doctorsData]);

  // Get patient information
  const patient = users.find(u => u.id === patientId);
  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : "Unknown Patient";

  const formatDate = (dateString) => {
    const date = dateString ? new Date(dateString) : new Date();
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
  };

  // Handlers
  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 100);
  };

  const handleExportPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      const element = printRef.current;
      if (!element) {
        throw new Error('Prescription element not found');
      }

      await new Promise(resolve => setTimeout(resolve, 500));

      const canvasOptions = {
        scale: 2,
        logging: false,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        scrollX: 0,
        scrollY: 0,
        width: element.offsetWidth,
        height: element.offsetHeight,
        foreignObjectRendering: false
      };

      const canvas = await html2canvas(element, canvasOptions);
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 5;
      const maxWidth = pageWidth - (margin * 2);
      const maxHeight = pageHeight - (margin * 2);

      const imgAspectRatio = canvas.width / canvas.height;
      const pageAspectRatio = maxWidth / maxHeight;

      let imgWidth, imgHeight;

      if (imgAspectRatio > pageAspectRatio) {
        imgWidth = maxWidth;
        imgHeight = maxWidth / imgAspectRatio;
      } else {
        imgHeight = maxHeight;
        imgWidth = maxHeight * imgAspectRatio;
      }

      const x = margin + (maxWidth - imgWidth) / 2;
      const y = margin + (maxHeight - imgHeight) / 2;

      pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);

      const fileName = `patient_prescriptions_${patientId}_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);

    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF. Please try printing instead.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const isLoading = loadingUsers || loadingDoctors || loadingPrescriptions;

  // Loading State
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
        <div className="bg-white p-6 rounded-lg">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading prescriptions...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (prescriptionError) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
        <div className="bg-white p-6 rounded-lg max-w-md">
          <h3 className="text-lg font-medium text-red-600 mb-2">Error Loading Prescriptions</h3>
          <p className="text-sm text-gray-600 mb-4">
            {prescriptionError?.message || prescriptionError?.data?.error || 'Failed to load patient prescriptions'}
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="bg-white text-gray-900 px-4 py-4 flex-shrink-0 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ClipboardDocumentListIcon className="h-6 w-6 text-emerald-600" />
              <div>
                <h2 className="text-lg font-medium">Patient Prescription History</h2>
                <p className="text-sm text-gray-600">
                  {patientName} - {patientPrescriptions.length} prescription(s)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                disabled={isPrinting}
                className="flex items-center gap-2 px-3 py-2 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50"
                title="Print all prescriptions"
              >
                <PrinterIcon className="h-4 w-4" />
                <span className="text-sm">Print All</span>
              </button>
              <button
                onClick={handleExportPDF}
                disabled={isGeneratingPDF}
                className="flex items-center gap-2 px-3 py-2 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50"
                title="Export all as PDF"
              >
                <DocumentArrowDownIcon className="h-4 w-4" />
                <span className="text-sm">
                  {isGeneratingPDF ? 'Generating...' : 'PDF'}
                </span>
              </button>
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-gray-300 rounded-lg transition-colors"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Prescriptions Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {patientPrescriptions.length === 0 ? (
            <div className="text-center py-8">
              <ClipboardDocumentListIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Prescriptions Found</h3>
              <p className="text-sm text-gray-600">
                {prescriptionsResponse?.message || "No prescriptions have been created for this patient yet."}
              </p>
            </div>
          ) : (
            <div ref={printRef} className="space-y-6">
              {/* Patient Header for Print */}
              <div className="print:block hidden mb-6">
                <div className="text-center border-b-2 border-emerald-600 pb-4 mb-6">
                  <h1 className="text-xl font-medium text-emerald-700">PATIENT PRESCRIPTION HISTORY</h1>
                  <p className="text-lg mt-2">{patientName}</p>
                  <p className="text-sm text-gray-600">
                    Generated on: {formatDate(new Date())}
                  </p>
                </div>
              </div>

              {/* Patient Information Section */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6 print:border-2 print:border-emerald-600">
                <div className="bg-emerald-50 px-4 py-3 border-b border-gray-200">
                  <h3 className="font-medium text-emerald-700">Patient Information</h3>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Full Name</h4>
                      <p className="text-sm">{patientName}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Age</h4>
                      <p className="text-sm">{patientPrescriptions[0]?.patient_age || 'N/A'}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Gender</h4>
                      <p className="text-sm">{patientPrescriptions[0]?.patient_gender || 'N/A'}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Phone</h4>
                      <p className="text-sm">{patientPrescriptions[0]?.patient_phone_number || 'N/A'}</p>
                    </div>
                    <div className="md:col-span-2">
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Address</h4>
                      <p className="text-sm">{patientPrescriptions[0]?.patient_address || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Prescription List */}
              {patientPrescriptions.map((prescription) => {
                const doctor = doctors.find(d => d.id === prescription.doctor) ||
                              users.find(u => u.id === prescription.doctor);
                const doctorName = doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : "Unknown Doctor";

                return (
                  <div key={prescription.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden print:border-2 print:border-emerald-600 print:mb-6">

                    {/* Prescription Header */}
                    <div className="bg-emerald-50 px-4 py-3 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div>
                            <h3 className="font-medium text-emerald-700">
                              Prescription #{prescription.prescription_number}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {doctorName} • {formatDate(prescription.prescription_date)} •
                              {prescription.total_medications} medication(s)
                            </p>
                          </div>
                          {!prescription.is_active && (
                            <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Prescription Details */}
                    <div className="p-4">
                      {/* Doctor Information */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 print:grid-cols-2">
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Prescriber Information</h4>
                          <p className="text-sm">{doctorName}</p>
                          {doctor?.specialization && (
                            <p className="text-xs text-gray-600">{doctor.specialization}</p>
                          )}
                          {doctor?.license_number && (
                            <p className="text-xs text-gray-600">License: {doctor.license_number}</p>
                          )}
                        </div>

                        <div className="bg-gray-50 p-3 rounded-lg">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Prescription Details</h4>
                          <p className="text-sm">Date: {formatDate(prescription.prescription_date)}</p>
                          <p className="text-sm">Status: {prescription.is_active ? 'Active' : 'Inactive'}</p>
                          {prescription.is_repeatable && (
                            <p className="text-sm">
                              Repeatable: {prescription.repeat_count}/{prescription.max_repeats}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Medications */}
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">Prescribed Medications</h4>
                        <div className="space-y-3">
                          {prescription.medications?.map((medication) => (
                            <div key={medication.id} className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-400">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h5 className="text-sm text-blue-900 mb-1">
                                    {medication.medication}
                                  </h5>
                                  <div className="text-sm text-gray-500 space-y-1">
                                    <p><span className="text-sm">Dosage:</span> {medication.dosage}</p>
                                    <p><span className="text-sm">Frequency:</span> {medication.frequency}</p>
                                    <p><span className="text-sm">Duration:</span> {medication.duration_days} days</p>
                                    <p><span className="text-sm">Period:</span> {formatDate(medication.start_date)} to {formatDate(medication.end_date)}</p>
                                    {medication.instructions && (
                                      <p><span className="text-sm">Instructions:</span> {medication.instructions}</p>
                                    )}
                                  </div>
                                </div>
                                <div className="ml-4 text-right">
                                  {medication.is_chronic && (
                                    <span className="inline-block px-2 py-1 bg-orange-100 text-orange-500 text-xs rounded-full mb-2">
                                      Chronic
                                    </span>
                                  )}
                                  {medication.is_expired ? (
                                    <span className="block px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                                      Expired
                                    </span>
                                  ) : (
                                    <span className="block px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                      {medication.days_remaining} days left
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* General Instructions */}
                      {prescription.instructions && (
                        <div className="bg-yellow-50 p-3 rounded-lg border-l-4 border-yellow-400">
                          <h4 className="text-sm font-medium text-yellow-900 mb-2">General Instructions</h4>
                          <p className="text-sm text-gray-700 whitespace-pre-line">
                            {prescription.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AllPatientPrescriptions;
