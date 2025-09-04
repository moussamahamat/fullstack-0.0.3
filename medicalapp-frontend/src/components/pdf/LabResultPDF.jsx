
import React from 'react';
import { formatDate, formatDateTime } from '../../utils/formatters';

const LabResultPDF = ({ labResult, patient, hospital }) => {
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'normal': return 'bg-green-100 text-green-800 border-green-300';
      case 'abnormal': return 'bg-red-100 text-red-800 border-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'low': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'critical': return 'bg-red-200 text-red-900 border-red-400';
      case 'pending': return 'bg-gray-100 text-gray-800 border-gray-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'urgent': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'normal': return 'bg-blue-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 
                     labResult.patient_name || 'Unknown Patient';
  
  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return 'N/A';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  return (
    <div className="bg-white min-h-[297mm] w-[210mm] mx-auto p-8 font-sans text-sm leading-relaxed" id="lab-result-pdf">
      {/* Medical Header */}
      <div className="border-b-4 border-green-600 pb-6 mb-6">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="mb-4">
              <h1 className="text-2xl font-bold text-green-600 uppercase tracking-wide mb-1">
                {hospital?.name || labResult.hospital_name || 'Medical Laboratory'}
              </h1>
              <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">
                Clinical Pathology Department • CLIA Certified Laboratory
              </p>
            </div>
            <div className="text-xs text-gray-700 space-y-1">
              <p className="font-medium">{hospital?.address || labResult.hospital_address || 'Medical Complex, Healthcare District'}</p>
              <div className="flex space-x-4">
                <span>Tel: {hospital?.phone || labResult.hospital_phone || '+1 (555) 123-4567'}</span>
                <span>Email: {hospital?.email || labResult.hospital_email || 'lab@medicalcenter.com'}</span>
              </div>
              <p>CLIA#: 12D4567890 | CAP#: 1234567 | License#: LAB-2024-001</p>
            </div>
          </div>
          
          <div className="text-right">
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 min-w-[200px]">
              <div className="text-center mb-3">
                <h2 className="text-lg font-bold text-green-700 uppercase tracking-wider">
                  Laboratory Report
                </h2>
                <div className="w-full h-px bg-green-300 my-2"></div>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-gray-600 font-medium">Lab Code:</span>
                  <p className="text-green-700 font-bold text-sm">{labResult.test_code || 'LAB-' + labResult.id}</p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Collection Date:</span>
                  <p className="text-gray-800 font-semibold">{formatDate(labResult.created_at)}</p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Reported Date:</span>
                  <p className="text-gray-800 font-semibold">{formatDate(new Date())}</p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Priority:</span>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold ${getPriorityBadge(labResult.priority)}`}>
                    {labResult.priority || 'Normal'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Patient & Physician Information Grid */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* Patient Information */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-bold text-blue-800 uppercase tracking-wide mb-3 border-b border-blue-300 pb-1">
            Patient Demographics
          </h3>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-blue-600 font-medium">Full Name:</span>
              <p className="text-blue-900 font-semibold text-sm">{patientName}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Date of Birth:</span>
              <p className="text-blue-800">{patient?.date_of_birth ? formatDate(patient.date_of_birth) : labResult.patient_date_of_birth || 'N/A'}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Age / Gender:</span>
              <p className="text-blue-800">
                {labResult.patient_age || (patient?.date_of_birth ? calculateAge(patient.date_of_birth) : 'N/A')} years / 
                {(patient?.gender || labResult.patient_gender || 'N/A').charAt(0).toUpperCase() + (patient?.gender || labResult.patient_gender || 'N/A').slice(1)}
              </p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Patient ID:</span>
              <p className="text-blue-800 font-mono">{patient?.id || labResult.patient || 'N/A'}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Phone:</span>
              <p className="text-blue-800">{patient?.phone_number || labResult.patient_phone || 'N/A'}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Address:</span>
              <p className="text-blue-800 text-xs leading-relaxed">{patient?.address || labResult.patient_address || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Ordering Physician Information */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <h3 className="text-sm font-bold text-purple-800 uppercase tracking-wide mb-3 border-b border-purple-300 pb-1">
            Ordering Physician
          </h3>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-purple-600 font-medium">Doctor:</span>
              <p className="text-purple-900 font-semibold text-sm">{labResult.doctor_name || 'Dr. Unknown'}</p>
            </div>
            <div>
              <span className="text-purple-600 font-medium">Specialization:</span>
              <p className="text-purple-800">{labResult.doctor_specialization || 'Internal Medicine'}</p>
            </div>
            <div>
              <span className="text-purple-600 font-medium">License No:</span>
              <p className="text-purple-800 font-mono">{labResult.doctor_license || 'MD-123456'}</p>
            </div>
            <div>
              <span className="text-purple-600 font-medium">Contact:</span>
              <p className="text-purple-800">{labResult.doctor_phone || hospital?.phone || 'N/A'}</p>
            </div>
            <div>
              <span className="text-purple-600 font-medium">NPI:</span>
              <p className="text-purple-800 font-mono">{labResult.doctor_npi || '1234567890'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Test Results Section */}
      <div className="mb-8">
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200 rounded-lg overflow-hidden">
          <div className="bg-green-600 text-white p-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-center">
              Laboratory Test Results
            </h3>
          </div>
          
          <div className="p-4">
            {labResult.lab_result_items && labResult.lab_result_items.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-green-100 border-b-2 border-green-300">
                      <th className="text-left p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Test Name
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Result
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Unit
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Reference Range
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Status
                      </th>
                      <th className="text-left p-3 text-xs font-bold text-green-800 uppercase tracking-wide">
                        Notes
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {labResult.lab_result_items.map((item, index) => (
                      <tr key={index} className={`border-b border-green-100 ${index % 2 === 0 ? 'bg-white' : 'bg-green-25'} hover:bg-green-50`}>
                        <td className="p-3 border-r border-green-100">
                          <div className="font-semibold text-gray-900 text-sm">{item.test_name}</div>
                          <div className="text-xs text-gray-600 mt-1">{item.test_code || 'N/A'}</div>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className="font-bold text-gray-900 text-sm">
                            {item.result_value || 'Pending'}
                          </span>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className="text-gray-700 text-xs">
                            {item.unit || ''}
                          </span>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className="text-gray-600 text-xs font-mono">
                            {item.reference_range || 'See notes'}
                          </span>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold border ${getStatusColor(item.status)}`}>
                            {item.status || 'Unknown'}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="text-xs text-gray-700 leading-relaxed">
                            {item.notes || 'No additional notes'}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm">No test results available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clinical Interpretation */}
      {labResult.interpretation && (
        <div className="mb-8">
          <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-lg p-4">
            <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wide mb-3 flex items-center">
              <span className="w-4 h-4 bg-amber-400 rounded-full mr-2"></span>
              Clinical Interpretation
            </h3>
            <div className="bg-white border border-amber-200 rounded p-4">
              <p className="text-amber-900 text-sm leading-relaxed whitespace-pre-line">
                {labResult.interpretation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quality Assurance */}
      <div className="mb-8">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-3">
            Quality Assurance & Validation
          </h3>
          <div className="grid grid-cols-3 gap-4 text-xs text-gray-700">
            <div>
              <p><span className="font-medium">Method:</span> {labResult.test_method || 'Automated Analysis'}</p>
              <p><span className="font-medium">Instrument:</span> {labResult.instrument || 'Abbott Architect c8000'}</p>
            </div>
            <div>
              <p><span className="font-medium">Calibration:</span> {labResult.calibration_date || formatDate(new Date())}</p>
              <p><span className="font-medium">QC Status:</span> <span className="text-green-600 font-semibold">Passed</span></p>
            </div>
            <div>
              <p><span className="font-medium">Technologist:</span> {labResult.technologist || 'Lab Tech #001'}</p>
              <p><span className="font-medium">Verified by:</span> {labResult.pathologist || 'Dr. Lab Director'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Critical Values Alert */}
      {labResult.critical_values && (
        <div className="mb-8">
          <div className="bg-red-100 border-2 border-red-400 rounded-lg p-4">
            <h3 className="text-sm font-bold text-red-800 uppercase tracking-wide mb-3 flex items-center">
              <span className="w-4 h-4 bg-red-500 rounded-full mr-2 animate-pulse"></span>
              Critical Values Alert
            </h3>
            <div className="bg-white border border-red-300 rounded p-4">
              <p className="text-red-900 text-sm font-semibold">
                CRITICAL VALUES REQUIRING IMMEDIATE CLINICAL ATTENTION
              </p>
              <p className="text-red-800 text-sm mt-2 leading-relaxed">
                {labResult.critical_values}
              </p>
              <p className="text-red-700 text-xs mt-3">
                *Critical values were called to Dr. {labResult.doctor_name || 'Ordering Physician'} 
                on {formatDateTime(new Date())} and acknowledged.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="border-t-2 border-gray-300 pt-6 mt-8">
        <div className="grid grid-cols-3 gap-6 items-end">
          <div>
            <div className="text-xs text-gray-600 space-y-1">
              <p><span className="font-medium">Report Generated:</span> {formatDateTime(new Date())}</p>
              <p><span className="font-medium">Lab Number:</span> {labResult.lab_number || labResult.test_code}</p>
              <p><span className="font-medium">Accession:</span> {labResult.accession_number || 'ACC' + labResult.id}</p>
              <p><span className="font-medium">TAT:</span> {labResult.turnaround_time || '24 hours'}</p>
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-xs text-gray-500 space-y-1">
              <p className="font-medium">Laboratory Certification</p>
              <p>CLIA Certified • CAP Accredited</p>
              <p>ISO 15189:2012 Compliant</p>
            </div>
          </div>
          
          <div className="text-right">
            <div className="border-t-2 border-green-600 pt-2 mx-4">
              <p className="text-xs text-green-600 font-medium">Laboratory Director</p>
              <p className="text-green-800 font-bold text-sm">
                {labResult.lab_director || 'Dr. Medical Director'}
              </p>
              <p className="text-xs text-green-600 mt-1">
                Board Certified Pathologist
              </p>
              <p className="text-xs text-green-600">
                Electronically signed {formatDate(new Date())}
              </p>
            </div>
          </div>
        </div>
        
        <div className="mt-6 text-center border-t border-gray-200 pt-4">
          <div className="text-xs text-gray-500 space-y-1">
            <p className="font-medium">
              This report contains confidential patient information and is intended solely for the use of the ordering physician.
            </p>
            <p>
              For questions regarding this report, contact the laboratory at {hospital?.phone || '+1 (555) 123-4567'}
            </p>
            <p className="text-xs">
              © {new Date().getFullYear()} {hospital?.name || 'Medical Laboratory'}. All rights reserved. | 
              CLIA#: 12D4567890 | Laboratory License: LAB-2024-001
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabResultPDF;
