from django.urls import path, include
from django.http import JsonResponse
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView, TokenBlacklistView, TokenObtainPairView, TokenVerifyView
from .views import (
    MyTokenObtainPairView, register_user, cookie_refresh, cookie_logout,
    UserViewSet, DoctorViewSet, PatientViewSet, EmployeeViewSet, NurseViewSet,
    AppointmentViewSet, HospitalViewSet, DepartmentViewSet,
    WorkingHoursViewSet, WorkingHoursItemViewSet, BreakTimeViewSet, DayOffViewSet,
    ConfigViewSet, ServiceTypeViewSet, AppointmentStatusViewSet,
    PrescriptionViewSet, MedicationViewSet, LabResultViewSet, LabResultItemViewSet,
    BillingViewSet, BillingItemViewSet, PaymentViewSet,
    InsuranceProviderViewSet, RecurringAppointmentViewSet,
    AppointmentWaitlistViewSet, VitalSignViewSet,
    PatientAllergyViewSet, PatientAllergyItemViewSet, SurgicalHistoryViewSet, SurgicalHistoryItemViewSet,
    ChronicConditionViewSet, ChronicConditionItemViewSet, FamilyMedicalHistoryViewSet, FamilyMedicalHistoryItemViewSet,
    MedicalRecordViewSet, WorkingHoursOverrideViewSet, password_reset_request, password_reset_confirm
)

# Create the router
router = DefaultRouter()

# Register all viewsets
# Remove general users endpoint - use specific doctor/patient endpoints instead
router.register(r'doctors', DoctorViewSet)
router.register(r'patients', PatientViewSet)
router.register(r'employees', EmployeeViewSet)
router.register(r'nurses', NurseViewSet)
router.register(r'appointments', AppointmentViewSet)
router.register(r'hospitals', HospitalViewSet)
router.register(r'departments', DepartmentViewSet)
router.register(r'prescriptions', PrescriptionViewSet)
router.register(r'lab-results', LabResultViewSet)
router.register(r'lab-result-items', LabResultItemViewSet)
router.register(r'billing-items', BillingItemViewSet, basename='billing-item')

router.register(r'insurance-providers', InsuranceProviderViewSet)
router.register(r'billing', BillingViewSet, basename='billing')
router.register(r'payments', PaymentViewSet, basename='payment')
router.register(r'config', ConfigViewSet, basename='config')
router.register(r'day-offs', DayOffViewSet, basename='day-off')
router.register(r'working-hours', WorkingHoursViewSet, basename='working-hours')
router.register(r'working-hours-items', WorkingHoursItemViewSet, basename='working-hours-items')
router.register(r'working-hours-overrides', WorkingHoursOverrideViewSet, basename='working-hours-overrides')
router.register(r'appointment-statuses', AppointmentStatusViewSet)
router.register(r'recurring-appointments', RecurringAppointmentViewSet)
router.register(r'appointment-waitlist', AppointmentWaitlistViewSet)
router.register(r'service-types', ServiceTypeViewSet)
router.register(r'break-times', BreakTimeViewSet)
router.register(r'medications', MedicationViewSet)
router.register(r'vital-signs', VitalSignViewSet, basename='vital-signs')
router.register(r'allergies', PatientAllergyViewSet, basename='patient-allergy')
router.register(r'allergy-items', PatientAllergyItemViewSet)
router.register(r'surgeries', SurgicalHistoryViewSet, basename='surgicalhistory')
router.register(r'surgical-history-items', SurgicalHistoryItemViewSet)
router.register(r'conditions', ChronicConditionViewSet, basename='chronic-condition')
router.register(r'condition-items', ChronicConditionItemViewSet)
router.register(r'family-histories', FamilyMedicalHistoryViewSet, basename='family-medical-history')
router.register(r'family-history-items', FamilyMedicalHistoryItemViewSet)
router.register(r'medical-records', MedicalRecordViewSet, basename='medical-record')

urlpatterns = [
    # Health check endpoint
    path('health/', lambda request: JsonResponse({'status': 'OK', 'message': 'API is running'}), name='health_check'),

    # JWT Token endpoints
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    path('token/blacklist/', TokenBlacklistView.as_view(), name='token_blacklist'),

    # Custom authentication endpoints
    path('auth/login/', MyTokenObtainPairView.as_view(), name='auth_login'),
    path('auth/register/', register_user, name='auth_register'),
    path('auth/cookie-refresh/', cookie_refresh, name='auth_cookie_refresh'),
    path('auth/cookie-logout/', cookie_logout, name='auth_cookie_logout'),
    path('auth/password-reset/', password_reset_request, name='password_reset_request'),
    path('auth/password-reset-confirm/', password_reset_confirm, name='password_reset_confirm'),

    # Include all router URLs (this will handle /doctors/, /patients/, etc.)
    path('', include(router.urls)),

    # Keep the /users/me/ endpoint for getting current user profile
    path('users/me/', UserViewSet.as_view({'get': 'me'}), name='user-me'),
    
    # Restore users endpoint for frontend compatibility
    path('users/', UserViewSet.as_view({'get': 'list', 'post': 'create'}), name='user-list'),
    path('users/<int:pk>/', UserViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}), name='user-detail'),

    # Additional custom endpoints for enhanced functionality
    path('reports/', include([
        path('appointments/statistics/', AppointmentViewSet.as_view({'get': 'statistics'}), name='appointments-statistics'),
        path('users/statistics/', UserViewSet.as_view({'get': 'statistics'}), name='users-statistics'),
        path('billing/revenue/', BillingViewSet.as_view({'get': 'revenue_report'}), name='billing-revenue'),
        path('patients/demographics/', PatientViewSet.as_view({'get': 'demographics'}), name='patient-demographics'),
        path('doctors/performance/', DoctorViewSet.as_view({'get': 'performance_metrics'}), name='doctor-performance'),
        path('departments/utilization/', DepartmentViewSet.as_view({'get': 'utilization_report'}), name='department-utilization'),
    ])),

    # Patient - Enhanced medical history
    path('patients/<int:pk>/medical-history/',
         PatientViewSet.as_view({'get': 'medical_history'}),
         name='patient-medical-history'),

    path('patients/<int:pk>/create-medical-record/',
         PatientViewSet.as_view({'post': 'create_medical_record'}),
         name='patient-create-medical-record'),

    path('patients/<int:pk>/chronic-medications/',
         PatientViewSet.as_view({'get': 'chronic_medications'}),
         name='patient-chronic-medications'),

    path('patients/<int:pk>/appointment-history/',
         PatientViewSet.as_view({'get': 'appointment_history'}),
         name='patient-appointment-history'),

    path('patients/<int:pk>/billing-summary/',
         PatientViewSet.as_view({'get': 'billing_summary'}),
         name='patient-billing-summary'),

    path('patients/<int:pk>/emergency-contacts/',
         PatientViewSet.as_view({'get': 'emergency_contacts'}),
         name='patient-emergency-contacts'),

    # Doctor - Enhanced medical records management
    path('doctors/<int:pk>/medical-records/',
         DoctorViewSet.as_view({'get': 'medical_records'}),
         name='doctor-medical-records'),

    path('doctors/<int:pk>/create-comprehensive-record/',
         DoctorViewSet.as_view({'post': 'create_comprehensive_record'}),
         name='doctor-create-comprehensive-record'),

    path('doctors/<int:pk>/appointments-today/',
         DoctorViewSet.as_view({'get': 'appointments_today'}),
         name='doctor-appointments-today'),

    path('doctors/<int:pk>/schedule/',
         DoctorViewSet.as_view({'get': 'schedule'}),
         name='doctor-schedule'),

    path('doctors/<int:pk>/patient-list/',
         DoctorViewSet.as_view({'get': 'patient_list'}),
         name='doctor-patient-list'),

    # Appointments - Medical record integration
    path('appointments/<int:pk>/medical-record/',
         AppointmentViewSet.as_view({'get': 'medical_record'}),
         name='appointment-medical-record'),

    path('appointments/<int:pk>/create-medical-record/',
         AppointmentViewSet.as_view({'post': 'create_medical_record'}),
         name='appointment-create-medical-record'),

    path('appointments/<int:pk>/complete-appointment/',
         AppointmentViewSet.as_view({'post': 'complete_appointment'}),
         name='appointment-complete'),

    path('appointments/<int:pk>/reschedule/',
         AppointmentViewSet.as_view({'patch': 'reschedule', 'post': 'reschedule'}),
         name='appointment-reschedule'),

    path('appointments/<int:pk>/cancel/',
         AppointmentViewSet.as_view({'patch': 'cancel', 'post': 'cancel'}),
         name='appointment-cancel'),

    path('appointments/available-slots/',
         AppointmentViewSet.as_view({'get': 'available_slots'}),
         name='appointment-available-slots'),

    # Prescriptions - Enhanced functionality
    path('prescriptions/active/',
         PrescriptionViewSet.as_view({'get': 'active_prescriptions'}),
         name='prescriptions-active'),

    path('prescriptions/<int:pk>/repeat/',
         PrescriptionViewSet.as_view({'post': 'repeat_prescription'}),
         name='prescription-repeat'),

    path('prescriptions/<int:pk>/dispense/',
         PrescriptionViewSet.as_view({'patch': 'dispense'}),
         name='prescription-dispense'),

    path('prescriptions/by-patient/<int:patient_id>/',
         PrescriptionViewSet.as_view({'get': 'by_patient'}),
         name='prescriptions-by-patient'),

    # Lab Results - Enhanced functionality
    path('lab-results/pending/',
         LabResultViewSet.as_view({'get': 'pending_results'}),
         name='lab-results-pending'),

    path('lab-results/abnormal/',
         LabResultViewSet.as_view({'get': 'abnormal_results'}),
         name='lab-results-abnormal'),

    path('lab-results/<int:pk>/update-result/',
         LabResultViewSet.as_view({'patch': 'update_result'}),
         name='lab-result-update'),

    path('lab-results/<int:pk>/approve/',
         LabResultViewSet.as_view({'patch': 'approve'}),
         name='lab-result-approve'),

    path('lab-results/by-patient/<int:patient_id>/',
         LabResultViewSet.as_view({'get': 'by_patient'}),
         name='lab-results-by-patient'),

    # Lab Result Items - Enhanced functionality
    path('lab-result-items/bulk-create/',
         LabResultItemViewSet.as_view({'post': 'bulk_create'}),
         name='lab-result-items-bulk-create'),

    path('lab-result-items/by-lab-result/',
         LabResultItemViewSet.as_view({'get': 'by_lab_result'}),
         name='lab-result-items-by-lab-result'),

    path('lab-result-items/abnormal/',
         LabResultItemViewSet.as_view({'get': 'abnormal_results'}),
         name='lab-result-items-abnormal'),

    path('lab-result-items/by-status/',
         LabResultItemViewSet.as_view({'get': 'by_status'}),
         name='lab-result-items-by-status'),

    # Billing - Enhanced functionality
    path('billing/create-from-medical-record/',
         BillingViewSet.as_view({'post': 'create_from_medical_record'}),
         name='billing-create-from-medical-record'),

    path('billing/overdue/',
         BillingViewSet.as_view({'get': 'overdue'}),
         name='billing-overdue'),

    path('billing/<int:pk>/send-reminder/',
         BillingViewSet.as_view({'post': 'send_reminder'}),
         name='billing-send-reminder'),

    path('billing/<int:pk>/apply-discount/',
         BillingViewSet.as_view({'patch': 'apply_discount'}),
         name='billing-apply-discount'),

    path('billing/by-patient/<int:patient_id>/',
         BillingViewSet.as_view({'get': 'by_patient'}),
         name='billing-by-patient'),

    # Payments - Enhanced functionality
    path('payments/<int:pk>/refund/',
         PaymentViewSet.as_view({'post': 'refund'}),
         name='payment-refund'),

    path('payments/by-billing/<int:billing_id>/',
         PaymentViewSet.as_view({'get': 'by_billing'}),
         name='payments-by-billing'),

    path('payments/summary/',
         PaymentViewSet.as_view({'get': 'payment_summary'}),
         name='payment-summary'),

    path('payments/failed/',
         PaymentViewSet.as_view({'get': 'failed_payments'}),
         name='failed-payments'),

    # Hospital & Department management
    path('hospitals/<int:pk>/departments/',
         HospitalViewSet.as_view({'get': 'departments'}),
         name='hospital-departments'),

    path('hospitals/<int:pk>/staff/',
         HospitalViewSet.as_view({'get': 'staff'}),
         name='hospital-staff'),

    path('departments/<int:pk>/doctors/',
         DepartmentViewSet.as_view({'get': 'doctors'}),
         name='department-doctors'),

    path('departments/<int:pk>/equipment/',
         DepartmentViewSet.as_view({'get': 'equipment'}),
         name='department-equipment'),

    # Insurance management
    path('insurance-providers/<int:pk>/patients/',
         InsuranceProviderViewSet.as_view({'get': 'patients'}),
         name='insurance-patients'),

    path('insurance-providers/<int:pk>/claims/',
         InsuranceProviderViewSet.as_view({'get': 'claims'}),
         name='insurance-claims'),

    # Staff management
    path('employees/<int:pk>/schedule/',
         EmployeeViewSet.as_view({'get': 'schedule'}),
         name='employee-schedule'),

    path('employees/<int:pk>/time-off-requests/',
         EmployeeViewSet.as_view({'get': 'time_off_requests'}),
         name='employee-time-off'),

    # Working hours and schedules
    path('working-hours/by-doctor/<int:doctor_id>/',
         WorkingHoursViewSet.as_view({'get': 'by_doctor'}),
         name='working-hours-by-doctor'),

    path('day-offs/upcoming/',
         DayOffViewSet.as_view({'get': 'upcoming'}),
         name='day-offs-upcoming'),

    # Service types and configurations
    path('service-types/<int:pk>/pricing/',
         ServiceTypeViewSet.as_view({'get': 'pricing'}),
         name='service-type-pricing'),

    # Medications
    path('medications/search/',
         MedicationViewSet.as_view({'get': 'search'}),
         name='medications-search'),

    path('medications/<int:pk>/interactions/',
         MedicationViewSet.as_view({'get': 'interactions'}),
         name='medication-interactions'),

    # Waitlist management
    path('appointment-waitlist/notify/',
         AppointmentWaitlistViewSet.as_view({'post': 'notify_patients'}),
         name='waitlist-notify'),

    # System configuration
    path('config/backup/',
         ConfigViewSet.as_view({'post': 'backup'}),
         name='config-backup'),

    path('config/restore/',
         ConfigViewSet.as_view({'post': 'restore'}),
         name='config-restore'),

    # Additional utility endpoints
    path('dashboard/summary/',
         UserViewSet.as_view({'get': 'dashboard_summary'}),
         name='dashboard-summary'),

    path('search/global/',
         UserViewSet.as_view({'get': 'global_search'}),
         name='global-search'),

    # Bulk operations
    path('bulk/patients/import/',
         PatientViewSet.as_view({'post': 'bulk_import'}),
         name='bulk-import-patients'),

    path('bulk/appointments/create/',
         AppointmentViewSet.as_view({'post': 'bulk_create'}),
         name='bulk-create-appointments'),

    # Data export endpoints
    path('export/patients/',
         PatientViewSet.as_view({'get': 'export'}),
         name='export-patients'),

    path('export/appointments/',
         AppointmentViewSet.as_view({'get': 'export'}),
         name='export-appointments'),

    path('export/billing/',
         BillingViewSet.as_view({'get': 'export'}),
         name='export-billing'),

    # URLs for nested medical history items
    path('patients/<int:pk>/allergy-items/',
         PatientAllergyItemViewSet.as_view({'get': 'list', 'post': 'create'}),
         name='patient-allergy-item-list'),
    path('patients/<int:pk>/allergy-items/<int:item_pk>/',
         PatientAllergyItemViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}),
         name='patient-allergy-item-detail'),

    path('patients/<int:pk>/surgery-items/',
         SurgicalHistoryItemViewSet.as_view({'get': 'list', 'post': 'create'}),
         name='patient-surgery-item-list'),
    path('patients/<int:pk>/surgery-items/<int:item_pk>/',
         SurgicalHistoryItemViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}),
         name='patient-surgery-item-detail'),

    path('patients/<int:pk>/condition-items/',
         ChronicConditionItemViewSet.as_view({'get': 'list', 'post': 'create'}),
         name='patient-condition-item-list'),
    path('patients/<int:pk>/condition-items/<int:item_pk>/',
         ChronicConditionItemViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}),
         name='patient-condition-item-detail'),

    path('patients/<int:pk>/family-history-items/',
         FamilyMedicalHistoryItemViewSet.as_view({'get': 'list', 'post': 'create'}),
         name='patient-family-history-item-list'),
    path('patients/<int:pk>/family-history-items/<int:item_pk>/',
         FamilyMedicalHistoryItemViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}),
         name='patient-family-history-item-detail'),
]