
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export const generatePDF = async (elementId, filename, options = {}) => {
  try {
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error('Element not found');
    }

    // Default options
    const defaultOptions = {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      ...options
    };

    // Generate canvas from HTML
    const canvas = await html2canvas(element, defaultOptions);
    const imgData = canvas.toDataURL('image/png');

    // Calculate PDF dimensions
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    let heightLeft = imgHeight;
    let position = 0;

    // Add first page
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    // Add additional pages if needed
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    // Save the PDF
    pdf.save(filename);
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

export const printPDF = (elementId) => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error('Element not found');
    return;
  }

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print Document</title>
        <style>
          body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
          @media print {
            body { margin: 0; padding: 0; }
            @page { margin: 0.5in; }
          }
        </style>
      </head>
      <body>
        ${element.innerHTML}
      </body>
    </html>
  `);
  
  printWindow.document.close();
  printWindow.focus();
  
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 500);
};

export const downloadPrescriptionPDF = async (prescription, patient, hospital) => {
  const filename = `Prescription_${prescription.prescription_number || 'Unknown'}_${new Date().toISOString().split('T')[0]}.pdf`;
  return generatePDF('prescription-pdf', filename);
};

export const downloadLabResultPDF = async (labResult, patient, hospital) => {
  const filename = `LabReport_${labResult.test_code || 'Unknown'}_${new Date().toISOString().split('T')[0]}.pdf`;
  return generatePDF('lab-result-pdf', filename);
};

export const downloadBillingPDF = async (billing, patient, hospital) => {
  const filename = `Invoice_${billing.invoice_number || billing.id}_${new Date().toISOString().split('T')[0]}.pdf`;
  return generatePDF('billing-pdf', filename);
};
