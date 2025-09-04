
import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGetDoctorQuery, useGetDoctorAppointmentsQuery } from "../store/slices/doctorApi";
import {
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/solid";
import AppointmentDetail from "./AppointmentDetail";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";

const statusOptions = [
  { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'confirmed', label: 'Confirmed', color: 'bg-blue-100 text-blue-800' },
  { value: 'checked_in', label: 'Checked In', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-purple-100 text-purple-800' },
  { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' },
  { value: 'no_show', label: 'No Show', color: 'bg-orange-100 text-orange-800' },
  { value: 'rescheduled', label: 'Rescheduled', color: 'bg-cyan-100 text-cyan-800' },
];

const DoctorProfile = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const {
    data: doctor,
    isLoading: isDoctorLoading,
    error: doctorError
  } = useGetDoctorQuery(doctorId);
  const {
    data: appointments = [],
    isLoading: isAppointmentsLoading,
    error: appointmentsError,
    refetch
  } = useGetDoctorAppointmentsQuery(doctorId, { skip: !doctorId });

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const getGenderColor = (gender) => {
    switch (gender?.toLowerCase()) {
      case 'male': return 'bg-blue-100 text-blue-800';
      case 'female': return 'bg-pink-100 text-pink-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'doctor': case 'physician': return 'bg-green-100 text-green-800';
      case 'surgeon': return 'bg-red-100 text-red-800';
      case 'specialist': return 'bg-purple-100 text-purple-800';
      case 'consultant': return 'bg-blue-100 text-blue-800';
      case 'resident': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    const statusOption = statusOptions.find(opt => opt.value === status?.toLowerCase());
    return statusOption ? statusOption.color : 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending': return <ClockIcon className="h-3 w-3 text-yellow-500" />;
      case 'confirmed': return <CalendarDaysIcon className="h-3 w-3 text-blue-500" />;
      case 'checked_in': return <UserIcon className="h-3 w-3 text-indigo-500" />;
      case 'in_progress': return <AcademicCapIcon className="h-3 w-3 text-purple-500" />;
      case 'completed': return <CheckCircleIcon className="h-3 w-3 text-green-500" />;
      case 'cancelled': return <XCircleIcon className="h-3 w-3 text-red-500" />;
      case 'no_show': return <XCircleIcon className="h-3 w-3 text-orange-500" />;
      case 'rescheduled': return <CalendarDaysIcon className="h-3 w-3 text-cyan-500" />;
      default: return <div className="w-2 h-2 bg-gray-400 rounded-full"></div>;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    try {
      const timeParts = timeString.split(':');
      const hours = parseInt(timeParts[0]);
      const minutes = timeParts[1];
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
      return `${displayHours}:${minutes} ${period}`;
    } catch {
      return timeString;
    }
  };

  const enhancedAppointments = appointments.map(appointment => ({
    ...appointment,
    formatted_date: formatDate(appointment.date),
    formatted_start_time: formatTime(appointment.start_time),
    formatted_end_time: formatTime(appointment.end_time),
    patient_full_name: appointment.patient_name || 'Unknown Patient',
    patient_name: appointment.patient_name || 'Unknown Patient',
    doctor_name: appointment.doctor_name || 'Unknown Doctor',
    service_type_name: appointment.service_type_name || 'Not specified',
    status_display: appointment.status_display || 'Unknown',
  }));

  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    enhancedAppointments,
    [
      'patient_name',
      'patient_full_name',
      'doctor_name',
      'service_type_name',
      'status_display',
      'date',
      'formatted_date',
      'start_time',
      'end_time',
      'formatted_start_time',
      'formatted_end_time',
    ],
    statusFilter ? (item) => item.status_display?.toLowerCase() === statusFilter.toLowerCase() : undefined
  );

  const handleViewDetails = (appointment) => {
    setSelectedAppointment(appointment);
    setDetailOpen(true);
  };

  if (!doctorId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <XCircleIcon className="h-6 w-6 text-red-600" />
          </div>
          <h3 className="mt-3 text-lg font-medium text-gray-900">Doctor ID Missing</h3>
          <div className="mt-2 text-sm text-gray-500">
            <p>Please provide a valid doctor ID.</p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              onClick={() => navigate('/doctors')}
            >
              Go to Doctors List
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isDoctorLoading || isAppointmentsLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading doctor profile...</p>
        </div>
      </div>
    );
  }

  if (doctorError || appointmentsError) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <XCircleIcon className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load profile</h3>
          <p className="text-gray-600">Please try again later</p>
          <button
            onClick={() => navigate('/doctors')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-800"
          >
            Back to Doctors
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      {/* Doctor Profile Header */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="w-16 h-16 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center">
            <span className="text-white font-semibold text-xl">
              {doctor?.first_name?.charAt(0)?.toUpperCase() || 'D'}
            </span>
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 capitalize">
              Dr. {doctor?.first_name} {doctor?.last_name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-3">
              {doctor?.role && (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(doctor.role)}`}>
                  <AcademicCapIcon className="h-3 w-3 mr-1" />
                  {doctor.role.charAt(0).toUpperCase() + doctor.role.slice(1)}
                </span>
              )}
              {doctor?.gender && (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getGenderColor(doctor.gender)}`}>
                  <UserIcon className="h-3 w-3 mr-1" />
                  {doctor.gender.charAt(0).toUpperCase() + doctor.gender.slice(1)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Doctor Details */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex items-center">
            <EnvelopeIcon className="h-5 w-5 text-gray-400 mr-2" />
            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="text-sm text-gray-900">{doctor?.email || 'Not provided'}</p>
            </div>
          </div>
          <div className="flex items-center">
            <PhoneIcon className="h-5 w-5 text-gray-400 mr-2" />
            <div>
              <p className="text-xs text-gray-500">Phone</p>
              <p className="text-sm text-gray-900">{doctor?.phone_number || 'Not provided'}</p>
            </div>
          </div>
          <div className="flex items-center">
            <CalendarDaysIcon className="h-5 w-5 text-gray-400 mr-2" />
            <div>
              <p className="text-xs text-gray-500">Date of Birth</p>
              <p className="text-sm text-gray-900">{formatDate(doctor?.date_of_birth) || 'Not provided'}</p>
            </div>
          </div>
        </div>

        {doctor?.description && (
          <div className="mt-6">
            <p className="text-xs text-gray-500">About</p>
            <p className="text-sm text-gray-900">{doctor.description}</p>
          </div>
        )}
      </div>

      {/* Appointments Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <CalendarDaysIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Appointments</h3>
            </div>
          </div>

          {/* Search and Filter Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none bg-white border border-gray-300 rounded-lg pl-4 pr-8 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All Statuses</option>
                {statusOptions.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            </div>

            <div className="relative min-w-0 sm:min-w-[280px]">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search appointments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Appointments Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredData?.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">No appointments found</h3>
                    <p className="text-sm text-gray-500">
                      {searchTerm || statusFilter ? 'Try adjusting your search or filter.' : 'No appointments scheduled.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredData?.map((appointment) => (
                  <tr key={appointment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white text-sm">
                            {appointment.patient_name?.charAt(0)?.toUpperCase() || 'P'}
                          </span>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm text-gray-900">
                            {appointment.patient_name || 'Unknown Patient'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center">
                          <CalendarDaysIcon className="h-4 w-4 text-gray-400 mr-2" />
                          {appointment.formatted_date}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center">
                          <ClockIcon className="h-4 w-4 text-gray-400 mr-2" />
                          {appointment.formatted_start_time !== 'N/A' ? (
                            <>
                              {appointment.formatted_start_time}
                              {appointment.formatted_end_time !== 'N/A' && (
                                <span className="mx-1">-</span>
                              )}
                              {appointment.formatted_end_time}
                            </>
                          ) : (
                            'N/A'
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {appointment.service_type_name ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                          {appointment.service_type_name}
                        </span>
                      ) : (
                        <span className="text-gray-500 text-sm">Not specified</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(appointment.status_display)}`}>
                        {getStatusIcon(appointment.status_display)}
                        <span className="ml-1 capitalize">{appointment.status_display || 'Unknown'}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleViewDetails(appointment)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isDetailOpen && (
        <AppointmentDetail
          appointment={selectedAppointment}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </div>
  );
};

export default DoctorProfile;
