import React, { useState, useRef, useMemo, useCallback, useEffect } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdatePaymentMutation } from "../store/slices/paymentApi";
import { useGetBillingsQuery } from "../store/slices/billingApi";
import { useGetUsersQuery } from "../store/slices/userApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import debounce from "lodash/debounce";
import {
  XMarkIcon,
  PencilSquareIcon,
  CreditCardIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  UserIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const PaymentUpdate = ({ payment, closeModal }) => {
  const modalRef = useRef(null);
  const billSearchRef = useRef(null);
  const billDropdownRef = useRef(null);
  const processedBySearchRef = useRef(null);
  const processedByDropdownRef = useRef(null);

  useClickOutside(modalRef, closeModal, [billDropdownRef, processedByDropdownRef]);

  const [formData, setFormData] = useState({
    billing: "",
    amount: "",
    payment_method: "cash",
    status: "success",
    notes: "",
    processed_by: null,
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [showBillDropdown, setShowBillDropdown] = useState(false);
  const [processedBySearchTerm, setProcessedBySearchTerm] = useState("");
  const [showProcessedByDropdown, setShowProcessedByDropdown] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { data: billings = [], isLoading: loadingBillings } = useGetBillingsQuery();
  const { data: users = [], isLoading: loadingUsers } = useGetUsersQuery();
  const [updatePayment, { isLoading: isUpdating }] = useUpdatePaymentMutation();

  // Helpers: sanitize error messages and normalize values before submission
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  const normalizeString = useCallback((val, maxLen = 200, allowCharsRegex = /[\s\S]/g) => {
    if (val === null || val === undefined) return "";
    const trimmed = String(val).trim().replace(/[<>"'`]/g, "");
    const safe = (trimmed.match(allowCharsRegex) || []).join("");
    return safe.slice(0, maxLen);
  }, []);

  const normalizeFormData = useCallback((data) => {
    const safeMethod = ["cash","card","bank_transfer","online","insurance","check"].includes(data.payment_method)
      ? data.payment_method
      : "cash";
    const safeStatus = ["pending","success","failed"].includes(data.status)
      ? data.status
      : "pending";
    const amountNum = Number.parseFloat(data.amount);
    return {
      billing: data.billing ? parseInt(data.billing) : "",
      amount: Number.isFinite(amountNum) ? Number(amountNum.toFixed(2)) : "",
      payment_method: safeMethod,
      status: safeStatus,
      notes: normalizeString(data.notes, 500),
      processed_by: data.processed_by ? parseInt(data.processed_by) : null,
    };
  }, [normalizeString]);

  useEffect(() => {
    if (payment) {
      setFormData({
        billing: payment.billing || "",
        amount: payment.amount?.toString() || "",
        payment_method: payment.payment_method || "cash",
        status: payment.status || "pending",
        notes: payment.notes || "",
        processed_by: payment.processed_by || null,
      });

      if (payment.billing_details || payment.billing_patient_name) {
        setSearchTerm(
          payment.billing_details?.patient_name || payment.billing_patient_name || 'Unknown Patient'
        );
      }

      if (payment.processed_by_name) {
        setProcessedBySearchTerm(payment.processed_by_name);
      }
    }
  }, [payment]);

  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.billing) {
      newErrors.billing = "Please select a bill";
    }
    if (!formData.amount) {
      newErrors.amount = "Payment amount is required";
    } else {
      const amount = parseFloat(formData.amount);
      if (isNaN(amount) || amount <= 0) {
        newErrors.amount = "Amount must be a positive number";
      } else if (amount > 999999.99) {
        newErrors.amount = "Amount cannot exceed $999,999.99";
      }
    }
    if (!formData.payment_method) {
      newErrors.payment_method = "Please select a payment method";
    }
    if (!formData.status) {
      newErrors.status = "Please select a payment status";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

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

  const filteredBills = useMemo(() => {
    if (!searchTerm) return [];
    // Handle paginated response - access results array
    const billsList = billings?.results || billings || [];
    if (!Array.isArray(billsList)) return [];
    
    return billsList
      .filter(bill => {
        const isUnpaidOrPending = bill.status === 'unpaid' || bill.status === 'pending';
        const amountStr = bill.amount?.toString() || '';
        const idStr = bill.id?.toString() || '';
        const patientName = bill.patient_name?.toLowerCase() || '';
        const term = searchTerm.toLowerCase();
        return isUnpaidOrPending && (amountStr.includes(term) || idStr.includes(term) || patientName.includes(term));
      })
      .sort((a, b) => {
        const term = searchTerm.toLowerCase();
        const aPatientStarts = a.patient_name?.toLowerCase().startsWith(term);
        const bPatientStarts = b.patient_name?.toLowerCase().startsWith(term);
        if (aPatientStarts && !bPatientStarts) return -1;
        if (!aPatientStarts && bPatientStarts) return 1;
        return (a.patient_name || '').localeCompare(b.patient_name || '');
      })
      .slice(0, 50);
  }, [searchTerm, billings]);

  const filteredProcessedBy = useMemo(() => {
    if (!processedBySearchTerm) return [];
    const term = processedBySearchTerm.toLowerCase();
    // Handle paginated response - access results array
    const usersList = users?.results || users || [];
    if (!Array.isArray(usersList)) return [];
    
    return usersList
      .filter(user => `${user.first_name} ${user.last_name}`.toLowerCase().includes(term))
      .slice(0, 50);
  }, [processedBySearchTerm, users]);

  const debouncedBillSearch = useCallback(
    debounce((term) => {
      setSearchTerm(term);
      setShowBillDropdown(term.length > 0);
    }, 100),
    []
  );

  const debouncedProcessedBySearch = useCallback(
    debounce((term) => {
      setProcessedBySearchTerm(term);
      setShowProcessedByDropdown(term.length > 0);
    }, 100),
    []
  );

  const handleInputChange = useCallback((e) => {
    const { name, value, type } = e.target;
    const finalValue = type === 'number' ? value : value;
    setFormData(prev => ({ ...prev, [name]: finalValue }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  }, []);

  const handleBillSelect = useCallback((bill) => {
    setFormData(prev => ({
      ...prev,
      billing: bill.id,
      amount: bill.outstanding_amount?.toString() || '',
    }));
    setSearchTerm(`${bill.patient_name || 'Unknown Patient'}`);
    setShowBillDropdown(false);
    if (errors.billing) {
      setErrors(prev => ({ ...prev, billing: undefined }));
    }
  }, [errors.billing]);

  const handleProcessedBySelect = useCallback((user) => {
    setFormData(prev => ({
      ...prev,
      processed_by: user.id,
    }));
    setProcessedBySearchTerm(`${user.first_name} ${user.last_name}`);
    setShowProcessedByDropdown(false);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      billing: true,
      amount: true,
      payment_method: true,
      status: true,
    });

    if (!validateForm()) {
      return;
    }

    const loadingToastId = showLoading("Updating payment...");
    try {
      const safeFormData = normalizeFormData(formData);
      await updatePayment({
        id: payment.id,
        billing: safeFormData.billing,
        amount: safeFormData.amount,
        payment_method: safeFormData.payment_method,
        status: safeFormData.status,
        notes: safeFormData.notes,
        processed_by: safeFormData.processed_by,
      }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Payment updated successfully!");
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
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update payment."));
      }
    }
  };

  // Combine bill and patient name for display in the search input
  const selectedBillDisplay = useMemo(() => {
    if (!formData.billing) return "";
    // Handle paginated response - access results array
    const billsList = billings?.results || billings || [];
    if (!Array.isArray(billsList)) return "";
    
    const selected = billsList.find(bill => bill.id === formData.billing);
    return selected ? `${selected.patient_name || 'Unknown Patient'} - $${selected.amount || '0'}` : "";
  }, [formData.billing, billings]);

  // Effect to set initial search term if payment.billing_details is available
  useEffect(() => {
    if (payment?.billing_details) {
      setSearchTerm(
        `${payment.billing_details.patient_name || 'Unknown Patient'} - $${payment.billing_details.amount || '0'}`
      );
    }
  }, [payment?.billing_details, payment?.billing]);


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
                <PencilSquareIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Update Payment</h3>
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
            {/* Bill Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="h-4 w-4" />
                Select Bill
              </h4>
              <div className="relative space-y-2">
                <label htmlFor="bill-search" className="block text-sm font-medium text-gray-700">
                  Bill <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="bill-search"
                    type="text"
                    ref={billSearchRef}
                    value={searchTerm}
                    onChange={(e) => {
                      const value = e.target.value;
                      debouncedBillSearch(value);
                      if (value === "") {
                        setFormData(prev => ({ ...prev, billing: "", amount: "" }));
                        setShowBillDropdown(false);
                      }
                      if (errors.billing) {
                        setErrors(prev => ({ ...prev, billing: undefined }));
                      }
                    }}
                    onBlur={handleInputBlur}
                    placeholder="Search bill by amount, ID, or patient name..."
                    className={`${getInputClasses('billing')} pl-10 pr-10`}
                    name="billing"
                    onFocus={() => {
                      if (searchTerm.length > 0) {
                        setShowBillDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                    aria-invalid={errors.billing && touched.billing ? "true" : "false"}
                    aria-describedby={errors.billing && touched.billing ? "billing-error" : undefined}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
                {errors.billing && touched.billing && (
                  <p id="billing-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.billing}
                  </p>
                )}
                {showBillDropdown && searchTerm && (
                  <div
                    ref={billDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    <div className="overflow-y-auto max-h-56">
                      {loadingBillings ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading bills...</span>
                          </div>
                        </div>
                      ) : filteredBills.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <DocumentTextIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No unpaid or pending bills found</span>
                              {searchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredBills.map((bill) => (
                            <div
                              key={bill.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleBillSelect(bill);
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                  <DocumentTextIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm truncate">
                                    {highlightMatch(bill.patient_name || 'Unknown Patient', searchTerm)}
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

            {/* Payment Details */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <span className="inline-block h-4 w-4 text-center font-bold">#</span>
                Payment Details
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                    Payment Amount <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="amount"
                      type="number"
                      name="amount"
                      value={formData.amount}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      max="999999.99"
                      className={`${getInputClasses('amount')} pl-10`}
                      inputMode="decimal"
                      autoComplete="off"
                      aria-invalid={errors.amount && touched.amount ? "true" : "false"}
                      aria-describedby={errors.amount && touched.amount ? "amount-error" : undefined}
                    />
                    <span className="inline-block h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none text-center font-bold">#</span>
                  </div>
                  {errors.amount && touched.amount && (
                    <p id="amount-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.amount}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="payment_method" className="block text-sm font-medium text-gray-700">
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="payment_method"
                      name="payment_method"
                      value={formData.payment_method}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      className={`${getInputClasses('payment_method')} pl-10`}
                      aria-invalid={errors.payment_method && touched.payment_method ? "true" : "false"}
                      aria-describedby={errors.payment_method && touched.payment_method ? "payment_method-error" : undefined}
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Credit/Debit Card</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="online">Online Payment</option>
                      <option value="insurance">Insurance</option>
                      <option value="check">Check</option>
                    </select>
                    <CreditCardIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.payment_method && touched.payment_method && (
                    <p id="payment_method-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.payment_method}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Payment Status */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircleIcon className="h-4 w-4" />
                Payment Status
              </h4>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Status <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  {["pending", "success", "failed"].map((status, idx) => (
                    <label key={status} className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        value={status}
                        checked={formData.status === status}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                        aria-invalid={errors.status && touched.status ? "true" : "false"}
                        aria-describedby={errors.status && touched.status && idx === 0 ? "status-error" : undefined}
                      />
                      <span className="ml-2 text-sm text-gray-900 flex items-center gap-2">
                        <CheckCircleIcon
                          className={`h-4 w-4 ${
                            status === "success"
                              ? "text-green-500"
                              : status === "failed"
                              ? "text-red-500"
                              : "text-orange-500"
                          }`}
                        />
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.status && touched.status && (
                  <p id="status-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.status}
                  </p>
                )}
              </div>
            </div>

            {/* Processed By */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                Processed By
              </h4>
              <div className="relative space-y-2">
                <label htmlFor="processed_by" className="block text-sm font-medium text-gray-700">
                  Processor (Optional)
                </label>
                <div className="relative">
                  <input
                    id="processed_by"
                    type="text"
                    ref={processedBySearchRef}
                    value={processedBySearchTerm}
                    onChange={(e) => {
                      const value = e.target.value;
                      debouncedProcessedBySearch(value);
                      if (value === "") {
                        setFormData(prev => ({ ...prev, processed_by: null }));
                        setShowProcessedByDropdown(false);
                      }
                    }}
                    placeholder="Search processor by name..."
                    className="w-full px-4 py-3 pl-10 pr-10 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 bg-white"
                    onFocus={() => {
                      if (processedBySearchTerm.length > 0) {
                        setShowProcessedByDropdown(true);
                      }
                    }}
                    autoComplete="off"
                    maxLength={100}
                    inputMode="text"
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
                {showProcessedByDropdown && processedBySearchTerm && (
                  <div
                    ref={processedByDropdownRef}
                    className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-hidden"
                  >
                    <div className="overflow-y-auto max-h-56">
                      {loadingUsers ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-sm">Loading users...</span>
                          </div>
                        </div>
                      ) : filteredProcessedBy.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <div className="flex flex-col items-center gap-3 text-gray-500">
                            <UserIcon className="h-10 w-10 text-gray-300" />
                            <div>
                              <span className="text-sm block">No users found</span>
                              {processedBySearchTerm && (
                                <span className="text-xs text-gray-400">
                                  Try searching with different keywords
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          {filteredProcessedBy.map((user) => (
                            <div
                              key={user.id}
                              className="w-full px-4 py-3 text-left transition-colors border-b border-gray-50 last:border-b-0 hover:bg-emerald-50 cursor-pointer"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleProcessedBySelect(user);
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
                                    {highlightMatch(`${user.first_name} ${user.last_name}`, processedBySearchTerm)}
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

            {/* Notes */}
            <div className="space-y-2">
              <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                rows={3}
                placeholder="Enter payment notes (optional)"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none bg-white"
                maxLength={500}
                aria-describedby="notes-help"
              />
              <p id="notes-help" className="text-xs text-gray-500">
                {formData.notes.length}/500 characters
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
                    Smart Payment Features
                  </h4>
                  <p className="text-sm text-blue-800">
                    ✓ Automatic bill linking ✓ Real-time validation ✓ Secure payment processing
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
              onClick={handleSubmit}
              disabled={isUpdating || !formData.billing || !formData.amount}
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
                  Update Payment
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentUpdate;