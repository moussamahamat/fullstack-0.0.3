import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Utility function to format dates
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return 'Invalid Date';
  }
};

// Utility function to format dates with time
const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Invalid Date';
  }
};

// Utility function to format names
const formatName = (firstName, lastName) => {
  const fullName = [firstName, lastName]
    .filter((name) => name && typeof name === 'string')
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(' ');
  return fullName || 'N/A';
};

// Helper function to add medical sections to PDF
const addMedicalSection = (doc, sectionTitle, data, startY, tableData) => {
  // Check if we need a new page
  if (startY > 250) {
    doc.addPage();
    startY = 20;
  }
  
  // Section heading
  doc.setFontSize(14);
  doc.setTextColor(5, 150, 105);
  doc.text(sectionTitle, 20, startY);
  
  // Determine column configuration based on number of columns
  const columnCount = tableData[0].length;
  let columnStyles = {};
  
  if (columnCount === 4) {
    columnStyles = {
      0: { cellWidth: 20 },
      1: { cellWidth: 18 },
      2: { cellWidth: 15 },
      3: { cellWidth: 15 }
    };
  } else if (columnCount === 5) {
    columnStyles = {
      0: { cellWidth: 14 },
      1: { cellWidth: 14 },
      2: { cellWidth: 14 },
      3: { cellWidth: 14 },
      4: { cellWidth: 14 }
    };
  } else {
    // Default fallback - ensure total width stays under 80 units
    const cellWidth = Math.floor(80 / columnCount);
    for (let i = 0; i < columnCount; i++) {
      columnStyles[i] = { cellWidth: cellWidth };
    }
  }
  
  // Add the table with automatic width calculation
  autoTable(doc, {
    head: [tableData[0]],
    body: tableData.slice(1),
    startY: startY + 10,
    tableWidth: 'auto',
    tableLineWidth: 0.1,
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
      overflow: 'linebreak',
      cellWidth: 'wrap'
    },
    bodyStyles: {
      fontSize: 8,
      overflow: 'linebreak',
      cellWidth: 'wrap'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    margin: { left: 10, right: 10 }
  });
  
  return doc.lastAutoTable.finalY + 20;
};

// Export Patient Historical List to PDF
export const exportHistoricalListToPDF = (records, searchTerm = '') => {
  try {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(5, 150, 105); // Emerald color
    doc.text('MediCore Healthcare Management System', 20, 20);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('Patient Medical History Report', 20, 35);
    
    // Report metadata
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`, 20, 45);
    
    if (searchTerm) {
      doc.text(`Search Term: ${searchTerm}`, 20, 50);
    }
    
    doc.text(`Total Records: ${records.length}`, 20, searchTerm ? 55 : 50);
    
    // Prepare table data
    const tableColumns = [
      'Patient Name',
      'Latest Visit',
      'Prescriptions',
      'Lab Results',
      'Allergies',
      'Chronic Conditions',
      'Surgeries',
      'Vital Signs',
      'Family History'
    ];
    
    const tableData = records.map(record => [
      formatName(record.first_name, record.last_name),
      formatDate(record.latest_appointment_date),
      record.prescriptions_count || '0',
      record.lab_results_count || '0',
      record.allergies_count || '0',
      record.chronic_conditions_count || '0',
      record.surgical_history_count || '0',
      record.vital_signs_count || '0',
      record.family_history_count || '0'
    ]);
    
    // Add table
    autoTable(doc, {
      head: [tableColumns],
      body: tableData,
      startY: searchTerm ? 65 : 60,
      headStyles: {
        fillColor: [5, 150, 105], // Emerald color
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 9,
        textColor: [0, 0, 0]
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      margin: { left: 10, right: 10 },
      tableWidth: 'auto',
      columnStyles: {
        0: { cellWidth: 'wrap' }, // Patient Name
        1: { cellWidth: 'wrap' }, // Latest Visit
        2: { cellWidth: 'wrap' }, // Prescriptions
        3: { cellWidth: 'wrap' }, // Lab Results
        4: { cellWidth: 'wrap' }, // Allergies
        5: { cellWidth: 'wrap' }, // Chronic Conditions
        6: { cellWidth: 'wrap' }, // Surgeries
        7: { cellWidth: 'wrap' }, // Vital Signs
        8: { cellWidth: 'wrap' }  // Family History
      }
    });
    
    // Footer
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('This report contains confidential patient information. Handle according to HIPAA guidelines.', 20, finalY);
    doc.text('Generated by MediCore Healthcare Management System', 20, finalY + 10);
    
    // Clean page numbering - avoid conflicts
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      // Clear any existing text in footer area first
      doc.setDrawColor(255, 255, 255);
      doc.setFillColor(255, 255, 255);
      doc.rect(doc.internal.pageSize.width - 50, doc.internal.pageSize.height - 20, 50, 20, 'F');
      // Add clean page number
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 35, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    const fileName = `patient-history-report-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    return false;
  }
};

// Export Medical Records List to PDF
export const exportMedicalRecordsToPDF = (records, searchTerm = '') => {
  try {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(5, 150, 105); // Emerald color
    doc.text('MediCore Healthcare Management System', 20, 20);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('Medical Records Report', 20, 35);
    
    // Report metadata
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`, 20, 45);
    
    if (searchTerm) {
      doc.text(`Search Term: ${searchTerm}`, 20, 50);
    }
    
    doc.text(`Total Records: ${records.length}`, 20, searchTerm ? 55 : 50);
    
    // Prepare table data
    const tableColumns = [
      'Patient Name',
      'Family History',
      'Latest Visit',
      'Medications',
      'Lab Count',
      'Vitals',
      'Allergies',
      'Chronic Conditions',
      'Surgeries'
    ];
    
    const tableData = records.map(record => [
      formatName(record.first_name, record.last_name),
      record.family_history_count || '0',
      formatDate(record.latest_appointment_date),
      record.prescriptions_count || '0',
      record.lab_results_count || '0',
      record.vital_signs_count || '0',
      record.allergies_count || '0',
      record.chronic_conditions_count || '0',
      record.surgical_history_count || '0'
    ]);
    
    // Add table
    autoTable(doc, {
      head: [tableColumns],
      body: tableData,
      startY: searchTerm ? 65 : 60,
      headStyles: {
        fillColor: [5, 150, 105], // Emerald color
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 9,
        textColor: [0, 0, 0]
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      margin: { left: 10, right: 10 },
      tableWidth: 'auto',
      columnStyles: {
        0: { cellWidth: 'wrap' }, // Patient Name
        1: { cellWidth: 'wrap' }, // Family History
        2: { cellWidth: 'wrap' }, // Latest Visit
        3: { cellWidth: 'wrap' }, // Medications
        4: { cellWidth: 'wrap' }, // Lab Count
        5: { cellWidth: 'wrap' }, // Vitals
        6: { cellWidth: 'wrap' }, // Allergies
        7: { cellWidth: 'wrap' }, // Chronic Conditions
        8: { cellWidth: 'wrap' }  // Surgeries
      }
    });
    
    // Footer
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('This report contains confidential patient information. Handle according to HIPAA guidelines.', 20, finalY);
    doc.text('Generated by MediCore Healthcare Management System', 20, finalY + 10);
    
    // Clean page numbering - avoid conflicts
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      // Clear any existing text in footer area first
      doc.setDrawColor(255, 255, 255);
      doc.setFillColor(255, 255, 255);
      doc.rect(doc.internal.pageSize.width - 50, doc.internal.pageSize.height - 20, 50, 20, 'F');
      // Add clean page number
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 35, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    const fileName = `medical-records-report-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    return false;
  }
};

// Export detailed medical record to PDF
export const exportDetailedMedicalRecordToPDF = (record) => {
  try {
    // Simple debug to see what data is available
    console.log('PDF Export - Available data sections:');
    ['prescriptions', 'appointments', 'lab_results', 'allergies', 'chronic_conditions', 'surgical_history', 'vital_signs', 'family_history'].forEach(key => {
      if (record[key] && Array.isArray(record[key]) && record[key].length > 0) {
        console.log(`✓ ${key}: ${record[key].length} items`);
      }
    });
    if (record.insurance_provider) {
      console.log('✓ insurance_provider: Available');
    }
    
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(5, 150, 105);
    doc.text('MediCore Healthcare Management System', 20, 20);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('Detailed Medical Record', 20, 35);
    
    // Patient Information
    doc.setFontSize(14);
    doc.setTextColor(5, 150, 105);
    doc.text('Patient Information', 20, 55);
    
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    const patientInfo = [
      ['Patient Name:', formatName(record.first_name, record.last_name)],
      ['Record ID:', record.id?.toString() || 'N/A'],
      ['Date of Birth:', formatDate(record.date_of_birth)],
      ['Gender:', record.gender || 'N/A'],
      ['Phone:', record.phone_number || 'N/A'],
      ['Address:', record.address || 'N/A'],
      ['Latest Visit:', formatDate(record.latest_appointment_date)],
      ['Generated:', new Date().toLocaleDateString('en-US')]
    ];
    
    let currentY = 65;
    patientInfo.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 20, currentY);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 80, currentY);
      currentY += 8;
    });
    
    // Medical Summary
    currentY += 15;
    doc.setFontSize(14);
    doc.setTextColor(5, 150, 105);
    doc.text('Medical Summary', 20, currentY);
    
    currentY += 10;
    const summaryData = [
      ['Total Prescriptions', record.prescriptions_count || '0'],
      ['Lab Results', record.lab_results_count || '0'],
      ['Known Allergies', record.allergies_count || '0'],
      ['Chronic Conditions', record.chronic_conditions_count || '0'],
      ['Surgical History', record.surgical_history_count || '0'],
      ['Vital Signs Records', record.vital_signs_count || '0'],
      ['Family History Records', record.family_history_count || '0']
    ];
    
    // Display summary as simple text instead of table to avoid width issues
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    let textY = currentY;
    
    summaryData.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label + ':', 20, textY);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 120, textY);
      textY += 8;
    });
    
    // Get the Y position after the summary text
    let nextY = textY + 20;
    
    // Add detailed medical information sections - Only show sections that have actual data
    
    // Helper function to check if an array has meaningful data
    const hasData = (arr) => arr && Array.isArray(arr) && arr.length > 0;
    
    // Helper function to extract any available text value from an object
    const extractValue = (obj, possibleFields) => {
      if (!obj) return '';
      for (let field of possibleFields) {
        if (obj[field] && obj[field] !== 'N/A' && obj[field] !== null && obj[field] !== undefined) {
          return obj[field].toString();
        }
      }
      return '';
    };
    
    // Display sections exactly as they appear in the medical record detail view
    const addDetailViewSection = (sectionTitle, data) => {
      if (nextY > 250) {
        doc.addPage();
        nextY = 20;
      }
      
      // Section header
      doc.setFontSize(14);
      doc.setTextColor(5, 150, 105);
      doc.text(sectionTitle, 20, nextY);
      nextY += 15;
      
      return nextY;
    };

    // Lab Results - match detail view format
    const addLabResults = (labResults) => {
      nextY = addDetailViewSection('Laboratory Results', labResults);
      
      labResults.forEach((lab, idx) => {
        if (nextY > 250) {
          doc.addPage();
          nextY = 20;
        }
        
        // Lab header
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(lab.test_code || `Lab Test #${idx + 1}`, 25, nextY);
        nextY += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`${formatDateTime(lab.created_at)} • ${lab.doctor_name}`, 25, nextY);
        nextY += 12;
        
        // Lab result items
        if (lab.lab_result_items && lab.lab_result_items.length > 0) {
          lab.lab_result_items.forEach(item => {
            // Check if we have enough space for the full item (estimated 15 lines)
            if (nextY > 240) {
              doc.addPage();
              nextY = 20;
            }
            
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'normal');
            const itemInfo = [
              item.lab_number ? `Lab Number: ${item.lab_number}` : null,
              item.test_name ? `Test: ${item.test_name}` : null,
              item.test_category ? `Category: ${item.test_category}` : null,
              item.result ? `Result: ${item.result}` : null,
              item.reference_range ? `Range: ${item.reference_range}` : null,
              item.unit ? `Unit: ${item.unit}` : null,
              item.priority ? `Priority: ${item.priority}` : null,
              `Abnormal: ${item.is_abnormal ? 'Yes' : 'No'}`,
              item.status ? `Status: ${item.status}` : null
            ].filter(info => info);
            
            itemInfo.forEach(info => {
              if (nextY > 275) {
                doc.addPage();
                nextY = 20;
              }
              const lines = doc.splitTextToSize(info, 160);
              lines.forEach(line => {
                doc.text(line, 30, nextY);
                nextY += 5;
              });
            });
            
            if (item.notes) {
              if (nextY > 260) {
                doc.addPage();
                nextY = 20;
              }
              nextY += 3;
              doc.setFont('helvetica', 'bold');
              doc.text('Notes:', 30, nextY);
              nextY += 5;
              doc.setFont('helvetica', 'normal');
              const noteLines = doc.splitTextToSize(item.notes, 150);
              noteLines.forEach(line => {
                if (nextY > 275) {
                  doc.addPage();
                  nextY = 20;
                }
                doc.text(line, 30, nextY);
                nextY += 5;
              });
            }
            
            nextY += 8; // Space between items
          });
        }
        nextY += 10; // Space between labs
      });
      
      return nextY;
    };

    // Prescriptions - match detail view format
    const addPrescriptions = (prescriptions) => {
      nextY = addDetailViewSection('Current Prescriptions', prescriptions);
      
      prescriptions.forEach((rx, idx) => {
        if (nextY > 250) {
          doc.addPage();
          nextY = 20;
        }
        
        // Prescription header
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(`Prescription #${rx.prescription_number || idx + 1}`, 25, nextY);
        nextY += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`${formatDateTime(rx.prescription_date)} • ${rx.doctor_name || 'Unknown Doctor'}`, 25, nextY);
        nextY += 8;
        
        // Status badges (text only)
        let statusInfo = [];
        if (rx.is_repeatable) statusInfo.push('Repeatable');
        if (rx.is_active !== undefined) statusInfo.push(rx.is_active ? 'Active' : 'Inactive');
        
        if (statusInfo.length > 0) {
          doc.setTextColor(0, 0, 0);
          doc.text(`Status: ${statusInfo.join(', ')}`, 25, nextY);
          nextY += 10;
        }
        
        // Medications
        if (rx.medications && rx.medications.length > 0) {
          rx.medications.forEach((med, medIdx) => {
            // Check if we have enough space for the full medication (estimated 20 lines)
            if (nextY > 230) {
              doc.addPage();
              nextY = 20;
            }
            
            doc.setFont('helvetica', 'bold');
            doc.text(`${med.medication}`, 30, nextY);
            nextY += 8;
            
            // Medication status
            let medStatus = [];
            if (med.is_active !== undefined) medStatus.push(med.is_active ? 'Active' : 'Inactive');
            if (med.is_chronic !== undefined) medStatus.push(med.is_chronic ? 'Chronic' : 'Acute');
            
            if (medStatus.length > 0) {
              doc.setFont('helvetica', 'normal');
              doc.text(`Status: ${medStatus.join(', ')}`, 30, nextY);
              nextY += 6;
            }
            
            // Medication details
            doc.setFont('helvetica', 'normal');
            const medInfo = [
              med.dosage ? `Dosage: ${med.dosage}` : null,
              med.frequency ? `Frequency: ${med.frequency}` : null,
              med.duration_days ? `Duration: ${med.duration_days} days` : null,
              med.start_date ? `Start Date: ${formatDate(med.start_date)}` : null
            ].filter(info => info);
            
            medInfo.forEach(info => {
              if (nextY > 275) {
                doc.addPage();
                nextY = 20;
              }
              doc.text(info, 30, nextY);
              nextY += 5;
            });
            
            if (med.instructions) {
              if (nextY > 260) {
                doc.addPage();
                nextY = 20;
              }
              nextY += 3;
              doc.setFont('helvetica', 'bold');
              doc.text('Instructions:', 30, nextY);
              nextY += 5;
              doc.setFont('helvetica', 'normal');
              const instructionLines = doc.splitTextToSize(med.instructions, 150);
              instructionLines.forEach(line => {
                if (nextY > 275) {
                  doc.addPage();
                  nextY = 20;
                }
                doc.text(line, 30, nextY);
                nextY += 5;
              });
            }
            
            nextY += 8; // Space between medications
          });
        }
        nextY += 10; // Space between prescriptions
      });
      
      return nextY;
    };

    // Allergies - match detail view format
    const addAllergies = (allergies) => {
      nextY = addDetailViewSection('Allergies & Reactions', allergies);
      
      allergies.forEach((allergyGroup, groupIdx) => {
        if (allergyGroup.allergy_items && allergyGroup.allergy_items.length > 0) {
          allergyGroup.allergy_items.forEach((allergy, idx) => {
            if (nextY > 250) {
              doc.addPage();
              nextY = 20;
            }
            
            // Date and doctor
            doc.setFontSize(10);
            doc.setTextColor(100, 100, 100);
            doc.text(formatDateTime(allergyGroup.created_at), 25, nextY);
            nextY += 6;
            doc.text(`Dr. ${allergyGroup.doctor_name}`, 25, nextY);
            nextY += 10;
            
            // Allergy details
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'normal');
            const allergyInfo = [
              `Allergy Name: ${allergy.allergy_name || '—'}`,
              `Type: ${allergy.allergy_type || '—'}`,
              `Severity: ${allergy.severity || '—'}`
            ];
            
            allergyInfo.forEach(info => {
              if (nextY > 275) {
                doc.addPage();
                nextY = 20;
              }
              doc.text(info, 30, nextY);
              nextY += 5;
            });
            
            if (allergy.reaction_description) {
              if (nextY > 260) {
                doc.addPage();
                nextY = 20;
              }
              nextY += 3;
              doc.setFont('helvetica', 'bold');
              doc.text('Reaction Description:', 30, nextY);
              nextY += 5;
              doc.setFont('helvetica', 'normal');
              const reactionLines = doc.splitTextToSize(allergy.reaction_description, 150);
              reactionLines.forEach(line => {
                if (nextY > 275) {
                  doc.addPage();
                  nextY = 20;
                }
                doc.text(line, 30, nextY);
                nextY += 5;
              });
            }
            
            if (allergy.notes) {
              if (nextY > 260) {
                doc.addPage();
                nextY = 20;
              }
              nextY += 3;
              doc.setFont('helvetica', 'bold');
              doc.text('Notes:', 30, nextY);
              nextY += 5;
              doc.setFont('helvetica', 'normal');
              const noteLines = doc.splitTextToSize(allergy.notes, 150);
              noteLines.forEach(line => {
                if (nextY > 275) {
                  doc.addPage();
                  nextY = 20;
                }
                doc.text(line, 30, nextY);
                nextY += 5;
              });
            }
            
            nextY += 10; // Space between allergies
          });
        }
      });
      
      return nextY;
    };

    // Vital Signs - match detail view format  
    const addVitalSigns = (vitalSigns) => {
      nextY = addDetailViewSection('Vital Signs', vitalSigns);
      
      vitalSigns.forEach((vital, idx) => {
        if (nextY > 250) {
          doc.addPage();
          nextY = 20;
        }
        
        // Vital signs header
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text('Vital Signs Record', 25, nextY);
        nextY += 8;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`${formatDateTime(vital.measurement_date)} • ${vital.recorded_by_name || "Medical Staff"}`, 25, nextY);
        nextY += 8;
        
        // Status
        doc.setTextColor(0, 0, 0);
        doc.text(`Status: ${vital.is_abnormal ? 'Abnormal' : 'Normal'}`, 25, nextY);
        nextY += 10;
        
        // Vital measurements
        const vitalInfo = [
          vital.temperature ? `Temperature: ${vital.temperature}°C` : null,
          vital.heart_rate ? `Heart Rate: ${vital.heart_rate} bpm` : null,
          vital.blood_pressure_systolic && vital.blood_pressure_diastolic ? 
            `Blood Pressure: ${vital.blood_pressure_systolic}/${vital.blood_pressure_diastolic}` : null,
          vital.respiratory_rate ? `Respiratory Rate: ${vital.respiratory_rate}/min` : null,
          vital.oxygen_saturation ? `O2 Saturation: ${vital.oxygen_saturation}%` : null,
          vital.weight && vital.height ? 
            `BMI: ${(vital.weight / ((vital.height / 100) ** 2)).toFixed(1)}` : null
        ].filter(info => info);
        
        doc.setFont('helvetica', 'normal');
        vitalInfo.forEach(info => {
          if (nextY > 275) {
            doc.addPage();
            nextY = 20;
          }
          doc.text(info, 30, nextY);
          nextY += 5;
        });
        
        if (vital.notes) {
          if (nextY > 260) {
            doc.addPage();
            nextY = 20;
          }
          nextY += 3;
          doc.setFont('helvetica', 'bold');
          doc.text('Notes:', 30, nextY);
          nextY += 5;
          doc.setFont('helvetica', 'normal');
          const noteLines = doc.splitTextToSize(vital.notes, 150);
          noteLines.forEach(line => {
            if (nextY > 275) {
              doc.addPage();
              nextY = 20;
            }
            doc.text(line, 30, nextY);
            nextY += 5;
          });
        }
        
        nextY += 10; // Space between vital records
      });
      
      return nextY;
    };

    // Insurance - match detail view format with regular text
    const addInsurance = (insurance) => {
      nextY = addDetailViewSection('Insurance Information', [insurance]);
      
      if (insurance) {
        // Check if we have enough space for all insurance info
        if (nextY > 240) {
          doc.addPage();
          nextY = 20;
        }
        
        const insuranceInfo = [
          insurance.insurance_company ? `Insurance Company: ${insurance.insurance_company}` : null,
          insurance.policy_number ? `Policy Number: ${insurance.policy_number}` : null,
          insurance.valid_from ? `Valid From: ${formatDate(insurance.valid_from)}` : null,
          insurance.valid_until ? `Valid Until: ${formatDate(insurance.valid_until)}` : null,
          insurance.coverage_percentage ? `Coverage Percentage: ${insurance.coverage_percentage}%` : null,
          insurance.max_coverage_amount ? `Max Coverage Amount: ${insurance.max_coverage_amount}` : null,
          `Status: ${insurance.is_valid_now ? 'Active' : 'Expired'}`
        ].filter(info => info);
        
        // Ensure normal text formatting (not bold)
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
        insuranceInfo.forEach(info => {
          if (nextY > 275) {
            doc.addPage();
            nextY = 20;
          }
          doc.text(info, 25, nextY);
          nextY += 6;
        });
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text('No insurance information available', 25, nextY);
        nextY += 6;
      }
      
      nextY += 10;
      return nextY;
    };
    
    // Display sections exactly as they appear in the detail view
    if (hasData(record.lab_results)) {
      nextY = addLabResults(record.lab_results);
    }
    
    if (hasData(record.prescriptions)) {
      nextY = addPrescriptions(record.prescriptions);
    }
    
    if (hasData(record.allergies)) {
      nextY = addAllergies(record.allergies);
    }
    
    if (hasData(record.vital_signs)) {
      nextY = addVitalSigns(record.vital_signs);
    }
    
    // Insurance Information Section - single object, not array
    if (record.insurance_provider) {
      nextY = addInsurance(record.insurance_provider);
    }
    
    // Recent Appointments Section
    if (record.appointments && record.appointments.length > 0) {
      const appointmentsStartY = nextY;
      
      doc.setFontSize(14);
      doc.setTextColor(5, 150, 105);
      doc.text('Recent Appointments', 20, appointmentsStartY);
      
      const appointmentData = record.appointments.slice(0, 5).map(apt => [
        formatDate(apt.date || apt.appointment_date),
        apt.service_type_name || apt.service_name || 'General Consultation', 
        apt.doctor_name || 'N/A',
        apt.status_display || apt.status || 'Scheduled'
      ]);
      
      // Display appointments as simple text instead of table to avoid width issues
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(5, 150, 105);
      doc.text('Date', 20, appointmentsStartY + 15);
      doc.text('Service', 60, appointmentsStartY + 15);
      doc.text('Doctor', 120, appointmentsStartY + 15);
      doc.text('Status', 160, appointmentsStartY + 15);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(9);
      
      let appointmentY = appointmentsStartY + 25;
      appointmentData.forEach(([date, service, doctor, status]) => {
        doc.text(date || 'N/A', 20, appointmentY);
        doc.text((service || 'N/A').substring(0, 15), 60, appointmentY);
        doc.text((doctor || 'N/A').substring(0, 15), 120, appointmentY);
        doc.text((status || 'N/A').substring(0, 10), 160, appointmentY);
        appointmentY += 10;
      });
      nextY = appointmentY + 10;
    }
    
    // Footer
    const finalY = nextY;
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('This report contains confidential patient information. Handle according to HIPAA guidelines.', 20, finalY);
    doc.text('Generated by MediCore Healthcare Management System', 20, finalY + 10);
    
    // Clean page numbering - avoid conflicts
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      // Clear any existing text in footer area first
      doc.setDrawColor(255, 255, 255);
      doc.setFillColor(255, 255, 255);
      doc.rect(doc.internal.pageSize.width - 50, doc.internal.pageSize.height - 20, 50, 20, 'F');
      // Add clean page number
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 35, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    const patientName = formatName(record.first_name, record.last_name).replace(/[^a-zA-Z0-9]/g, '-');
    const fileName = `medical-record-${patientName}-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error generating detailed PDF:', error);
    return false;
  }
};

// Export patient history detail to PDF
export const exportPatientHistoryToPDF = (patient) => {
  try {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(5, 150, 105);
    doc.text('MediCore Healthcare Management System', 20, 20);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('Patient History Report', 20, 35);
    
    // Patient Information
    doc.setFontSize(14);
    doc.setTextColor(5, 150, 105);
    doc.text('Patient Information', 20, 55);
    
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    const patientInfo = [
      ['Patient Name:', formatName(patient.first_name, patient.last_name)],
      ['Patient ID:', patient.id?.toString() || 'N/A'],
      ['Date of Birth:', formatDate(patient.date_of_birth)],
      ['Gender:', patient.gender || 'N/A'],
      ['Phone:', patient.phone_number || 'N/A'],
      ['Emergency Contact:', patient.emergency_contact || 'N/A'],
      ['Generated:', new Date().toLocaleDateString('en-US')]
    ];
    
    let currentY = 65;
    patientInfo.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 20, currentY);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 80, currentY);
      currentY += 8;
    });
    
    // Medical Overview
    currentY += 15;
    doc.setFontSize(14);
    doc.setTextColor(5, 150, 105);
    doc.text('Medical Overview', 20, currentY);
    
    currentY += 10;
    const medicalData = [
      ['Total Appointments', patient.appointments_count || '0'],
      ['Active Prescriptions', patient.prescriptions_count || '0'],
      ['Lab Results', patient.lab_results_count || '0'],
      ['Known Allergies', patient.allergies_count || '0'],
      ['Chronic Conditions', patient.chronic_conditions_count || '0'],
      ['Surgical Procedures', patient.surgical_history_count || '0']
    ];
    
    autoTable(doc, {
      body: medicalData,
      startY: currentY,
      showHead: false,
      tableWidth: 'auto',
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 'wrap' },
        1: { halign: 'center', cellWidth: 'wrap' }
      },
      bodyStyles: {
        fontSize: 10,
        overflow: 'linebreak'
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      margin: { left: 10, right: 10 }
    });
    
    // Footer
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('This report contains confidential patient information. Handle according to HIPAA guidelines.', 20, finalY);
    doc.text('Generated by MediCore Healthcare Management System', 20, finalY + 10);
    
    // Clean page numbering - avoid conflicts
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      // Clear any existing text in footer area first
      doc.setDrawColor(255, 255, 255);
      doc.setFillColor(255, 255, 255);
      doc.rect(doc.internal.pageSize.width - 50, doc.internal.pageSize.height - 20, 50, 20, 'F');
      // Add clean page number
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 35, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    const patientName = formatName(patient.first_name, patient.last_name).replace(/[^a-zA-Z0-9]/g, '-');
    const fileName = `patient-history-${patientName}-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error generating patient history PDF:', error);
    return false;
  }
};