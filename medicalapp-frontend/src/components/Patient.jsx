import React from "react";
import { useGetPatientsQuery } from "../store/slices/patientApi";

const Patient = () => {
  const { data: patientsData, isLoading, error } = useGetPatientsQuery();
  const patients = patientsData?.results || [];

  if (isLoading) {
    return (
      <div className="mt-0">
        <h3 className="text-base font-semibold mb-2">Patients List</h3>
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
          <span className="ml-2 text-gray-600">Loading patients...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-0">
        <h3 className="text-base font-semibold mb-2">Patients List</h3>
        <div className="text-center p-8 text-red-600">
          Error loading patients data. Please try again later.
        </div>
      </div>
    );
  }
  const handleEdit = (id) => {
    console.log("Edit patient:", id);
  };

  const handleView = (id) => {
    console.log("View patient:", id);
  };

  return (
    <div className="mt-0">
      <h3 className="text-base font-semibold mb-2">Patients List</h3>
      <div className="overflow-x-auto bg-white rounded shadow-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">Patient ID</th>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Age</th>
              <th className="px-6 py-3">Gender</th>
              <th className="px-6 py-3">Contact</th>
              <th className="px-6 py-3">Doctor</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {patients.length > 0 ? patients.map((patient) => (
              <tr
                key={patient.id}
                className="hover:bg-gray-50 transition-colors duration-200"
              >
                <td className="px-6 py-4 font-medium text-gray-800">
                  {patient.id}
                </td>
                <td className="px-6 py-4">{patient.full_name || `${patient.first_name || ''} ${patient.last_name || ''}`.trim() || 'N/A'}</td>
                <td className="px-6 py-4">{patient.age || 'N/A'}</td>
                <td className="px-6 py-4 capitalize">{patient.gender || 'N/A'}</td>
                <td className="px-6 py-4">{patient.phone_number || 'N/A'}</td>
                <td className="px-6 py-4">{patient.primary_care_physician || 'N/A'}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block px-2 py-1 text-xs rounded-full ${
                      patient.is_active
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {patient.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-4 text-center space-x-2">
                  <button
                    onClick={() => handleView(patient.id)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleEdit(patient.id)}
                    className="px-3 py-1 text-xs bg-yellow-100 text-yellow-600 rounded hover:bg-yellow-200"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                  No patients found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Patient;
