import React, { useState, useEffect, useRef, useCallback } from "react";
import { CalendarIcon } from "@heroicons/react/24/outline";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdateAppointmentMutation } from "../store/slices/appointmentApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetPatientsQuery } from "../store/slices/patientApi";
import { useGetServiceTypesQuery } from "../store/slices/serviceTypesApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";

const AppointmentUpdate = ({ appointment, closeModal }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, closeModal);

  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    service_type: "",
    date: "",
    start_time: "",
    end_time: "",
    payment_type: "",
    priority: "normal",
    want_reminder: true,
    additional_info: "",
  });

  // Refs for focusing first invalid input
  const patientRef = useRef(null);
  const doctorRef = useRef(null);
  const serviceTypeRef = useRef(null);
  const dateRef = useRef(null);
  const startTimeRef = useRef(null);
  const endTimeRef = useRef(null);
  const paymentTypeRef = useRef(null);

  // Local errors state for inline messages
  const [errors, setErrors] = useState({});

  // Sanitize any untrusted message
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "";
    const str = typeof msg === "string" ? msg : String(msg);
    // Strip HTML tags and limit length
    return str.replace(/<[^>]*>/g, "").slice(0, 500);
  }, []);

  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const { data: patients = [], isLoading: loadingPatients } = useGetPatientsQuery();
  const [updateAppointment, { isLoading: isUpdating }] = useUpdateAppointmentMutation();
  const { data: serviceTypesRaw, isLoading: serviceTypesLoading } = useGetServiceTypesQuery();

  useEffect(() => {
    if (appointment) {
      setFormData({
        patient: appointment.patient || "",
        doctor: appointment.doctor || "",
        service_type: appointment.service_type || "",
        date: appointment.date || "",
        start_time: appointment.start_time || "",
        end_time: appointment.end_time || "",
        payment_type: appointment.payment_type || "",
        priority: appointment.priority || "normal",
        want_reminder: appointment.want_reminder ?? true,
        additional_info: appointment.additional_info || "",
      });
    }
  }, [appointment]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : ["patient", "doctor", "service_type"].includes(name)
          ? parseInt(value) || ""
          : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = useCallback(() => {
    const newErrors = {};
    if (!formData.doctor) newErrors.doctor = "Please select a doctor.";
    if (!formData.patient) newErrors.patient = "Please select a patient.";
    if (!formData.service_type) newErrors.service_type = "Please select a service type.";
    if (!formData.date) newErrors.date = "Please select a date.";
    if (!formData.start_time) newErrors.start_time = "Please select a start time.";
    if (!formData.end_time) newErrors.end_time = "Please select an end time.";
    if (!formData.payment_type) newErrors.payment_type = "Please select a payment type.";
    setErrors(newErrors);
    return newErrors;
  }, [formData]);

  const focusFirstInvalid = useCallback((errs) => {
    const order = ["doctor", "patient", "service_type", "date", "start_time", "end_time", "payment_type"];
    for (const key of order) {
      if (errs[key]) {
        const refMap = {
          doctor: doctorRef,
          patient: patientRef,
          service_type: serviceTypeRef,
          date: dateRef,
          start_time: startTimeRef,
          end_time: endTimeRef,
          payment_type: paymentTypeRef,
        };
        const r = refMap[key];
        if (r && r.current) {
          r.current.focus();
          break;
        }
      }
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      focusFirstInvalid(newErrors);
      return;
    }

    const updateData = {
      patient: parseInt(formData.patient),
      doctor: parseInt(formData.doctor),
      service_type: parseInt(formData.service_type),
      date: formData.date,
      start_time: formData.start_time,
      end_time: formData.end_time,
      payment_type: formData.payment_type,
      priority: formData.priority,
      want_reminder: formData.want_reminder,
    };

    if (formData.additional_info && formData.additional_info.trim()) {
      updateData.additional_info = formData.additional_info.trim();
    }

    const toastId = showLoading("Updating appointment...");
    try {
      const result = await updateAppointment({
        id: appointment.id,
        ...updateData,
      }).unwrap();
      toast.dismiss(toastId);
      showSuccess("Appointment updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(toastId);
      if (error?.status === 404) {
        showError("Appointment not found. It may have been deleted.");
        return;
      }

      if (error?.status === 400 && error?.data) {
        const fieldErrs = {};
        let generalMsg = "Invalid data provided.";
        if (typeof error.data === "string") {
          generalMsg = error.data;
        } else if (error.data.detail) {
          generalMsg = error.data.detail;
        } else if (error.data.message) {
          generalMsg = error.data.message;
        } else {
          Object.keys(error.data).forEach((field) => {
            const val = error.data[field];
            fieldErrs[field] = Array.isArray(val) ? val.join(", ") : String(val);
          });
        }
        if (Object.keys(fieldErrs).length > 0) {
          setErrors((prev) => ({ ...prev, ...fieldErrs }));
          focusFirstInvalid(fieldErrs);
        }
        showError(`Bad request: ${sanitizeErrorMessage(generalMsg)}`);
        return;
      }

      showError("Failed to update appointment. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-2xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-300 border border-gray-100"
      >
        {/* Modal Header */}
        <div className="relative bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
              <CalendarIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Update Appointment</h3>
          </div>
          <button
            onClick={closeModal}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200 border border-gray-200"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Doctor */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Doctor <span className="text-red-500">*</span>
              </label>
              <select
                name="doctor"
                value={formData.doctor}
                onChange={handleChange}
                required
                ref={doctorRef}
                aria-invalid={!!errors.doctor}
                aria-describedby={errors.doctor ? "doctor-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.doctor ? 'border-red-500' : 'border-gray-300'}`}
              >
                <option value="">Select doctor</option>
                {loadingDoctors ? (
                  <option disabled>Loading...</option>
                ) : (
                  (doctors?.results || doctors || []).map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      Dr. {doctor.first_name} {doctor.last_name}
                    </option>
                  ))
                )}
              </select>
              {errors.doctor && (
                <p id="doctor-error" className="mt-1 text-sm text-red-600">{errors.doctor}</p>
              )}
            </div>

            {/* Patient */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Patient <span className="text-red-500">*</span>
              </label>
              <select
                name="patient"
                value={formData.patient}
                onChange={handleChange}
                required
                ref={patientRef}
                aria-invalid={!!errors.patient}
                aria-describedby={errors.patient ? "patient-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.patient ? 'border-red-500' : 'border-gray-300'}`}
              >
                <option value="">Select patient</option>
                {loadingPatients ? (
                  <option disabled>Loading...</option>
                ) : (
                  (patients?.results || patients || []).map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.first_name} {patient.last_name}
                    </option>
                  ))
                )}
              </select>
              {errors.patient && (
                <p id="patient-error" className="mt-1 text-sm text-red-600">{errors.patient}</p>
              )}
            </div>

            {/* Service Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Service Type <span className="text-red-500">*</span>
              </label>
              <select
                name="service_type"
                value={formData.service_type}
                onChange={handleChange}
                required
                ref={serviceTypeRef}
                aria-invalid={!!errors.service_type}
                aria-describedby={errors.service_type ? "service_type-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.service_type ? 'border-red-500' : 'border-gray-300'}`}
              >
                <option value="">Select service type</option>
                {serviceTypesLoading ? (
                  <option disabled>Loading...</option>
                ) : serviceTypesRaw && serviceTypesRaw.length > 0 ? (
                  serviceTypesRaw.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.service_type_name || service.name}
                    </option>
                  ))
                ) : (
                  <option disabled>No service types available</option>
                )}
              </select>
              {errors.service_type && (
                <p id="service_type-error" className="mt-1 text-sm text-red-600">{errors.service_type}</p>
              )}
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
                ref={dateRef}
                aria-invalid={!!errors.date}
                aria-describedby={errors.date ? "date-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.date ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.date && (
                <p id="date-error" className="mt-1 text-sm text-red-600">{errors.date}</p>
              )}
            </div>

            {/* Start Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                name="start_time"
                value={formData.start_time}
                onChange={handleChange}
                required
                ref={startTimeRef}
                aria-invalid={!!errors.start_time}
                aria-describedby={errors.start_time ? "start_time-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.start_time ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.start_time && (
                <p id="start_time-error" className="mt-1 text-sm text-red-600">{errors.start_time}</p>
              )}
            </div>

            {/* End Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                name="end_time"
                value={formData.end_time}
                onChange={handleChange}
                required
                ref={endTimeRef}
                aria-invalid={!!errors.end_time}
                aria-describedby={errors.end_time ? "end_time-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.end_time ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.end_time && (
                <p id="end_time-error" className="mt-1 text-sm text-red-600">{errors.end_time}</p>
              )}
            </div>

            {/* Payment Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Type <span className="text-red-500">*</span>
              </label>
              <select
                name="payment_type"
                value={formData.payment_type}
                onChange={handleChange}
                required
                ref={paymentTypeRef}
                aria-invalid={!!errors.payment_type}
                aria-describedby={errors.payment_type ? "payment_type-error" : undefined}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${errors.payment_type ? 'border-red-500' : 'border-gray-300'}`}
              >
                <option value="">Select payment type</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="insurance">Insurance</option>
              </select>
              {errors.payment_type && (
                <p id="payment_type-error" className="mt-1 text-sm text-red-600">{errors.payment_type}</p>
              )}
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {/* Additional Info */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Information
              </label>
              <textarea
                name="additional_info"
                value={formData.additional_info}
                onChange={handleChange}
                rows={3}
                placeholder="Enter any additional information..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            {/* Want Reminder */}
            <div>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="want_reminder"
                  checked={formData.want_reminder}
                  onChange={handleChange}
                  className="w-4 h-4 text-emerald-600 bg-gray-100 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                />
                <span className="text-sm font-medium text-gray-700">
                  Send appointment reminder
                </span>
              </label>
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={closeModal}
            disabled={isUpdating}
            className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={isUpdating}
            className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isUpdating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Updating...
              </>
            ) : (
              "Update"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppointmentUpdate;
