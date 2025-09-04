import React, { useState, useEffect } from 'react';
import Cards from '../components/Cards.jsx';
import RecentAppointmentsTable from '../components/RecentAppointmentsTable';
import AppointmentList from '../components/AppointmentList';
import MedicalGraph from '../components/MedicalGraph';
import GenericUserCreate from '../components/GenericUserCreate';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Calendar, FileText, Activity, User, Clock, Heart, AlertCircle, Plus, UserPlus, Users2, Shield } from 'lucide-react';
import { useGetAppointmentsQuery } from '../store/slices/appointmentApi';
import { useGetPrescriptionsQuery } from '../store/slices/prescriptionApi';
import { ROLE_CONFIG, getRoleOptions } from '../config/roleConfig';

const Dashboard = () => {
  const user = useSelector((state) => state.auth.user);
  const userRole = user?.role || 'patient';
  const userId = user?.id;
  const [isUserCreateModalOpen, setIsUserCreateModalOpen] = useState(false);
  const [selectedRoleForCreate, setSelectedRoleForCreate] = useState(null);

  // Check if user can create other users (admin or doctor)
  const canCreateUsers = ['admin', 'doctor'].includes(userRole);

  // Fetch patient-specific data when user is a patient (without aggressive refetching)
  const {
    data: appointmentsData,
    error: appointmentsError,
  } = useGetAppointmentsQuery({ patientId: userId }, { skip: !userId || userRole !== 'patient' });

  const {
    data: prescriptionsData,
    error: prescriptionsError,
  } = useGetPrescriptionsQuery({ patientId: userId }, { skip: !userId || userRole !== 'patient' });

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-500 font-normal">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Patient Dashboard Content
  if (userRole === 'patient') {
    const upcomingAppointments = appointmentsData?.results || [];
    const recentPrescriptions = prescriptionsData?.results || [];

    if (appointmentsError || prescriptionsError) {
      return (
        <div className="p-4 md:p-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
            <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
            <p className="text-red-800">Error loading dashboard data. Please try again later.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="p-0 animate-fade-in">
        <div className="space-y-2">
          {/* Welcome Header */}
          <div className="bg-white rounded-lg shadow-sm p-3 px-4 text-gray-900 border border-gray-200">
            <h1 className="text-sm font-semibold">
              Welcome back, {user?.first_name || user?.username}
            </h1>
            <p className="text-gray-600 text-xs">Here's your health overview for today</p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link 
              to="/dashboard/appointment" 
              className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md hover:no-underline transition-shadow border border-gray-100"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-gray-900">Book Appointment</h3>
                  <p className="text-sm text-gray-600">Schedule a new visit</p>
                </div>
              </div>
            </Link>

            <Link 
              to="/dashboard/prescription" 
              className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md hover:no-underline transition-shadow border border-gray-100"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <FileText className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-gray-900">Prescriptions</h3>
                  <p className="text-sm text-gray-600">View your medications</p>
                </div>
              </div>
            </Link>

            <Link 
              to="/dashboard/lab-result" 
              className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md hover:no-underline transition-shadow border border-gray-100"
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Activity className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-gray-900">Lab Results</h3>
                  <p className="text-sm text-gray-600">Check your results</p>
                </div>
              </div>
            </Link>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Upcoming Appointments */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-medium text-gray-900 flex items-center">
                    <Calendar className="h-5 w-5 text-blue-600 mr-2" />
                    Upcoming Appointments
                  </h2>
                  <Link 
                    to="/dashboard/appointment" 
                    className="text-sm text-blue-600 hover:text-blue-700 hover:no-underline"
                  >
                    View all
                  </Link>
                </div>
              </div>
              <div className="p-6">
                {upcomingAppointments.length > 0 ? (
                  <div className="space-y-4">
                    {upcomingAppointments.slice(0, 3).map(appointment => (
                      <div key={appointment.id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">
                            {appointment.doctor_name || 'Doctor TBA'}
                          </p>
                          <p className="text-sm text-gray-600 flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {appointment.date} {appointment.start_time_display ? `at ${appointment.start_time_display}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No upcoming appointments</p>
                    <Link 
                      to="/dashboard/appointment" 
                      className="text-blue-600 hover:text-blue-700 hover:no-underline text-sm mt-2 inline-block"
                    >
                      Schedule your first appointment
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Prescriptions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-medium text-gray-900 flex items-center">
                    <FileText className="h-5 w-5 text-green-600 mr-2" />
                    Recent Prescriptions
                  </h2>
                  <Link 
                    to="/dashboard/prescription" 
                    className="text-sm text-green-600 hover:text-green-700 hover:no-underline"
                  >
                    View all
                  </Link>
                </div>
              </div>
              <div className="p-6">
                {recentPrescriptions.length > 0 ? (
                  <div className="space-y-4">
                    {recentPrescriptions.slice(0, 3).map(prescription => (
                      <div key={prescription.id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-3">
                          <Heart className="h-5 w-5 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">
                            {prescription.medications && prescription.medications.length > 0 
                              ? prescription.medications[0].name 
                              : 'Prescription'}
                          </p>
                          <p className="text-sm text-gray-600">
                            Prescribed on {new Date(prescription.prescription_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No recent prescriptions</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Quick User Creation Modal handlers
  const openUserCreateModal = (role = null) => {
    setSelectedRoleForCreate(role);
    setIsUserCreateModalOpen(true);
  };

  const closeUserCreateModal = () => {
    setIsUserCreateModalOpen(false);
    setSelectedRoleForCreate(null);
  };

  // Quick User Creation Cards Component
  const QuickUserCreationSection = () => {
    if (!canCreateUsers) return null;

    const availableRoles = getRoleOptions().filter(role => 
      userRole === 'admin' || role.value !== 'admin'
    );

    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
              <UserPlus className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">Quick User Creation</h2>
              <p className="text-sm text-gray-600">Create new users for the medical system</p>
            </div>
          </div>
          <Link 
            to="/dashboard/user"
            className="text-sm text-blue-600 hover:text-blue-700 hover:no-underline flex items-center"
          >
            <Users2 className="h-4 w-4 mr-1" />
            Manage All Users
          </Link>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {availableRoles.map((role) => {
            const roleConfig = ROLE_CONFIG[role.value];
            const IconComponent = roleConfig.icon;
            
            return (
              <button
                key={role.value}
                onClick={() => openUserCreateModal(role.value)}
                className={`p-4 rounded-lg border-2 border-dashed transition-all hover:shadow-md group ${
                  roleConfig.color === 'blue' ? 'border-blue-200 hover:border-blue-400 hover:bg-blue-50' :
                  roleConfig.color === 'green' ? 'border-green-200 hover:border-green-400 hover:bg-green-50' :
                  roleConfig.color === 'purple' ? 'border-purple-200 hover:border-purple-400 hover:bg-purple-50' :
                  roleConfig.color === 'emerald' ? 'border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50' :
                  'border-gray-200 hover:border-gray-400 hover:bg-gray-50'
                }`}
              >
                <div className="flex flex-col items-center text-center">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-3 transition-colors ${
                    roleConfig.color === 'blue' ? 'bg-blue-100 group-hover:bg-blue-200' :
                    roleConfig.color === 'green' ? 'bg-green-100 group-hover:bg-green-200' :
                    roleConfig.color === 'purple' ? 'bg-purple-100 group-hover:bg-purple-200' :
                    roleConfig.color === 'emerald' ? 'bg-emerald-100 group-hover:bg-emerald-200' :
                    'bg-gray-100 group-hover:bg-gray-200'
                  }`}>
                    <IconComponent className={`h-6 w-6 ${
                      roleConfig.color === 'blue' ? 'text-blue-600' :
                      roleConfig.color === 'green' ? 'text-green-600' :
                      roleConfig.color === 'purple' ? 'text-purple-600' :
                      roleConfig.color === 'emerald' ? 'text-emerald-600' :
                      'text-gray-600'
                    }`} />
                  </div>
                  <span className="text-sm font-medium text-gray-900">{role.label}</span>
                  <span className="text-xs text-gray-500 mt-1">{roleConfig.description}</span>
                </div>
              </button>
            );
          })}
        </div>
        
        {/* Generic Create Button */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={() => openUserCreateModal()}
            className="w-full p-3 border-2 border-dashed border-blue-300 rounded-lg text-blue-600 hover:border-blue-400 hover:bg-blue-50 transition-colors flex items-center justify-center"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create User (Any Role)
          </button>
        </div>
      </div>
    );
  };

  // Doctor/Admin Dashboard Content
  return (
    <div className="p-0 animate-fade-in">
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-gray-900 flex items-center">
                {userRole === 'admin' ? (
                  <Shield className="h-6 w-6 text-gray-600 mr-2" />
                ) : (
                  <User className="h-6 w-6 text-blue-600 mr-2" />
                )}
                Welcome back, {user?.first_name || user?.username}
              </h1>
              <p className="text-gray-600 mt-1">
                {userRole === 'admin' ? 'System Administrator Dashboard' : 'Healthcare Professional Dashboard'}
              </p>
            </div>
            <div className="text-sm text-gray-500">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </div>

        {/* Quick User Creation Section */}
        <QuickUserCreationSection />
        
        {/* Statistics Cards */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
              <Activity className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">System Statistics</h2>
              <p className="text-sm text-gray-600">Real-time overview of medical system data</p>
            </div>
          </div>
          <Cards />
        </div>
        
        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Recent Appointments</h2>
                <p className="text-sm text-gray-600">Latest scheduled patient visits</p>
              </div>
            </div>
            <RecentAppointmentsTable />
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center mb-6">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                <Activity className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Medical Analytics</h2>
                <p className="text-sm text-gray-600">Performance and trend analysis</p>
              </div>
            </div>
            <MedicalGraph />
          </div>
        </div>
        
        {/* Full Width Appointment List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                <FileText className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Complete Appointment Management</h2>
                <p className="text-sm text-gray-600">Comprehensive view of all appointments and scheduling</p>
              </div>
            </div>
            <Link 
              to="/dashboard/appointment"
              className="text-sm text-orange-600 hover:text-orange-700 hover:no-underline flex items-center"
            >
              <Calendar className="h-4 w-4 mr-1" />
              Manage Appointments
            </Link>
          </div>
          <AppointmentList />
        </div>
      </div>
      
      {/* Generic User Create Modal */}
      {isUserCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <GenericUserCreate 
              initialRole={selectedRoleForCreate}
              closeModal={closeUserCreateModal}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(Dashboard);