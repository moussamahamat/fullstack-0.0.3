import React from "react";

const doctors = [
  {
    id: 1,
    name: "Dr. Emily Carter",
    specialty: "Cardiologist",
    department: "Cardiology",
    contact: "emily.carter@hospital.com",
    available: "Yes",
  },
  {
    id: 2,
    name: "Dr. Mark Johnson",
    specialty: "Neurologist",
    department: "Neurology",
    contact: "mark.johnson@hospital.com",
    available: "No",
  },
  {
    id: 3,
    name: "Dr. Susan Lee",
    specialty: "Dermatologist",
    department: "Dermatology",
    contact: "susan.lee@hospital.com",
    available: "Yes",
  },
];

const DoctorList = () => {
  const handleEdit = (id) => {
    console.log("Edit doctor:", id);
  };

  const handleView = (id) => {
    console.log("View doctor:", id);
  };

  return (
    <div>
      <h3 className="text-base font-semibold mb-2">Doctors</h3>
      <div className="overflow-x-auto bg-white rounded shadow">
        <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">Doctor ID</th>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Specialty</th>
              <th className="px-6 py-3">Department</th>
              <th className="px-6 py-3">Contact</th>
              <th className="px-6 py-3">Available</th>
              <th className="px-6 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {doctors.map((doctor) => (
              <tr
                key={doctor.id}
                className="hover:bg-gray-50 transition-colors duration-200"
              >
                <td className="px-6 py-4 font-medium text-gray-800">{doctor.id}</td>
                <td className="px-6 py-4">{doctor.name}</td>
                <td className="px-6 py-4">{doctor.specialty}</td>
                <td className="px-6 py-4">{doctor.department}</td>
                <td className="px-6 py-4">{doctor.contact}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block px-2 py-1 text-xs rounded-full ${
                      doctor.available === "Yes"
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {doctor.available}
                  </span>
                </td>
                <td className="px-6 py-4 text-center space-x-2">
                  <button
                    onClick={() => handleView(doctor.id)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleEdit(doctor.id)}
                    className="px-3 py-1 text-xs bg-yellow-100 text-yellow-600 rounded hover:bg-yellow-200"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DoctorList;
