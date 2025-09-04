import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { ROUTES } from "./constants";

// Layouts
import MainContent from "./components/Layouts/MainContent";
import PublicLayout from "./components/public/pages/PublicLayout";

// Public Pages
import Home from "./components/public/pages/Home";
import PublicMainContent from "./components/public/PublicMainContent";
import AppointmentCreatePatient from "./components/public/AppointmentCreatePatient";
import SignIn from "./components/SignIn";
import SignUp from "./components/SignUp";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import Unauthorized from "./components/Unauthorized";
import AuthBootstrap from './components/AuthBootstrap';

// Dashboard Pages
import Dashboard from "./pages/Dashboard";

// Feature Components - Service Types
import ServiceTypeCreate from "./components/ServiceTypeCreate";
import ServiceTypeList from "./components/ServiceTypeList";
import ServiceTypeDetail from "./components/ServiceTypeDetail";
import ServiceTypeUpdate from "./components/ServiceTypeUpdate";

// Feature Components - Appointments
import AppointmentCreate from "./components/AppointmentCreate";
import AppointmentList from "./components/AppointmentList";
import AppointmentDetail from "./components/AppointmentDetail";
import AppointmentUpdate from "./components/AppointmentUpdate";

// Feature Components - Hospitals
import HospitalList from "./components/HospitalList";
import HospitalCreate from "./components/HospitalCreate";
import HospitalUpdate from "./components/HospitalUpdate";
import HospitalDetail from "./components/HospitalDetail";

// Feature Components - Departments
import DepartmentList from "./components/DepartmentList";
import DepartmentCreate from "./components/DepartmentCreate";
import DepartmentUpdate from "./components/DepartmentUpdate";
import DepartmentDetail from "./components/DepartmentDetail";

// Feature Components - Users
import UserDetail from "./components/UserDetail";
import UserList from "./components/UserList";
import GenericUserCreate from "./components/GenericUserCreate";
import UserUpdate from "./components/UserUpdate";

// Feature Components - Doctors
import DoctorUpdate from "./components/DoctorUpdate";
import DoctorDetail from "./components/DoctorDetail";
import DoctorList from "./components/DoctorList";
import DoctorProfile from "./components/DoctorProfile";

// Feature Components - Secretaries
import SecretaryList from "./components/SecretaryList";
import SecretaryDetail from "./components/SecretaryDetail";
import SecretaryUpdate from "./components/SecretaryUpdate";

// Feature Components - Nurses
import NurseList from "./components/NurseList";
import NurseDetail from "./components/NurseDetail";
import NurseUpdate from "./components/NurseUpdate";

// Feature Components - Patients
import PatientList from "./components/PatientList";
import PatientUpdate from "./components/PatientUpdate";
import PatientDetail from "./components/PatientDetail";
import AppointmentPatientList from "./components/AppointmentPatientList";

// Feature Components - Prescriptions
import PrescriptionList from "./components/PrescriptionList";
import PrescriptionCreate from "./components/PrescriptionCreate";
import PrescriptionUpdate from "./components/PrescriptionUpdate";
import PrescriptionDetail from "./components/PrescriptionDetail";
import PrescriptionPatientList from "./components/PrescriptionPatientList";

// Feature Components - Lab Results
import LabResultsList from "./components/LabResultsList";
import LabResultCreate from "./components/LabResultCreate";
import LabResultUpdate from "./components/LabResultUpdate";
import LabResultDetail from "./components/LabResultDetail";
import LabResultPatientList from "./components/LabResultPatientList";

// Feature Components - Medical Records
import MedicalRecordDetail from "./components/MedicalRecordDetail";
import MedicalRecordCreate from "./components/MedicalRecordCreate";
import MedicalRecordUpdate from "./components/MedicalRecordUpdate";
import MedicalRecordList from "./components/MedicalRecordList";

// Feature Components - Insurance
import InsurancePolicyDetail from "./components/InsurancePolicyDetail";
import InsurancePolicyCreate from "./components/InsurancePolicyCreate";
import InsurancePolicyUpdate from "./components/InsurancePolicyUpdate";
import InsurancePolicyList from "./components/InsurancePolicyList";

// Feature Components - Billing & Payments
import BillingList from "./components/BillingList";
import BillingCreate from "./components/BillingCreate";
import BillingUpdate from "./components/BillingUpdate";
import BillingDetail from "./components/BillingDetail";
import PaymentList from "./components/PaymentList";
import PaymentCreate from "./components/PaymentCreate";
import PaymentUpdate from "./components/PaymentUpdate";
import PaymentDetail from "./components/PaymentDetail";

// Feature Components - Configuration
import ConfigList from "./components/ConfigList";
import ConfigCreate from "./components/ConfigCreate";
import ConfigUpdate from "./components/ConfigUpdate";
import ConfigDetail from "./components/ConfigDetail";

// Feature Components - Working Hours
import WorkingHoursList from "./components/WorkingHoursList";
import WorkingHoursCreate from "./components/WorkingHoursCreate";
import WorkingHoursUpdate from "./components/WorkingHoursUpdate";
import WorkingHoursDetail from "./components/WorkingHoursDetail";

// Feature Components - Day Off
import DayOffList from "./components/DayOffList";
import DayOffCreate from "./components/DayOffCreate";
import DayOffUpdate from "./components/DayOffUpdate";
import DayOffDetail from "./components/DayOffDetail";

// Feature Components - Break Time
import BreakTimeList from "./components/BreakTimeList";
import BreakTimeCreate from "./components/BreakTimeCreate";
import BreakTimeUpdate from "./components/BreakTimeUpdate";
import BreakTimeDetail from "./components/BreakTimeDetail";

// Feature Components - Appointment Status
import AppointmentStatusList from "./components/AppointmentStatusList";
import AppointmentStatusCreate from "./components/AppointmentStatusCreate";
import AppointmentStatusUpdate from "./components/AppointmentStatusUpdate";
import AppointmentStatusDetail from "./components/AppointmentStatusDetail";

// Feature Components - Medical History
import ChronicConditionList from "./components/ChronicConditionList";
import ChronicConditionCreate from "./components/ChronicConditionCreate";
import ChronicConditionUpdate from "./components/ChronicConditionUpdate";
import ChronicConditionDetail from "./components/ChronicConditionDetail";

import FamilyMedicalHistoryList from "./components/FamilyMedicalHistoryList";
import FamilyMedicalHistoryCreate from "./components/FamilyMedicalHistoryCreate";
import FamilyMedicalHistoryUpdate from "./components/FamilyMedicalHistoryUpdate";
import FamilyMedicalHistoryDetail from "./components/FamilyMedicalHistoryDetail";

import SurgericalHistoryList from "./components/SurgericalHistoryList";
import SurgicalHistoryCreate from "./components/SurgicalHistoryCreate";
import SurgicalHistoryUpdate from "./components/SurgicalHistoryUpdate";
import SurgicalHistoryDetail from "./components/SurgicalHistoryDetail";

// Feature Components - Vital Signs & Allergies
import VitalSignList from "./components/VitalSignList";
import VitalSignCreate from "./components/VitalSignCreate";
import VitalSignUpdate from "./components/VitalSignUpdate";
import VitalSignDetail from "./components/VitalSignDetail";

import AllergyList from "./components/AllergyList";
import AllergyCreate from "./components/AllergyCreate";
import AllergyUpdate from "./components/AllergyUpdate";
import AllergyDetail from "./components/AllergyDetail";

// Other Components
import PatientHistoricalList from "./components/PatientHistoricalList";

// Route Guards
import PrivateRoute from "./utils/PrivateRoute";

// Route Configuration
const publicRoutes = [
  { path: ROUTES.PUBLIC.HOME, element: <PublicMainContent /> },
  { path: ROUTES.PUBLIC.UNAUTHORIZED, element: <Unauthorized /> }
];

const authRoutes = [
  { path: ROUTES.PUBLIC.SIGNIN, element: <SignIn /> },
  { path: ROUTES.PUBLIC.SIGNUP, element: <SignUp /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/reset-password', element: <ResetPassword /> },
];


function App() {
  return (
    <Router>
      <AuthBootstrap />
      <Toaster 
        position="top-center" 
        reverseOrder={false}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#374151',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            border: '1px solid #e5e7eb',
            borderRadius: '0.75rem',
          },
        }}
      />

      <Routes>

        {/* Public Routes with PublicLayout */}
        {publicRoutes.map(({ path, element }) => (
          <Route 
            key={path} 
            path={path} 
            element={
              <PublicLayout>
                {element}
              </PublicLayout>
            } 
          />
        ))}

        {/* Private Booking Route */}
        <Route element={<PrivateRoute />}>
          <Route 
            path={ROUTES.PUBLIC.BOOKING} 
            element={
              <PublicLayout>
                <AppointmentCreatePatient />
              </PublicLayout>
            } 
          />
        </Route>

        {/* Authentication Routes (without layout) */}
        {authRoutes.map(({ path, element }) => (
          <Route key={path} path={path} element={element} />
        ))}

        {/* Single Dashboard tree (no role-based split) */}
        <Route
          path="/dashboard/*"
          element={<PrivateRoute />}
        >
          <Route
            index
            element={
              <MainContent>
                <Dashboard />
              </MainContent>
            }
          />
          <Route
            path="service/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<ServiceTypeList />} />
                  <Route path="create" element={<ServiceTypeCreate />} />
                  <Route path="update/:id" element={<ServiceTypeUpdate />} />
                  <Route path="view/:id" element={<ServiceTypeDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="hospital/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<HospitalList />} />
                  <Route path="create" element={<HospitalCreate />} />
                  <Route path="update/:id" element={<HospitalUpdate />} />
                  <Route path="view/:id" element={<HospitalDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="department/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<DepartmentList />} />
                  <Route path="create" element={<DepartmentCreate />} />
                  <Route path="update/:id" element={<DepartmentUpdate />} />
                  <Route path="view/:id" element={<DepartmentDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="user/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<UserList />} />
                  <Route path="create" element={<GenericUserCreate />} />
                  <Route path="update/:id" element={<UserUpdate />} />
                  <Route path="view/:id" element={<UserDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="doctor/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<DoctorList />} />
                  <Route path="create" element={<GenericUserCreate initialRole="doctor" />} />
                  <Route path="update/:id" element={<DoctorUpdate />} />
                  <Route path="view/:id" element={<DoctorDetail />} />
                  <Route path=":doctorId" element={<DoctorProfile />} />
                </Routes>
              </MainContent>
            }
          />
          
          {/* Secretary Routes */}
          <Route
            path="secretary/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<SecretaryList />} />
                  <Route path="create" element={<GenericUserCreate initialRole="secretary" />} />
                  <Route path="update/:id" element={<SecretaryUpdate />} />
                  <Route path="view/:id" element={<SecretaryDetail />} />
                </Routes>
              </MainContent>
            }
          />

          {/* Nurse Routes */}
          <Route
            path="nurse/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<NurseList />} />
                  <Route path="create" element={<GenericUserCreate initialRole="nurse" />} />
                  <Route path="update/:id" element={<NurseUpdate />} />
                  <Route path="view/:id" element={<NurseDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="appointment/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<AppointmentList />} />
                  <Route path="create" element={<AppointmentCreate />} />
                  <Route path="update/:id" element={<AppointmentUpdate />} />
                  <Route path="view/:id" element={<AppointmentDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="patient/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<PatientList />} />
                  <Route path="create" element={<GenericUserCreate initialRole="patient" />} />
                  <Route path="update/:id" element={<PatientUpdate />} />
                  <Route path="view/:id" element={<PatientDetail />} />
                  <Route path=":patientId/appointments" element={<AppointmentPatientList />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="prescription/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<PrescriptionList />} />
                  <Route path="create" element={<PrescriptionCreate />} />
                  <Route path="update/:id" element={<PrescriptionUpdate />} />
                  <Route path="view/:id" element={<PrescriptionDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="billing/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<BillingList />} />
                  <Route path="create" element={<BillingCreate />} />
                  <Route path="update/:id" element={<BillingUpdate />} />
                  <Route path="view/:id" element={<BillingDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="payment/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<PaymentList />} />
                  <Route path="create" element={<PaymentCreate />} />
                  <Route path="update/:id" element={<PaymentUpdate />} />
                  <Route path="view/:id" element={<PaymentDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="lab-result/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<LabResultsList />} />
                  <Route path="create" element={<LabResultCreate />} />
                  <Route path="update/:id" element={<LabResultUpdate />} />
                  <Route path="view/:id" element={<LabResultDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="config/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<ConfigList />} />
                  <Route path="create" element={<ConfigCreate />} />
                  <Route path="update/:id" element={<ConfigUpdate />} />
                  <Route path="view/:id" element={<ConfigDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="working-hours/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<WorkingHoursList />} />
                  <Route path="create" element={<WorkingHoursCreate />} />
                  <Route path="update/:id" element={<WorkingHoursUpdate />} />
                  <Route path="view/:id" element={<WorkingHoursDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="day-off/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<DayOffList />} />
                  <Route path="create" element={<DayOffCreate />} />
                  <Route path="update/:id" element={<DayOffUpdate />} />
                  <Route path="view/:id" element={<DayOffDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="break-time/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<BreakTimeList />} />
                  <Route path="create" element={<BreakTimeCreate />} />
                  <Route path="update/:id" element={<BreakTimeUpdate />} />
                  <Route path="view/:id" element={<BreakTimeDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="appointment-status/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<AppointmentStatusList />} />
                  <Route path="create" element={<AppointmentStatusCreate />} />
                  <Route path="update/:id" element={<AppointmentStatusUpdate />} />
                  <Route path="view/:id" element={<AppointmentStatusDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="chronic-condition/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<ChronicConditionList />} />
                  <Route path="create" element={<ChronicConditionCreate />} />
                  <Route path="update/:id" element={<ChronicConditionUpdate />} />
                  <Route path="view/:id" element={<ChronicConditionDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="family-histories/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<FamilyMedicalHistoryList />} />
                  <Route path="create" element={<FamilyMedicalHistoryCreate />} />
                  <Route path="update/:id" element={<FamilyMedicalHistoryUpdate />} />
                  <Route path="view/:id" element={<FamilyMedicalHistoryDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="surgerical-histories/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<SurgericalHistoryList />} />
                  <Route path="create" element={<SurgicalHistoryCreate />} />
                  <Route path="update/:id" element={<SurgicalHistoryUpdate />} />
                  <Route path="view/:id" element={<SurgicalHistoryDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="vital-signs/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<VitalSignList />} />
                  <Route path="create" element={<VitalSignCreate />} />
                  <Route path="update/:id" element={<VitalSignUpdate />} />
                  <Route path="view/:id" element={<VitalSignDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="allergy/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<AllergyList />} />
                  <Route path="create" element={<AllergyCreate />} />
                  <Route path="update/:id" element={<AllergyUpdate />} />
                  <Route path="view/:id" element={<AllergyDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="historical/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<PatientHistoricalList />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="medical-record/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<MedicalRecordList />} />
                  <Route path="create" element={<MedicalRecordCreate />} />
                  <Route path="update/:id" element={<MedicalRecordUpdate />} />
                  <Route path="view/:id" element={<MedicalRecordDetail />} />
                </Routes>
              </MainContent>
            }
          />
          <Route
            path="insurance/*"
            element={
              <MainContent>
                <Routes>
                  <Route index element={<InsurancePolicyList />} />
                  <Route path="create" element={<InsurancePolicyCreate />} />
                  <Route path="update/:id" element={<InsurancePolicyUpdate />} />
                  <Route path="view/:id" element={<InsurancePolicyDetail />} />
                </Routes>
              </MainContent>
            }
          />
        </Route>

        {/* Catch-all route for 404 */}
        <Route 
          path="*" 
          element={
            <div className="min-h-screen flex items-center justify-center">
              <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-900 mb-4">Page Not Found</h1>
                <p className="text-gray-600 mb-6">The page you're looking for doesn't exist.</p>
                <button 
                  onClick={() => window.history.back()} 
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Go Back
                </button>
              </div>
            </div>
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;