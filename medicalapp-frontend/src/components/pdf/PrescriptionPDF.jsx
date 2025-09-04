
import React from 'react';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { useGetHospitalsQuery } from '../../store/slices/hospitalApi';

const PrescriptionPDF = ({ prescription, patient, hospital }) => {
  const { data: hospitalsData = [] } = useGetHospitalsQuery();
  
  // Get hospital data - use provided hospital, or first available hospital, or fallback
  const defaultHospital = hospital || (Array.isArray(hospitalsData) ? hospitalsData[0] : hospitalsData?.results?.[0] || hospitalsData?.data?.[0]) || {};
  
  // Utility function to capitalize first letter
  const capitalizeFirst = (str) => {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  };
  
  const doctorName = prescription.doctor_name || 'Unknown Doctor';
  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  const prescriptionNumber = prescription.prescription_number || prescription.id || 'N/A';

  return (
    <div className="bg-white min-h-[297mm] w-[210mm] mx-auto p-8 font-sans text-sm leading-relaxed" id="prescription-pdf">
      {/* Medical Header */}
      <div className="border-b-4 border-blue-600 pb-6 mb-6">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="mb-4">
              <h1 className="text-2xl font-bold text-blue-600 uppercase tracking-wide mb-1">
                {defaultHospital?.name || 'Medical Center'}
              </h1>
              <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">
                Healthcare Provider • Licensed Medical Facility
              </p>
            </div>
            <div className="text-xs text-gray-700 space-y-1">
              <p className="font-medium">{capitalizeFirst(defaultHospital?.address) || 'Medical Center Address'}</p>
              <div className="flex space-x-4">
                <span>Tel: {defaultHospital?.phone || '+1 (555) 123-4567'}</span>
                <span>Email: {defaultHospital?.email || 'info@medicalcenter.com'}</span>
              </div>
              {defaultHospital?.website && (
                <p>Web: {defaultHospital.website}</p>
              )}
            </div>
          </div>
          
          <div className="text-right">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 min-w-[200px]">
              <div className="text-center mb-3">
                <h2 className="text-lg font-bold text-blue-700 uppercase tracking-wider">
                  PRESCRIPTION
                </h2>
                <div className="w-full h-px bg-blue-300 my-2"></div>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-gray-600 font-medium">Rx Number:</span>
                  <p className="text-blue-700 font-bold text-sm">{prescriptionNumber}</p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Date Issued:</span>
                  <p className="text-gray-800 font-semibold">{formatDate(prescription.prescription_date)}</p>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Valid Until:</span>
                  <p className="text-gray-800 font-semibold">
                    {formatDate(new Date(new Date(prescription.prescription_date).getTime() + 30 * 24 * 60 * 60 * 1000))}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Patient & Doctor Information Grid */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* Patient Information */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-3 border-b border-gray-300 pb-1">
            Patient Information
          </h3>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-gray-600 font-medium">Full Name:</span>
              <p className="text-gray-900 font-semibold text-sm">{patientName}</p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">Date of Birth:</span>
              <p className="text-gray-800">{patient?.date_of_birth ? formatDate(patient.date_of_birth) : 'N/A'}</p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">Age & Gender:</span>
              <p className="text-gray-800">
                {prescription?.patient_age || (patient?.date_of_birth ? 
                  new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear() : 'N/A')} years {' '}
                {(prescription?.patient_gender || patient?.gender) ? 
                  (prescription?.patient_gender === 'M' || patient?.gender === 'M' ? 'male' : 
                   prescription?.patient_gender === 'F' || patient?.gender === 'F' ? 'female' : 
                   prescription?.patient_gender || patient?.gender) : ''}
              </p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">Phone:</span>
              <p className="text-gray-800">{prescription?.patient_phone_number || patient?.phone_number || 'N/A'}</p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">Address:</span>
              <p className="text-gray-800 text-xs leading-relaxed">{prescription?.patient_address || patient?.address || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Prescribing Doctor Information */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-bold text-blue-800 uppercase tracking-wide mb-3 border-b border-blue-300 pb-1">
            Prescribing Physician
          </h3>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-blue-600 font-medium">Doctor:</span>
              <p className="text-blue-900 font-semibold text-sm">{doctorName}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Specialization:</span>
              <p className="text-blue-800">{prescription.doctor_specialization || 'General Medicine'}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">License No:</span>
              <p className="text-blue-800 font-mono">{prescription.doctor_license || 'MD-123456'}</p>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Contact:</span>
              <p className="text-blue-800">{prescription.doctor_phone || defaultHospital?.phone || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Medications Table */}
      <div className="mb-8">
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200 rounded-lg overflow-hidden">
          <div className="bg-green-600 text-white p-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-center">
              Prescribed Medications
            </h3>
          </div>
          
          <div className="p-4">
            {prescription.medications && prescription.medications.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-green-100 border-b-2 border-green-300">
                      <th className="text-left p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Medication Name
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Strength
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Quantity
                      </th>
                      <th className="text-center p-3 text-xs font-bold text-green-800 uppercase tracking-wide border-r border-green-200">
                        Frequency
                      </th>
                      <th className="text-left p-3 text-xs font-bold text-green-800 uppercase tracking-wide">
                        Instructions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {prescription.medications.map((medication, index) => (
                      <tr key={index} className={`border-b border-green-100 ${index % 2 === 0 ? 'bg-white' : 'bg-green-25'} hover:bg-green-50`}>
                        <td className="p-3 border-r border-green-100">
                          <div className="font-semibold text-gray-900 text-sm">{medication.medication}</div>
                          <div className="text-xs text-gray-600 mt-1">{medication.generic_name || 'Generic name not specified'}</div>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
                            {medication.strength || 'N/A'}
                          </span>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-bold">
                            {medication.quantity || 'N/A'}
                          </span>
                        </td>
                        <td className="p-3 text-center border-r border-green-100">
                          <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium">
                            {medication.frequency || 'As directed'}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="text-xs text-gray-700 leading-relaxed">
                            {medication.instructions || 'Take as directed by physician'}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm">No medications prescribed</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* General Instructions */}
      {prescription.instructions && (
        <div className="mb-8">
          <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-lg p-4">
            <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wide mb-3 flex items-center">
              <span className="w-4 h-4 bg-amber-400 rounded-full mr-2"></span>
              General Instructions
            </h3>
            <div className="bg-white border border-amber-200 rounded p-4">
              <p className="text-amber-900 text-sm leading-relaxed whitespace-pre-line">
                {prescription.instructions}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Important Notes */}
      <div className="mb-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-sm font-bold text-red-800 uppercase tracking-wide mb-3">
            Important Patient Information
          </h3>
          <div className="grid grid-cols-2 gap-4 text-xs text-red-700">
            <ul className="space-y-1">
              <li>• Take medications exactly as prescribed</li>
              <li>• Complete the full course of treatment</li>
              <li>• Do not share medications with others</li>
              <li>• Report any adverse reactions immediately</li>
            </ul>
            <ul className="space-y-1">
              <li>• Store medications in a cool, dry place</li>
              <li>• Keep medications away from children</li>
              <li>• Check expiration dates before use</li>
              <li>• Consult pharmacist for any questions</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t-2 border-gray-300 pt-6 mt-8">
        <div className="grid grid-cols-3 gap-6 items-end">
          <div>
            <div className="text-xs text-gray-600 space-y-1">
              <p><span className="font-medium">Generated:</span> {formatDateTime(new Date())}</p>
              <p><span className="font-medium">Prescription ID:</span> {prescriptionNumber}</p>
              <p><span className="font-medium">Valid for:</span> 30 days from issue date</p>
              <p><span className="font-medium">Refills:</span> {prescription.refills || 0} remaining</p>
            </div>
          </div>
          
          <div className="text-center">
            <div className="border-t-2 border-gray-800 pt-2 mx-4">
              <p className="text-xs text-gray-600 font-medium">Patient Signature</p>
              <p className="text-xs text-gray-500 mt-1">Date: ___________</p>
            </div>
          </div>
          
          <div className="text-right">
            <div className="border-t-2 border-blue-600 pt-2 mx-4">
              <p className="text-xs text-blue-600 font-medium">Physician Signature</p>
              <p className="text-blue-800 font-bold text-sm">{doctorName}</p>
              <p className="text-xs text-blue-600 mt-1">
                Digitally signed on {formatDate(prescription.prescription_date)}
              </p>
            </div>
          </div>
        </div>
        
        <div className="mt-6 text-center border-t border-gray-200 pt-4">
          <div className="text-xs text-gray-500 space-y-1">
            <p className="font-medium">This is a computer-generated prescription and is valid without physical signature.</p>
            <p>For questions or concerns, contact {defaultHospital?.phone || '+1 (555) 123-4567'} | Emergency: 911</p>
            <p className="text-xs">© {new Date().getFullYear()} {defaultHospital?.name || 'Medical Center'}. All rights reserved. | License: {prescription.doctor_license || 'MD-123456'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrescriptionPDF;
