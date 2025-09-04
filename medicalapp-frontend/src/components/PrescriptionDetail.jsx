import React, { useRef, useState, useMemo } from "react";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetHospitalsQuery } from "../store/slices/hospitalApi";
import useClickOutside from "../hooks/useClickOutside";
import { usePDF } from "react-to-pdf";
import {
  XMarkIcon,
  PrinterIcon,
  DocumentArrowDownIcon,
  ClipboardDocumentListIcon,
} from "@heroicons/react/24/outline";

const PrintablePrescription = ({ prescription, onClose, onEdit }) => {
  const modalRef = useRef();
  const printRef = useRef();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  
  useClickOutside(modalRef, onClose);

  // PDF generation setup
  const { toPDF, targetRef } = usePDF({
    filename: `prescription-${prescription?.prescription_number || prescription?.id || 'unknown'}-${new Date().toISOString().split('T')[0]}.pdf`,
    page: {
      margin: 10,
      format: 'a4',
      orientation: 'portrait',
    }
  });

  // API Data Fetching
  const { data: usersData = {}, isLoading: loadingUsers } = useGetUsersQuery();
  const { data: doctorsData = {}, isLoading: loadingDoctors } = useGetDoctorsQuery();
  const { data: hospitalsData = [], isLoading: loadingHospitals } = useGetHospitalsQuery();

  const users = useMemo(() => {
    if (Array.isArray(usersData)) return usersData;
    return usersData?.results || usersData?.data || [];
  }, [usersData]);

  const doctors = useMemo(() => {
    if (Array.isArray(doctorsData)) return doctorsData;
    return doctorsData?.results || doctorsData?.data || [];
  }, [doctorsData]);

  const hospitals = useMemo(() => {
    if (Array.isArray(hospitalsData)) return hospitalsData;
    return hospitalsData?.results || hospitalsData?.data || [];
  }, [hospitalsData]);

  // Get the first available hospital as default, or a specific one if needed
  const defaultHospital = hospitals?.[0] || {};

  if (!prescription) return null;

  // Derived Data
  const patient = users.find(u => u.id === prescription.patient);
  const doctor = doctors.find(d => d.id === prescription.doctor) ||
                users.find(u => u.id === prescription.doctor);

  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : "Unknown Patient";
  const doctorName = doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : "Unknown Doctor";

  const formatDate = (dateString, format = "MM/dd/yyyy") => {
    if (!dateString) return "—";
    const date = new Date(dateString);

    if (format === "MM/dd/yyyy") {
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const prescriptionNumber = prescription.prescription_number ||
                           `${String(prescription.id || '14465').padStart(5, '0')}*01`;

  // Handle PDF export
  const handleExportPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      // Small delay to ensure DOM updates before PDF generation
      await new Promise(resolve => setTimeout(resolve, 100));
      await toPDF();
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Handle print
  const handlePrint = () => {
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    const printContent = targetRef.current;
    
    if (printContent && printWindow) {
      // Get all CSS styles from the current document
      const styles = Array.from(document.styleSheets)
        .map(styleSheet => {
          try {
            return Array.from(styleSheet.cssRules)
              .map(rule => rule.cssText)
              .join('\n');
          } catch (e) {
            return '';
          }
        })
        .join('\n');

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Prescription - ${prescriptionNumber}</title>
            <meta charset="utf-8">
            <style>
              ${styles}
              @media print {
                body { margin: 0; }
                .no-print { display: none !important; }
                .print-break { page-break-before: always; }
                table { page-break-inside: avoid; }
                tr { page-break-inside: avoid; }
                .pdf-container {
                  min-height: 297mm;
                  position: relative;
                }
                .pdf-footer {
                  position: absolute;
                  bottom: 0;
                  width: 100%;
                }
              }
            </style>
          </head>
          <body>
            ${printContent.innerHTML}
          </body>
        </html>
      `);
      
      printWindow.document.close();
      printWindow.focus();
      
      // Wait for content to load then print
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const truncateHospitalDescription = (description, maxLength = 50) => {
    if (!description || description.length <= maxLength) return description;
    return description.substring(0, maxLength) + "...";
  };

  const isLoading = loadingUsers || loadingDoctors || loadingHospitals;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl rounded-xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Action Bar - Only visible on screen, not in print/PDF */}
        <div className="bg-gray-50 p-4 border-b border-gray-200 no-print">
          <div className="flex justify-end items-center">
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrint}
                className="px-2 py-2 text-xs font-medium text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-all flex items-center gap-2 border border-gray-300"
                title="Print Prescription"
              >
                <PrinterIcon className="h-4 w-4" />
                Print
              </button>
              <button
                onClick={handleExportPDF}
                disabled={isGeneratingPDF}
                className="px-2 py-2 text-xs font-medium text-white bg-green-700 rounded-lg hover:bg-green-800 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Export as PDF"
              >
                {isGeneratingPDF ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <DocumentArrowDownIcon className="h-4 w-4" />
                    Export PDF
                  </>
                )}
              </button>
              <button
                onClick={onClose}
                className="px-2 py-2 text-xs font-medium text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-all flex items-center gap-2 border border-gray-100"
                aria-label="Close modal"
              >
                <XMarkIcon className="w-5 h-5 text-gray-800" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* PDF/Print Content Container */}
          <div ref={targetRef} className="bg-white min-h-[297mm] w-[210mm] mx-auto relative" style={{fontSize: '12px', lineHeight: '1.4'}}>
            {/* Main content container */}
            <div className="pb-60">
              {/* Header Section */}
              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold mb-2 text-green-700">{prescription.hospital_name || defaultHospital.name || "Medical Center"}</h1>
                <div className="text-xs font-semibold text-gray-700 mb-1">{truncateHospitalDescription((defaultHospital.description || "Healthcare Provider").charAt(0).toUpperCase() + (defaultHospital.description || "Healthcare Provider").slice(1))}</div>
                <div className="text-xs text-gray-600 mb-2">{prescription.hospital_address || defaultHospital.address || "Medical Center Address"}</div>
                <div className="text-xs text-gray-600 mb-3">
                  <span>Tel: {prescription.hospital_phone || defaultHospital.phone || "Contact for Phone"}</span>
                  <span className="mx-4">Email: {prescription.hospital_email || defaultHospital.email || "info@medicalcenter.com"}</span>
                </div>
                <div className="w-full h-0.5 bg-green-700 mb-4"></div>
                <h2 className="text-lg font-bold mb-1 text-green-700">MEDICAL PRESCRIPTION</h2>
                <p className="text-xs text-gray-600">
                  Health Insurance Code - Article L. 322-3, 3° and 4°, L. 324-1 and R. 161-45
                </p>
              </div>

              {/* Date and Location */}
              <div className="flex justify-between items-start mb-3">
                <div className="text-xs text-gray-600">
                  Prescription No: <span className="font-mono font-bold">{prescriptionNumber}</span>
                </div>
                <div className="text-xs text-gray-600">
                  Date: <span className="font-medium">{formatDate(prescription.created_at)}</span>
                </div>
              </div>

              {/* Doctor and Structure Information in bordered boxes */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="border-2 border-green-600 p-3">
                  <div className="text-sm font-bold mb-2 text-center">Prescriber Information</div>
                  <div className="text-sm font-bold text-center">{doctorName.toUpperCase()}</div>
                  {doctor?.specialization && (
                    <div className="text-xs text-center mt-1 font-medium">{doctor.specialization}</div>
                  )}
                  <div className="text-xs text-center mt-2 space-y-1">
                    {doctor?.license_number && (
                      <div>License No: {doctor.license_number}</div>
                    )}
                    {doctor?.rpps_number && (
                      <span> DEA No: {doctor.rpps_number}</span>
                    )}
                    {doctor?.registration_number && !doctor?.rpps_number && (
                      <span> DEA No: {doctor.registration_number}</span>
                    )}
                  </div>
                </div>

                <div className="border-2 border-green-600 p-3">
                  <div className="text-sm font-bold mb-2 text-center">Patient Information</div>
                  <div className="text-sm text-center">
                    <div className="font-bold text-center">
                      {patient?.gender === 'M' ? 'Mr.' : patient?.gender === 'F' ? 'Ms.' : patient?.title ? patient.title : ''} {patientName.toUpperCase()}
                    </div>
                    {(prescription.patient_age || patient?.age) && (
                      <div className="text-xs text-center mt-1">
                        {prescription.patient_age || patient?.age} years {(prescription.patient_gender || patient?.gender) ? 
                          (prescription.patient_gender === 'M' || patient?.gender === 'M' ? 'male' : 
                           prescription.patient_gender === 'F' || patient?.gender === 'F' ? 'female' : 
                           prescription.patient_gender || patient?.gender) : ''}
                      </div>
                    )}
                    {(patient?.social_security_number || patient?.insurance_number) && (
                      <div className="text-xs mt-1">
                        Insurance ID: {patient?.social_security_number || patient?.insurance_number}
                      </div>
                    )}
                    {(prescription.patient_address || patient?.address) && (
                      <div className="text-xs mt-1">
                       {prescription.patient_address || patient?.address}
                      </div>
                    )}
                    {(prescription.patient_phone_number || patient?.phone_number) && (
                      <div className="text-xs mt-1">
                        {prescription.patient_phone_number || patient?.phone_number}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Prescription Medications Header */}
              <div className="mb-4">
                <h2 className="text-lg font-bold text-center text-gray-700 mb-2 text-green-700">PRESCRIPTION MEDICATIONS</h2>
                <div className="w-32 h-0.5 bg-green-700 mx-auto"></div>
              </div>

              {/* All Medications Section */}
              <div className="mb-6">
                <div className="space-y-3">
                  {prescription.medications?.length > 0 ?
                    prescription.medications.map((med, index) => (
                      <div key={med.id || index} className="text-sm leading-tight">
                        <div className="font-bold uppercase">
                          {med.medication || med.name || "MEDICATION NAME"}
                          {med.strength && ` ${med.strength}`}
                          {med.form && ` ${med.form}`}
                          {med.brand_name && ` (${med.brand_name.toUpperCase()})`}
                        </div>
                        <div className="ml-0 mt-1">
                          {med.dosage && med.dosage}
                          {med.frequency && `/ ${med.frequency}`}
                          {med.duration_days && ` / ${med.duration_days} day${med.duration_days > 1 ? 's' : ''}`}
                          {med.duration && !med.duration_days && ` / ${med.duration}`}
                        </div>
                        {med.instructions && (
                          <div className="ml-0 mt-1 text-sm text-gray-600">
                            {med.instructions}
                          </div>
                        )}
                      </div>
                    )) : (
                      <div className="text-sm italic text-gray-600">No medications prescribed</div>
                    )
                  }
                </div>
              </div>

              {/* General Instructions */}
              {prescription.instructions && (
                <div className="mb-6 text-sm">
                  <div className="font-bold mb-2">General Instructions:</div>
                  <div className="whitespace-pre-line">{prescription.instructions}</div>
                </div>
              )}
            </div>

            {/* Footer Section - Fixed at bottom */}
            <div className="pdf-footer bg-white  pb-4">
              {/* Digital Signature Section - Moved to footer */}
              <div className="mb-1">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-xs text-black-600 font-medium mb-2"> Electronically signed via  {prescription.signature_platform || "electronic system"} on {formatDate(prescription.created_at)}</div>
                    <div className="text-xs font-mono mt-1">
                      No.{prescription.e_prescription_number || prescriptionNumber}
                    </div>
                    <div className="text-xs font-bold mt-2 capitalize">{doctorName}</div>
                  </div>

                  <div className="w-20 h-20 border-2 border-gray-600 flex items-center justify-center p-2">
                    {prescription.qr_code ? (
                      <img src={prescription.qr_code} alt="QR Code" className="w-full h-full object-contain p-1" />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full w-full p-1 text-center">
                        <div className="font-mono text-xs leading-none break-all">
                          <span className="block">QR Code</span>
                          {prescription.e_prescription_number || prescriptionNumber}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Information */}
              <div className="text-xs space-y-3">
                <div>
                  The patient or legal guardian(s) have agreed that I may
                  access what has been dispensed or executed on this prescription:
                  {prescription.patient_consent !== undefined ? (prescription.patient_consent ? ' YES.' : ' NO.') : ' YES.'}
                </div>

                <div>
                  Prescription data is transmitted electronically to the health insurance system which
                  processes your data as part of its missions. For more information on the management of your
                  personal data and to exercise your rights, please refer to
                  <span className="text-black-600">{prescription.hospital_website || defaultHospital.website || "https://www.healthcare.gov"}</span>.
                </div>

                <div className="text-xs text-gray-600 border-t-2 border-black-600 pt-2 mt-4">
                  Anyone found guilty of fraud or false declaration is liable to financial penalties, fines and/or imprisonment
                  (articles 313-1, 441-1 and 441-6 of the Penal Code, articles L.114-13 and L.162-1-14 of the Social Security Code).
                </div>

                <div className="text-right text-sm font-bold">
                  {prescription.page_number || "1"}/{prescription.total_pages || "1"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintablePrescription;