import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import debounce from "lodash/debounce";
import { useCreateBillingMutation, useBulkCreateBillingItemsMutation } from "../store/slices/billingApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetInsurancePoliciesQuery } from "../store/slices/insurancePolicyApi";
import { useGetAppointmentsQuery } from "../store/slices/appointmentApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import BillingItemsEditor from "./BillingItemsEditor";
import useClickOutside from "../hooks/useClickOutside";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  PlusCircleIcon,
  ShieldCheckIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  BuildingOfficeIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const BillingCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const appointmentSearchRef = useRef(null);
  const insuranceSearchRef = useRef(null);
  const appointmentDropdownRef = useRef(null);
  const insuranceDropdownRef = useRef(null);
  const submittingRef = useRef(false);

  useClickOutside(modalRef, closeModal, [appointmentDropdownRef, insuranceDropdownRef]);

  // Form state
  const [formData, setFormData] = useState({
    appointment: "",
    insurance_provider: "",
    status: "pending",
    description: "",
  });
  const [items, setItems] = useState([]);

  // UI states
  const [appointmentSearchTerm, setAppointmentSearchTerm] = useState("");
  const [insuranceSearchTerm, setInsuranceSearchTerm] = useState("");
  const [showAppointmentDropdown, setShowAppointmentDropdown] = useState(false);
  const [showInsuranceDropdown, setShowInsuranceDropdown] = useState(false);

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // API queries
  const { data: usersData = [], isLoading: loadingUsers, refetch: refetchUsers } = useGetUsersQuery();
  const users = usersData?.results || usersData || [];
  const {
    data: appointments = [],
    isLoading: loadingAppointments,
    refetch: refetchAppointments
  } = useGetAppointmentsQuery({
    status: 'completed'
  });
  const { data: insurancePoliciesData = [], isLoading: loadingInsurance } = useGetInsurancePoliciesQuery();
  const insurancePolicies = insurancePoliciesData?.results || insurancePoliciesData || [];
  const [createBilling, { isLoading: isCreating }] = useCreateBillingMutation();
  const [bulkCreateBillingItems] = useBulkCreateBillingItemsMutation();

  // Helpers: sanitize error messages and normalize values before submission
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  const normalizeString = useCallback((val, maxLen = 500, allowCharsRegex = /[\s\S]/g) => {
    if (val === null || val === undefined) return "";
    const trimmed = String(val).trim().replace(/[<>"'`]/g, "");
    const safe = (trimmed.match(allowCharsRegex) || []).join("");
    return safe.slice(0, maxLen);
  }, []);

  const normalizeFormData = useCallback((data) => {
    const statusWhiteList = ["pending", "paid", "partially_paid", "overdue", "cancelled"];
    const safeStatus = statusWhiteList.includes(data.status) ? data.status : "pending";
    return {
      appointment: data.appointment ? parseInt(data.appointment) : "",
      status: safeStatus,
      description: normalizeString(data.description, 500),
      insurance_provider: data.insurance_provider ? parseInt(data.insurance_provider) : undefined,
    };
  }, [normalizeString]);

  // Get appointments without billing
  const unbilledAppointments = useMemo(() => {
    const appointmentsList = appointments?.results || appointments || [];
    if (!Array.isArray(appointmentsList)) return [];
    return appointmentsList.filter(apt => !apt.has_billing);
  }, [appointments]);

  const itemsTotal = useMemo(() => {
    const toNum = (v) => {
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : 0;
    };
    return items.reduce((sum, it) => {
      const subtotal = toNum(it.quantity) * toNum(it.unit_price);
      const discounted = Math.max(subtotal - toNum(it.discount), 0);
      const tax = discounted * (toNum(it.tax_rate) / 100);
      return sum + discounted + tax;
    }, 0);
  }, [items]);

  // Auto-populate from appointment
  useEffect(() => {
    if (formData.appointment && unbilledAppointments.length > 0) {
      const selectedAppointment = unbilledAppointments.find(apt => apt.id === parseInt(formData.appointment));
      if (selectedAppointment) {
        // Auto-populate charges
        const consultationFee = selectedAppointment.doctor?.consultation_fee || 0;
        const serviceFee = selectedAppointment.service_type?.base_price || 0;

        setFormData(prev => ({
          ...prev,
          consultation_fee: consultationFee.toString(),
          service_charges: serviceFee.toString(),
          description: `Billing for appointment on ${selectedAppointment.date} at ${selectedAppointment.start_time} - ${selectedAppointment.service_type?.name || 'Consultation'}`
        }));

        // Update search terms
        const usersList = users?.results || users || [];
        const patient = Array.isArray(usersList) ? usersList.find(user => user.id === selectedAppointment.patient) : null;

        setAppointmentSearchTerm(
          `${selectedAppointment.date} - ${selectedAppointment.start_time} - ${patient?.first_name} ${patient?.last_name} (${selectedAppointment.service_type?.name || 'Consultation'})`
        );

        // Auto-populate insurance
        const patientInsurance = Array.isArray(insurancePolicies) ? insurancePolicies.find(
          ins => ins.patient === selectedAppointment.patient &&
          new Date(ins.valid_until) >= new Date()
        ) : null;
        if (patientInsurance) {
          setFormData(prev => ({
            ...prev,
            insurance_provider: patientInsurance.id.toString()
          }));
          const patientDisplayName = patientInsurance.patient_name || 
            (patientInsurance.patient ? `${patientInsurance.patient.first_name || ''} ${patientInsurance.patient.last_name || ''}`.trim() : 'Unknown Patient');
          setInsuranceSearchTerm(`${patientInsurance.insurance_company} - ${patientDisplayName}`);
        }
      }
    }
  }, [formData.appointment, unbilledAppointments, users, insurancePolicies]);

  // Validation function - Fixed to be more lenient and clear
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.appointment) {
      newErrors.appointment = "Please select an appointment";
    }

    // Validate items - Fixed validation logic
    if (!items || items.length === 0) {
      newErrors.items = "Please add at least one billing item";
    } else {
      let hasValidItems = false;
      items.forEach((it, idx) => {
        const q = parseFloat(it.quantity || 0);
        const up = parseFloat(it.unit_price || 0);
        const d = parseFloat(it.discount || 0);
        const t = parseFloat(it.tax_rate || 0);

        if (it.description && String(it.description).trim() !== "" && q > 0 && up >= 0) {
          hasValidItems = true;
        }

        if (!it.description || String(it.description).trim() === "") {
          newErrors[`item_${idx}_description`] = "Description required";
        }
        if (!Number.isFinite(q) || q < 1) {
          newErrors[`item_${idx}_quantity`] = "Quantity must be at least 1";
        }
        if (!Number.isFinite(up) || up < 0) {
          newErrors[`item_${idx}_unit_price`] = "Unit price must be 0 or greater";
        }
        if (!Number.isFinite(d) || d < 0) {
          newErrors[`item_${idx}_discount`] = "Discount must be 0 or greater";
        }
        if (!Number.isFinite(t) || t < 0 || t > 100) {
          newErrors[`item_${idx}_tax_rate`] = "Tax rate must be between 0-100";
        }
      });

      if (!hasValidItems) {
        newErrors.items = "At least one valid billing item is required";
      }
    }

    if (!formData.status) {
      newErrors.status = "Status is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, items]);

  // Helper functions
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'
      }
    `.trim();
  };

  const highlightMatch = useCallback((text, searchTerm) => {
    if (!searchTerm || !text) return text;
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <span key={index} className="bg-emerald-100 text-emerald-800 font-medium">
          {part}
        </span>
      ) : part
    );
  }, []);

  // Memoized filtered data
  const filteredAppointments = useMemo(() => {
    if (!appointmentSearchTerm) return [];
    return unbilledAppointments
      .filter(appointment => {
        const patient = users.find(user => user.id === appointment.patient);
        const patientName = patient ? `${patient.first_name} ${patient.last_name}`.toLowerCase() : '';
        const serviceName = appointment.service_type?.name?.toLowerCase() || '';
        const date = appointment.date?.toLowerCase() || '';
        const term = appointmentSearchTerm.toLowerCase();
        return patientName.includes(term) || serviceName.includes(term) || date.includes(term);
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 50);
  }, [appointmentSearchTerm, unbilledAppointments, users]);

  const filteredInsurance = useMemo(() => {
    if (!insuranceSearchTerm) return [];
    if (!Array.isArray(insurancePolicies)) return [];
    return insurancePolicies
      .filter(insurance => {
        const companyName = insurance.insurance_company?.toLowerCase() || '';
        const patientName = insurance.patient_name?.toLowerCase() || '';
        const policyNumber = insurance.policy_number?.toLowerCase() || '';
        const term = insuranceSearchTerm.toLowerCase();
        return companyName.includes(term) || patientName.includes(term) || policyNumber.includes(term);
      })
      .filter(insurance => new Date(insurance.valid_until) >= new Date()) // Only active policies
      .sort((a, b) => {
        const term = insuranceSearchTerm.toLowerCase();
        const aCompanyStarts = a.insurance_company?.toLowerCase().startsWith(term);
        const bCompanyStarts = b.insurance_company?.toLowerCase().startsWith(term);
        if (aCompanyStarts && !bCompanyStarts) return -1;
        if (!aCompanyStarts && bCompanyStarts) return 1;
        return (a.insurance_company || '').localeCompare(b.insurance_company || '');
      })
      .slice(0, 50);
  }, [insuranceSearchTerm, insurancePolicies]);

  // Debounced search handlers
  const debouncedAppointmentSearch = useCallback(
    debounce((term) => {
      setAppointmentSearchTerm(term);
      setShowAppointmentDropdown(term.length > 0);
    }, 100),
    []
  );

  const debouncedInsuranceSearch = useCallback(
    debounce((term) => {
      setInsuranceSearchTerm(term);
      setShowInsuranceDropdown(term.length > 0);
    }, 100),
    []
  );

  // Event handlers
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }, []);

  const handleAppointmentSelect = useCallback((appointment) => {
    setFormData(prev => ({ ...prev, appointment: appointment.id.toString() }));
    const patient = users.find(user => user.id === appointment.patient);
    const appointmentText = `${appointment.date} - ${appointment.start_time} - ${patient?.first_name} ${patient?.last_name} (${appointment.service_type?.name || 'Consultation'})`;
    setAppointmentSearchTerm(appointmentText);
    setShowAppointmentDropdown(false);

    if (errors.appointment) {
      setErrors(prev => ({ ...prev, appointment: undefined }));
    }

    // Seed default items from appointment if available - Fixed to ensure items are added
    const consult = appointment.doctor?.consultation_fee || 0;
    const service = appointment.service_type?.base_price || 0;
    const seeded = [];

    if (consult > 0) {
      seeded.push({ 
        description: "Consultation Fee", 
        quantity: "1", 
        unit_price: consult.toString(), 
        discount: "0.00", 
        tax_rate: "0.00" 
      });
    }
    if (service > 0) {
      seeded.push({ 
        description: appointment.service_type?.name || "Service Fee", 
        quantity: "1", 
        unit_price: service.toString(), 
        discount: "0.00", 
        tax_rate: "0.00" 
      });
    }

    // If no default items, add a basic item
    if (seeded.length === 0) {
      seeded.push({
        description: "Medical Service",
        quantity: "1",
        unit_price: "100.00",
        discount: "0.00",
        tax_rate: "0.00"
      });
    }

    setItems(seeded);

    // Clear items validation error
    if (errors.items) {
      setErrors(prev => ({ ...prev, items: undefined }));
    }
  }, [errors.appointment, errors.items, users]);

  const handleInsuranceSelect = useCallback((insurance) => {
    setFormData(prev => ({ ...prev, insurance_provider: insurance.id.toString() }));
    const patientDisplayName = insurance.patient_name || 
      (insurance.patient ? `${insurance.patient.first_name || ''} ${insurance.patient.last_name || ''}`.trim() : 'Unknown Patient');
    setInsuranceSearchTerm(`${insurance.insurance_company} - ${patientDisplayName}`);
    setShowInsuranceDropdown(false);
  }, []);

  // Fixed submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all fields as touched for validation display
    setTouched({
      appointment: true,
      status: true,
      description: true,
    });

    if (!validateForm()) {
      showError("Please fix the form errors before submitting");
      return;
    }

    if (submittingRef.current) return;
    submittingRef.current = true;

    const loadingToastId = showLoading("Creating billing and items...");

    try {
      const safe = normalizeFormData(formData);
      const payload = { ...safe };

      if (safe.appointment) {
        const selectedAppointment = unbilledAppointments.find(apt => apt.id === parseInt(safe.appointment));
        if (selectedAppointment) {
          payload.patient = selectedAppointment.patient;
        }
      }

      // Step 1: create the billing (without items)
      const created = await createBilling(payload).unwrap();

      // Step 2: bulk create items referencing the created billing id
      const billingId = created?.id;
      if (!billingId) {
        throw new Error("Billing created but no ID returned");
      }

      // Filter out empty/invalid items, then normalize with clamped/quantized decimals
      const normalizedItems = items
        .filter((it) => {
          const qty = parseFloat(it.quantity || 0);
          const price = parseFloat(it.unit_price || 0);
          const desc = String(it.description || "").trim();
          return qty > 0 && price >= 0 && desc !== "";
        })
        .map((it, idx) => {
          const qty = parseInt(it.quantity || 1);
          const unit = Number.parseFloat(it.unit_price || 0);
          const discount = Number.parseFloat(it.discount || 0);
          let tax = Number.parseFloat(it.tax_rate || 0);
          if (!Number.isFinite(tax)) tax = 0;
          tax = Math.min(100, Math.max(0, tax));
          return ({
            description: String(it.description || "").trim() || `Item ${idx + 1}`,
            quantity: qty,
            unit_price: unit.toFixed(2),
            discount: (Number.isFinite(discount) ? discount : 0).toFixed(2),
            tax_rate: tax.toFixed(2),
          });
        });

      if (normalizedItems.length > 0) {
        await bulkCreateBillingItems({ billing_id: billingId, items: normalizedItems }).unwrap();
      }

      toast.dismiss(loadingToastId);
      showSuccess("Billing created successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error);

      if (error?.data && typeof error.data === 'object') {
        if (error.data.non_field_errors) {
          showError(sanitizeErrorMessage(error.data.non_field_errors[0]));
        } else if (error.data.detail) {
          showError(sanitizeErrorMessage(error.data.detail));
        } else {
          const backendErrors = {};
          Object.keys(error.data).forEach(key => {
            const raw = Array.isArray(error.data[key]) ? error.data[key][0] : error.data[key];
            backendErrors[key] = sanitizeErrorMessage(raw);
          });
          setErrors(backendErrors);
          showError("Please check the form for errors");
        }
      } else {
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to create billing."));
      }
    } finally {
      submittingRef.current = false;
    }
  };

  // Fetch users when component mounts
  useEffect(() => {
    refetchUsers();
  }, [refetchUsers]);

  // Check if form can be submitted - Fixed logic
  const canSubmit = useMemo(() => {
    return !isCreating && 
           formData.appointment && 
           items.length > 0 && 
           items.some(item => {
             const qty = parseFloat(item.quantity || 0);
             const price = parseFloat(item.unit_price || 0);
             const desc = String(item.description || "").trim();
             return qty > 0 && price >= 0 && desc !== "";
           });
  }, [isCreating, formData.appointment, items]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <span className="inline-block w-4 h-4 text-emerald-600 text-center font-bold">#</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Create Billing</h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Appointment Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Select Completed Appointment
              </h4>

              <div className="relative space-y-2">
                <label htmlFor="appointment-search" className="block text-sm font-medium text-gray-700">
                  Completed Appointment (Unbilled Only) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="appointment-search"
                    type="text"
                    ref={appointmentSearchRef}
                    value={appointmentSearchTerm}
                    onChange={(e) => {
                      const value = e.target.value;
                      debouncedAppointmentSearch(value);
                      if (value === "") {
                        setFormData(prev => ({ ...prev, appointment: "" }));
                        setShowAppointmentDropdown(false);
                      }
                      if (errors.appointment) {
                        setErrors(prev => ({ ...prev, appointment: undefined }));
                      }
                    }}
                    onBlur={handleInputBlur}
                    placeholder="Search by patient name, date, or service..."
                    className={`${getInputClasses('appointment')} pl-10 pr-10`}
                    name="appointment"
                    onFocus={() => {
                      if (appointmentSearchTerm.length > 0) {
                        setShowAppointmentDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                    aria-invalid={errors.appointment && touched.appointment ? "true" : "false"}
                    aria-describedby={errors.appointment && touched.appointment ? "appointment-error" : undefined}
                  />
                  <CalendarIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>

                {errors.appointment && touched.appointment && (
                  <p id="appointment-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.appointment}
                  </p>
                )}

                {/* Appointment Dropdown */}
                {showAppointmentDropdown && appointmentSearchTerm && (
                  <div
                    ref={appointmentDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    <div className="overflow-y-auto max-h-56">
                      {loadingAppointments ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading appointments...</span>
                          </div>
                        </div>
                      ) : filteredAppointments.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <CalendarIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No unbilled appointments found</span>
                              {appointmentSearchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredAppointments.map((appointment) => {
                            const patient = users.find(user => user.id === appointment.patient);
                            const doctor = users.find(user => user.id === appointment.doctor);
                            return (
                              <div
                                key={appointment.id}
                                className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleAppointmentSelect(appointment);
                                }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                }}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-emerald-100 rounded-lg">
                                    <CalendarIcon className="h-4 w-4 text-emerald-600" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 text-sm truncate">
                                      {highlightMatch(`${patient?.first_name} ${patient?.last_name}`, appointmentSearchTerm)} - {appointment.service_type?.name || 'Consultation'}
                                    </div>
                                    <div className="text-xs text-gray-500 truncate">
                                      {highlightMatch(appointment.date, appointmentSearchTerm)} at {appointment.start_time} - Dr. {doctor?.first_name} {doctor?.last_name}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircleIcon className="h-4 w-4" />
                Billing Status
              </h4>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Status <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="pending"
                      checked={formData.status === "pending"}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                      aria-invalid={errors.status && touched.status ? "true" : "false"}
                      aria-describedby={errors.status && touched.status ? "status-error" : undefined}
                    />
                    <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                      <CheckCircleIcon className="h-4 w-4 text-orange-500" />
                      Pending
                    </span>
                  </label>
                </div>
                {errors.status && touched.status && (
                  <p id="status-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.status}
                  </p>
                )}
              </div>
            </div>

            {/* Insurance Provider */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ShieldCheckIcon className="h-4 w-4" />
                Insurance Provider
              </h4>

              <div className="relative space-y-2">
                <label htmlFor="insurance-search" className="block text-sm font-medium text-gray-700">
                  Insurance Provider (Optional)
                </label>
                <div className="relative">
                  <input
                    id="insurance-search"
                    type="text"
                    ref={insuranceSearchRef}
                    value={insuranceSearchTerm}
                    onChange={(e) => {
                      const value = e.target.value;
                      debouncedInsuranceSearch(value);
                      if (value === "") {
                        setFormData(prev => ({ ...prev, insurance_provider: "" }));
                        setShowInsuranceDropdown(false);
                      }
                    }}
                    placeholder="Search insurance provider..."
                    className="w-full px-4 py-3 pl-10 pr-10 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 bg-white"
                    onFocus={() => {
                      if (insuranceSearchTerm.length > 0) {
                        setShowInsuranceDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Insurance Dropdown */}
                {showInsuranceDropdown && insuranceSearchTerm && (
                  <div
                    ref={insuranceDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    <div className="overflow-y-auto max-h-56">
                      {loadingInsurance ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading insurance providers...</span>
                          </div>
                        </div>
                      ) : filteredInsurance.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <ShieldCheckIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No active insurance providers found</span>
                              {insuranceSearchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredInsurance.map((insurance) => (
                            <div
                              key={insurance.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleInsuranceSelect(insurance);
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                  <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    {highlightMatch(insurance.insurance_company || `Insurance #${insurance.id}`, insuranceSearchTerm)}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    Patient: {highlightMatch(
                                      insurance.patient_name || 
                                      (insurance.patient ? `${insurance.patient.first_name || ''} ${insurance.patient.last_name || ''}`.trim() : 'Unknown Patient'), 
                                      insuranceSearchTerm
                                    )}
                                  </div>
                                  {insurance.policy_number && (
                                    <div className="text-xs text-emerald-600 font-medium">
                                      Policy: {highlightMatch(insurance.policy_number, insuranceSearchTerm)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Billing Items */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Billing Items
              </h4>
              <BillingItemsEditor 
                items={items} 
                setItems={setItems} 
                errors={errors}
                touched={touched}
              />
              {errors.items && (
                <p className="flex items-center gap-2 text-sm text-red-600 mt-2">
                  <ExclamationTriangleIcon className="h-4 w-4" />
                  {errors.items}
                </p>
              )}
              <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-emerald-800">Total Amount:</span>
                  <span className="text-lg font-bold text-emerald-900">
                    ${itemsTotal.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                placeholder="Enter billing description (optional)"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                maxLength={500}
                aria-describedby="description-help"
              />
              <p id="description-help" className="text-xs text-gray-500">
                {formData.description.length}/500 characters
              </p>
            </div>

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">
                    Smart Billing Features
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Automatic medical record linking ✓ Pre-populated charges ✓ Duplicate billing prevention ✓ Insurance auto-detection
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              disabled={isCreating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating...
                </>
              ) : (
                <>
                  <PlusCircleIcon className="h-4 w-4" />
                  Create Billing
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingCreate;