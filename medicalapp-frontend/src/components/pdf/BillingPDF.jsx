import React from 'react';
import { formatDate, formatDateTime } from '../../utils/formatters';

const BillingPDF = ({ billing, patient, hospital }) => {
  const formatCurrency = (amount) => {
    if (!amount || isNaN(amount)) return '0.00';
    return parseFloat(amount).toFixed(2);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid': return 'text-green-700 bg-green-50';
      case 'partially_paid': return 'text-yellow-700 bg-yellow-50';
      case 'pending': return 'text-blue-700 bg-blue-50';
      case 'overdue': return 'text-red-700 bg-red-50';
      default: return 'text-gray-700 bg-gray-50';
    }
  };

  const calculateTotal = () => {
    return (parseFloat(billing.consultation_fee) || 0) + 
           (parseFloat(billing.procedure_fee) || 0) + 
           (parseFloat(billing.medication_fee) || 0) + 
           (parseFloat(billing.lab_fee) || 0) + 
           (parseFloat(billing.other_charges) || 0);
  };

  const calculateBalance = () => {
    const total = calculateTotal();
    const paid = parseFloat(billing.amount_paid) || 0;
    return total - paid;
  };

  const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 
                     billing.patient_name || 'Unknown Patient';

  const invoiceNumber = billing.invoice_number || `INV-${billing.id?.toString().padStart(6, '0')}`;

  return (
    <div className="bg-white max-w-[210mm] mx-auto p-6 font-sans text-xs leading-tight flex flex-col" id="billing-pdf" style={{ minHeight: '297mm' }}>
      {/* Header */}
      <div className="border-b-2 border-blue-600 pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h1 className="text-xl font-bold text-blue-600 mb-1">
              {hospital?.name || billing.hospital_name || 'MEDICAL CENTER'}
            </h1>
            <p className="text-xs text-gray-600 mb-2">Professional Healthcare Services</p>
            <div className="text-xs text-gray-700 space-y-1">
              <p>{hospital?.address || billing.hospital_address || 'Medical Complex, Healthcare District'}</p>
              <p>Tel: {hospital?.phone || '+1 (555) 123-4567'} | Email: {hospital?.email || 'billing@medicalcenter.com'}</p>
              <p>Tax ID: {hospital?.tax_id || 'XX-XXXXXXX'} | License: {hospital?.license_number || 'HC-123456'}</p>
            </div>
          </div>

          <div className="text-right">
            <div className="bg-blue-50 border border-blue-200 rounded p-3 min-w-[180px]">
              <h2 className="text-lg font-bold text-blue-700 mb-2">INVOICE</h2>
              <div className="space-y-1">
                <div>
                  <span className="text-gray-600">Invoice #:</span>
                  <div className="font-bold text-blue-700">{invoiceNumber}</div>
                </div>
                <div>
                  <span className="text-gray-600">Date:</span>
                  <div className="font-semibold">{formatDate(billing.billing_date)}</div>
                </div>
                <div>
                  <span className="text-gray-600">Status:</span>
                  <div className={`inline-block px-2 py-1 rounded text-xs font-semibold ${getStatusColor(billing.status)}`}>
                    {(billing.status || 'pending').toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Patient & Service Info */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Bill To */}
        <div className="bg-gray-50 border border-gray-200 rounded p-3">
          <h3 className="text-sm font-bold text-gray-800 mb-2 border-b border-gray-300 pb-1">BILL TO</h3>
          <div className="space-y-1">
            <div className="font-semibold text-gray-900">{patientName}</div>
            <div className="text-gray-600">Phone: {patient?.phone_number || billing.patient_phone || 'N/A'}</div>
            <div className="text-gray-600">Email: {patient?.email || billing.patient_email || 'N/A'}</div>
            <div className="text-gray-600">Address: {patient?.address || billing.patient_address || 'N/A'}</div>
          </div>
        </div>

        {/* Service Details */}
        <div className="bg-blue-50 border border-blue-200 rounded p-3">
          <h3 className="text-sm font-bold text-blue-800 mb-2 border-b border-blue-300 pb-1">SERVICE DETAILS</h3>
          <div className="space-y-1">
            <div>
              <span className="text-blue-600 font-medium">Service Date:</span>
              <div className="text-blue-800 font-semibold">{formatDate(billing.service_date || billing.billing_date)}</div>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Attending Physician:</span>
              <div className="text-blue-800">{billing.doctor_name || 'Dr. Medical Professional'}</div>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Insurance:</span>
              <div className="text-blue-800">{billing.insurance_provider_name || 'Self-Pay'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Services Table */}
      <div className="mb-4">
        <h3 className="text-sm font-bold text-gray-800 mb-2">SERVICES & CHARGES</h3>
        <div className="border border-gray-300 rounded overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-100">
                <th className="text-left py-2 px-3 font-bold text-gray-700">Description</th>
                <th className="text-right py-2 px-3 font-bold text-gray-700 w-24">Amount</th>
              </tr>
            </thead>
            <tbody>
              {billing.consultation_fee > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-3 text-gray-700">Consultation Fee</td>
                  <td className="text-right py-2 px-3 font-semibold text-gray-900">{formatCurrency(billing.consultation_fee)}</td>
                </tr>
              )}
              {billing.procedure_fee > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-3 text-gray-700">Procedure Fee</td>
                  <td className="text-right py-2 px-3 font-semibold text-gray-900">{formatCurrency(billing.procedure_fee)}</td>
                </tr>
              )}
              {billing.medication_fee > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-3 text-gray-700">Medication Fee</td>
                  <td className="text-right py-2 px-3 font-semibold text-gray-900">{formatCurrency(billing.medication_fee)}</td>
                </tr>
              )}
              {billing.lab_fee > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-3 text-gray-700">Laboratory Fee</td>
                  <td className="text-right py-2 px-3 font-semibold text-gray-900">{formatCurrency(billing.lab_fee)}</td>
                </tr>
              )}
              {billing.other_charges > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="py-2 px-3 text-gray-700">Other Charges</td>
                  <td className="text-right py-2 px-3 font-semibold text-gray-900">{formatCurrency(billing.other_charges)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Summary */}
      <div className="mb-4">
        <div className="bg-gray-50 border border-gray-200 rounded p-3">
          <h3 className="text-sm font-bold text-gray-800 mb-3">PAYMENT SUMMARY</h3>
          <div className="space-y-2">
            <div className="flex justify-between py-1">
              <span className="text-gray-600">Subtotal:</span>
              <span className="font-semibold">{formatCurrency(calculateTotal())}</span>
            </div>
            <div className="flex justify-between py-1 text-green-700">
              <span>Amount Paid:</span>
              <span className="font-semibold">{formatCurrency(billing.amount_paid || 0)}</span>
            </div>
            <div className="flex justify-between py-1 text-blue-700">
              <span>Insurance Covered:</span>
              <span className="font-semibold">{formatCurrency(billing.insurance_covered || 0)}</span>
            </div>
            <div className="border-t border-gray-300 pt-2 mt-2">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-800">BALANCE DUE:</span>
                <span className={`text-lg font-bold ${calculateBalance() > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(calculateBalance())}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content wrapper with flex-grow */}
      <div className="flex-grow">
        {/* Notes */}
        {billing.notes && (
          <div className="mb-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
              <h3 className="text-sm font-bold text-yellow-800 mb-2">NOTES</h3>
              <p className="text-yellow-900 text-xs leading-relaxed">{billing.notes}</p>
            </div>
          </div>
        )}

        {/* Payment Terms */}
        <div className="mb-4">
          <div className="bg-blue-50 border border-blue-200 rounded p-2">
            <h3 className="text-xs font-bold text-blue-800 mb-1">Payment Terms & Information</h3>
            <div className="text-blue-900 text-xs space-y-0.5">
              <p className="text-xs">• Payment is due within 30 days of invoice date</p>
              <p className="text-xs">• Late payments may incur additional charges</p>
              <p className="text-xs">• Questions? Contact billing: billing@carepointmedical.com</p>
              <p className="text-xs">• Payment methods: Cash, Check, Credit Card, Insurance</p>
              <p className="text-xs">• For insurance claims, keep this invoice for your records</p>
            </div>
          </div>
          
          <div className="bg-gray-50 border border-gray-200 rounded p-2 mt-2">
            <h3 className="text-xs font-bold text-gray-800 mb-1">Important Information</h3>
            <div className="text-gray-700 text-xs space-y-0.5">
              <p className="text-xs">• This is an official medical invoice</p>
              <p className="text-xs">• Keep this document for insurance and tax purposes</p>
              <p className="text-xs">• All services rendered by licensed healthcare professionals</p>
              <p className="text-xs">• Payment confirmation will be provided upon receipt</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer - positioned at bottom */}
      <div className="mt-auto pt-2 border-t border-gray-300 flex-shrink-0">
        <div className="text-center space-y-1">
          <div className="text-xs text-gray-600">
            <p className="text-xs">Contact Information</p>
            <p className="text-xs">{hospital?.phone || '0677465759'}</p>
            <p className="text-xs">billing@carepointmedical.com</p>
            <p className="text-xs">{hospital?.website || 'https://care-hospital.com'}</p>
          </div>
          
          <div className="text-xs text-gray-600 mt-2">
            <p className="text-xs font-medium">{hospital?.name || 'Care Hospital'}</p>
            <p className="text-xs">Professional Healthcare Services</p>
          </div>
          
          <div className="text-xs text-gray-500 mt-1 pt-1 border-t border-gray-200">
            <p className="text-xs">This invoice was generated on {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} • Invoice #{invoiceNumber}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingPDF;