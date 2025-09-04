import React, { useState, useRef } from "react";
import Calendar from "react-calendar";
import 'react-calendar/dist/Calendar.css';
import { useCreateAppointmentRequestMutation } from "../store/slices/appointmentrequestApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetDepartmentsQuery } from "../store/slices/departmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";

const AppointmentRequestCreate = () => {
  const modalRef = useRef(null);
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    service: "",
    date: null,
    start_time: "",
    end_time: "",
    payment_type: "",
    id_request: "",
  });

  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: services = [], isLoading: loadingDepartments } = useGetDepartmentsQuery();
  const [createAppointmentRequest] = useCreateAppointmentRequestMutation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: ["service", "doctor", "patient"].includes(name) ? parseInt(value) || "" : value,
    }));
  };

  const onDateChange = (date) => {
    setFormData((prev) => ({ ...prev, date }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Submitting:", formData); // Debugging Output
    const loadingToastId = showLoading("Creating medical record...");
    const formattedDate = formData.date ? formData.date.toISOString().split('T')[0] : "";

    try {
      await createAppointmentRequest({ ...formData, date: formattedDate }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Medical record created successfully!");
    } catch (error) {
      toast.dismiss(loadingToastId);
      showError(`Failed to create medical record. Error: ${error?.data?.detail || "Unknown error"}`);
    }
  };

  return (
    <div ref={modalRef} className="max-w-lg mx-auto  bg-white rounded-lg">
      <h3 className="text-center text-lg font-semibold mb-4 text-gray-800">Create Medical Record</h3>
      <form onSubmit={handleSubmit} className="space-y-5 text-sm">

        {/* Service Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select name="service" value={formData.service} onChange={handleChange}
            required className="w-full py-2 px-3 border rounded-lg focus:ring-2 focus:ring-blue-400">
            <option value="">Select service</option>
            {loadingDepartments ? <option disabled>Loading...</option> : services.map(dep => (
              <option key={dep.id} value={dep.id}>{dep.name}</option>
            ))}
          </select>

          {/* Doctor Selection */}
          <select name="doctor" value={formData.doctor} onChange={handleChange} required
            className="w-full py-2 px-3 border rounded-lg focus:ring-2 focus:ring-blue-400">
            <option value="">Select doctor</option>
            {loadingUsers ? <option disabled>Loading...</option> :
              users.filter(user => user.role === "doctor").map(user => (
                <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
              ))
            }
          </select>
        </div>

        {/* Patient Selection */}
        <div>
          <label className="block mb-1 font-medium">Patient</label>
          <select name="patient" value={formData.patient} onChange={handleChange} required
            className="w-full py-2 px-3 border rounded-lg focus:ring-2 focus:ring-blue-400">
            <option value="">Select patient</option>
            {loadingUsers ? <option disabled>Loading...</option> :
              users.filter(user => user.role === "patient").map(user => (
                <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
              ))
            }
          </select>
        </div>

        {/* Calendar Picker */}
        <Calendar onChange={onDateChange} value={formData.date} minDate={new Date()}
          className="border rounded-lg p-2 bg-gray-50 shadow-md"/>

        {/* Selected Date Display */}
        {formData.date && (
          <div className="mt-2 text-center text-gray-700 font-semibold">
            Selected Date: {formData.date.toDateString()}
          </div>
        )}

        {/* Time Selection */}
        <div className="grid grid-cols-2 gap-4">
          <input type="time" name="start_time" value={formData.start_time} onChange={handleChange} required
            className="w-full py-2 px-3 border rounded-lg focus:ring-2 focus:ring-blue-400"/>

          <input type="time" name="end_time" value={formData.end_time} onChange={handleChange} required
            className="w-full py-2 px-3 border rounded-lg focus:ring-2 focus:ring-blue-400"/>
        </div>

        {/* Payment Type */}
        <input type="text" name="payment_type" value={formData.payment_type} onChange={handleChange} required
          placeholder="Enter payment type"
          className="w-full py-2 px-3 border rounded-lg focus:ring-2 focus:ring-blue-400"/>

        {/* Submit and Close Buttons */}
        <div className="flex justify-end space-x-3">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Submit
          </button>
          <button type="button" className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            onClick={() => modalRef.current?.close?.()}>
            Close
          </button>
        </div>
      </form>
    </div>
  );
};

export default AppointmentRequestCreate;
