import React, { useRef, useMemo, useState } from "react";
import { useGetLabResultQuery } from "../store/slices/labResultsApi";
import useClickOutside from "../hooks/useClickOutside";
import { usePDF } from "react-to-pdf";
import {
  XMarkIcon,
  ClipboardDocumentListIcon,
  BeakerIcon,
  CheckCircleIcon,
  UserIcon,
  UserCircleIcon,
  DocumentTextIcon,
  CalendarIcon,
  ClockIcon,
  PaperClipIcon,
  ExclamationTriangleIcon,
  ArrowTopRightOnSquareIcon,
  DocumentIcon,
  EyeIcon,
  ArrowDownTrayIcon,
  SparklesIcon,
  ChartBarIcon,
  CubeIcon,
  HashtagIcon,
  TagIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  PrinterIcon,
  DocumentArrowDownIcon,
} from "@heroicons/react/24/outline";

const LabResultDetail = ({ labResult, patient, onClose, onEdit }) => {
  const modalRef = useRef();
  const printRef = useRef();
  const [expandedNotes, setExpandedNotes] = useState({});
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  
  useClickOutside(modalRef, onClose);

  // Fetch detailed lab result to ensure all fields (e.g., hospital_*) are present
  const { data: detailedResult } = useGetLabResultQuery(labResult?.id, { skip: !labResult?.id });
  const lr = detailedResult || labResult;

  // PDF generation setup
  const { toPDF, targetRef } = usePDF({
    filename: `lab-report-${lr?.id || 'unknown'}-${new Date().toISOString().split('T')[0]}.pdf`,
    page: {
      margin: 6,
      format: 'a4',
      orientation: 'portrait',
    }
  });

  // PDF style tuning: slightly smaller font/line-height during generation to fit one page
  const pdfStyle = useMemo(() => ({
    fontSize: isGeneratingPDF ? '14.5px' : '16px',
    lineHeight: isGeneratingPDF ? '1.25' : '1.4',
  }), [isGeneratingPDF]);

  if (!labResult) return null;

  // Date formatting function to match the modal design
  const formatDate = (dateString, format = "MMM dd, yyyy hh:mm a") => {
    if (!dateString) return "—";
    const date = new Date(dateString);

    if (format === "MMM dd, yyyy hh:mm a") {
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Age calculation
  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return "N/A";
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Get the primary doctor from patient data (as a fallback)
  const primaryDoctor = patient?.doctors?.[0];

  // Toggle expanded notes
  const toggleNotes = (itemId, noteType) => {
    const key = `${itemId}-${noteType}`;
    setExpandedNotes((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Truncate text
  const truncateText = (text, maxLength = 100) => {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  const truncateHospitalDescription = (description, maxLength = 50) => {
    if (!description || description.length <= maxLength) return description;
    return description.substring(0, maxLength) + "...";
  };

  // Check if notes are expanded
  const isNotesExpanded = (itemId, noteType) => {
    const key = `${itemId}-${noteType}`;
    return expandedNotes[key] || false;
  };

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
            <title>Lab Report - ${labResult.id}</title>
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

  // Notes component
  const NotesSection = ({ notes, itemId, noteType, title }) => {
    if (!notes) return null;

    const isExpanded = isNotesExpanded(itemId, noteType);
    const shouldTruncate = notes.length > 100;
    const displayText = shouldTruncate && !isExpanded ? truncateText(notes) : notes;

    return (
      <div className="mt-3">
        <div className="text-xs font-medium text-gray-800 mb-1 uppercase tracking-wide">
          {title}
        </div>
        <div className="text-xs text-gray-700">
          {displayText}
          {shouldTruncate && (
            <button
              onClick={() => toggleNotes(itemId, noteType)}
              className="ml-2 text-blue-600 hover:text-blue-700 text-xs font-medium no-print"
            >
              {isExpanded ? "Show less" : "Show more"}
            </button>
          )}
        </div>
      </div>
    );
  };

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
                title="Print Report"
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
          <div ref={targetRef} className="bg-white w-[210mm] h-[297mm] mx-auto relative pdf-container" style={pdfStyle}>
            {/* Main content container with padding bottom for footer */}
            <div className="pb-24"> {/* Reduced padding to avoid overflow */}
              {/* Standard Medical Report Header */}
              <div className="text-center border-b-2 border-green-700 pb-4">
                <div className="mb-2">
                  <h1 className="text-xl font-bold text-green-700 uppercase tracking-wider mb-1">
                    {lr.hospital_name || "MEDICAL LABORATORY"}
                  </h1>
                  <p className="text-xs font-semibold text-gray-800">{truncateHospitalDescription((lr.hospital_description || "HEALTHCARE PROVIDER").charAt(0).toUpperCase() + (lr.hospital_description || "healthcare provider").slice(1))}</p>
                  <p className="text-xs text-gray-700 mt-1">
                    {lr.hospital_address || "Medical Complex, Healthcare District"}
                  </p>
                </div>
                
                {/* Contact Information */}
                <div className="flex justify-center gap-4 text-xs text-gray-700 mt-2">
                  {lr.hospital_phone && (
                    <span>Tel: {lr.hospital_phone}</span>
                  )}
                  {lr.hospital_email && (
                    <span>Email: {lr.hospital_email}</span>
                  )}
                  {lr.hospital_website && (
                    <span>
                      Website: {" "}
                      <a href={lr.hospital_website} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">
                        {lr.hospital_website}
                      </a>
                    </span>
                  )}
                </div>
              </div>

              {/* Report Title */}
              <div className="text-center">
                <div className="text-xs text-gray-800 mt-2">
                  <span className="font-semibold">Report ID:</span> {labResult.id} | 
                  <span className="font-semibold ml-2">Date:</span> {formatDate(new Date().toISOString(), "dd/MM/yyyy")}
                </div>
              </div>

              {/* Patient Information Section - PDF Layout */}
              <div className="p-2">
                <h2 className="text-lg font-bold text-green-700 mb-2 text-center pb-2">
                  LABORATORY REPORT
                </h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 print:grid-cols-2">
                  {/* Patient Information - Left Side */}
                  <div className="bg-white rounded-lg border-2 border-gray-500 p-4">
                    <div className="space-y-1">
                        <div>
                          <p className="text-sm font-semibold text-gray-800 capitalize">
                            {labResult.patient_name || (patient?.first_name ? `${patient.first_name} ${patient.last_name || ''}`.trim() : "N/A")}
                          </p>
                        </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          {labResult.patient_address || patient?.address || "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          Age / Gender: {
                            labResult.patient_age ||
                            (labResult.patient_date_of_birth
                              ? calculateAge(labResult.patient_date_of_birth)
                              : patient?.date_of_birth
                              ? calculateAge(patient.date_of_birth)
                              : "N/A")
                          } years / {
                            labResult.patient_gender ||
                            labResult.gender ||
                            patient?.gender ||
                            "N/A"
                          }
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          Born: {labResult.patient_date_of_birth 
                            ? formatDate(labResult.patient_date_of_birth, "MMM dd, yyyy")
                            : patient?.date_of_birth 
                            ? formatDate(patient.date_of_birth, "MMM dd, yyyy")
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          Contact: {labResult.patient_phone_number || labResult.patient_phone || labResult.phone_number || patient?.phone_number || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Test Information - Right Side */}
                  <div className="bg-white rounded-lg border-2 border-gray-500 p-4">
                    <div className="space-y-1">
                      <div>
                        <p className="text-sm font-semibold text-gray-800 capitalize">
                          {labResult.doctor_name || "N/A"}
                        </p>
                        {labResult.doctor_license_number && (
                          <p className="text-xs text-gray-800 mt-1">
                            License: {labResult.doctor_license_number}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          Test Code: <span className="font-medium text-gray-800">{labResult.test_code || "N/A"}</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          Report: <span className="font-medium text-gray-800">{formatDate(labResult.updated_at, "MMM dd, yyyy")}</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-800">
                          Collected: <span className="font-medium text-gray-800">{formatDate(labResult.created_at, "MMM dd, yyyy")}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Laboratory Results Table - PDF Format */}
              <div className="p-2 bg-white">
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-green-700 text-center">
                    LABORATORY RESULTS
                  </h2>
                </div>
                
                <div className="overflow-hidden">
                  <div className="">
                    {labResult.lab_result_items?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full table-fixed">
                          <colgroup>
                            <col className="w-2/12" />
                            <col className="w-1/12" />
                            <col className="w-1/12" />
                            <col className="w-1/12" />
                            <col className="w-1/12" />
                            {!isGeneratingPDF && <col className="w-2/12" />}
                            {!isGeneratingPDF && <col className="w-1/12" />}
                            {!isGeneratingPDF && <col className="w-1/12" />}
                          </colgroup>
                          <thead className="bg-green-50">
                            <tr>
                              <th
                                scope="col"
                                className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                              >
                                Test Name
                              </th>
                              <th
                                scope="col"
                                className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                              >
                                Category
                              </th>
                              <th
                                scope="col"
                                className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                              >
                                Result
                              </th>
                              <th
                                scope="col"
                                className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                              >
                                Ref. Range
                              </th>
                              <th
                                scope="col"
                                className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                              >
                                Units
                              </th>
                              {!isGeneratingPDF && (
                                <th
                                  scope="col"
                                  className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                                >
                                  Status
                                </th>
                              )}
                              {!isGeneratingPDF && (
                                <th
                                  scope="col"
                                  className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                                >
                                  Priority
                                </th>
                              )}
                              {!isGeneratingPDF && (
                                <th
                                  scope="col"
                                  className="px-3 py-2 text-left text-xs text-gray-700 uppercase tracking-wider"
                                >
                                  Lab Number
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="bg-white">
                            {labResult.lab_result_items.map((item, itemIndex) => (
                              <tr key={item.id || itemIndex}>
                                <td className="px-3 py-2 text-xs text-gray-800">
                                  <div className="leading-tight break-words hyphens-auto">
                                    {item.test_name}
                                  </div>
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800 capitalize">
                                  {item.test_category}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800">
                                  <span className={item.is_abnormal ? "text-red-600 font-semibold" : "font-medium"}>
                                    {item.result}
                                  </span>
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800">{item.reference_range}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800">{item.unit}</td>
                                {!isGeneratingPDF && (
                                  <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800">
                                    <div className="flex flex-col gap-1">
                                      <span
                                        className={`inline-flex items-center capitalize px-2 py-0.5 rounded text-xs font-medium ${
                                          item.status === "completed"
                                            ? "text-green-800"
                                            : item.status === "pending"
                                            ? "text-yellow-800"
                                            : item.status === "in_progress"
                                            ? "text-blue-800"
                                            : item.status === "requires_repeat"
                                            ? "text-orange-800"
                                            : "text-gray-800"
                                        }`}
                                      >
                                        {item.status || "Unknown"}
                                      </span>
                                      {item.is_abnormal && (
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                                          <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                                          Abnormal
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                )}
                                {!isGeneratingPDF && (
                                  <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800">
                                    <span className={`inline-flex items-center capitalize px-2 py-0.5 rounded text-xs font-medium ${
                                      item.priority === "high"
                                        ? "text-red-800"
                                        : item.priority === "normal"
                                        ? "text-green-800"
                                        : "text-gray-800"
                                    }`}>
                                      {item.priority || "Normal"}
                                    </span>
                                  </td>
                                )}
                                {!isGeneratingPDF && (
                                  <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-800 font-mono">
                                    {item.lab_number}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {/* Notes/remarks sections are hidden during PDF generation to keep within a single page */}
                        {!isGeneratingPDF && (
                          <div className="mt-4 space-y-3">
                            {labResult.lab_result_items.some((item) => item.notes) && (
                              <div className="p-2">
                                <h4 className="text-xs font-semibold text-gray-700 uppercase mb-2">Test Notes</h4>
                                {labResult.lab_result_items
                                  .filter((item) => item.notes)
                                  .map((item, idx) => (
                                    <div key={idx} className="mb-2 last:mb-0">
                                      <p className="text-xs text-gray-700 font-medium">{item.test_name}:</p>
                                      <NotesSection
                                        notes={item.notes}
                                        itemId={item.id}
                                        noteType="notes"
                                        title=""
                                      />
                                    </div>
                                  ))}
                              </div>
                            )}

                            {labResult.lab_result_items.some((item) => item.technician_notes) && (
                              <div className="p-2">
                                <h4 className="text-xs font-semibold text-blue-700 uppercase mb-2">Technician Remarks</h4>
                                {labResult.lab_result_items
                                  .filter((item) => item.technician_notes)
                                  .map((item, idx) => (
                                    <div key={idx} className="mb-2 last:mb-0">
                                      <p className="text-xs font-medium text-blue-700">{item.test_name}:</p>
                                      <NotesSection
                                        notes={item.technician_notes}
                                        itemId={item.id}
                                        noteType="technician_notes"
                                        title=""
                                      />
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-gray-700">
                        No lab results available
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Section - Fixed at bottom */}
            <div className="pdf-footer bg-white pb-2" style={{position: 'absolute', bottom: 0, left: 0, right: 0}}>
              
              {/* Signature Section */}
              <div className="grid grid-cols-2 ">
                <div className="text-center">
                  <div className="border-b border-gray-400 mb-2 h-12"></div>
                  <div className="text-xs font-semibold text-gray-800">Laboratory Technician</div>
                  <div className="text-xs text-gray-800">Medical Laboratory Technology</div>
                </div>
                <div className="text-center">
                  <div className="border-b border-gray-400 mb-2 h-12"></div>
                  <div className="text-xs font-semibold text-gray-800">{lr.doctor_name || "Medical Officer"}</div>
                  <div className="text-xs text-gray-800">Pathologist / Reviewing Physician</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabResultDetail;