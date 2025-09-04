import React, { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  PrinterIcon,
  ArrowDownTrayIcon,
  BuildingOffice2Icon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
  CalendarIcon,
  UserIcon,
  IdentificationIcon,
  ShieldCheckIcon,
  DocumentDuplicateIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  BanknotesIcon,
} from "@heroicons/react/24/outline";

const MedicalInvoice = ({ billing, onClose }) => {
  const invoiceRef = useRef();
  const modalRef = useRef();

  useClickOutside(modalRef, onClose);

  if (!billing) return null;

  const formatDate = (dateString) =>
    dateString
      ? new Date(dateString).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "—";

  const formatCurrency = (amount) => {
    if (!amount || isNaN(amount)) return '0.00';
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatTime = (timeString) => {
    if (!timeString) return "—";
    try {
      const time = new Date(`1970-01-01T${timeString}`);
      return time.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return timeString;
    }
  };

  const truncateHospitalDescription = (description, maxLength = 50) => {
    if (!description || description.length <= maxLength) return description;
    return description.substring(0, maxLength) + "...";
  };

  const hospitalInfo = {
    name: billing.hospital_details?.name || billing.hospital?.name || "CarePoint Medical Center",
    description: (() => {
      const desc = billing.hospital_details?.description || billing.hospital?.description || "Excellence in Healthcare Services";
      const formattedDesc = desc.charAt(0).toUpperCase() + desc.slice(1);
      return truncateHospitalDescription(formattedDesc);
    })(),
    address: billing.hospital_details?.address || billing.hospital?.address || "123 Health Street, Wellness City, HC 12345",
    phone: billing.hospital_details?.phone || billing.hospital?.phone || "+1 (555) 123-4567",
    email: billing.hospital_details?.email || billing.hospital?.email || "billing@carepointmedical.com",
    website: billing.hospital_details?.website || billing.hospital?.website || "www.carepointmedical.com",
    taxId: billing.hospital_details?.tax_id || billing.hospital?.tax_id || "Tax ID: 12-3456789",
    npi: billing.hospital_details?.npi || billing.hospital?.npi || "NPI: 1234567890",
  };

  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
    documentTitle: '',
    pageStyle: `
      @page {
        size: A4 portrait;
        margin: 0.5in;
        @top-left { content: ""; }
        @top-center { content: ""; }
        @top-right { content: ""; }
        @bottom-left { content: ""; }
        @bottom-center { content: ""; }
        @bottom-right { content: ""; }
      }
      @media print {
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact;
          color-adjust: exact;
        }
        html, body {
          height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
          font-size: 12px;
          line-height: 1.4;
        }
        .no-print {
          display: none !important;
        }
        .print-container {
          max-width: none !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background: white !important;
        }
        /* Keep grid layout for information boxes */
        .grid-cols-1.lg\\:grid-cols-3 {
          display: grid !important;
          grid-template-columns: 1fr 1fr 1fr !important;
          gap: 0.75rem !important;
        }
        .grid-cols-1.lg\\:grid-cols-2 {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 0.75rem !important;
        }
        .grid-cols-2.lg\\:grid-cols-4 {
          display: grid !important;
          grid-template-columns: 1fr 1fr 1fr 1fr !important;
          gap: 0.5rem !important;
        }
        .grid-cols-1.md\\:grid-cols-2 {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 0.75rem !important;
        }
        table {
          width: 100% !important;
          border-collapse: collapse !important;
          margin: 0.5rem 0 !important;
        }
        th, td {
          border: 1px solid #ccc !important;
          padding: 0.3rem !important;
          font-size: 10px !important;
        }
        th {
          background-color: #f0f9ff !important;
          font-weight: bold !important;
        }
        .status-badge, [class*="status-"] {
          display: inline-block !important;
          padding: 0.2rem 0.5rem !important;
          border: 1px solid #ccc !important;
          border-radius: 0.25rem !important;
          font-size: 9px !important;
          font-weight: bold !important;
        }
        .icon-text, [class*="icon-"] {
          display: inline-block !important;
        }
        .icon-text svg, [class*="icon-"] svg {
          display: none !important;
        }
        /* Hide all SVG icons in print */
        svg {
          display: none !important;
        }
        /* Compact spacing for print */
        .space-y-1 > * + * { margin-top: 0.125rem !important; }
        .space-y-2 > * + * { margin-top: 0.25rem !important; }
        .space-y-3 > * + * { margin-top: 0.375rem !important; }
        .mb-6 { margin-bottom: 0.75rem !important; }
        .mb-4 { margin-bottom: 0.5rem !important; }
        .mb-3 { margin-bottom: 0.375rem !important; }
        .p-4 { padding: 0.5rem !important; }
        .p-3 { padding: 0.375rem !important; }
        /* Text size adjustments */
        .text-xl { font-size: 1.125rem !important; }
        .text-lg { font-size: 1rem !important; }
        .text-sm { font-size: 0.75rem !important; }
        .text-xs { font-size: 0.625rem !important; }
        .page-break {
          page-break-before: always;
        }
      }
    `,
    onPrintError: (error) => {
      console.error('Print error:', error);
      handleSimplePrint();
    },
  });

  const handleSimplePrint = () => {
    const printContent = invoiceRef.current;
    if (!printContent) {
      alert('Invoice content not found. Please try again.');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Popup blocked. Please allow popups and try again.');
      return;
    }

    // Create a simplified HTML structure for printing
    const simplifiedContent = createSimplifiedPrintContent();
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${billing.bill_number || billing.id}</title>
          <style>
            ${getSimplifiedPrintStyles()}
          </style>
        </head>
        <body>
          ${simplifiedContent}
        </body>
      </html>
    `);
    printWindow.document.close();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  const createSimplifiedPrintContent = () => {
    const statusConfig = getStatusConfig(billing.status);
    const subtotalAmount = parseFloat(billing.amount || 0);
    const insuranceCoverage = parseFloat(billing.insurance_covered_amount || 0);
    const paidAmount = parseFloat(billing.paid_amount || 0);
    const outstandingAmount = subtotalAmount - insuranceCoverage - paidAmount;
    const billingItems = billing.items || [];

    return `
      <div class="print-container">
        <!-- Header -->
        <div class="header">
          <div class="header-left">
            <h1>${hospitalInfo.name}</h1>
            <p>${hospitalInfo.description}</p>
            <p>${hospitalInfo.address}</p>
            <p>Phone: ${hospitalInfo.phone} | Email: ${hospitalInfo.email}</p>
          </div>
          <div class="header-right">
            <h2>MEDICAL INVOICE</h2>
            <p><strong>Invoice #:</strong> ${billing.bill_number || `INV-${String(billing.id).padStart(6, '0')}`}</p>
            <p><strong>Issue Date:</strong> ${formatDate(billing.created_at)}</p>
            <p><strong>Service Date:</strong> ${formatDate(billing.appointment_details?.date || billing.service_date)}</p>
            <div class="status-badge">${statusConfig.text}</div>
          </div>
        </div>

        <hr style="margin: 1rem 0; border: 1px solid #ccc;">

        <!-- Patient & Service Info -->
        <div class="info-section">
          <div class="info-box">
            <h3>Patient Information</h3>
            <p><strong>Name:</strong> ${billing.patient_name || `${billing.patient?.first_name || ''} ${billing.patient?.last_name || ''}`.trim() || "Patient Name"}</p>
            <p><strong>Phone:</strong> ${billing.patient_phone || billing.patient?.phone_number || "N/A"}</p>
            <p><strong>Email:</strong> ${billing.patient_email || billing.patient?.email || "N/A"}</p>
          </div>
          <div class="info-box">
            <h3>Healthcare Provider</h3>
            <p><strong>Doctor:</strong> ${billing.doctor_name || billing.appointment_details?.doctor || "Dr. Medical Professional"}</p>
            <p><strong>Department:</strong> ${billing.appointment_details?.department || billing.department || "General Medicine"}</p>
            <p><strong>Service:</strong> ${billing.appointment_details?.service || billing.service_type || "Consultation"}</p>
          </div>
          <div class="info-box">
            <h3>Insurance Information</h3>
            <p><strong>Provider:</strong> ${billing.insurance_provider_name || "Self-Pay"}</p>
            ${billing.insurance_policy_number ? `<p><strong>Policy:</strong> ${billing.insurance_policy_number}</p>` : ''}
            ${insuranceCoverage > 0 ? `<p><strong>Coverage:</strong> ${formatCurrency(insuranceCoverage)}</p>` : ''}
          </div>
        </div>

        <!-- Services Table -->
        <h3>Services & Charges</h3>
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${billingItems.length > 0 ? 
              billingItems.map(item => {
                const quantity = parseFloat(item.quantity || 1);
                const unitPrice = parseFloat(item.unit_price || 0);
                const totalAmount = quantity * unitPrice;
                return `
                  <tr>
                    <td>${item.description}</td>
                    <td style="text-align: center;">{quantity}</td>
                    <td style="text-align: right;">{formatCurrency(unitPrice)}</td>
                    <td style="text-align: right;">{formatCurrency(totalAmount)}</td>
                  </tr>
                `;
              }).join('') 
              : `
                <tr>
                  <td>Medical Services</td>
                  <td style="text-align: center;">1</td>
                  <td style="text-align: right;">${formatCurrency(billing.amount)}</td>
                  <td style="text-align: right;">${formatCurrency(billing.amount)}</td>
                </tr>
              `
            }
          </tbody>
        </table>

        <!-- Payment Summary -->
        <div class="summary-section">
          <table class="summary-table">
            <tr>
              <td><strong>Subtotal:</strong></td>
              <td style="text-align: right;">${formatCurrency(subtotalAmount)}</td>
            </tr>
            ${insuranceCoverage > 0 ? `
              <tr>
                <td>Insurance Coverage:</td>
                <td style="text-align: right;">-${formatCurrency(insuranceCoverage)}</td>
              </tr>
            ` : ''}
            ${paidAmount > 0 ? `
              <tr>
                <td>Amount Paid:</td>
                <td style="text-align: right;">-${formatCurrency(paidAmount)}</td>
              </tr>
            ` : ''}
            <tr style="border-top: 2px solid #333;">
              <td><strong>Balance Due:</strong></td>
              <td style="text-align: right;"><strong>${formatCurrency(Math.max(outstandingAmount, 0))}</strong></td>
            </tr>
          </table>
        </div>

        <!-- Footer -->
        <div class="footer">
          <hr style="margin: 1rem 0;">
          <p><strong>Payment Terms:</strong> Payment is due within 30 days of service date.</p>
          <p><strong>Contact:</strong> ${hospitalInfo.phone} | ${hospitalInfo.email}</p>
          <p style="text-align: center; margin-top: 1rem;">
            <strong>${hospitalInfo.name}</strong> | ${hospitalInfo.taxId} | Generated on ${formatDate(new Date().toISOString())}
          </p>
        </div>
      </div>
    `;
  };

  const getSimplifiedPrintStyles = () => {
    return `
      @page {
        size: A4;
        margin: 0.5in;
      }
      
      body {
        font-family: Arial, sans-serif;
        font-size: 12px;
        line-height: 1.4;
        color: #333;
        margin: 0;
        padding: 0;
      }
      
      .print-container {
        max-width: 100%;
        margin: 0 auto;
      }
      
      .header {
        display: table;
        width: 100%;
        margin-bottom: 1rem;
      }
      
      .header-left, .header-right {
        display: table-cell;
        vertical-align: top;
      }
      
      .header-left {
        width: 60%;
      }
      
      .header-right {
        width: 40%;
        text-align: right;
      }
      
      h1 {
        font-size: 18px;
        margin: 0 0 0.5rem 0;
        color: #2563eb;
      }
      
      h2 {
        font-size: 16px;
        margin: 0 0 0.5rem 0;
        color: #2563eb;
      }
      
      h3 {
        font-size: 14px;
        margin: 1rem 0 0.5rem 0;
        color: #374151;
      }
      
      p {
        margin: 0.25rem 0;
      }
      
      .status-badge {
        display: inline-block;
        padding: 0.25rem 0.5rem;
        border: 1px solid #ccc;
        border-radius: 0.25rem;
        font-size: 10px;
        font-weight: bold;
        margin-top: 0.5rem;
      }
      
      .info-section {
        display: table;
        width: 100%;
        margin: 1rem 0;
      }
      
      .info-box {
        display: table-cell;
        vertical-align: top;
        width: 33.33%;
        padding-right: 1rem;
        border: 1px solid #ddd;
        padding: 0.75rem;
        margin-right: 0.5rem;
      }
      
      .info-box:last-child {
        padding-right: 0;
        margin-right: 0;
      }
      
      table {
        width: 100%;
        border-collapse: collapse;
        margin: 0.5rem 0;
      }
      
      th, td {
        border: 1px solid #ccc;
        padding: 0.5rem;
        text-align: left;
      }
      
      th {
        background-color: #f8f9fa;
        font-weight: bold;
        font-size: 11px;
      }
      
      td {
        font-size: 11px;
      }
      
      .summary-section {
        text-align: right;
        margin: 1rem 0;
      }
      
      .summary-table {
        width: 300px;
        margin-left: auto;
      }
      
      .footer {
        margin-top: 2rem;
      }
      
      hr {
        border: none;
        border-top: 1px solid #ccc;
        margin: 1rem 0;
      }
    `;
  };

  const handleDownloadPDF = async () => {
    const element = invoiceRef.current;
    if (!element) {
      alert('Invoice content not found. Please try again.');
      return;
    }

    try {
      const canvas = await html2canvas(element, {
        scale: 1.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        windowWidth: 1200,
        windowHeight: 1600,
        onclone: (clonedDoc) => {
          const statusIndicators = clonedDoc.querySelectorAll('.status-indicator');
          statusIndicators.forEach((el) => el.style.display = 'none');
          
          const noPrintElements = clonedDoc.querySelectorAll('.no-print');
          noPrintElements.forEach((el) => el.style.display = 'none');
          
          clonedDoc.body.style.fontFamily = 'Arial, sans-serif';
          clonedDoc.body.style.backgroundColor = '#ffffff';
        },
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Invoice-${billing.bill_number || billing.id}.pdf`);
    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF. Please try again or use the print option.');
    }
  };

  const getStatusConfig = (status) => {
    switch (status?.toLowerCase()) {
      case "paid":
        return {
          color: "text-green-700 bg-green-50 border-green-200",
          text: "PAID",
          icon: CheckCircleIcon
        };
      case "pending":
        return {
          color: "text-yellow-700 bg-yellow-50 border-yellow-200",
          text: "PENDING",
          icon: ClockIcon
        };
      case "partially_paid":
        return {
          color: "text-blue-700 bg-blue-50 border-blue-200",
          text: "PARTIALLY PAID",
          icon: BanknotesIcon
        };
      case "overdue":
        return {
          color: "text-red-700 bg-red-50 border-red-200",
          text: "OVERDUE",
          icon: ExclamationTriangleIcon
        };
      case "cancelled":
        return {
          color: "text-gray-700 bg-gray-50 border-gray-200",
          text: "CANCELLED",
          icon: XMarkIcon
        };
      default:
        return {
          color: "text-yellow-700 bg-yellow-50 border-yellow-200",
          text: "PENDING",
          icon: ClockIcon
        };
    }
  };

  const statusConfig = getStatusConfig(billing.status);
  const StatusIcon = statusConfig.icon;

  // Calculate totals
  const subtotalAmount = parseFloat(billing.amount || 0);
  const insuranceCoverage = parseFloat(billing.insurance_covered_amount || 0);
  const paidAmount = parseFloat(billing.paid_amount || 0);
  const outstandingAmount = subtotalAmount - insuranceCoverage - paidAmount;

  // Get billing items or create legacy items
  const billingItems = billing.items || [];
  const hasItems = billingItems.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-5xl max-h-[95vh] rounded-lg shadow-2xl flex flex-col overflow-hidden print:shadow-none"
      >
        {/* Header */}
        <div className="no-print bg-green-50 px-4 py-3 border-b border-green-200 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded border border-green-200">
                <span className="inline-block h-4 w-4 text-green-600 text-center font-bold">#</span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-green-700 capitalize truncate">{hospitalInfo.name}</h3>
                <p className="text-xs text-gray-600">{hospitalInfo.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-green-700 bg-white border border-green-200 rounded hover:bg-green-50 transition-colors"
                title="Print Invoice"
              >
                <PrinterIcon className="h-3 w-3" />
                Print
              </button>
              <button
                onClick={handleDownloadPDF}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-green-700 bg-white border border-green-200 rounded hover:bg-green-50 transition-colors"
                title="Download as PDF"
              >
                <ArrowDownTrayIcon className="h-3 w-3" />
                PDF
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-green-100 rounded transition-colors"
                title="Close Invoice"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="flex-1 overflow-y-auto bg-gray-50 print:bg-white">
          <div ref={invoiceRef} className="print-container p-6 max-w-5xl mx-auto bg-white print:p-0">
            
            {/* Provider Header */}
            <div className="border-b-2 border-green-600 pb-4 mb-6 print:pb-2 print:mb-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h1 className="text-xl font-bold text-green-700 mb-1 print:text-lg capitalize truncate">{hospitalInfo.name}</h1>
                  <p className="text-sm text-green-600 mb-3 print:text-xs print:mb-1">{hospitalInfo.description}</p>
                  <div className="text-xs text-gray-600 space-y-1 print:space-y-0">
                    <div className="icon-text">
                      <MapPinIcon className="w-3 h-3 inline mr-1 text-green-600" />
                      <span>{hospitalInfo.address}</span>
                    </div>
                    <div className="icon-text">
                      <PhoneIcon className="w-3 h-3 inline mr-1 text-green-600" />
                      <span>{hospitalInfo.phone}</span>
                    </div>
                    <div className="icon-text">
                      <EnvelopeIcon className="w-3 h-3 inline mr-1 text-green-600" />
                      <span>{hospitalInfo.email}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right print:text-left print:mt-4">
                  <h2 className="text-xl font-bold text-green-700 mb-3 print:text-lg">MEDICAL INVOICE</h2>
                  <div className="space-y-1 text-xs">
                    <div>
                      <span className="text-gray-600">Invoice #: </span>
                      <span className="font-mono font-bold text-gray-800">
                        {billing.bill_number || `INV-${String(billing.id).padStart(6, '0')}`}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Issue Date: </span>
                      <span className="font-medium text-gray-800">
                        {formatDate(billing.created_at)}
                      </span>
                    </div>
                    <div className="pt-2">
                      <div className={`status-badge ${statusConfig.color} px-3 py-1 rounded-full text-xs flex items-center gap-1 print:inline-block`}>
                        <StatusIcon className="h-3 w-3 print:hidden" />
                        <span>{statusConfig.text}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Patient and Service Information */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Patient Information */}
              <div className="border border-green-200 rounded-lg p-4 print:border-gray-300 print:rounded-none">
                <h3 className="text-sm font-semibold text-green-700 mb-3 print:text-xs">
                  <UserIcon className="h-4 w-4 inline mr-1 print:hidden" />
                  Patient Information
                </h3>
                <div className="space-y-2 text-xs print:space-y-1">
                  <div>
                    <span className="text-gray-600 block">Full Name</span>
                    <span className="text-gray-900 font-semibold">
                      {billing.patient_name || `${billing.patient?.first_name || ''} ${billing.patient?.last_name || ''}`.trim() || "Patient Name"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 block">Phone</span>
                    <span className="text-gray-900 font-medium">
                      {billing.patient_phone || billing.patient?.phone_number || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 block">Email</span>
                    <span className="text-gray-900 font-medium">
                      {billing.patient_email || billing.patient?.email || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 block">Address</span>
                    <span className="text-gray-900 font-medium">
                      {billing.patient_address || billing.patient?.address || "N/A"}
                    </span>
                  </div>
                  {billing.patient_dob && (
                    <div>
                      <span className="text-gray-600 block">Date of Birth</span>
                      <span className="text-gray-900 font-medium">
                        {formatDate(billing.patient_dob)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Provider Information */}
              <div className="border border-green-200 rounded-lg p-4 print:border-gray-300 print:rounded-none">
                <h3 className="text-sm font-semibold text-green-700 mb-3 print:text-xs">
                  <IdentificationIcon className="h-4 w-4 inline mr-1 print:hidden" />
                  Healthcare Provider
                </h3>
                <div className="space-y-2 text-xs print:space-y-1">
                  <div>
                    <span className="text-gray-600 block">Attending Physician</span>
                    <span className="text-gray-900 font-semibold">
                      {billing.doctor_name || billing.appointment_details?.doctor || (billing.doctor ? `Dr. ${billing.doctor.first_name} ${billing.doctor.last_name}`.trim() : "Dr. Medical Professional")}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 block">Department</span>
                    <span className="text-gray-900 font-medium">
                      {billing.appointment_details?.department || billing.department || "General Medicine"}
                      {billing.department_head && ` (Head: ${billing.department_head})`}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 block">Service Type</span>
                    <span className="text-gray-900 font-medium">
                      {billing.appointment_details?.service || billing.service_type || "Consultation"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Insurance Information */}
              <div className="border border-green-200 rounded-lg p-4 print:border-gray-300 print:rounded-none">
                <h3 className="text-sm font-semibold text-green-700 mb-3 print:text-xs">
                  <ShieldCheckIcon className="h-4 w-4 inline mr-1 print:hidden" />
                  Insurance Information
                </h3>
                <div className="space-y-2 text-xs print:space-y-1">
                  <div>
                    <span className="text-gray-600 block">Insurance Provider</span>
                    <span className="text-gray-900 font-semibold">
                      {billing.insurance_provider_name || "Self-Pay"}
                    </span>
                  </div>
                  {billing.insurance_policy_number && (
                    <div>
                      <span className="text-gray-600 block">Policy Number</span>
                      <span className="text-gray-900 font-medium">
                        {billing.insurance_policy_number}
                      </span>
                    </div>
                  )}
                  {billing.insurance_authorization && (
                    <div>
                      <span className="text-gray-600 block">Authorization #</span>
                      <span className="text-gray-900 font-medium">
                        {billing.insurance_authorization}
                      </span>
                    </div>
                  )}
                  {insuranceCoverage > 0 && (
                    <div>
                      <span className="text-gray-600 block">Coverage Amount</span>
                      <span className="text-green-700 font-semibold">
                        {formatCurrency(insuranceCoverage)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Service Details */}
            {billing.appointment_details && (
              <div className="mb-6 print:mb-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 print:bg-gray-100 print:border-gray-300 print:rounded-none">
                  <h3 className="text-sm font-semibold text-blue-700 mb-3 print:text-xs print:text-gray-800">
                    <CalendarIcon className="h-4 w-4 inline mr-1 print:hidden" />
                    Service Details
                  </h3>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs print:block print:space-y-1">
                    <div className="print:inline print:mr-4">
                      <span className="text-blue-600 block print:text-gray-600 print:inline">Service Date: </span>
                      <span className="text-blue-900 font-semibold print:text-gray-900 print:inline">
                        {formatDate(billing.appointment_details.date)}
                      </span>
                    </div>
                    <div className="print:inline print:mr-4">
                      <span className="text-blue-600 block print:text-gray-600 print:inline">Time: </span>
                      <span className="text-blue-900 font-semibold print:text-gray-900 print:inline">
                        {formatTime(billing.appointment_details.time)}
                      </span>
                    </div>
                    <div className="print:inline print:mr-4">
                      <span className="text-blue-600 block print:text-gray-600 print:inline">Duration: </span>
                      <span className="text-blue-900 font-semibold print:text-gray-900 print:inline">
                        {billing.appointment_details.duration || "30 minutes"}
                      </span>
                    </div>
                    <div className="print:inline">
                      <span className="text-blue-600 block print:text-gray-600 print:inline">Location: </span>
                      <span className="text-blue-900 font-semibold print:text-gray-900 print:inline">
                        {billing.appointment_details.location || "Main Facility"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Itemized Services */}
            <div className="mb-6 print:mb-4">
              <h3 className="text-sm font-semibold text-green-700 mb-3 print:text-xs">
                <DocumentDuplicateIcon className="h-4 w-4 inline mr-1 print:hidden" />
                Itemized Services & Charges
              </h3>

              <div className="border border-green-200 rounded-lg overflow-hidden print:border-gray-300 print:rounded-none">
                <table className="w-full">
                  <thead>
                    <tr className="bg-green-50 print:bg-gray-100">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-green-700 uppercase print:text-gray-800">
                        Description
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-green-700 uppercase w-20 print:text-gray-800">
                        Qty
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-green-700 uppercase w-24 print:text-gray-800">
                        Unit Price
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-green-700 uppercase w-24 print:text-gray-800">
                        Discount
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-green-700 uppercase w-20 print:text-gray-800">
                        Tax %
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-green-700 uppercase w-28 print:text-gray-800">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-green-100 print:divide-gray-200">
                    {hasItems ? (
                      billingItems.map((item, index) => {
                        const quantity = parseFloat(item.quantity || 1);
                        const unitPrice = parseFloat(item.unit_price || 0);
                        const discount = parseFloat(item.discount || 0);
                        const taxRate = parseFloat(item.tax_rate || 0);

                        const subtotal = quantity * unitPrice;
                        const discountedAmount = subtotal - discount;
                        const taxAmount = (discountedAmount * taxRate) / 100;
                        const totalAmount = discountedAmount + taxAmount;

                        return (
                          <tr key={index} className="hover:bg-green-50 print:hover:bg-transparent">
                            <td className="px-4 py-3 text-xs text-gray-800">
                              {item.description}
                              {item.code && (
                                <div className="text-xs text-gray-500">Code: {item.code}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-800 text-center font-medium">
                              {quantity}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-800 text-right font-medium">
                              {formatCurrency(unitPrice)}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-800 text-right font-medium">
                              {discount > 0 ? `-${formatCurrency(discount)}` : '-'}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-800 text-right font-medium">
                              {taxRate > 0 ? `${taxRate}%` : '-'}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-900 text-right font-semibold">
                              {formatCurrency(totalAmount)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr className="hover:bg-green-50 print:hover:bg-transparent">
                        <td className="px-4 py-3 text-xs text-gray-800">
                          Medical Services
                          <div className="text-xs text-gray-500">General medical consultation and treatment</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-800 text-center font-medium">1</td>
                        <td className="px-4 py-3 text-xs text-gray-800 text-right font-medium">
                          {formatCurrency(billing.amount)}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-800 text-right font-medium">-</td>
                        <td className="px-4 py-3 text-xs text-gray-800 text-right font-medium">-</td>
                        <td className="px-4 py-3 text-xs text-gray-900 text-right font-semibold">
                          {formatCurrency(billing.amount)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Payment Breakdown */}
              <div>
                {billing.description && (
                  <div className="mb-4">
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 print:bg-white print:border-gray-300 print:rounded-none">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2 print:text-xs">Notes</h4>
                      <p className="text-xs text-gray-600 leading-relaxed">{billing.description}</p>
                    </div>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 print:bg-white print:border-gray-300 print:rounded-none">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 print:text-xs print:text-gray-800">Payment Terms & Information</h4>
                  <div className="text-xs text-blue-800 print:text-gray-600">
                    <p className="text-xs">• Payment is due within 30 days of service date</p>
                    <p className="text-xs">• Late fees may apply to overdue accounts</p>
                    <p className="text-xs">• Payment methods accepted: Cash, Check, Credit Card, Insurance</p>
                    <p className="text-xs">• For questions, contact at {hospitalInfo.email}</p>
                    <p className="text-xs">• Please retain this invoice for your insurance records</p>
                  </div>
                </div>
              </div>

              {/* Financial Summary */}
              <div>
                <div className="border border-green-200 rounded-lg overflow-hidden print:border-gray-300 print:rounded-none">
                  <div className="bg-green-50 px-4 py-3 border-b border-green-200 print:bg-gray-100 print:border-gray-300">
                    <h4 className="text-sm font-semibold text-green-700 print:text-xs print:text-gray-800">
                      <BanknotesIcon className="h-4 w-4 inline mr-1 print:hidden" />
                      Payment Summary
                    </h4>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="text-gray-900 font-medium">{formatCurrency(subtotalAmount)}</span>
                    </div>

                    {insuranceCoverage > 0 && (
                      <div className="flex justify-between text-sm border-t pt-2">
                        <span className="text-gray-600">
                          <ShieldCheckIcon className="h-3 w-3 inline mr-1 print:hidden" />
                          Insurance Coverage
                        </span>
                        <span className="text-green-700 font-medium">
                          -{formatCurrency(insuranceCoverage)}
                        </span>
                      </div>
                    )}

                    {paidAmount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">
                          <CheckCircleIcon className="h-3 w-3 inline mr-1 print:hidden" />
                          Amount Paid
                        </span>
                        <span className="text-green-700 font-medium">
                          -{formatCurrency(paidAmount)}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-green-200 pt-3">
                      <div className="flex justify-between items-center">
                        <span className="text-base font-bold text-green-700 print:text-gray-900">Balance Due</span>
                        <span className="text-lg font-bold text-green-700 print:text-gray-900">
                          {formatCurrency(Math.max(outstandingAmount, 0))}
                        </span>
                      </div>
                      {outstandingAmount <= 0 && (
                        <div className="text-xs text-green-600 text-right mt-1 print:text-gray-600">
                          ✓ Paid in Full
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-green-200 pt-4 mt-6 print:border-gray-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                  <h4 className="text-sm font-semibold text-green-700 mb-2 print:text-xs print:text-gray-800">Important Information</h4>
                  <div className="text-xs text-gray-600">
                    <p className="text-xs">• This is an official medical invoice</p>
                    <p className="text-xs">• Keep this document for your insurance and tax records</p>
                    <p className="text-xs">• All services provided by licensed healthcare professionals</p>
                    <p className="text-xs">• Payment confirmation will be provided upon receipt</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-green-700 mb-2 print:text-xs print:text-gray-800">Contact Information</h4>
                  <div className="text-xs text-gray-600">
                    <p className="text-xs">
                      <PhoneIcon className="h-3 w-3 inline mr-1 print:hidden" />
                      <span>{hospitalInfo.phone}</span>
                    </p>
                    <p className="text-xs">
                      <EnvelopeIcon className="h-3 w-3 inline mr-1 print:hidden" />
                      <span>{hospitalInfo.email}</span>
                    </p>
                    <p className="text-xs">
                      <BuildingOffice2Icon className="h-3 w-3 inline mr-1 print:hidden" />
                      {hospitalInfo.website}
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-center pt-3 border-t border-green-200 print:border-gray-300">
                <div className="text-xs text-gray-600">
                  <p className="font-semibold text-xs capitalize truncate">{hospitalInfo.name}</p>
                  <p className="text-xs">Professional Healthcare Services • {hospitalInfo.taxId}</p>
                  <p className="text-gray-500 text-xs">
                    This invoice was generated on {formatDate(new Date().toISOString())} • Invoice #{billing.bill_number || billing.id}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicalInvoice;