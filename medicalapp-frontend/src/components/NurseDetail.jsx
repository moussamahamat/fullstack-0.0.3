import React from "react";
import {
  XMarkIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  BuildingOfficeIcon,
  ClockIcon,
  IdentificationIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/solid";

const NurseDetail = ({ isOpen, onClose, nurse }) => {
  if (!isOpen || !nurse) return null;

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getCertificationDisplay = (level) => {
    const certifications = {
      'RN': 'Registered Nurse',
      'LPN': 'Licensed Practical Nurse',
      'CNA': 'Certified Nursing Assistant',
      'NP': 'Nurse Practitioner',
      'CNS': 'Clinical Nurse Specialist',
    };
    return certifications[level] || level || 'N/A';
  };

  const getShiftDisplay = (shift) => {
    const shifts = {
      'day': 'Day Shift',
      'night': 'Night Shift',
      'weekend': 'Weekend Shift',
      'rotating': 'Rotating Shift',
    };
    return shifts[shift] || shift || 'N/A';
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
              <UserIcon className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                {nurse.first_name} {nurse.last_name}
              </h3>
              <p className="text-sm text-gray-500">Nurse Details</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="space-y-6">
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-emerald-600" />
                Personal Information
              </h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <UserIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Full Name</p>
                    <p className="text-sm text-gray-600">{nurse.first_name} {nurse.last_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Email</p>
                    <p className="text-sm text-gray-600">{nurse.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <PhoneIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Phone</p>
                    <p className="text-sm text-gray-600">{nurse.phone_number || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <CalendarDaysIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Date of Birth</p>
                    <p className="text-sm text-gray-600">{formatDate(nurse.date_of_birth)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <UserIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Gender</p>
                    <p className="text-sm text-gray-600 capitalize">{nurse.gender || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Department Information */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                <BuildingOfficeIcon className="w-5 h-5 text-emerald-600" />
                Department Information
              </h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <BuildingOfficeIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Department</p>
                    <p className="text-sm text-gray-600">{nurse.department_name || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <ClockIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Shift Preference</p>
                    <p className="text-sm text-gray-600">{getShiftDisplay(nurse.shift_preference)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Professional Information */}
          <div className="space-y-6">
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                <AcademicCapIcon className="w-5 h-5 text-emerald-600" />
                Professional Information
              </h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <IdentificationIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">License Number</p>
                    <p className="text-sm text-gray-600">{nurse.nursing_license_number || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <ShieldCheckIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Certification Level</p>
                    <p className="text-sm text-gray-600">{getCertificationDisplay(nurse.certification_level)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <AcademicCapIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Specialization</p>
                    <p className="text-sm text-gray-600">{nurse.specialization || 'General Nursing'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <ClockIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Years of Experience</p>
                    <p className="text-sm text-gray-600">
                      {nurse.years_of_experience ? `${nurse.years_of_experience} years` : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <CalendarDaysIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Certification Expiry</p>
                    <p className="text-sm text-gray-600">{formatDate(nurse.certification_expiry_date)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Information */}
            {nurse.qualifications && (
              <div>
                <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <AcademicCapIcon className="w-5 h-5 text-emerald-600" />
                  Additional Qualifications
                </h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">
                    {nurse.qualifications}
                  </p>
                </div>
              </div>
            )}

            {/* System Information */}
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                <CalendarDaysIcon className="w-5 h-5 text-emerald-600" />
                System Information
              </h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <CalendarDaysIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Created At</p>
                    <p className="text-sm text-gray-600">{formatDate(nurse.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <CalendarDaysIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Last Updated</p>
                    <p className="text-sm text-gray-600">{formatDate(nurse.updated_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <UserIcon className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Status</p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      nurse.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {nurse.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default NurseDetail;