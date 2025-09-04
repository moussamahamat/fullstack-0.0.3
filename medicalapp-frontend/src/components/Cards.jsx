import React from 'react';
import { useSelector } from 'react-redux';
import { canAccessSensitiveMedicalData } from '../utils/roleUtils';
import {
  CalendarCheck,
  Users,
  Hospital,
  FileText,
  ClipboardList,
  CreditCard,
  Stethoscope,
  UserCheck,
  Loader2,
  AlertCircle,
  RefreshCw, // Import RefreshCw for retry icon
} from 'lucide-react';

// Import all API hooks
import { useGetAppointmentsQuery } from '../store/slices/appointmentApi';
import { useGetDoctorsQuery } from '../store/slices/doctorApi';
import { useGetPrescriptionsQuery } from '../store/slices/prescriptionApi';
import { useGetPatientsQuery } from '../store/slices/patientApi';
import { useGetDepartmentsQuery } from '../store/slices/departmentApi';
import { useGetBillingsQuery } from '../store/slices/billingApi';
import { useGetPaymentsQuery } from '../store/slices/paymentApi';

const Cards = () => {
  // Get user role to determine access permissions
  const user = useSelector((state) => state.auth.user);
  const canAccessSensitiveData = canAccessSensitiveMedicalData(user);
  
  // Fetch data from all APIs
  const {
    data: appointments,
    isLoading: appointmentsLoading,
    error: appointmentsError,
    refetch: refetchAppointments,
  } = useGetAppointmentsQuery();

  const {
    data: doctors,
    isLoading: doctorsLoading,
    error: doctorsError,
    refetch: refetchDoctors,
  } = useGetDoctorsQuery();

  // Secretary should not access prescriptions - conditional fetching
  const {
    data: prescriptions,
    isLoading: prescriptionsLoading,
    error: prescriptionsError,
    refetch: refetchPrescriptions,
  } = useGetPrescriptionsQuery(undefined, { 
    skip: !canAccessSensitiveData 
  });

  const {
    data: patients,
    isLoading: patientsLoading,
    error: patientsError,
    refetch: refetchPatients,
  } = useGetPatientsQuery();

  const {
    data: departments,
    isLoading: departmentsLoading,
    error: departmentsError,
    refetch: refetchDepartments,
  } = useGetDepartmentsQuery();

  const {
    data: billings,
    isLoading: billingsLoading,
    error: billingsError,
    refetch: refetchBillings,
  } = useGetBillingsQuery(undefined, { 
    skip: true // Temporarily skip to avoid 500 errors
  });

  const {
    data: payments,
    isLoading: paymentsLoading,
    error: paymentsError,
    refetch: refetchPayments,
  } = useGetPaymentsQuery(undefined, { 
    skip: true // Temporarily skip to avoid 500 errors
  });

  // Helper function to get count from API response
  const getCount = (data, isLoading, error) => {
    if (isLoading) return 'loading';
    if (error) return 'error';
    if (!data) return 0;

    // Handle different response formats
    if (data.results) return data.results.length; // Paginated response
    if (Array.isArray(data)) return data.length;  // Direct array response
    if (data.count !== undefined) return data.count; // Count field
    return 0;
  };

  // Card component with enhanced state handling (loading, error, retry)
  const CardComponent = ({ title, count, icon: IconComponent, bgColor, error, isLoading, onRetry }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-300">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <div className="flex items-center gap-2">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span className="text-2xl font-bold text-gray-400">-</span>
              </div>
            ) : count === 'retrying' ? (
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin text-orange-600" />
                <span className="text-lg font-semibold text-orange-600">Retrying...</span>
              </div>
            ) : error ? (
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <span className="text-lg font-semibold text-red-500">Error</span>
                </div>
                {onRetry && (
                  <button
                    onClick={onRetry}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <span className="text-2xl font-bold text-gray-900">{count}</span>
            )}
          </div>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${bgColor}`}>
          <IconComponent className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );

  // Define card data with sensitivity flags
  const cardData = [
    {
      title: "Appointments",
      count: getCount(appointments, appointmentsLoading, appointmentsError),
      icon: CalendarCheck,
      bgColor: "bg-blue-500",
      error: appointmentsError,
      isLoading: appointmentsLoading,
      onRetry: refetchAppointments,
      sensitive: false
    },
    {
      title: "Patients",
      count: getCount(patients, patientsLoading, patientsError),
      icon: Users,
      bgColor: "bg-green-500",
      error: patientsError,
      isLoading: patientsLoading,
      onRetry: refetchPatients,
      sensitive: false
    },
    {
      title: "Departments",
      count: getCount(departments, departmentsLoading, departmentsError),
      icon: Hospital,
      bgColor: "bg-purple-500",
      error: departmentsError,
      isLoading: departmentsLoading,
      onRetry: refetchDepartments,
      sensitive: false
    },
    {
      title: "Invoices",
      count: getCount(billings, billingsLoading, billingsError),
      icon: FileText,
      bgColor: "bg-orange-500",
      error: billingsError,
      isLoading: billingsLoading,
      onRetry: refetchBillings,
      sensitive: false
    },
    {
      title: "Prescriptions",
      count: getCount(prescriptions, prescriptionsLoading, prescriptionsError),
      icon: ClipboardList,
      bgColor: "bg-pink-500",
      error: prescriptionsError,
      isLoading: prescriptionsLoading,
      onRetry: refetchPrescriptions,
      sensitive: true // Secretary cannot access prescriptions
    },
    {
      title: "Payments",
      count: getCount(payments, paymentsLoading, paymentsError),
      icon: CreditCard,
      bgColor: "bg-indigo-500",
      error: paymentsError,
      isLoading: paymentsLoading,
      onRetry: refetchPayments,
      sensitive: false
    },
    {
      title: "Patient Cases",
      count: 34,
      icon: Stethoscope,
      bgColor: "bg-red-500",
      error: false,
      isLoading: false,
      onRetry: null,
      sensitive: true // Secretary cannot access patient medical cases
    },
    {
      title: "Doctors",
      count: getCount(doctors, doctorsLoading, doctorsError),
      icon: UserCheck,
      bgColor: "bg-teal-500",
      error: doctorsError,
      isLoading: doctorsLoading,
      onRetry: refetchDoctors,
      sensitive: false
    }
  ];

  // Filter cards based on user permissions
  const visibleCards = cardData.filter(card => !card.sensitive || canAccessSensitiveData);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
      {visibleCards.map((card, index) => (
        <CardComponent
          key={card.title}
          title={card.title}
          count={card.count}
          icon={card.icon}
          bgColor={card.bgColor}
          error={card.error}
          isLoading={card.isLoading}
          onRetry={card.onRetry}
        />
      ))}
    </div>
  );
};

export default Cards;