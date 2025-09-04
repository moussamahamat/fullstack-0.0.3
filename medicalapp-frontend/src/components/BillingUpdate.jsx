import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { debounce } from "lodash";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdateBillingMutation, useGetBillingQuery, useBulkCreateBillingItemsMutation, useDeleteBillingItemMutation } from "../store/slices/billingApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { useGetInsurancePoliciesQuery } from "../store/slices/insurancePolicyApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import BillingItemsEditor from "./BillingItemsEditor";
import { toast } from "react-hot-toast";
import {
  XMarkIcon,
  ShieldCheckIcon,
  UserIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  PencilSquareIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  InformationCircleIcon
} from "@heroicons/react/24/outline";

const BillingUpdate = ({ billing, billingId, closeModal }) => {
  const modalRef = useRef(null);
  const patientSearchRef = useRef(null);
  const insuranceSearchRef = useRef(null);
  const patientDropdownRef = useRef(null);
  const insuranceDropdownRef = useRef(null);
  const submittingRef = useRef(false);

  useClickOutside(modalRef, closeModal, [patientDropdownRef, insuranceDropdownRef]);

  // Form state
  const [formData, setFormData] = useState({
    patient: "",
    insurance_provider: "",
    status: "pending",
    description: "",
  });
  const [items, setItems] = useState([]);

  // UI states
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [insuranceSearchTerm, setInsuranceSearchTerm] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [showInsuranceDropdown, setShowInsuranceDropdown] = useState(false);

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // API queries
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const { data: insurancePolicies = [], isLoading: loadingInsurance } = useGetInsurancePoliciesQuery();
  const [updateBilling, { isLoading: isUpdating }] = useUpdateBillingMutation();
  const [bulkCreateBillingItems] = useBulkCreateBillingItemsMutation();
  const [deleteBillingItem] = useDeleteBillingItemMutation();
  // Always fetch current billing by id (to have up-to-date items)
  const { data: fetchedBilling, refetch: refetchBilling } = useGetBillingQuery(billingId, { skip: !billingId });
  // Prefer fetched data when available, fallback to prop
  const sourceBilling = fetchedBilling || billing;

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
      patient: data.patient ? parseInt(data.patient) : "",
      status: safeStatus,
      description: normalizeString(data.description, 500),
      insurance_provider: data.insurance_provider ? parseInt(data.insurance_provider) : undefined,
    };
  }, [normalizeString]);

  // Calculate items total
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

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.patient) {
      newErrors.patient = "Please select a patient";
    }

    // Validate items
    if (!items || items.length === 0) {
      newErrors.items = "Please add at least one billing item";
    } else {
      items.forEach((it, idx) => {
        const q = parseFloat(it.quantity);
        const up = parseFloat(it.unit_price);
        const d = parseFloat(it.discount || 0);
        const t = parseFloat(it.tax_rate || 0);
        if (!it.description || String(it.description).trim() === "") {
          newErrors[`item_${idx}_description`] = "Description required";
        }
        if (!Number.isFinite(q) || q < 1) newErrors[`item_${idx}_quantity`] = "Qty >= 1";
        if (!Number.isFinite(up) || up < 0) newErrors[`item_${idx}_unit_price`] = "Unit >= 0";
        if (!Number.isFinite(d) || d < 0) newErrors[`item_${idx}_discount`] = "Discount >= 0";
        if (!Number.isFinite(t) || t < 0 || t > 100) newErrors[`item_${idx}_tax_rate`] = "Tax 0-100";
      });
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

  const highlightMatch = (text, searchTerm) => {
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
  };

  // Memoized filtered data
  const patients = useMemo(() => {
    // Handle paginated response - extract results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return [];
    return usersList.filter((user) => user.role === "patient");
  }, [users]);

  const filteredPatients = useMemo(() => {
    if (!patientSearchTerm) return [];
    return patients
      .filter(patient => {
        const fullName = `${patient.first_name} ${patient.last_name}`.toLowerCase();
        const email = patient.email?.toLowerCase() || '';
        const term = patientSearchTerm.toLowerCase();
        return fullName.includes(term) || email.includes(term);
      })
      .sort((a, b) => {
        const term = patientSearchTerm.toLowerCase();
        const aNameStarts = `${a.first_name} ${a.last_name}`.toLowerCase().startsWith(term);
        const bNameStarts = `${b.first_name} ${b.last_name}`.toLowerCase().startsWith(term);
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      })
      .slice(0, 50);
  }, [patientSearchTerm, patients]);

  const filteredInsurance = useMemo(() => {
    if (!insuranceSearchTerm) return [];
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
  const debouncedPatientSearch = useCallback(
    debounce((term) => {
      setPatientSearchTerm(term);
      setShowPatientDropdown(term.length > 0);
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

  const handlePatientSelect = useCallback((patient) => {
    setFormData(prev => ({ ...prev, patient: patient.id }));
    setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
    setShowPatientDropdown(false);
    if (errors.patient) {
      setErrors(prev => ({ ...prev, patient: undefined }));
    }
  }, [errors.patient]);

  const handleInsuranceSelect = useCallback((insurance) => {
    setFormData(prev => ({ ...prev, insurance_provider: insurance.id }));
    const patientDisplayName = insurance.patient_name || 
      (insurance.patient ? `${insurance.patient.first_name || ''} ${insurance.patient.last_name || ''}`.trim() : 'Unknown Patient');
    setInsuranceSearchTerm(`${insurance.insurance_company} - ${patientDisplayName}`);
    setShowInsuranceDropdown(false);
  }, []);

const handleSubmit = async (e) => {
  e.preventDefault();

  setTouched({
    patient: true,
    status: true,
    description: true,
  });

  if (!validateForm()) {
    return;
  }

  const loadingToastId = showLoading("Updating billing and items...");
  try {
    if (submittingRef.current) return;
    submittingRef.current = true;
    const safe = normalizeFormData(formData);
    // Normalize empty optional FKs to null (backend expects null, not empty string)
    if (safe.insurance_provider === undefined || safe.insurance_provider === "") {
      safe.insurance_provider = null;
    }

    const targetId = (sourceBilling && sourceBilling.id) || billingId;

    // Step 1: Update the billing metadata only (without recalculating amount)
    const billingUpdate = { ...safe };
    // Remove amount from update to prevent overriding calculated amount
    delete billingUpdate.amount;
    await updateBilling({ id: targetId, ...billingUpdate }).unwrap();

    // Step 2: Replace billing items (delete existing, then bulk create)
    // Fetch the latest items to avoid duplicates if prop lacked items
    let current = sourceBilling;
    try {
      const refreshed = await refetchBilling();
      // RTKQ refetch returns a result object; prefer data if present
      if (refreshed && refreshed.data) {
        current = refreshed.data;
      }
    } catch (_) {
      // ignore refetch errors; we'll fallback to current
    }

    const existingItemIds = Array.isArray(current?.items) ? current.items.map(i => i.id) : [];
    if (existingItemIds.length > 0) {
      await Promise.allSettled(existingItemIds.map(id => deleteBillingItem(id).unwrap()));
    }

    const normalizedItems = items
      .filter(it => parseInt(it.quantity || 0) > 0 && Number.isFinite(parseFloat(it.unit_price || 0)))
      .map((it, idx) => {
        const qty = parseInt(it.quantity || 1);
        const unit = Number.parseFloat(it.unit_price || 0);
        const discount = Number.parseFloat(it.discount || 0);
        let tax = Number.parseFloat(it.tax_rate || 0);
        if (!Number.isFinite(tax)) tax = 0;
        tax = Math.min(100, Math.max(0, tax));
        return {
          description: (() => {
            const userDesc = String(it.description || "").trim();
            if (userDesc) return userDesc;
            return `Item ${idx + 1} - Qty ${qty} x $${unit.toFixed(2)}`;
          })(),
          quantity: qty,
          unit_price: unit.toFixed(2),
          discount: (Number.isFinite(discount) ? discount : 0).toFixed(2),
          tax_rate: tax.toFixed(2),
        };
      });

    await bulkCreateBillingItems({ billing_id: targetId, items: normalizedItems }).unwrap();

    toast.dismiss(loadingToastId);
    showSuccess("Billing updated successfully!");
    closeModal();
  } catch (error) {
    toast.dismiss(loadingToastId);
    console.error("Update error:", error);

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
      showError(sanitizeErrorMessage(error?.data?.message || "Failed to update billing."));
    }
  } finally {
    submittingRef.current = false;
  }
};

  // Initialize form data from billing prop
  useEffect(() => {
    const b = sourceBilling;
    if (b && users && insurancePolicies) {
      const patientId = typeof b.patient === 'object' && b.patient !== null ? b.patient.id : b.patient;
      const insuranceId = typeof b.insurance_provider === 'object' && b.insurance_provider !== null ? b.insurance_provider.id : b.insurance_provider;

      setFormData({
        patient: patientId ?? "",
        insurance_provider: insuranceId ?? "",
        status: b.status ?? "pending",
        description: b.description ?? "",
      });

      // Pre-fill items from existing billing
      if (Array.isArray(b.items) && b.items.length > 0) {
        const existingItems = b.items.map(item => ({
          description: item.description || "",
          code: item.code || "",
          quantity: item.quantity || 1,
          unit_price: item.unit_price || "0.00",
          discount: item.discount || "0.00",
          tax_rate: item.tax_rate || "0.00"
        }));
        setItems(existingItems);
      } else {
        // If no items exist, create default items based on legacy charge fields
        const defaultItems = [];
        if (b.consultation_fee && parseFloat(b.consultation_fee) > 0) {
          defaultItems.push({
            description: "Consultation Fee",
            code: "",
            quantity: 1,
            unit_price: String(b.consultation_fee),
            discount: "0.00",
            tax_rate: "0.00"
          });
        }
        if (b.service_charges && parseFloat(b.service_charges) > 0) {
          defaultItems.push({
            description: "Service Charges",
            code: "",
            quantity: 1,
            unit_price: String(b.service_charges),
            discount: "0.00",
            tax_rate: "0.00"
          });
        }
        if (b.lab_charges && parseFloat(b.lab_charges) > 0) {
          defaultItems.push({
            description: "Lab Charges",
            code: "",
            quantity: 1,
            unit_price: String(b.lab_charges),
            discount: "0.00",
            tax_rate: "0.00"
          });
        }
        if (b.medication_charges && parseFloat(b.medication_charges) > 0) {
          defaultItems.push({
            description: "Medication Charges",
            code: "",
            quantity: 1,
            unit_price: String(b.medication_charges),
            discount: "0.00",
            tax_rate: "0.00"
          });
        }
        if (b.other_charges && parseFloat(b.other_charges) > 0) {
          defaultItems.push({
            description: "Other Charges",
            code: "",
            quantity: 1,
            unit_price: String(b.other_charges),
            discount: "0.00",
            tax_rate: "0.00"
          });
        }
        if (defaultItems.length > 0) {
          setItems(defaultItems);
        } else if (b.amount && parseFloat(b.amount) > 0) {
          // If no individual charges but there's a total amount, create a single item
          setItems([{
            description: "Billing Charge",
            code: "",
            quantity: 1,
            unit_price: String(b.amount),
            discount: "0.00",
            tax_rate: "0.00"
          }]);
        }
      }

      // Set search terms for patient
      if (patientId) {
        const usersList = users?.results || users || [];
        const patient = Array.isArray(usersList) ? usersList.find((u) => u.id === patientId) : null;
        if (patient) {
          setPatientSearchTerm(`${patient.first_name} ${patient.last_name}`);
        } else if (typeof b.patient === 'object' && b.patient) {
          const nameFromObj = `${b.patient.first_name || ''} ${b.patient.last_name || ''}`.trim();
          if (nameFromObj) setPatientSearchTerm(nameFromObj);
          else if (b.patient.email) setPatientSearchTerm(b.patient.email);
        } else {
          // Fallbacks from billing payload if available
          const fallbackPatientName = b.patient_name || b.patient_full_name || b.patient_email;
          if (fallbackPatientName) setPatientSearchTerm(String(fallbackPatientName));
        }
      }

      // Set search terms for insurance
      if (insuranceId) {
        // Handle paginated response for insurance policies
        const insurancePoliciesList = insurancePolicies?.results || insurancePolicies || [];
        const insurance = Array.isArray(insurancePoliciesList) ? insurancePoliciesList.find((i) => i.id === insuranceId) : null;
        if (insurance) {
          const patientDisplayName = insurance.patient_name || 
            (insurance.patient ? `${insurance.patient.first_name || ''} ${insurance.patient.last_name || ''}`.trim() : 'Unknown Patient');
          setInsuranceSearchTerm(`${insurance.insurance_company} - ${patientDisplayName}`);
        } else if (typeof b.insurance_provider === 'object' && b.insurance_provider) {
          const fromObj = b.insurance_provider.insurance_company || b.insurance_provider.name || b.insurance_provider.policy_number;
          if (fromObj) setInsuranceSearchTerm(String(fromObj));
        } else {
          const fallbackInsurance = b.insurance_provider_name || b.insurance_company || b.insurance_policy_number;
          if (fallbackInsurance) setInsuranceSearchTerm(String(fallbackInsurance));
        }
      }
    }
  }, [sourceBilling]); // Remove users and insurancePolicies to prevent infinite loop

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
                <span className="inline-block h-4 w-4 text-emerald-600 text-center font-bold">#</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Update Billing</h3>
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
          <form id="billing-update-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Patient Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Patient Information
              </h4>

              <div className="relative space-y-2">
                <label htmlFor="patient-search" className="block text-sm font-medium text-gray-700">
                  Patient <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="patient-search"
                    type="text"
                    ref={patientSearchRef}
                    value={patientSearchTerm}
                    onChange={(e) => {
                      const value = e.target.value;
                      debouncedPatientSearch(value);
                      if (value === "") {
                        setFormData(prev => ({ ...prev, patient: "" }));
                        setShowPatientDropdown(false);
                      }
                      if (errors.patient) {
                        setErrors(prev => ({ ...prev, patient: undefined }));
                      }
                    }}
                    onBlur={handleInputBlur}
                    placeholder="Search patient by name or email..."
                    className={`${getInputClasses('patient')} pl-10 pr-10`}
                    name="patient"
                    onFocus={() => {
                      if (patientSearchTerm.length > 0) {
                        setShowPatientDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                    aria-invalid={errors.patient && touched.patient ? "true" : "false"}
                    aria-describedby={errors.patient && touched.patient ? "patient-error" : undefined}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>

                {errors.patient && touched.patient && (
                  <p id="patient-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.patient}
                  </p>
                )}

                {/* Patient Dropdown */}
                {showPatientDropdown && patientSearchTerm && (
                  <div
                    ref={patientDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    <div className="overflow-y-auto max-h-56">
                      {loadingUsers ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading patients...</span>
                          </div>
                        </div>
                      ) : filteredPatients.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <UserIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No patients found</span>
                              {patientSearchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredPatients.map((patient) => (
                            <div
                              key={patient.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handlePatientSelect(patient);
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                  <UserIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    {highlightMatch(`${patient.first_name} ${patient.last_name}`, patientSearchTerm)}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {highlightMatch(patient.email, patientSearchTerm)}
                                  </div>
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
                <div className="space-y-2">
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
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="paid"
                      checked={formData.status === "paid"}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                      <CheckCircleIcon className="h-4 w-4 text-green-500" />
                      Paid
                    </span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="partially_paid"
                      checked={formData.status === "partially_paid"}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                      <CheckCircleIcon className="h-4 w-4 text-yellow-500" />
                      Partially Paid
                    </span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="overdue"
                      checked={formData.status === "overdue"}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                      <CheckCircleIcon className="h-4 w-4 text-red-500" />
                      Overdue
                    </span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="cancelled"
                      checked={formData.status === "cancelled"}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                      <CheckCircleIcon className="h-4 w-4 text-gray-500" />
                      Cancelled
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
                    Update Billing Information
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Itemized billing details ✓ Multiple status options ✓ Insurance integration ✓ Flexible charge management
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
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="billing-update-form"
              disabled={isUpdating || !formData.patient || items.length === 0}
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <PencilSquareIcon className="h-4 w-4" />
                  Update Billing
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingUpdate;