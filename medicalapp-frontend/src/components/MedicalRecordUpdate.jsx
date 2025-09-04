import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import debounce from "lodash/debounce";
import useClickOutside from "../hooks/useClickOutside";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetAppointmentsQuery } from "../store/slices/appointmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import {
  UserIcon,
  CalendarIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
  ClipboardDocumentIcon,
  DocumentArrowUpIcon,
} from "@heroicons/react/24/outline";

const MedicalRecordUpdate = ({ medicalRecord, closeModal }) => {
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    patient: "",
    doctor: "",
    diagnosis: "",
    treatment: "",
    notes: "",
    next_appointment: "",
    appointment: "",
    file: null,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [search, setSearch] = useState({
    patient: "",
    doctor: "",
    appointment: "",
  });
  const [showDropdown, setShowDropdown] = useState({
    patient: false,
    doctor: false,
    appointment: false,
  });
  const [clearFile, setClearFile] = useState(false);

  // API queries
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: appointments = [], isLoading: loadingAppointments } = useGetAppointmentsQuery();
  const isUpdating = false;

  useClickOutside(modalRef, closeModal);

  // Memoized filtered data
  const filteredData = useMemo(() => {
    return {
      patients: search.patient
        ? users
            .filter((user) => user.role === "patient")
            .filter((user) => {
              const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
              const email = user.email?.toLowerCase() || "";
              return fullName.includes(search.patient.toLowerCase()) || email.includes(search.patient.toLowerCase());
            })
            .slice(0, 10)
        : [],
      doctors: search.doctor
        ? users
            .filter((user) => user.role === "doctor")
            .filter((user) => {
              const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
              const email = user.email?.toLowerCase() || "";
              return fullName.includes(search.doctor.toLowerCase()) || email.includes(search.doctor.toLowerCase());
            })
            .sort((a, b) => {
              const term = search.doctor.toLowerCase();
              const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
              const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
              return aNameStarts && !bNameStarts
                ? -1
                : !aNameStarts && bNameStarts
                ? 1
                : `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
            })
            .slice(0, 10)
        : [],
      appointments: search.appointment
        ? appointments
            .filter((appointment) =>
              `${appointment.patient_name || ""} ${appointment.date || ""}`
                .toLowerCase()
                .includes(search.appointment.toLowerCase())
            )
            .slice(0, 10)
        : [],
    };
  }, [search, users, appointments, medicalRecord]);

  // Debounced search
  const debouncedSearch = useCallback(
    Object.keys(search).reduce(
      (acc, key) => ({
        ...acc,
        [key]: debounce((value) => setSearch((prev) => ({ ...prev, [key]: value })), 50),
      }),
      {}
    ),
    []
  );

  // Clean up debounced functions
  useEffect(() => {
    return () => Object.values(debouncedSearch).forEach((fn) => fn.cancel());
  }, [debouncedSearch]);

  // Initialize form and search data
  useEffect(() => {
    if (medicalRecord) {
      setFormData({
        patient: medicalRecord.patient?.toString() || "",
        doctor: medicalRecord.doctor?.toString() || "",
        diagnosis: medicalRecord.diagnosis || "",
        treatment: medicalRecord.treatment || "",
        notes: medicalRecord.notes || "",
        next_appointment: medicalRecord.next_appointment || "",
        appointment: medicalRecord.appointment?.toString() || "",
        file: null,
      });

      const patient = users.find((u) => u.id === Number(medicalRecord.patient));
      const doctor = users.find((u) => u.id === Number(medicalRecord.doctor));
      const appointment = appointments.find((a) => a.id === Number(medicalRecord.appointment));

      setSearch({
        patient: patient ? `${patient.first_name} ${patient.last_name}` : "",
        doctor: doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : "",
        appointment: appointment ? `${appointment.patient_name} - ${appointment.date}` : "",
      });
      setClearFile(false);
    }
  }, [medicalRecord, users, appointments]);

  // Validation
  const validateForm = useCallback(() => {
    const newErrors = {};
    if (!formData.patient || isNaN(Number(formData.patient))) newErrors.patient = "Please select a valid patient";
    if (!formData.doctor || isNaN(Number(formData.doctor))) newErrors.doctor = "Please select a valid doctor";
    if (!formData.diagnosis || typeof formData.diagnosis !== 'string' || !formData.diagnosis.trim()) {
      newErrors.diagnosis = "Diagnosis is required";
    } else if (formData.diagnosis.trim().length < 5) {
      newErrors.diagnosis = "Diagnosis must be at least 5 characters";
    }
    if (!formData.treatment || typeof formData.treatment !== 'string' || !formData.treatment.trim()) {
      newErrors.treatment = "Treatment is required";
    } else if (formData.treatment.trim().length < 3) {
      newErrors.treatment = "Treatment must be at least 3 characters";
    }
    if (formData.file) {
      const allowedTypes = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (!allowedTypes.includes(formData.file.type)) {
        newErrors.file = "File must be a PDF, PNG, or JPEG";
      } else if (formData.file.size > maxSize) {
        newErrors.file = "File size must not exceed 5MB";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  useEffect(() => {
    validateForm();
  }, [formData.patient, formData.doctor, formData.diagnosis, formData.treatment, formData.file, validateForm]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFormData((prev) => ({ ...prev, file }));
    setClearFile(false);
    if (errors.file) setErrors((prev) => ({ ...prev, file: undefined }));
    setTouched((prev) => ({ ...prev, file: true }));
  };

  const handleClearFile = () => {
    setFormData((prev) => ({ ...prev, file: null }));
    setClearFile(true);
    fileInputRef.current.value = null;
    if (errors.file) setErrors((prev) => ({ ...prev, file: undefined }));
  };

  const handleSearchChange = (field) => (e) => {
    const value = e.target.value;
    debouncedSearch[field](value);
    setShowDropdown((prev) => ({ ...prev, [field]: true }));
    if (!value) {
      setFormData((prev) => ({ ...prev, [field]: "" }));
      setShowDropdown((prev) => ({ ...prev, [field]: true }));
    }
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSelect = (field) => (item) => {
    setFormData((prev) => ({ ...prev, [field]: item.id.toString() }));
    setSearch((prev) => ({
      ...prev,
      [field]:
        field === "doctor"
          ? `Dr. ${item.first_name} ${item.last_name}`
          : field === "patient"
          ? `${item.first_name} ${item.last_name}`
          : `${item.patient_name} - ${item.date}`,
    }));
    setShowDropdown((prev) => ({ ...prev, [field]: false }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ patient: true, doctor: true, diagnosis: true, treatment: true, file: true });
    if (!validateForm()) {
      showError("Please fill all required fields correctly");
      return;
    }

    const loadingToastId = showLoading("Updating medical record...");
    try {
      const formDataToSend = new FormData();
      formDataToSend.append("patient", Number(formData.patient));
      formDataToSend.append("doctor", Number(formData.doctor));
      formDataToSend.append("diagnosis", formData.diagnosis.trim());
      formDataToSend.append("treatment", formData.treatment.trim());
      if (formData.notes) formDataToSend.append("notes", formData.notes.trim());
      if (formData.next_appointment) formDataToSend.append("next_appointment", formData.next_appointment);
      if (formData.appointment) formDataToSend.append("appointment", Number(formData.appointment));
      if (formData.file) formDataToSend.append("file", formData.file);
      if (clearFile) formDataToSend.append("file", "");
      formDataToSend.append("is_confidential", medicalRecord.is_confidential || false);

      toast.dismiss(loadingToastId);
      showError("Updating medical records is not supported at this time.");
      return;
    } catch (error) {
      toast.dismiss(loadingToastId);
      const errorMessage =
        error?.data?.detail ||
        Object.entries(error?.data || {})
          .map(([key, value]) => `${key}: ${value}`)
          .join(", ") ||
        "Failed to update medical record.";
      showError(errorMessage);
    }
  };

  const getInputClasses = (fieldName) => `
    w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
    focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
    ${errors[fieldName] && touched[fieldName]
      ? 'border-red-300 focus:ring-red-500 bg-red-50'
      : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'
    }
  `;

  const Dropdown = ({ field, items, isLoading, icon, primaryText, secondaryText }) => {
    const dropdownRef = useRef(null);
    useClickOutside(
      dropdownRef,
      () => setShowDropdown((prev) => ({ ...prev, [field]: false })),
      [],
      (event) => {
        return dropdownRef.current?.contains(event.target) || event.target.closest(`#${field}-search`);
      }
    );

    const handleKeyDown = (e) => {
      if (!items.length) return;
      const focusedElement = document.activeElement;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const currentIndex = items.findIndex(
          (item) => dropdownRef.current?.querySelector(`[data-id="${item.id}"]`) === focusedElement
        );
        let nextIndex = e.key === "ArrowDown" ? currentIndex + 1 : currentIndex - 1;
        if (nextIndex >= items.length) nextIndex = 0;
        if (nextIndex < 0) nextIndex = items.length - 1;
        const nextElement = dropdownRef.current?.querySelector(`[data-id="${items[nextIndex].id}"]`);
        nextElement?.focus();
        nextElement?.scrollIntoView({ block: "nearest" });
      }
      if (e.key === "Enter" && focusedElement.dataset.id) {
        e.preventDefault();
        handleSelect(field)(items.find((item) => item.id === Number(focusedElement.dataset.id)));
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setShowDropdown((prev) => ({ ...prev, [field]: false }));
        document.getElementById(`${field}-search`)?.focus();
      }
    };

    return (
      showDropdown[field] && (
        <div
          ref={dropdownRef}
          className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto"
          role="listbox"
          id={`${field}-list`}
          onKeyDown={handleKeyDown}
        >
          {isLoading ? (
            <div className="px-4 py-8 text-center">
              <div className="flex flex-col items-center gap-3 text-gray-500">
                <div className="w-6 h-6 border-2 border-gray-300 border-t-emerald-500 rounded-full animate-spin" />
                <span className="text-sm">Loading {field}...</span>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <div className="flex flex-col items-center gap-3 text-gray-500">
                {icon}
                <span className="text-sm block">
                  {search[field] ? `No ${field} found` : `Start typing to search ${field}`}
                </span>
              </div>
            </div>
          ) : (
            <ul>
              {items.map((item) => (
                <li
                  key={item.id}
                  data-id={item.id}
                  className="px-4 py-3 hover:bg-emerald-100 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors focus:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    handleSelect(field)(item);
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    handleSelect(field)(item);
                  }}
                  tabIndex={0}
                  role="option"
                  aria-selected={formData[field] === item.id.toString()}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-100 rounded-lg">{icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 text-sm truncate">
                        {primaryText(item)}
                      </div>
                      {secondaryText && (
                        <div className="text-xs text-gray-500 truncate">{secondaryText(item)}</div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )
    );
  };

  const SelectedItem = ({ item, type, field, icon, primaryText, secondaryText }) => (
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 mt-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">{icon}</div>
          <div>
            <span className="text-sm font-medium text-green-900">Selected {type}</span>
            <p className="text-sm text-green-800 font-medium">{primaryText}</p>
            {secondaryText && <p className="text-xs text-green-700">{secondaryText}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFormData((prev) => ({ ...prev, [field]: "" }));
            setSearch((prev) => ({ ...prev, [field]: "" }));
            setShowDropdown((prev) => ({ ...prev, [field]: false }));
            if (field === "file") {
              setFormData((prev) => ({ ...prev, file: null }));
              setClearFile(true);
              fileInputRef.current.value = null;
            }
          }}
          className="p-1 hover:bg-green-200 rounded-full transition-colors"
          title={`Clear ${type} selection`}
          aria-label={`Clear ${type} selection`}
        >
          <XMarkIcon className="h-4 w-4 text-green-600" />
        </button>
      </div>
    </div>
  );

  const selectedItems = {
    patient: users.find((u) => u.id == formData.patient),
    doctor: users.find((u) => u.id == formData.doctor),
    appointment: appointments.find((a) => a.id == formData.appointment),
  };

  const currentFileName = medicalRecord?.file ? medicalRecord.file.split('/').pop() : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4 sm:p-6 md:p-8">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-2xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="relative bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <ClipboardDocumentIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Update Medical Record
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200 border border-gray-200"
              aria-label="Close modal"
              disabled={isUpdating}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} id="medical-record-form" className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            <div className="relative space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="patient-search">
                Patient *
              </label>
              <div className="relative">
                <input
                  id="patient-search"
                  type="text"
                  value={search.patient}
                  onChange={handleSearchChange("patient")}
                  onBlur={() => setTouched((prev) => ({ ...prev, patient: true }))}
                  placeholder="Search patient by name or email..."
                  className={`${getInputClasses("patient")} pl-10 pr-10`}
                  required
                  onFocus={() => setShowDropdown((prev) => ({ ...prev, patient: true }))}
                  aria-autocomplete="list"
                  aria-controls="patient-list"
                  aria-expanded={showDropdown.patient}
                />
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                {search.patient && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearch((prev) => ({ ...prev, patient: "" }));
                      setFormData((prev) => ({ ...prev, patient: "" }));
                      setShowDropdown((prev) => ({ ...prev, patient: false }));
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                    aria-label="Clear patient search"
                  >
                    <XMarkIcon className="h-4 w-4 text-gray-400" />
                  </button>
                )}
              </div>
              {errors.patient && touched.patient && <p className="mt-1 text-sm text-red-600">{errors.patient}</p>}
              <Dropdown
                field="patient"
                items={filteredData.patients}
                isLoading={loadingUsers}
                icon={<UserIcon className="h-10 w-10 text-gray-300" />}
                primaryText={(item) => `${item.first_name} ${item.last_name}`}
                secondaryText={(item) => item.email}
              />
              {selectedItems.patient && !search.patient && (
                <SelectedItem
                  item={selectedItems.patient}
                  type="Patient"
                  field="patient"
                  icon={<UserIcon className="h-5 w-5 text-green-600" />}
                  primaryText={`${selectedItems.patient.first_name} ${selectedItems.patient.last_name}`}
                  secondaryText={selectedItems.patient.email}
                />
              )}
            </div>

            <div className="relative space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="doctor-search">
                Doctor *
              </label>
              <div className="relative">
                <input
                  id="doctor-search"
                  type="text"
                  value={search.doctor}
                  onChange={handleSearchChange("doctor")}
                  onBlur={() => setTouched((prev) => ({ ...prev, doctor: true }))}
                  placeholder="Search doctor by name or email..."
                  className={`${getInputClasses("doctor")} pl-10 pr-10`}
                  required
                  onFocus={() => setShowDropdown((prev) => ({ ...prev, doctor: true }))}
                  aria-autocomplete="list"
                  aria-controls="doctor-list"
                  aria-expanded={showDropdown.doctor}
                />
                <UserGroupIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                {search.doctor && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearch((prev) => ({ ...prev, doctor: "" }));
                      setFormData((prev) => ({ ...prev, doctor: "" }));
                      setShowDropdown((prev) => ({ ...prev, doctor: false }));
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                    aria-label="Clear doctor search"
                  >
                    <XMarkIcon className="h-4 w-4 text-gray-400" />
                  </button>
                )}
              </div>
              {errors.doctor && touched.doctor && <p className="mt-1 text-sm text-red-600">{errors.doctor}</p>}
              <Dropdown
                field="doctor"
                items={filteredData.doctors}
                isLoading={loadingUsers}
                icon={<UserGroupIcon className="h-10 w-10 text-gray-300" />}
                primaryText={(item) => `Dr. ${item.first_name} ${item.last_name}`}
                secondaryText={(item) => item.email}
              />
              {selectedItems.doctor && !search.doctor && (
                <SelectedItem
                  item={selectedItems.doctor}
                  type="Doctor"
                  field="doctor"
                  icon={<UserGroupIcon className="h-5 w-5 text-green-600" />}
                  primaryText={`Dr. ${selectedItems.doctor.first_name} ${selectedItems.doctor.last_name}`}
                  secondaryText={selectedItems.doctor.email}
                />
              )}
            </div>

            <div className="relative space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="appointment-search">
                Appointment
              </label>
              <div className="relative">
                <input
                  id="appointment-search"
                  type="text"
                  value={search.appointment}
                  onChange={handleSearchChange("appointment")}
                  placeholder="Search appointments by patient or date..."
                  className="w-full px-4 py-3 pl-10 pr-10 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                  onFocus={() => setShowDropdown((prev) => ({ ...prev, appointment: true }))}
                  aria-autocomplete="list"
                  aria-controls="appointment-list"
                  aria-expanded={showDropdown.appointment}
                />
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                {search.appointment && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearch((prev) => ({ ...prev, appointment: "" }));
                      setFormData((prev) => ({ ...prev, appointment: "" }));
                      setShowDropdown((prev) => ({ ...prev, appointment: false }));
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                    aria-label="Clear appointment search"
                  >
                    <XMarkIcon className="h-4 w-4 text-gray-400" />
                  </button>
                )}
              </div>
              <Dropdown
                field="appointment"
                items={filteredData.appointments}
                isLoading={loadingAppointments}
                icon={<CalendarIcon className="h-10 w-10 text-gray-300" />}
                primaryText={(item) => `${item.patient_name} - ${item.date}`}
              />
              {selectedItems.appointment && !search.appointment && (
                <SelectedItem
                  item={selectedItems.appointment}
                  type="Appointment"
                  field="appointment"
                  icon={<CalendarIcon className="h-5 w-5 text-green-600" />}
                  primaryText={`${selectedItems.appointment.patient_name} - ${selectedItems.appointment.date}`}
                />
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="diagnosis">
                Diagnosis *
              </label>
              <textarea
                id="diagnosis"
                name="diagnosis"
                value={formData.diagnosis || ""}
                onChange={handleChange}
                onBlur={() => setTouched((prev) => ({ ...prev, diagnosis: true }))}
                rows={3}
                className={`${getInputClasses("diagnosis")} resize-none`}
                placeholder="Enter diagnosis details"
                required
                aria-describedby={errors.diagnosis && touched.diagnosis ? "diagnosis-error" : undefined}
              />
              {errors.diagnosis && touched.diagnosis && (
                <p id="diagnosis-error" className="mt-1 text-sm text-red-600">{errors.diagnosis}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="treatment">
                Treatment *
              </label>
              <input
                id="treatment"
                type="text"
                name="treatment"
                value={formData.treatment || ""}
                onChange={handleChange}
                onBlur={() => setTouched((prev) => ({ ...prev, treatment: true }))}
                className={`${getInputClasses("treatment")}`}
                placeholder="Enter treatment plan"
                required
                aria-describedby={errors.treatment && touched.treatment ? "treatment-error" : undefined}
              />
              {errors.treatment && touched.treatment && (
                <p id="treatment-error" className="mt-1 text-sm text-red-600">{errors.treatment}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="next-appointment">
                Next Appointment
              </label>
              <div className="relative">
                <input
                  id="next-appointment"
                  type="date"
                  name="next_appointment"
                  value={formData.next_appointment || ""}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                />
                <CalendarIcon className="h-5 w-5 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="file">
                Medical Record File (PDF, PNG, JPEG)
              </label>
              <div className="relative">
                <input
                  id="file"
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,.png,.jpeg,.jpg"
                  onChange={handleFileChange}
                  className={`${getInputClasses("file")} file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100`}
                  aria-describedby={errors.file && touched.file ? "file-error" : undefined}
                />
                {formData.file && (
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
                    aria-label="Clear file selection"
                  >
                    <XMarkIcon className="h-4 w-4 text-gray-400" />
                  </button>
                )}
              </div>
              {medicalRecord?.file && !formData.file && !clearFile && (
                <div className="mt-2">
                  <div className="flex items-center gap-2">
                    <a
                      href={medicalRecord.file}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-emerald-600 hover:text-emerald-800 flex items-center gap-2"
                    >
                      <DocumentArrowUpIcon className="h-5 w-5" />
                      Current File: {currentFileName}
                    </a>
                    <button
                      type="button"
                      onClick={handleClearFile}
                      className="text-sm text-red-600 hover:text-red-800 flex items-center gap-2"
                      aria-label="Clear current file"
                    >
                      <XMarkIcon className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    This file will be retained unless you upload a new file or remove it.
                  </p>
                </div>
              )}
              {formData.file && (
                <SelectedItem
                  item={formData.file}
                  type="File"
                  field="file"
                  icon={<DocumentArrowUpIcon className="h-5 w-5 text-green-600" />}
                  primaryText={formData.file.name}
                  secondaryText={`${(formData.file.size / (1024 * 1024)).toFixed(2)} MB`}
                />
              )}
              {errors.file && touched.file && <p id="file-error" className="mt-1 text-sm text-red-600">{errors.file}</p>}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700" htmlFor="notes">
                Additional Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes || ""}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none"
                placeholder="Enter any additional notes"
                maxLength={500}
              />
              <p className="text-xs text-gray-500">{(formData.notes || "").length}/500 characters</p>
            </div>
          </div>
        </form>

        <div className="border-t border-gray-200 bg-gray-50 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              disabled={isUpdating}
              className="w-full sm:w-auto px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="medical-record-form"
              disabled={isUpdating || Object.keys(errors).length > 0}
              className="w-full sm:w-auto px-6 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block mr-2" />
                  Updating...
                </>
              ) : (
                <>Update Medical Record</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicalRecordUpdate;
