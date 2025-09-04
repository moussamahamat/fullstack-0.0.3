import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  HeartIcon,
  BeakerIcon,
  ScaleIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ClockIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";

const VitalSignDetail = ({ record, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!record) return null;

  const formatDate = (date, includeTime = false) => {
    if (!date) return "N/A";
    try {
      const options = includeTime
        ? { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
        : { year: "numeric", month: "long", day: "numeric" };
      return new Date(date).toLocaleString("en-US", options);
    } catch {
      return "Invalid date";
    }
  };

  const formatVitalSign = (value, unit) => {
    if (value === null || value === undefined || value === "") {
      return "N/A";
    }
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? "N/A" : `${num}${unit || ""}`;
  };

  const formatBloodPressure = (systolic, diastolic) => {
    if (!systolic && !diastolic) return "N/A";
    if (!systolic) return `?/${diastolic} mmHg`;
    if (!diastolic) return `${systolic}/? mmHg`;
    return `${systolic}/${diastolic} mmHg`;
  };

  const getAbnormalStatus = () => {
    return record.is_abnormal;
  };

  const SectionHeader = ({ icon: Icon, title }) => (
    <div className="px-6 py-4 flex items-center gap-3 bg-green-50">
      <Icon className="h-6 w-6 text-green-600" aria-hidden="true" />
      <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">{title}</h2>
    </div>
  );

  const InfoItem = ({ label, value, isAbnormal = false }) => (
    <div className="mb-4">
      <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
      <div className={`text-sm capitalize ${isAbnormal ? "text-red-600 font-medium" : "text-gray-800"}`}>
        {value || "N/A"}
        {isAbnormal && (
          <ExclamationTriangleIcon className="inline-block w-4 h-4 ml-2 text-red-500" />
        )}
      </div>
    </div>
  );

  const calculateBMI = () => {
    if (!record.height || !record.weight) return null;

    const heightInMeters = record.height / 100;
    const bmi = record.weight / (heightInMeters * heightInMeters);
    let category = "";
    let isAbnormal = false;

    if (bmi < 18.5) {
      category = " (Underweight)";
      isAbnormal = true;
    } else if (bmi >= 18.5 && bmi < 25) {
      category = " (Normal)";
    } else if (bmi >= 25 && bmi < 30) {
      category = " (Overweight)";
      isAbnormal = true;
    } else {
      category = " (Obese)";
      isAbnormal = true;
    }

    return {
      value: bmi.toFixed(1),
      category,
      isAbnormal
    };
  };

  const bmiData = calculateBMI();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-6xl rounded-2xl shadow-xl max-h-[90vh] flex flex-col"
        role="dialog"
        aria-labelledby="modal-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-white px-6 py-4 rounded-t-lg relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200"
            aria-label="Close modal"
          >
            <XMarkIcon className="h-5 w-5 text-green-600" />
          </button>
          <h3 id="modal-title" className="text-base font-semibold text-gray-700">
            Vital Signs Record
          </h3>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-gray-600">Complete vital sign measurements</p>
            {getAbnormalStatus() && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                Abnormal Reading
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-4 bg-gray-45">
          {/* Patient Information */}
          <div className="bg-white rounded-lg mb-6 shadow-sm">
            <SectionHeader icon={InformationCircleIcon} title="Patient Information" />
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem label="Patient Name" value={record.patient_name} />
              {record.recorded_by_name && (
                <InfoItem icon={UserGroupIcon} label="Recorded By" value={record.recorded_by_name} />
              )}
              <InfoItem
                label="Measurement Date"
                value={formatDate(record.measurement_date, true)}
              />
              <InfoItem label="Reading Status">
                <span
                  className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                    getAbnormalStatus()
                      ? "bg-red-100 text-red-800"
                      : "bg-green-100 text-green-800"
                  }`}
                >
                  {getAbnormalStatus() ? "Abnormal" : "Normal"}
                </span>
              </InfoItem>
            </div>
          </div>

          {/* Vital Signs */}
          <div className="bg-white rounded-lg mb-6 shadow-sm">
            <SectionHeader icon={HeartIcon} title="Vital Signs" />
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <InfoItem
                label="Temperature"
                value={formatVitalSign(record.temperature, "°C")}
                isAbnormal={record.temperature && (record.temperature < 35.0 || record.temperature > 42.0)}
              />
              <InfoItem
                label="Blood Pressure"
                value={formatBloodPressure(record.blood_pressure_systolic, record.blood_pressure_diastolic)}
                isAbnormal={
                  (record.blood_pressure_systolic && (record.blood_pressure_systolic < 80 || record.blood_pressure_systolic > 200)) ||
                  (record.blood_pressure_diastolic && (record.blood_pressure_diastolic < 50 || record.blood_pressure_diastolic > 120))
                }
              />
              <InfoItem
                label="Heart Rate"
                value={formatVitalSign(record.heart_rate, " bpm")}
                isAbnormal={record.heart_rate && (record.heart_rate < 30 || record.heart_rate > 200)}
              />
              <InfoItem
                label="Respiratory Rate"
                value={formatVitalSign(record.respiratory_rate, " breaths/min")}
                isAbnormal={record.respiratory_rate && (record.respiratory_rate < 10 || record.respiratory_rate > 40)}
              />
              <InfoItem
                label="Oxygen Saturation"
                value={formatVitalSign(record.oxygen_saturation, "%")}
                isAbnormal={record.oxygen_saturation && (record.oxygen_saturation < 80.0 || record.oxygen_saturation > 100.0)}
              />
              <InfoItem
                label="Weight"
                value={formatVitalSign(record.weight, " kg")}
              />
              <InfoItem
                label="Height"
                value={formatVitalSign(record.height, " cm")}
              />
              {bmiData && (
                <InfoItem
                  label="BMI"
                  value={`${bmiData.value} ${bmiData.category}`}
                  isAbnormal={bmiData.isAbnormal}
                />
              )}
            </div>
          </div>

          {/* Notes */}
          {record.notes && (
            <div className="bg-white rounded-lg mb-6 shadow-sm">
              <SectionHeader icon={DocumentTextIcon} title="Clinical Notes" />
              <div className="p-6">
                <div className="rounded text-sm text-gray-800 whitespace-pre-line">
                  {record.notes}
                </div>
              </div>
            </div>
          )}

          {/* Reference Ranges */}
          <div className="bg-white rounded-lg mb-6 shadow-sm">
            <SectionHeader icon={BeakerIcon} title="Reference Ranges" />
            <div className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Vital Signs</h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Temperature: 36.1-37.2°C</li>
                    <li>• Heart Rate: 60-100 bpm</li>
                    <li>• Respiratory Rate: 12-20 breaths/min</li>
                    <li>• Oxygen Saturation: 95-100%</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Blood Pressure</h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Normal: &lt;120/80 mmHg</li>
                    <li>• Elevated: 120-129/&lt;80 mmHg</li>
                    <li>• High Stage 1: 130-139/80-89 mmHg</li>
                    <li>• High Stage 2: ≥140/≥90 mmHg</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* System Information */}
          <div className="bg-white rounded-lg shadow-sm">
            <SectionHeader icon={ClockIcon} title="System Information" />
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <InfoItem label="Record Created" value={formatDate(record.created_at, true)} />
              <InfoItem label="Last Updated" value={formatDate(record.updated_at, true)} />
              {record.medical_record_id && (
                <InfoItem label="Medical Record ID" value={record.medical_record_id} />
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-100 px-6 py-4 rounded-b-lg shadow-sm">
          <div className="flex justify-between items-center text-sm text-gray-600">
            <div>
              <span className="font-medium">Record ID:</span> {record.id} |{" "}
              <span className="font-medium">Taken:</span> {formatDate(record.measurement_date, true)}
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors duration-200 font-medium shadow-sm w-full sm:w-auto"
            >
              Close Record
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VitalSignDetail;
