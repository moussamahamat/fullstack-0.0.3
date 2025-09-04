import React, { useRef, useState, useCallback, useMemo } from "react";
import {
  XMarkIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  InformationCircleIcon,
  CalendarIcon,
  DocumentTextIcon,
  BeakerIcon,
  HeartIcon,
  ShieldCheckIcon,
  IdentificationIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FolderIcon,
  UserGroupIcon,
  ScissorsIcon,
  ShieldExclamationIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ArrowsUpDownIcon,
  PrinterIcon,
  DocumentArrowDownIcon,
} from "@heroicons/react/24/outline";
import HospitalInfo from './HospitalInfo';
import { exportDetailedMedicalRecordToPDF } from '../utils/pdfExport';

// Utility functions
const formatDate = (dateString) =>
  dateString
    ? new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

const formatDateTime = (dateString) =>
  dateString
    ? new Date(dateString).toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const calculateAge = (dob) => {
  if (!dob) return "—";
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

// Reusable components
const SectionHeader = React.memo(({ icon: Icon, title, subtitle, count = null }) => (
  <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-b border-gray-200">
    <div className="flex items-center gap-3">
      <div className="p-1.5 bg-gray-200 rounded-md">
        <Icon className="w-4 h-4 text-gray-700" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-xs text-gray-600 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {count !== null && (
      <span className="bg-gray-200 text-gray-800 text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm">
        {count}
      </span>
    )}
  </div>
));

const InfoCard = React.memo(({ label, value, className = "" }) => (
  <div className={`${className}`}>
    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
      {label}
    </dt>
    <dd className="text-sm text-gray-700">{value || "—"}</dd>
  </div>
));

const ExpandableText = React.memo(({ text, maxLength = 120, fieldId }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  if (!text || text.length <= maxLength) {
    return <span className="text-sm text-gray-700">{text || "—"}</span>;
  }

  return (
    <div>
      <p className="text-sm text-gray-700 leading-relaxed">
        {isExpanded ? text : `${text.substring(0, maxLength)}...`}
      </p>
      <button
        onClick={toggleExpanded}
        className="text-xs text-green-600 hover:text-green-800 font-medium mt-1.5 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 rounded"
        aria-label={isExpanded ? "Show less text" : "Show more text"}
      >
        {isExpanded ? "Show less" : "Show more"}
      </button>
    </div>
  );
});

const TimelineItem = React.memo(({ date, time, title, subtitle, location, status, comments, badges = [] }) => (
  <div className="px-4 py-4 hover:bg-gray-50 transition-all duration-200 border-b border-gray-50 last:border-b-0">
    <div className="flex flex-col lg:flex-row lg:items-start gap-3">
      <div className="lg:w-24 flex-shrink-0">
        <div className="text-sm text-gray-500">{date}</div>
        {time && <div className="text-xs text-gray-400 mt-1">{time}</div>}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h4 className="text-sm font-semibold text-gray-800 truncate">{title}</h4>
          {badges.map((badge, idx) => (
            <span key={idx} className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
              {badge.text}
            </span>
          ))}
        </div>

        {subtitle && <p className="text-sm text-gray-600 mb-2">{subtitle}</p>}
        {location && <p className="text-xs text-gray-500 mb-2">{location}</p>}

        {comments && (
          <div className="mt-2">
            <ExpandableText text={comments} fieldId={`comments-${Math.random()}`} />
          </div>
        )}
      </div>

      {status && (
        <div className="lg:w-20 flex-shrink-0">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium shadow-sm ${
            status === 'Active' || status === 'Normal' ? 'bg-green-100 text-green-800 border border-green-200' :
            status === 'Inactive' ? 'bg-gray-100 text-gray-800 border border-gray-200' :
            status === 'Abnormal' ? 'bg-red-100 text-red-800 border border-red-200' :
            'bg-green-100 text-green-800 border border-green-200'
          }`}>
            {status}
          </span>
        </div>
      )}
    </div>
  </div>
));

const LabResultItem = React.memo(({ item }) => (
  <div className="px-4 py-3 border-b border-gray-100 last:border-b-0">
    <div className="grid grid-cols-1 md:grid-cols-9 gap-2">
      <InfoCard label="Lab Number" value={item.lab_number || "—"} />
      <InfoCard label="Test" value={item.test_name || "—"} />
      <InfoCard label="Category" value={
        item.test_category ? (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 capitalize">
            {item.test_category}
          </span>
        ) : "—"
      } />
      <InfoCard label="Result" value={item.result || "—"} className="font-medium" />
      <InfoCard label="Range" value={item.reference_range || "—"} />
      <InfoCard label="Unit" value={item.unit || "—"} />
      <InfoCard label="Priority" value={
        item.priority ? (
          <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
            item.priority === 'high' ? 'text-red-600 bg-red-50 border border-red-200' :
            item.priority === 'normal' ? 'text-blue-600 bg-blue-50 border border-blue-200' :
            'text-gray-600 bg-gray-50 border border-gray-200'
          }`}>
            {item.priority}
          </span>
        ) : "—"
      } />
      <InfoCard label="Abnormal" value={
        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
          item.is_abnormal ? 'text-red-600 bg-red-50 border border-red-200' : 'text-green-600 bg-green-50 border border-green-200'
        }`}>
          {item.is_abnormal ? (
            <>
              <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
              Yes
            </>
          ) : (
            <>
              <CheckCircleIcon className="h-3 w-3 mr-1" />
              No
            </>
          )}
        </span>
      } />
      <InfoCard label="Status" value={
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shadow-sm ${
          item.status === 'Normal' || item.status === 'completed' ? 'bg-green-100 text-green-800 border border-green-200' :
          item.status === 'Abnormal' ? 'bg-red-100 text-red-800 border border-red-200' :
          item.status === 'pending' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' :
          item.status === 'in_progress' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
          'bg-gray-100 text-gray-800 border border-gray-200'
        }`}>
          {item.status || "—"}
        </span>
      } />
    </div>
    {item.notes && (
      <div className="mt-4 pt-4 border-t border-gray-100">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">notes</p>
        <p className="text-sm text-gray-700">{item.notes}</p>
      </div>
    )}
    {item.technician_notes && (
      <div className="mt-3 pt-2 border-t border-gray-100">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">technician notes</p>
        <p className="text-sm text-gray-700">{item.technician_notes}</p>
      </div>
    )}
  </div>
));

const MedicalRecordDetail = ({ medicalRecord, onClose }) => {
  const modalRef = useRef();

  // Filter and navigation state
  const [activeSection, setActiveSection] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState({ start: '', end: '' });
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // PDF Export handler
  const handleExportPDF = useCallback(async () => {
    try {
      setIsExportingPDF(true);
      const success = await exportDetailedMedicalRecordToPDF(medicalRecord);
      if (!success) {
        console.error('Failed to generate PDF');
        alert('Error generating PDF. Please try again.');
      }
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsExportingPDF(false);
    }
  }, [medicalRecord]);

  // Handle escape key
  React.useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose(event);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Handle click outside to close modal
  React.useEffect(() => {
    const listener = (event) => {
      if (!modalRef.current || modalRef.current.contains(event.target)) return;
      onClose(event);
    };
    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);
    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [onClose]);

  // Focus management
  React.useEffect(() => {
    const previousActiveElement = document.activeElement;
    if (modalRef.current) {
      modalRef.current.focus();
    }
    return () => {
      if (previousActiveElement) {
        previousActiveElement.focus();
      }
    };
  }, []);

  // Filter and sort data based on current filters
  const filteredData = useMemo(() => {
    if (!medicalRecord) return {};

    const filterByDate = (items, dateField = 'created_at') => {
      if (!items || !Array.isArray(items)) return [];
      if (!dateFilter.start && !dateFilter.end) return [...items];
      return items.filter(item => {
        const itemDate = new Date(item[dateField]);
        const startDate = dateFilter.start ? new Date(dateFilter.start) : null;
        const endDate = dateFilter.end ? new Date(dateFilter.end) : null;
        return (!startDate || itemDate >= startDate) && (!endDate || itemDate <= endDate);
      });
    };

    const filterBySearch = (items, searchFields) => {
      if (!items || !Array.isArray(items)) return [];
      if (!searchTerm) return [...items];
      const searchLower = searchTerm.toLowerCase();
      return items.filter(item => 
        searchFields.some(field => 
          item[field]?.toString().toLowerCase().includes(searchLower)
        )
      );
    };

    const filterByStatus = (items, statusField = 'status') => {
      if (!items || !Array.isArray(items)) return [];
      if (statusFilter === 'all') return [...items];
      return items.filter(item => item[statusField] === statusFilter);
    };

    const sortByDate = (items, dateField = 'created_at') => {
      if (!items || !Array.isArray(items)) return [];
      return [...items].sort((a, b) => {
        const dateA = new Date(a[dateField]);
        const dateB = new Date(b[dateField]);
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
    };

    return {
      appointments: sortByDate(
        filterByStatus(
          filterBySearch(
            filterByDate(medicalRecord.appointments || [], 'date'),
            ['doctor_name', 'service_type_name', 'additional_info']
          ),
          'status_display'
        ),
        'date'
      ),
      labResults: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.lab_results || []),
          ['test_code', 'doctor_name']
        )
      ),
      prescriptions: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.prescriptions || [], 'prescription_date'),
          ['doctor_name', 'prescription_number']
        ),
        'prescription_date'
      ),
      allergies: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.allergies || []),
          ['doctor_name']
        )
      ),
      chronicConditions: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.chronic_conditions || []),
          ['doctor_name']
        )
      ),
      surgicalHistory: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.surgical_history || []),
          ['doctor_name']
        )
      ),
      familyHistory: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.family_history || []),
          ['doctor_name']
        )
      ),
      vitalSigns: sortByDate(
        filterBySearch(
          filterByDate(medicalRecord.vital_signs || [], 'measurement_date'),
          ['recorded_by_name']
        ),
        'measurement_date'
      )
    };
  }, [medicalRecord, searchTerm, dateFilter, statusFilter, sortOrder]);

  // Navigation sections
  const sections = [
    { id: 'overview', name: 'Overview', icon: InformationCircleIcon },
    { id: 'appointments', name: 'Appointments', icon: CalendarIcon, count: filteredData.appointments?.length },
    { id: 'labResults', name: 'Lab Results', icon: BeakerIcon, count: filteredData.labResults?.length },
    { id: 'prescriptions', name: 'Prescriptions', icon: DocumentTextIcon, count: filteredData.prescriptions?.length },
    { id: 'allergies', name: 'Allergies', icon: ShieldCheckIcon, count: filteredData.allergies?.length },
    { id: 'chronic', name: 'Chronic Conditions', icon: ShieldExclamationIcon, count: filteredData.chronicConditions?.reduce((acc, group) => acc + (group.items?.length || 0), 0) },
    { id: 'surgical', name: 'Surgical History', icon: ScissorsIcon, count: filteredData.surgicalHistory?.reduce((acc, group) => acc + (group.items?.length || 0), 0) },
    { id: 'family', name: 'Family History', icon: UserGroupIcon, count: filteredData.familyHistory?.reduce((acc, group) => acc + (group.items?.length || 0), 0) },
    { id: 'vitals', name: 'Vital Signs', icon: HeartIcon, count: filteredData.vitalSigns?.length },
    { id: 'insurance', name: 'Insurance', icon: ShieldCheckIcon, count: medicalRecord.insurance_provider ? 1 : 0 }
  ];

  if (!medicalRecord) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-gray-900/50 backdrop-blur-sm transition-all duration-300">
      <div className="flex min-h-full items-start justify-center p-2 pt-4">
        <div
          ref={modalRef}
          className="relative bg-white w-full max-w-6xl h-[96vh] rounded-lg shadow-xl flex flex-col overflow-hidden transform transition-all duration-300 scale-100 border border-gray-200 focus:outline-none"
          tabIndex={-1}
          role="dialog"
          aria-labelledby="modal-title"
          aria-modal="true"
        >
        {/* Header */}
        <div className="bg-white border-b border-gray-300 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-md">
                <ClipboardDocumentListIcon className="w-5 h-5 text-gray-700" />
              </div>
              <div>
                <h2 id="modal-title" className="text-lg font-semibold text-gray-900">Medical Record</h2>
                <p className="text-sm text-gray-600">{`${medicalRecord.first_name} ${medicalRecord.last_name}`}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 ${
                  showFilters ? 'bg-gray-200 text-gray-800' : 'hover:bg-gray-100 text-gray-600'
                }`}
                aria-label="Toggle filters"
              >
                <FunnelIcon className="w-5 h-5" />
              </button>
              <button
                onClick={handleExportPDF}
                disabled={isExportingPDF}
                className="p-2 hover:bg-blue-100 rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Export medical record to PDF"
              >
                {isExportingPDF ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                ) : (
                  <DocumentArrowDownIcon className="w-5 h-5 text-blue-600" />
                )}
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-green-100 rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
                aria-label="Close medical record"
              >
                <XMarkIcon className="w-5 h-5 text-green-600" />
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          {showFilters && (
            <div className="mt-4 space-y-4 p-4 bg-gray-50 rounded-md border border-gray-300">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search records..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                  />
                </div>
                <input
                  type="date"
                  placeholder="Start date"
                  value={dateFilter.start}
                  onChange={(e) => setDateFilter(prev => ({ ...prev, start: e.target.value }))}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                />
                <input
                  type="date"
                  placeholder="End date"
                  value={dateFilter.end}
                  onChange={(e) => setDateFilter(prev => ({ ...prev, end: e.target.value }))}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                />
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">Oldest First</option>
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setDateFilter({ start: '', end: '' });
                    setStatusFilter('all');
                    setSortOrder('desc');
                  }}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="mt-4 flex flex-wrap gap-1 border-b border-gray-200 pb-0">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                  activeSection === section.id
                    ? 'border-gray-800 text-gray-900 bg-white'
                    : 'border-transparent text-gray-600 hover:text-gray-800 hover:border-gray-300'
                }`}
              >
                <section.icon className="w-4 h-4" />
                {section.name}
                {section.count !== undefined && (
                  <span className="bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded-full">
                    {section.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-4">
            {activeSection === 'overview' && (
              <div>
                {/* Patient Information */}
                <div className="bg-white border-b border-gray-100">
                  <SectionHeader icon={UserIcon} title="Patient Information" />
                  <div className="p-6 capitalize">
                    <dl className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      <InfoCard label="Name" value={`${medicalRecord.first_name} ${medicalRecord.last_name}`} />
                      <InfoCard label="Age" value={`${calculateAge(medicalRecord.date_of_birth)} years`} />
                      <InfoCard label="Date of Birth" value={formatDate(medicalRecord.date_of_birth)} />
                      <InfoCard label="Gender" value={medicalRecord.gender} />
                      <InfoCard label="Email" value={medicalRecord.email} />
                      <InfoCard label="Phone Number" value={medicalRecord.phone_number} />
                      <InfoCard label="Address" value={medicalRecord.address} />
                      <InfoCard label="Blood Type" value={medicalRecord.blood_type} />
                      <InfoCard label="Emergency Contact" value={medicalRecord.emergency_contact} />
                      <InfoCard label="SSN" value={medicalRecord.social_security_number ? `***-**-${medicalRecord.social_security_number.slice(-4)}` : "—"} />
                    </dl>
                    {medicalRecord.medical_history && (
                      <div className="mt-6 pt-4 border-t border-gray-200">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Medical History</p>
                        <ExpandableText text={medicalRecord.medical_history} fieldId="patient-medical-history" maxLength={200} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Activity Summary */}
                <div className="bg-white border-b border-gray-100">
                  <SectionHeader
                    icon={InformationCircleIcon}
                    title="Quick Overview"
                    subtitle="Recent medical activity summary"
                  />
                  <div className="p-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-2 text-center shadow-sm border border-green-200">
                        <div className="text-xl font-bold text-green-700">
                          {medicalRecord.appointments?.length || 0}
                        </div>
                        <div className="text-xs text-green-600 font-medium">Appointments</div>
                      </div>
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-2 text-center shadow-sm border border-blue-200">
                        <div className="text-xl font-bold text-blue-700">
                          {medicalRecord.lab_results?.length || 0}
                        </div>
                        <div className="text-xs text-blue-600 font-medium">Lab Results</div>
                      </div>
                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-2 text-center shadow-sm border border-purple-200">
                        <div className="text-xl font-bold text-purple-700">
                          {medicalRecord.prescriptions?.length || 0}
                        </div>
                        <div className="text-xs text-purple-600 font-medium">Prescriptions</div>
                      </div>
                      <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-2 text-center shadow-sm border border-orange-200">
                        <div className="text-xl font-bold text-orange-700">
                          {medicalRecord.allergies?.reduce((acc, group) => acc + (group.allergy_items?.length || 0), 0) || 0}
                        </div>
                        <div className="text-xs text-orange-600 font-medium">Allergies</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Care Team */}
                {medicalRecord.doctors?.length > 0 && (
                  <div className="bg-white">
                    <SectionHeader
                      icon={UserIcon}
                      title="Care Team"
                      count={medicalRecord.doctors.length}
                    />
                    <div>
                      {medicalRecord.doctors.map((doctor, idx) => (
                        <TimelineItem
                          key={`doctor-${idx}`}
                          date="Active"
                          title={`Dr. ${doctor.first_name} ${doctor.last_name}`}
                          subtitle={doctor.specialization}
                          location={doctor.department_name}
                          comments={doctor.phone_number}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Appointments Section */}
            {activeSection === 'appointments' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={CalendarIcon}
                  title="Appointments"
                  count={filteredData.appointments?.length}
                />
                <div>
                  {filteredData.appointments?.length > 0 ? filteredData.appointments.map((apt, idx) => (
                    <TimelineItem
                      key={`appointment-${idx}`}
                      date={formatDate(apt.date)}
                      time={apt.start_time && apt.end_time ? 
                        `${apt.start_time_display || apt.start_time} - ${apt.end_time_display || apt.end_time}` : 
                        apt.start_time_display || apt.start_time || 'Time not set'
                      }
                      title={apt.service_type_name || "Appointment"}
                      subtitle={`${apt.doctor_name || "Unknown Doctor"}${apt.doctor_specialization ? ` (${apt.doctor_specialization})` : ''}`}
                      location={apt.location}
                      status={apt.status_display}
                      comments={apt.additional_info}
                      badges={[
                        ...(apt.duration ? [{ text: `${apt.duration} min`, className: 'bg-blue-100 text-blue-800 border border-blue-200' }] : []),
                        ...(apt.priority && apt.priority !== 'normal' ? [{ text: apt.priority, className: apt.priority === 'high' ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-yellow-100 text-yellow-800 border border-yellow-200' }] : []),
                        ...(apt.confirmed_by_name ? [{ text: `Confirmed by ${apt.confirmed_by_name}`, className: 'bg-green-100 text-green-800 border border-green-200' }] : []),
                        ...(apt.cancelled_by_name ? [{ text: `Cancelled by ${apt.cancelled_by_name}`, className: 'bg-red-100 text-red-800 border border-red-200' }] : [])
                      ]}
                    />
                  )) : (
                    <div className="p-8 text-center text-gray-500">
                      No appointments found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lab Results Section */}
            {activeSection === 'labResults' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={BeakerIcon}
                  title="Laboratory Results"
                  count={filteredData.labResults?.length}
                />
                <div className="p-4 space-y-4">
                  {filteredData.labResults?.length > 0 ? filteredData.labResults.map((lab, idx) => (
                    <div key={`lab-${idx}`} className="bg-white rounded-lg overflow-hidden shadow-sm">
                      <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-sm font-semibold text-gray-800">
                              {lab.test_code || `Lab Test #${idx + 1}`}
                            </h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {formatDateTime(lab.created_at)} • {lab.doctor_name}
                            </p>
                          </div>
                          <button
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Print Lab Result"
                          >
                            <PrinterIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {lab.lab_result_items?.length > 0 ? (
                        <div>
                          {lab.lab_result_items.map((item, itemIdx) => (
                            <LabResultItem key={`lab-item-${itemIdx}`} item={item} />
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 text-sm text-gray-500">No test results available</div>
                      )}
                    </div>
                  )) : (
                    <div className="p-8 text-center text-gray-500">
                      No lab results found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Prescriptions Section */}
            {activeSection === 'prescriptions' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={DocumentTextIcon}
                  title="Prescriptions"
                  count={filteredData.prescriptions?.length}
                />
                <div className="p-4 space-y-8">
                  {filteredData.prescriptions?.length > 0 ? filteredData.prescriptions.map((rx, idx) => (
                    <div key={`prescription-${idx}`} className="bg-white rounded-lg overflow-hidden shadow-sm">
                      <div className="bg-gray-50 px-4 py-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-sm font-semibold text-gray-800">
                              Prescription #{rx.prescription_number || idx + 1}
                            </h4>
                            <p className="text-xs text-gray-600 mt-1">
                              {formatDateTime(rx.prescription_date)} • {rx.doctor_name || 'Unknown Doctor'}
                            </p>
                            {rx.is_repeatable && (
                              <p className="text-xs text-green-600 mt-1">
                                Repeatable ({rx.repeat_count || 0}/{rx.max_repeats || 0})
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {rx.is_repeatable && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                                Repeatable
                              </span>
                            )}
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              rx.is_active ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-gray-100 text-gray-800 border border-gray-200'
                            }`}>
                              {rx.is_active ? 'Active' : 'Inactive'}
                            </span>
                            <button
                              className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                              title="Print Prescription"
                            >
                              <PrinterIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {rx.medications?.map((med, medIdx) => (
                          <div key={`medication-${medIdx}`} className="bg-white rounded-lg p-4">
                            <div className="flex justify-between items-start mb-3">
                              <h5 className="text-sm font-semibold text-gray-800">{med.medication}</h5>
                              <div className="flex gap-2">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shadow-sm ${
                                  med.is_active ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-gray-100 text-gray-800 border border-gray-200'
                                }`}>
                                  {med.is_active ? 'Active' : 'Inactive'}
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200 shadow-sm">
                                  {med.is_chronic ? 'Chronic' : 'Acute'}
                                </span>
                              </div>
                            </div>
                            <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                              <InfoCard label="Dosage" value={med.dosage} />
                              <InfoCard label="Frequency" value={med.frequency} />
                              <InfoCard label="Duration" value={med.duration_days ? `${med.duration_days} days` : "—"} />
                              <InfoCard label="Start Date" value={formatDate(med.start_date)} />
                            </dl>
                            {med.instructions && (
                              <div className="mt-4 pt-3 border-t border-gray-200">
                                <ExpandableText text={med.instructions} fieldId={`med-${medIdx}`} />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )) : (
                    <div className="p-8 text-center text-gray-500">
                      No prescriptions found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Allergies Section */}
            {activeSection === 'allergies' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={ShieldCheckIcon}
                  title="Allergies & Reactions"
                  count={filteredData.allergies?.reduce((acc, group) => acc + (group.allergy_items?.length || 0), 0)}
                />
                <div>
                  {filteredData.allergies?.length > 0 ? filteredData.allergies.map((allergyGroup, groupIdx) =>
                    allergyGroup.allergy_items?.map((allergy, idx) => (
                      <div key={`allergy-${groupIdx}-${idx}`} className="px-6 py-4 hover:bg-gray-50 transition-colors duration-200 border-b border-gray-50 last:border-b-0">
                        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                          <div className="lg:w-28 flex-shrink-0">
                            <div className="text-sm text-gray-500">
                              {formatDateTime(allergyGroup.created_at)}
                            </div>
                            <div className="text-sm text-gray-500 mt-2">
                              Dr. {allergyGroup.doctor_name}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              <InfoCard label="Allergy Name" value={allergy.allergy_name} />
                              <InfoCard label="Type" value={allergy.allergy_type} />
                              <InfoCard label="Severity" value={
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shadow-sm ${
                                  allergy.severity === 'severe' ? 'bg-red-100 text-red-800 border border-red-200' :
                                  allergy.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' :
                                  'bg-green-100 text-green-800 border border-green-200'
                                }`}>
                                  {allergy.severity}
                                </span>
                              } />
                            </div>
                            {allergy.reaction_description && (
                              <div className="mt-4">
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Reaction Description</p>
                                <ExpandableText text={allergy.reaction_description} fieldId={`allergy-reaction-${allergy.id}`} />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      No allergies found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Chronic Conditions Section */}
            {activeSection === 'chronic' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={ShieldExclamationIcon}
                  title="Chronic Conditions"
                  count={filteredData.chronicConditions?.reduce((acc, group) => acc + (group.items?.length || 0), 0)}
                />
                <div>
                  {filteredData.chronicConditions?.length > 0 ? filteredData.chronicConditions.map((conditionGroup, groupIdx) =>
                      conditionGroup.items?.map((condition, idx) => (
                        <div key={`condition-${groupIdx}-${idx}`} className="px-6 py-4 hover:bg-gray-50 transition-colors duration-200 border-b border-gray-50 last:border-b-0">
                          <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                            <div className="lg:w-28 flex-shrink-0">
                              <div className="text-sm text-gray-500">
                                {formatDateTime(conditionGroup.created_at)}
                              </div>
                              <div className="text-sm text-gray-500 mt-2">
                                Dr. {conditionGroup.doctor_name}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <InfoCard label="Condition" value={condition.condition_name} />
                                <InfoCard label="Diagnosis Date" value={formatDate(condition.diagnosis_date)} />
                                <InfoCard label="Managing Doctor" value={condition.managing_doctor} />
                                <InfoCard label="Severity" value={
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shadow-sm ${
                                    condition.severity === 'severe' ? 'bg-red-100 text-red-800 border border-red-200' :
                                    condition.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' :
                                    'bg-green-100 text-green-800 border border-green-200'
                                  }`}>
                                    {condition.severity}
                                  </span>
                                } />
                                <InfoCard label="Last Review" value={formatDate(condition.last_review_date)} />
                                <InfoCard label="Next Review" value={formatDate(condition.next_review_date)} />
                              </div>
                              {condition.current_treatment && (
                                <div className="mt-4">
                                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Current Treatment</p>
                                  <ExpandableText text={condition.current_treatment} fieldId={`condition-treatment-${condition.id}`} />
                                </div>
                              )}
                              {condition.notes && (
                                <div className="mt-4">
                                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Notes</p>
                                  <ExpandableText text={condition.notes} fieldId={`condition-notes-${condition.id}`} />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      No chronic conditions found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Surgical History Section */}
            {activeSection === 'surgical' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={ScissorsIcon}
                  title="Surgical History"
                  count={filteredData.surgicalHistory?.reduce((acc, group) => acc + (group.items?.length || 0), 0)}
                />
                <div>
                  {filteredData.surgicalHistory?.length > 0 ? filteredData.surgicalHistory.map((surgeryGroup, groupIdx) =>
                      surgeryGroup.items?.map((surgery, idx) => (
                      <div key={`surgery-${groupIdx}-${idx}`} className="px-4 py-4 hover:bg-gray-50 transition-colors duration-200 border-b border-gray-50 last:border-b-0">
                        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                          <div className="lg:w-28 flex-shrink-0">
                            <div className="text-sm text-gray-500">
                              {formatDateTime(surgeryGroup.created_at)}
                            </div>
                            <div className="text-sm text-gray-500 mt-2">
                              Dr. {surgeryGroup.doctor_name}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              <InfoCard label="Procedure Date" value={formatDate(surgery.procedure_date)} />
                              <InfoCard label="Hospital" value={surgery.hospital} />
                              <InfoCard label="Surgeon" value={surgery.surgeon} />
                            </div>
                            <div className="mt-4">
                              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Indication</p>
                              <p className="text-sm text-gray-700">{surgery.indication || "—"}</p>
                            </div>
                            <div className="mt-4 space-y-3">
                              <div>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Complications</p>
                                <p className="text-sm text-gray-700">{surgery.complications || "—"}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Outcome</p>
                                <p className="text-sm text-gray-700">{surgery.outcome || "—"}</p>
                              </div>
                            </div>
                            {surgery.notes && (
                              <div className="mt-4">
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Notes</p>
                                <ExpandableText text={surgery.notes} fieldId={`surgery-notes-${surgery.id}`} />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      ))
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      No surgical history found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Family History Section */}
            {activeSection === 'family' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={UserGroupIcon}
                  title="Family History"
                  count={filteredData.familyHistory?.reduce((acc, group) => acc + (group.items?.length || 0), 0)}
                />
                <div>
                  {filteredData.familyHistory?.length > 0 ? filteredData.familyHistory.map((familyGroup, groupIdx) =>
                      familyGroup.items?.map((history, idx) => (
                      <div key={`family-${groupIdx}-${idx}`} className="px-4 py-4 hover:bg-gray-50 transition-colors duration-200 border-b border-gray-50 last:border-b-0">
                        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                          <div className="lg:w-28 flex-shrink-0">
                            <div className="text-sm text-gray-500">
                              {formatDateTime(familyGroup.created_at)}
                            </div>
                            <div className="text-sm text-gray-500 mt-2">
                              Dr. {familyGroup.doctor_name}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 capitalize">
                              <InfoCard label="Condition" value={history.condition} />
                              <InfoCard label="Relationship" value={history.relationship} />
                              <InfoCard label="Age of Onset" value={history.age_of_onset ? `${history.age_of_onset} years` : "—"} />
                              <InfoCard label="Status" value={
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shadow-sm ${
                                  history.is_deceased ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-green-100 text-green-800 border border-green-200'
                                }`}>
                                  {history.is_deceased ? 'Deceased' : 'Alive'}
                                </span>
                              } />
                              {history.is_deceased && (
                                <InfoCard label="Cause of Death" value={history.cause_of_death || "—"} />
                              )}
                            </div>
                            {history.notes && (
                              <div className="mt-6 capitalize">
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">notes</p>
                                <p className="text-sm text-gray-700">{history.notes}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      ))
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      No family history found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Vital Signs Section */}
            {activeSection === 'vitals' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader
                  icon={HeartIcon}
                  title="Vital Signs"
                  count={filteredData.vitalSigns?.length}
                />
                <div className="p-4 space-y-4">
                  {filteredData.vitalSigns?.length > 0 ? filteredData.vitalSigns.map((vital, idx) => (
                    <div key={`vital-${idx}`} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="text-sm font-semibold text-gray-800">Vital Signs Record</h4>
                          <p className="text-sm text-gray-600 mt-1">
                            {formatDateTime(vital.measurement_date)} • {vital.recorded_by_name || "Medical Staff"}
                          </p>
                        </div>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium shadow-sm ${
                          vital.is_abnormal ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-green-100 text-green-800 border border-green-200'
                        }`}>
                          {vital.is_abnormal ? 'Abnormal' : 'Normal'}
                        </span>
                      </div>

                      <dl className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <InfoCard label="Temperature" value={vital.temperature ? `${vital.temperature}°C` : "—"} />
                        <InfoCard label="Heart Rate" value={vital.heart_rate ? `${vital.heart_rate} bpm` : "—"} />
                        <InfoCard label="Blood Pressure" value={
                          vital.blood_pressure_systolic && vital.blood_pressure_diastolic
                            ? `${vital.blood_pressure_systolic}/${vital.blood_pressure_diastolic}`
                            : "—"
                        } />
                        <InfoCard label="Respiratory Rate" value={vital.respiratory_rate ? `${vital.respiratory_rate}/min` : "—"} />
                        <InfoCard label="O2 Saturation" value={vital.oxygen_saturation ? `${vital.oxygen_saturation}%` : "—"} />
                        <InfoCard label="BMI" value={
                          vital.weight && vital.height
                            ? (vital.weight / ((vital.height / 100) ** 2)).toFixed(1)
                            : "—"
                        } />
                      </dl>

                      {vital.notes && (
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <ExpandableText text={vital.notes} fieldId={`vital-${idx}`} />
                        </div>
                      )}
                    </div>
                  )) : (
                    <div className="p-8 text-center text-gray-500">
                      No vital signs found matching your criteria
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Insurance Section */}
            {activeSection === 'insurance' && (
              <div className="bg-white border-b border-gray-100">
                <SectionHeader icon={ShieldCheckIcon} title="Insurance Information" />
                <div className="p-6">
                  {medicalRecord.insurance_provider ? (
                    <dl className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      <InfoCard label="Insurance Company" value={medicalRecord.insurance_provider.insurance_company} />
                      <InfoCard label="Policy Number" value={medicalRecord.insurance_provider.policy_number} />
                      <InfoCard label="Valid From" value={formatDate(medicalRecord.insurance_provider.valid_from)} />
                      <InfoCard label="Valid Until" value={formatDate(medicalRecord.insurance_provider.valid_until)} />
                      <InfoCard label="Coverage Percentage" value={`${medicalRecord.insurance_provider.coverage_percentage}%`} />
                      <InfoCard label="Max Coverage Amount" value={medicalRecord.insurance_provider.max_coverage_amount || "—"} />
                      <InfoCard label="Status" value={
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium shadow-sm ${
                          medicalRecord.insurance_provider.is_valid_now ? 'bg-gray-100 text-gray-800 border border-gray-300' : 'bg-gray-200 text-gray-900 border border-gray-400'
                        }`}>
                          {medicalRecord.insurance_provider.is_valid_now ? 'Active' : 'Expired'}
                        </span>
                      } />
                    </dl>
                  ) : (
                    <div className="p-8 text-center text-gray-500">
                      No insurance information available
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 bg-gray-50 px-6 py-4 border-t border-gray-300">
            <div className="flex justify-between items-center">
              <p className="text-xs text-gray-500">
                Generated on {formatDate(new Date())} • Medical Records System
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 shadow-sm"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicalRecordDetail;