from django.shortcuts import render
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.db import transaction
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.utils import timezone
from datetime import datetime, timedelta
from decimal import Decimal
import json
import os
import logging

from rest_framework import viewsets, filters, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import permission_classes, action
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.conf import settings

from .models import (
    User, Doctor, Patient, Employee, Nurse, Appointment, Hospital, Department,
    WorkingHours, WorkingHoursItems, BreakTime, DayOff, Config, ServiceType, AppointmentStatus,
    Prescription, Medication, LabResult, LabResultItem, Billing, BillingItem, Payment,
    InsuranceProvider, RecurringAppointment, AppointmentWaitlist,
    VitalSign, PatientAllergy, PatientAllergyItem, SurgicalHistory, SurgicalHistoryItem,
    ChronicCondition, ChronicConditionItem, FamilyMedicalHistory, FamilyMedicalHistoryItem,
    WorkingHoursOverride
)
from .serializers import (
    MyTokenObtainPairSerializer, UserSerializer, DoctorSerializer,
    PatientSerializer, EmployeeSerializer, NurseSerializer, SecretarySerializer, AppointmentSerializer,
    HospitalSerializer, DepartmentSerializer, WorkingHoursSerializer, WorkingHoursItemsSerializer,
    BreakTimeSerializer, DayOffSerializer, ConfigSerializer,
    ServiceTypeSerializer, AppointmentStatusSerializer,
    PrescriptionSerializer, MedicationSerializer, LabResultSerializer,
    LabResultItemSerializer, BillingSerializer, BillingItemSerializer, PaymentSerializer,
    InsuranceProviderSerializer, RecurringAppointmentSerializer,
    AppointmentWaitlistSerializer, VitalSignSerializer,
    PatientAllergySerializer, PatientAllergyItemSerializer, SurgicalHistorySerializer, SurgicalHistoryItemSerializer,
    ChronicConditionSerializer, ChronicConditionItemSerializer, FamilyMedicalHistorySerializer, FamilyMedicalHistoryItemSerializer,
    AppointmentRescheduleSerializer, MedicalRecordSerializer,
    WorkingHoursOverrideSerializer
)
from .security import SecurityManager
from .utils.availability import (
    get_doctor_available_slots,
    get_doctor_booked_slots,
    get_doctor_working_hours,
    get_doctor_break_times,
    is_doctor_on_day_off,
    check_appointment_conflicts,
)
from .permissions import (
    IsDoctor, IsPatient, IsEmployee, IsNurse, IsAdmin, IsDoctorOrEmployee, IsDoctorOrNurse,
    IsAdminOrEmployee, IsAdminOrMedicalStaff, IsMedicalStaff, CanAccessPatientData, CanManageAppointments, IsOwnerOrReadOnly,
    IsSecretary, IsSecretaryOrHigher, IsNotSecretary, CanAccessGeneralData, CanAccessSensitiveMedicalData, CanAccessPrescriptionsAndLabs,
    CanManageWorkingHours, CanManageDayOffs, CanManageBreakTimes
)
from .cache_utils import CacheManager, cache_api_response, cache_queryset_result

logger = logging.getLogger(__name__)


def _is_request_from_trusted_origin(request):
    """Validate request origin for CSRF-like protection"""
    # Skip validation in development
    if settings.DEBUG:
        return True
    
    # Get origin and referer headers
    origin = request.META.get('HTTP_ORIGIN', '')
    referer = request.META.get('HTTP_REFERER', '')
    
    # Get trusted origins from settings
    trusted_origins = getattr(settings, 'CSRF_TRUSTED_ORIGINS', [])
    allowed_hosts = getattr(settings, 'ALLOWED_HOSTS', [])
    
    # Build list of trusted domains
    trusted_domains = set()
    
    # Add domains from CSRF_TRUSTED_ORIGINS
    for trusted_origin in trusted_origins:
        if trusted_origin.startswith('http'):
            from urllib.parse import urlparse
            parsed = urlparse(trusted_origin)
            trusted_domains.add(parsed.netloc)
    
    # Add domains from ALLOWED_HOSTS
    for host in allowed_hosts:
        if host != '*' and not host.startswith('.'):
            trusted_domains.add(host)
    
    # Check origin header
    if origin:
        from urllib.parse import urlparse
        origin_domain = urlparse(origin).netloc
        if origin_domain in trusted_domains:
            return True
    
    # Check referer header as fallback
    if referer:
        from urllib.parse import urlparse
        referer_domain = urlparse(referer).netloc
        if referer_domain in trusted_domains:
            return True
    
    # If we have neither origin nor referer from trusted sources, reject
    return False


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        try:
            response = super().post(request, *args, **kwargs)
            if response.status_code == 200:
                # The default response contains 'access' and 'refresh'
                access = response.data.get('access')
                refresh = response.data.get('refresh')

                # Build new response payload without returning refresh
                serializer = self.get_serializer(data=request.data)
                serializer.is_valid(raise_exception=True)
                user = serializer.user
                response.data = {
                    'access': access,
                    'user': {
                        'id': user.id,
                        'email': user.email,
                        'role': user.role,
                        'first_name': user.first_name,
                        'last_name': user.last_name,
                    }
                }

                # Set refresh token in httpOnly cookie
                if refresh:
                    # In development on localhost, prefer SameSite=Lax and Secure=False so cookies are sent over HTTP
                    samesite = 'Lax' if settings.DEBUG else 'Strict'
                    cookie_kwargs = {
                        'httponly': True,
                        'secure': False if settings.DEBUG else True,
                        'samesite': samesite,
                        'max_age': 60 * 60 * 24 * 1,  # 1 day (updated for security)
                        'path': '/',
                    }
                    cookie_domain = os.environ.get('COOKIE_DOMAIN')
                    if cookie_domain:
                        cookie_kwargs['domain'] = cookie_domain
                    response.set_cookie('refresh_token', refresh, **cookie_kwargs)
                
                # Regenerate session to prevent session fixation
                if hasattr(request, 'session'):
                    request.session.cycle_key()
            return response
        except Exception as e:
            logger.error(f"Login error: {str(e)}")
            return Response({
                'error': 'Login failed',
                'message': 'Invalid credentials or authentication error'
            }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    try:
        data = request.data
        role = data.get('role', 'patient')

        # Create user based on role
        if role == 'patient':
            serializer = PatientSerializer(data=data)
        elif role == 'doctor':
            serializer = DoctorSerializer(data=data)
        elif role == 'employee':
            serializer = EmployeeSerializer(data=data)
        elif role == 'secretary':
            # Secretary uses specialized SecretarySerializer
            serializer = SecretarySerializer(data=data)
        else:
            return Response({
                'error': 'Invalid role specified'
            }, status=status.HTTP_400_BAD_REQUEST)

        if serializer.is_valid():
            # Handle validation errors that may occur during save()
            try:
                user = serializer.save()
            except DRFValidationError as e:
                return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)

            # Generate tokens
            refresh = RefreshToken.for_user(user)
            access_token = refresh.access_token

            resp = Response({
                'message': 'User registered successfully',
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'role': user.role,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                },
                'access': str(access_token),
            }, status=status.HTTP_201_CREATED)

            # Set refresh in httpOnly cookie
            samesite = 'Lax' if settings.DEBUG else 'Strict'
            cookie_kwargs = {
                'httponly': True,
                'secure': False if settings.DEBUG else True,
                'samesite': samesite,
                'max_age': 60 * 60 * 24 * 1,  # 1 day (updated for security)
                'path': '/',
            }
            
            # Regenerate session to prevent session fixation  
            if hasattr(request, 'session'):
                request.session.cycle_key()
            cookie_domain = os.environ.get('COOKIE_DOMAIN')
            if cookie_domain:
                cookie_kwargs['domain'] = cookie_domain
            resp.set_cookie('refresh_token', str(refresh), **cookie_kwargs)
            return resp
        else:
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    except DRFValidationError as e:
        # Normalize any late-raised serializer validation errors
        return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        logger.error(f"Registration error: {str(e)}")
        return Response({
            'error': 'Registration failed',
            'message': 'Unable to create account. Please try again.'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    # By default, require authentication
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        All actions require authentication.
        """
        permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]

    def partial_update(self, request, *args, **kwargs):
        """
        Handle role changes with proper authorization.
        Only admins can change user roles.
        """
        instance = self.get_object()
        
        # Check if role is being changed
        new_role = request.data.get('role')
        if new_role and new_role != instance.role:
            
            # Only admins can change roles
            if request.user.role != 'admin':
                return Response(
                    {'role': ['Only administrators can change user roles.']}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Prevent users from changing their own role to admin (security measure)
            if instance.id == request.user.id and new_role == 'admin':
                return Response(
                    {'role': ['Cannot change your own role to admin for security reasons.']}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Log role change for audit purposes
            logger.info(f"Admin {request.user.email} (ID: {request.user.id}) changed user {instance.email} (ID: {instance.id}) role from {instance.role} to {new_role}")
        
        return super().partial_update(request, *args, **kwargs)

    def get_serializer_class(self):
        """
        Return the appropriate serializer class based on user role.
        For role changes, always use the base UserSerializer to avoid role enforcement.
        Only use specialized serializers for users that are actual instances of those models.
        """
        if self.action in ['update', 'partial_update'] and hasattr(self, 'get_object'):
            try:
                # Check if role is being changed
                request_data = getattr(self.request, 'data', {})
                new_role = request_data.get('role')
                user = self.get_object()
                
                # If role is being changed, use base UserSerializer to avoid role enforcement
                if new_role and new_role != user.role:
                    return self.serializer_class
                
                # Otherwise, use specialized serializers for existing roles
                # Check if user is actually an instance of the specialized model before using specialized serializer
                if user.role == 'doctor' and hasattr(user, 'specialization'):
                    return DoctorSerializer
                elif user.role == 'nurse' and hasattr(user, 'nursing_license_number'):
                    return NurseSerializer
                elif user.role == 'patient' and hasattr(user, 'blood_type'):
                    return PatientSerializer
                elif user.role == 'employee' and hasattr(user, 'employee_id'):
                    return EmployeeSerializer
                elif user.role == 'secretary':
                    return SecretarySerializer
            except Exception:
                pass
        return self.serializer_class

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            self.perform_create(serializer)
        except (DRFValidationError, ValidationError, IntegrityError) as e:
            # Normalize to DRF-style JSON errors
            if hasattr(e, 'detail'):
                return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
            return Response({'non_field_errors': [str(e)]}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            # Return JSON-formatted 500 error instead of HTML error page
            logger.exception("Unexpected error during patient creation")
            return Response({'error': 'Patient creation failed', 'message': 'Unable to create patient record'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=False, methods=['get'])
    def dashboard_summary(self, request):
        return Response({'message': 'Dashboard summary'})

    @action(detail=False, methods=['get'])
    def global_search(self, request):
        return Response({'message': 'Global search'})

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        return Response({'message': 'User statistics'})

    def get_queryset(self):
        """Restrict queryset based on user role for secretaries"""
        user = self.request.user
        if not user.is_authenticated:
            return User.objects.none()
        
        # Secretaries can only see their own profile in the user list
        if user.role == 'secretary':
            return self.queryset.filter(id=user.id)
        
        # All other roles can see all users (existing behavior)
        return self.queryset

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Return the authenticated user's profile."""
        if not hasattr(request.user, 'id') or request.user.is_anonymous:
            return Response({'detail': 'Authentication credentials were not provided.'}, status=status.HTTP_401_UNAUTHORIZED)
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)


@api_view(['POST'])
@permission_classes([AllowAny])
def cookie_refresh(request):
    # CSRF-like protection using Origin/Referer in production
    if not _is_request_from_trusted_origin(request):
        # Add debugging info
        origin = request.META.get('HTTP_ORIGIN', 'NONE')
        referer = request.META.get('HTTP_REFERER', 'NONE')
        logger.warning(f"Untrusted origin for refresh: Origin={origin}, Referer={referer}")
        return Response({'detail': 'Untrusted origin'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        refresh_cookie = request.COOKIES.get('refresh_token')
        if not refresh_cookie:
            return Response({'detail': 'No refresh token'}, status=status.HTTP_401_UNAUTHORIZED)

        serializer = TokenRefreshSerializer(data={'refresh': refresh_cookie})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # If rotation is enabled, a new refresh will be present
        new_refresh = data.get('refresh')
        access = data.get('access')

        resp = Response({'access': access}, status=status.HTTP_200_OK)

        if new_refresh:
            samesite = 'Lax' if settings.DEBUG else 'Strict'
            cookie_kwargs = {
                'httponly': True,
                'secure': False if settings.DEBUG else True,
                'samesite': samesite,
                'max_age': 60 * 60 * 24 * 1,  # 1 day (updated for security)
                'path': '/',
            }
            cookie_domain = os.environ.get('COOKIE_DOMAIN')
            if cookie_domain:
                cookie_kwargs['domain'] = cookie_domain
            resp.set_cookie('refresh_token', new_refresh, **cookie_kwargs)

        return resp
    except Exception as e:
        logger.error(f"Refresh error: {str(e)}")
        return Response({'detail': 'Token refresh failed'}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
@permission_classes([AllowAny])
def cookie_logout(request):
    # CSRF-like protection using Origin/Referer in production
    if not _is_request_from_trusted_origin(request):
        return Response({'detail': 'Untrusted origin'}, status=status.HTTP_400_BAD_REQUEST)

    # Get user info before logout for cache clearing
    user_id = None
    user_role = None
    
    # Try to get user from request if authenticated
    if hasattr(request, 'user') and request.user.is_authenticated:
        user_id = request.user.id
        user_role = getattr(request.user, 'role', None)
    
    refresh_cookie = request.COOKIES.get('refresh_token')
    if refresh_cookie:
        try:
            token = RefreshToken(refresh_cookie)
            # Try to get user from token if not available from request
            if not user_id:
                try:
                    from users.models import User
                    user = User.objects.get(id=token['user_id'])
                    user_id = user.id
                    user_role = user.role
                except:
                    pass
            token.blacklist()
        except Exception:
            # Token may already be expired/blacklisted; ignore
            pass
    
    # Clear all user-specific caches to prevent data leakage
    if user_id:
        from users.cache_utils import CacheManager
        try:
            # Clear user profile cache
            CacheManager.invalidate_user_profile(user_id)
            
            # Clear appointment caches for all roles
            for role in ['doctor', 'patient', 'admin', 'employee']:
                try:
                    key = CacheManager.get_cache_key(
                        'appointment_list_{user_id}_{role}', 
                        user_id=user_id, 
                        role=role
                    )
                    CacheManager.get_api_cache().delete(key)
                except:
                    pass
            
            # Clear medical records if patient
            if user_role == 'patient':
                CacheManager.invalidate_medical_records(user_id)
                
                # Clear patient-specific medical data caches
                for cache_type in ['lab_results', 'prescriptions', 'billing_records']:
                    try:
                        key = f"{cache_type}_{user_id}"
                        CacheManager.get_api_cache().delete(key)
                    except:
                        pass
            
            # Clear doctor-specific caches if doctor
            if user_role == 'doctor':
                try:
                    # Clear working hours and break times
                    for cache_type in ['working_hours', 'break_times']:
                        key = f"{cache_type}_{user_id}"
                        CacheManager.get_api_cache().delete(key)
                except:
                    pass
            
            logger.info(f"Cache cleared successfully for user {user_id} on logout")
            
        except Exception as e:
            logger.error(f"Error clearing cache for user {user_id} on logout: {e}")
    
    resp = Response({'detail': 'Logged out'}, status=status.HTTP_200_OK)
    resp.delete_cookie('refresh_token', path='/')
    return resp


class DoctorViewSet(viewsets.ModelViewSet):
    queryset = Doctor.objects.all().select_related('department__hospital').order_by('-created_at')
    serializer_class = DoctorSerializer
    permission_classes = [IsAdminOrEmployee]
    filterset_fields = ['department', 'specialization', 'is_active']
    search_fields = ['first_name', 'last_name', 'specialization', 'license_number']
    ordering_fields = ['first_name', 'last_name', 'created_at', 'specialization']
    ordering = ['-created_at']
    
    def get_permissions(self):
        """Dynamic permissions based on action"""
        if self.action in ['list', 'retrieve']:
            permission_classes = [IsAuthenticated]
        elif self.action in ['create', 'destroy']:
            permission_classes = [IsAdminOrEmployee]
        elif self.action in ['update', 'partial_update']:
            # Allow admins, employees, and doctors to update profiles
            # Object-level permissions will ensure doctors can only update their own profiles
            permission_classes = [IsAuthenticated]
        elif self.action == 'availability':
            # Allow all authenticated users to check doctor availability for booking appointments
            permission_classes = [IsAuthenticated]
        else:
            permission_classes = [IsDoctor]
        return [permission() for permission in permission_classes]
    
    def check_object_permissions(self, request, obj):
        """Check object-level permissions for update operations"""
        super().check_object_permissions(request, obj)
        
        # For update/partial_update actions, ensure doctors can only modify their own profiles
        if self.action in ['update', 'partial_update']:
            user = request.user
            # Admin and employees can update any doctor profile
            if user.role in ['admin', 'employee']:
                return
            # Doctors can only update their own profile
            elif user.role == 'doctor':
                if obj.id != user.id:
                    from rest_framework.exceptions import PermissionDenied
                    raise PermissionDenied("You can only update your own profile.")
            else:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied("You do not have permission to update doctor profiles.")
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Doctor.objects.none()
        
        if user.role == 'admin':
            # Admins can see all doctors
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can only see their own doctor profile
            # Since Doctor inherits from User, we filter by the user's own ID
            try:
                # Check if the current user has a Doctor profile
                doctor_profile = Doctor.objects.get(id=user.id)
                return self.queryset.filter(id=user.id)
            except Doctor.DoesNotExist:
                # If the user doesn't have a Doctor profile, return empty queryset
                return Doctor.objects.none()
        elif user.role == 'nurse':
            # Nurses can see all active doctors (for patient care coordination)
            return self.queryset.filter(is_active=True)
        elif user.role == 'employee':
            # Employees can see all active doctors
            return self.queryset.filter(is_active=True)
        else:
            # Patients and others can see all active doctors (for booking appointments)
            return self.queryset.filter(is_active=True)
    
    def list(self, request, *args, **kwargs):
        """Doctor list with caching"""
        # Generate cache key
        cache_key = f"doctor_list:{request.user.role}:{hash(str(request.query_params))}"
        
        # Try to get from cache
        cached_data = CacheManager.get_api_cache().get(cache_key)
        if cached_data is not None:
            return Response(cached_data)
        
        # Get the response
        response = super().list(request, *args, **kwargs)
        
        # Cache the data if response is successful
        if response.status_code == 200 and hasattr(response, 'data'):
            CacheManager.get_api_cache().set(cache_key, response.data, 300)
        
        return response

    @action(detail=True, methods=['get'])
    def availability(self, request, pk=None):
        """
        Return availability information for a doctor on a given date.
        
        Enterprise-grade availability calculation with bulletproof caching and error handling.
        
        Query params:
        - date: YYYY-MM-DD (required)
        - service_id: int (optional) to tailor slot duration
        - force_refresh: bool (optional) to bypass cache
        """
        import logging
        from django.core.cache import cache
        from datetime import datetime, date as date_obj
        
        logger = logging.getLogger(__name__)
        
        try:
            # Get doctor with proper error handling
            try:
                doctor = self.get_object()
            except Exception as e:
                logger.error(f"Doctor not found for pk={pk}: {e}")
                return Response({'detail': 'Doctor not found'}, status=status.HTTP_404_NOT_FOUND)
            
            # Validate required parameters
            date_str = request.query_params.get('date')
            if not date_str:
                return Response({
                    'detail': 'Missing required query parameter: date (YYYY-MM-DD)',
                    'example': '?date=2025-09-03'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Parse and validate date
            try:
                date = datetime.strptime(date_str, '%Y-%m-%d').date()
            except ValueError:
                return Response({
                    'detail': 'Invalid date format. Use YYYY-MM-DD.',
                    'provided': date_str,
                    'example': '2025-09-03'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Validate date is not too far in the past
            if date < date_obj.today() - timedelta(days=7):
                return Response({
                    'detail': 'Date is too far in the past',
                    'provided': date_str
                }, status=status.HTTP_400_BAD_REQUEST)

            # Optional service validation
            service = None
            service_id = request.query_params.get('service_id')
            if service_id:
                try:
                    service = ServiceType.objects.get(id=service_id, is_active=True)
                except ServiceType.DoesNotExist:
                    return Response({'detail': 'Service type not found or inactive'}, status=status.HTTP_404_NOT_FOUND)
                except ValueError:
                    return Response({'detail': 'Invalid service_id format'}, status=status.HTTP_400_BAD_REQUEST)

            # Check for forced refresh
            force_refresh = request.query_params.get('force_refresh', 'false').lower() == 'true'
            
            # Create cache key for this specific request
            cache_key = f"availability_api_{doctor.id}_{date_str}_{service_id or 'none'}"
            
            # Try cache first (unless forced refresh)
            if not force_refresh:
                cached_data = cache.get(cache_key)
                if cached_data:
                    logger.debug(f"Cache hit for availability: {cache_key}")
                    return Response(cached_data, status=status.HTTP_200_OK)
            
            logger.info(f"Computing availability for doctor {doctor.id} on {date_str}")
            
            # === CORE AVAILABILITY CALCULATION ===
            # Use transaction for data consistency
            with transaction.atomic():
                # Get working hours with comprehensive error handling
                try:
                    work_start, work_end = get_doctor_working_hours(doctor, date)
                except Exception as e:
                    logger.error(f"Error getting working hours for doctor {doctor.id}: {e}")
                    work_start, work_end = None, None
                
                # Get additional data with error handling
                try:
                    break_times = get_doctor_break_times(doctor, date)
                except Exception as e:
                    logger.warning(f"Error getting break times for doctor {doctor.id}: {e}")
                    break_times = []
                
                try:
                    day_off = is_doctor_on_day_off(doctor, date)
                except Exception as e:
                    logger.warning(f"Error checking day off for doctor {doctor.id}: {e}")
                    day_off = False
                
                # Calculate slots with error handling
                available_slots = []
                booked_appointments = []
                
                if not day_off and work_start and work_end:
                    try:
                        available_slots = get_doctor_available_slots(doctor, date, service)
                    except Exception as e:
                        logger.warning(f"Error getting available slots for doctor {doctor.id}: {e}")
                        available_slots = []
                    
                    try:
                        booked_appointments = get_doctor_booked_slots(doctor, date)
                    except Exception as e:
                        logger.warning(f"Error getting booked appointments for doctor {doctor.id}: {e}")
                        booked_appointments = []

            # === BUILD RESPONSE DATA ===
            data = {
                'doctor': doctor.id,
                'doctor_name': f"{doctor.first_name} {doctor.last_name}",
                'date': date_str,
                'is_available': bool(work_start and work_end) and not day_off,
                'day_off': day_off,
                'working_hours': (
                    {
                        'start_time': work_start.strftime('%H:%M'),
                        'end_time': work_end.strftime('%H:%M')
                    } if work_start and work_end else None
                ),
                'break_times': [
                    {
                        'start_time': bt_start.strftime('%H:%M'),
                        'end_time': bt_end.strftime('%H:%M')
                    }
                    for (bt_start, bt_end) in break_times if bt_start and bt_end
                ],
                'available_slots': available_slots,
                'booked_appointments': booked_appointments,
                'service_info': {
                    'id': service.id,
                    'name': service.name,
                    'duration_minutes': service.duration_minutes
                } if service else None,
                'cache_info': {
                    'cached': False,
                    'timestamp': timezone.now().isoformat()
                }
            }
            
            # Cache the result for 2 minutes (short cache for real-time data)
            try:
                cache.set(cache_key, data, 120)
                logger.debug(f"Cached availability result: {cache_key}")
            except Exception as e:
                logger.warning(f"Failed to cache availability result: {e}")
            
            return Response(data, status=status.HTTP_200_OK)
            
        except Exception as e:
            # Comprehensive error logging
            logger.exception(f'Unexpected error in availability endpoint for doctor {pk} on {date_str}')
            
            # Return structured error response
            return Response({
                'detail': 'Failed to compute availability',
                'error_type': type(e).__name__,
                'doctor_id': pk,
                'date': date_str,
                'timestamp': timezone.now().isoformat()
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['get'])
    def medical_records(self, request, pk=None):
        return Response({'message': 'Doctor medical records'})

    @action(detail=True, methods=['post'])
    def create_comprehensive_record(self, request, pk=None):
        return Response({'message': 'Create comprehensive record'})

    @action(detail=True, methods=['get'])
    def appointments_today(self, request, pk=None):
        return Response({'message': 'Today appointments'})

    @action(detail=True, methods=['get'])
    def schedule(self, request, pk=None):
        return Response({'message': 'Doctor schedule'})

    @action(detail=True, methods=['get'])
    def patient_list(self, request, pk=None):
        return Response({'message': 'Doctor patient list'})

    @action(detail=True, methods=['get'])
    def performance_metrics(self, request, pk=None):
        return Response({'message': 'Doctor performance metrics'})


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().order_by('-created_at')
    serializer_class = PatientSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['gender', 'is_active']
    search_fields = ['first_name', 'last_name', 'email', 'phone_number']
    ordering_fields = ['first_name', 'last_name', 'created_at', 'date_of_birth']
    ordering = ['-created_at']

    def get_permissions(self):
        """Dynamic permissions based on action"""
        if self.action in ['list', 'retrieve']:
            permission_classes = [IsAuthenticated]
        elif self.action in ['create', 'update', 'partial_update', 'destroy']:
            # Admins, employees, and doctors can create/modify patient data
            permission_classes = [IsAuthenticated]  # Will be handled in get_queryset
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Patient.objects.none()
        
        if user.role == 'admin':
            # Admins can see all patients
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patients (for medical care)
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own data
            return self.queryset.filter(id=user.id)
        elif user.role == 'employee':
            # Employees can see all patients
            return self.queryset
        elif user.role == 'nurse':
            # Nurses can only see patients they have appointments with (for care coordination)
            from .models import Appointment
            patient_ids_with_appointments = Appointment.objects.values_list('patient_id', flat=True).distinct()
            return self.queryset.filter(id__in=patient_ids_with_appointments)
        elif user.role == 'secretary':
            # Secretaries can see all patients for administrative purposes
            return self.queryset
        else:
            return Patient.objects.none()
    
    def list(self, request, *args, **kwargs):
        """Patient list with caching"""
        # Generate cache key
        cache_key = f"patient_list:{request.user.role}:{request.user.id}:{hash(str(request.query_params))}"
        
        # Try to get from cache
        cached_data = CacheManager.get_api_cache().get(cache_key)
        if cached_data is not None:
            return Response(cached_data)
        
        # Get the response
        response = super().list(request, *args, **kwargs)
        
        # Cache the data if response is successful
        if response.status_code == 200 and hasattr(response, 'data'):
            CacheManager.get_api_cache().set(cache_key, response.data, 300)
        
        return response

    @action(detail=True, methods=['get'])
    def medical_history(self, request, pk=None):
        return Response({'message': 'Patient medical history'})

    @action(detail=True, methods=['post'])
    def create_medical_record(self, request, pk=None):
        return Response({'message': 'Create medical record'})

    @action(detail=True, methods=['get'])
    def chronic_medications(self, request, pk=None):
        return Response({'message': 'Chronic medications'})

    @action(detail=True, methods=['get'])
    def appointment_history(self, request, pk=None):
        return Response({'message': 'Appointment history'})

    @action(detail=True, methods=['get'])
    def billing_summary(self, request, pk=None):
        return Response({'message': 'Billing summary'})

    @action(detail=True, methods=['get'])
    def emergency_contacts(self, request, pk=None):
        return Response({'message': 'Emergency contacts'})

    @action(detail=False, methods=['get'])
    def demographics(self, request):
        return Response({'message': 'Patient demographics'})

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        return Response({'message': 'Bulk import patients'})

    @action(detail=False, methods=['get'])
    def export(self, request):
        return Response({'message': 'Export patients'})


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all().order_by('-created_at')
    serializer_class = EmployeeSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['employee_id', 'position', 'is_active']
    search_fields = ['first_name', 'last_name', 'employee_id', 'position']
    ordering_fields = ['first_name', 'last_name', 'created_at', 'position']
    ordering = ['-created_at']
    
    def get_permissions(self):
        """Dynamic permissions based on action"""
        if self.action in ['list', 'retrieve']:
            permission_classes = [IsAuthenticated]
        elif self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [IsAdmin]  # Only admins can manage employees
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Employee.objects.none()
        
        if user.role == 'admin':
            # Admins can see all employees
            return self.queryset
        elif user.role == 'employee':
            # Employees can only see their own data
            return self.queryset.filter(id=user.id)
        else:
            # Others cannot see employee data
            return Employee.objects.none()

    @action(detail=True, methods=['get'])
    def schedule(self, request, pk=None):
        return Response({'message': 'Employee schedule'})

    @action(detail=True, methods=['get'])
    def time_off_requests(self, request, pk=None):
        return Response({'message': 'Time off requests'})


class NurseViewSet(viewsets.ModelViewSet):
    queryset = Nurse.objects.all().select_related('department__hospital').order_by('-created_at')
    serializer_class = NurseSerializer
    permission_classes = [IsAdminOrEmployee]
    filterset_fields = ['department', 'certification_level', 'specialization', 'shift_preference', 'is_active']
    search_fields = ['first_name', 'last_name', 'specialization', 'nursing_license_number']
    ordering_fields = ['first_name', 'last_name', 'created_at', 'specialization', 'certification_level']
    ordering = ['-created_at']
    
    def get_permissions(self):
        """Dynamic permissions based on action"""
        if self.action in ['list', 'retrieve']:
            permission_classes = [IsAuthenticated]
        elif self.action in ['create', 'update', 'partial_update', 'destroy']:
            permission_classes = [IsAdminOrEmployee]
        else:
            permission_classes = [IsNurse]
        return [permission() for permission in permission_classes]
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Nurse.objects.none()
        
        if user.role == 'admin':
            # Admins can see all nurses
            return self.queryset
        elif user.role == 'nurse':
            # Nurses can only see their own profile
            try:
                # Check if the current user has a Nurse profile
                nurse_profile = Nurse.objects.get(id=user.id)
                return self.queryset.filter(id=user.id)
            except Nurse.DoesNotExist:
                # If the user doesn't have a Nurse profile, return empty queryset
                return Nurse.objects.none()
        elif user.role == 'employee':
            # Employees can see all active nurses
            return self.queryset.filter(is_active=True)
        elif user.role == 'doctor':
            # Doctors can see nurses in their department
            if hasattr(user, 'department') and user.department:
                return self.queryset.filter(department=user.department, is_active=True)
            else:
                return self.queryset.filter(is_active=True)
        else:
            # Others (patients, secretaries) can see all active nurses for general reference
            return self.queryset.filter(is_active=True)

    @action(detail=True, methods=['get'])
    def schedule(self, request, pk=None):
        """Get nurse's work schedule"""
        return Response({'message': 'Nurse schedule management'})

    @action(detail=True, methods=['get'])
    def patients(self, request, pk=None):
        """Get patients assigned to this nurse"""
        return Response({'message': 'Nurse assigned patients'})

    @action(detail=True, methods=['get'])
    def certifications(self, request, pk=None):
        """Get nurse's certifications and credentials"""
        nurse = self.get_object()
        return Response({
            'certification_level': nurse.certification_level,
            'nursing_license_number': nurse.nursing_license_number,
            'certification_expiry_date': nurse.certification_expiry_date,
            'qualifications': nurse.qualifications
        })


class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all().select_related('doctor', 'patient').order_by('-date', '-start_time')
    serializer_class = AppointmentSerializer
    permission_classes = [CanManageAppointments]  # Secretary can view but not manage appointment status
    filterset_fields = ['doctor', 'patient', 'status', 'date']
    search_fields = ['patient__first_name', 'patient__last_name', 'doctor__first_name', 'doctor__last_name']
    ordering_fields = ['date', 'start_time', 'created_at']
    ordering = ['-date', '-start_time']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Appointment.objects.none()
        
        if user.role == 'admin':
            # Admins can see all appointments
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see all appointments (for managing their practice)
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own appointments
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            # Employees can see all appointments
            return self.queryset
        elif user.role == 'nurse':
            # Nurses can see all appointments for patient care
            return self.queryset
        elif user.role == 'secretary':
            # Secretaries can see all appointments for administrative purposes
            return self.queryset
        else:
            return Appointment.objects.none()
    
    def get_permissions(self):
        """Dynamic permissions based on action"""
        if self.action in ['list', 'retrieve']:
            permission_classes = [IsAuthenticated]
        elif self.action in ['create']:
            # Anyone can create appointments
            permission_classes = [IsAuthenticated]
        elif self.action in ['update', 'partial_update', 'destroy']:
            # Admins, employees, and doctors can modify appointments
            permission_classes = [IsAuthenticated]  # Handled in get_queryset
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]

    @action(detail=True, methods=['get'])
    def medical_record(self, request, pk=None):
        return Response({'message': 'Appointment medical record'})

    @action(detail=True, methods=['post'])
    def create_medical_record(self, request, pk=None):
        return Response({'message': 'Create medical record'})

    @action(detail=True, methods=['post'])
    def complete_appointment(self, request, pk=None):
        return Response({'message': 'Complete appointment'})

    @action(detail=True, methods=['patch', 'post'])
    def reschedule(self, request, pk=None):
        try:
            appointment = self.get_object()

            # Validate payload
            payload_serializer = AppointmentRescheduleSerializer(data=request.data)
            payload_serializer.is_valid(raise_exception=True)
            new_date = payload_serializer.validated_data['date']
            new_start = payload_serializer.validated_data['start_time']
            new_end = payload_serializer.validated_data['end_time']

            # Policy: can be rescheduled?
            if not appointment.can_be_rescheduled():
                return Response({'detail': 'Appointment cannot be rescheduled due to policy or attempts limit.'}, status=status.HTTP_400_BAD_REQUEST)

            errors = []

            # Date/time basic validations
            if new_date < timezone.now().date():
                errors.append('Appointment date cannot be in the past')

            # Optional advance booking window
            advance_booking_days = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('ADVANCE_BOOKING_DAYS', 90)
            max_future_date = timezone.now().date() + timedelta(days=advance_booking_days)
            if new_date > max_future_date:
                errors.append(f'Cannot book appointments more than {advance_booking_days} days in advance')

            if new_start >= new_end:
                errors.append('Start time must be before end time')

            # Duration check using service type duration if available
            if appointment.service_type and hasattr(appointment.service_type, 'duration_minutes') and appointment.service_type.duration_minutes:
                expected_duration = appointment.service_type.duration_minutes
                duration_minutes = int((datetime.combine(new_date, new_end) - datetime.combine(new_date, new_start)).total_seconds() / 60)
                if abs(duration_minutes - expected_duration) > 5:
                    errors.append(f'Appointment duration must be approximately {expected_duration} minutes')

            # Working hours and day off checks
            doctor = appointment.doctor
            if is_doctor_on_day_off(doctor, new_date):
                errors.append('Doctor is on day off')
            work_start, work_end = get_doctor_working_hours(doctor, new_date)
            if not work_start or not work_end:
                errors.append('No working hours set for the doctor on this day')
            else:
                if new_start < work_start or new_end > work_end:
                    errors.append('Selected time is outside of working hours')

            # Break conflict check
            for bt_start, bt_end in get_doctor_break_times(doctor, new_date):
                if not (new_end <= bt_start or new_start >= bt_end):
                    errors.append('Selected time overlaps with a break time')
                    break

            # Appointment conflicts excluding current one
            conflicts = check_appointment_conflicts(doctor, new_date, new_start, new_end, exclude_id=appointment.id)
            if conflicts:
                conflict_desc = [c.get('description') or f"{c['type']} conflict" for c in conflicts]
                errors.append(f"Time slot conflicts: {', '.join(conflict_desc)}")

            if errors:
                return Response({'detail': 'Invalid reschedule request', 'errors': errors, 'conflicts': conflicts}, status=status.HTTP_400_BAD_REQUEST)

            # Apply update
            with transaction.atomic():
                appointment.date = new_date
                appointment.start_time = new_start
                appointment.end_time = new_end
                appointment.reschedule_attempts = (appointment.reschedule_attempts or 0) + 1
                try:
                    rescheduled_status = AppointmentStatus.objects.get(name='rescheduled')
                    appointment.status = rescheduled_status
                except AppointmentStatus.DoesNotExist:
                    # Keep current status if 'rescheduled' not configured
                    pass
                appointment.save()

            # Return updated appointment
            serializer = self.get_serializer(appointment)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except DRFValidationError as e:
            return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception('Failed to reschedule appointment')
            return Response({'detail': 'Failed to reschedule appointment', 'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['patch'])
    def cancel(self, request, pk=None):
        """Cancel an appointment"""
        appointment = self.get_object()
        reason = request.data.get('reason', '')

        if not reason:
            return Response(
                {'detail': 'Cancellation reason is required.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get or create the cancelled status
        try:
            cancelled_status = AppointmentStatus.objects.get(name='cancelled')
        except AppointmentStatus.DoesNotExist:
            # Create cancelled status if it doesn't exist
            cancelled_status = AppointmentStatus.objects.create(
                name='cancelled',
                color_code='#ef4444',
                description='Appointment has been cancelled'
            )

        # Update appointment with cancellation details and status
        appointment.status = cancelled_status
        appointment.cancellation_reason = reason
        appointment.cancelled_at = timezone.now()
        # Only set cancelled_by if user is authenticated (not anonymous)
        if hasattr(request.user, 'id') and not request.user.is_anonymous:
            appointment.cancelled_by = request.user
        appointment.save()

        # Send cancellation notification email
        try:
            from .utils.notifications import send_cancellation_email
            send_cancellation_email(appointment)
        except Exception as e:
            logger.error(f"Failed to send cancellation email: {str(e)}")

        serializer = self.get_serializer(appointment)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def available_slots(self, request):
        return Response({'message': 'Available slots'})

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        return Response({'message': 'Appointment statistics'})

    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        return Response({'message': 'Bulk create appointments'})

    @action(detail=False, methods=['get'])
    def export(self, request):
        return Response({'message': 'Export appointments'})


class HospitalViewSet(viewsets.ModelViewSet):
    queryset = Hospital.objects.all()
    serializer_class = HospitalSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def departments(self, request, pk=None):
        return Response({'message': 'Hospital departments'})

    @action(detail=True, methods=['get'])
    def staff(self, request, pk=None):
        return Response({'message': 'Hospital staff'})


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def doctors(self, request, pk=None):
        return Response({'message': 'Department doctors'})

    @action(detail=True, methods=['get'])
    def equipment(self, request, pk=None):
        return Response({'message': 'Department equipment'})

    @action(detail=True, methods=['get'])
    def utilization_report(self, request, pk=None):
        return Response({'message': 'Department utilization'})


class WorkingHoursViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing working hours with role-based permissions:
    - Secretaries, nurses, and doctors can edit/add/view their own working hours
    - No delete permissions for any role
    - Admins and employees can manage all working hours (except delete)
    """
    serializer_class = WorkingHoursSerializer
    permission_classes = [CanManageWorkingHours]
    filterset_fields = ['doctor', 'is_active']
    search_fields = ['doctor__first_name', 'doctor__last_name']
    ordering_fields = ['doctor__last_name', 'is_active']
    ordering = ['doctor__last_name']

    def get_queryset(self):
        """
        Return working hours based on user role:
        - Admin/employees can see all working hours
        - Nurses/secretaries/doctors can only see their own working hours
        """
        user = self.request.user
        
        # Check if user is authenticated first
        if not user.is_authenticated:
            return WorkingHours.objects.none()
        
        # Admin and employees can see all working hours
        if user.role in ['admin', 'employee']:
            return WorkingHours.objects.all()
        
        # Nurses, secretaries, and doctors can only see their own working hours
        elif user.role in ['nurse', 'secretary', 'doctor']:
            return WorkingHours.objects.filter(doctor=user)
        
        # All other roles get nothing
        return WorkingHours.objects.none()

    def perform_create(self, serializer):
        """
        Create working hours with role-based restrictions:
        - Secretaries, nurses, and doctors can only create working hours for themselves
        - Admins and employees can create working hours for any doctor
        """
        user = self.request.user
        
        # Check if user is authenticated first
        if not user.is_authenticated:
            raise PermissionError("Authentication required to create working hours")
        
        # Secretaries, nurses, and doctors can only create working hours for themselves
        if user.role in ['nurse', 'secretary', 'doctor']:
            # Force the doctor field to be the current user
            serializer.save(doctor=user)
        else:
            # Admins and employees can specify the doctor from frontend
            serializer.save()

    def perform_update(self, serializer):
        """
        Update working hours with role-based restrictions:
        - Secretaries, nurses, and doctors can only update their own working hours
        - Admins and employees can update any working hours
        """
        user = self.request.user
        
        # Secretaries, nurses, and doctors can only update their own working hours
        if user.role in ['nurse', 'secretary', 'doctor']:
            # Ensure they can only update their own working hours
            if serializer.instance.doctor != user:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied("You can only edit your own working hours.")
        
        # Proceed with update
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        """
        Block all delete operations - no role can delete working hours
        """
        from rest_framework.exceptions import PermissionDenied
        raise PermissionDenied("Deleting working hours is not allowed for any user role.")

    def update(self, request, *args, **kwargs):
        """
        Custom update method with automatic override cleanup.
        When working hours are updated, clean up redundant overrides.
        """
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # Store old working hours data for comparison
        old_items = {item.day_of_week: (item.start_time, item.end_time) 
                    for item in instance.items.all()}
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated_instance = serializer.save()
        
        # Clean up redundant overrides after successful update
        self._cleanup_redundant_overrides(updated_instance, old_items)
        
        # Invalidate cache for this doctor's working hours
        self._invalidate_working_hours_cache(updated_instance.doctor)
        
        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}
        
        return Response(serializer.data)

    def _cleanup_redundant_overrides(self, working_hours, old_items):
        """
        Clean up overrides that now match the regular working hours.
        This is called after working hours are successfully updated.
        """
        try:
            from .models import WorkingHoursOverride
            from datetime import date
            
            doctor = working_hours.doctor
            
            # Get current working hours items  
            current_items = {item.day_of_week: (item.start_time, item.end_time) 
                           for item in working_hours.items.all()}
            
            # Find overrides that might be redundant now
            future_overrides = WorkingHoursOverride.objects.filter(
                doctor=doctor,
                date__gte=date.today(),  # Only future overrides
                is_day_off=False  # Only working overrides, not day offs
            )
            
            cleaned_count = 0
            for override in future_overrides:
                weekday = override.date.weekday()
                
                # Check if override now matches regular working hours
                if weekday in current_items:
                    regular_start, regular_end = current_items[weekday]
                    if (str(override.start_time) == str(regular_start) and 
                        str(override.end_time) == str(regular_end)):
                        override.delete()
                        cleaned_count += 1
            
            if cleaned_count > 0:
                import logging
                logger = logging.getLogger(__name__)
                logger.info(f"Cleaned up {cleaned_count} redundant overrides for doctor {doctor.id}")
                
        except Exception as e:
            # Don't fail the update if cleanup fails
            import logging
            logger = logging.getLogger(__name__)
            logger.warning(f"Error cleaning up overrides for doctor {working_hours.doctor.id}: {e}")

    def _invalidate_working_hours_cache(self, doctor):
        """
        Invalidate cached working hours data for a doctor.
        Called after working hours are updated to ensure fresh data.
        """
        try:
            from django.core.cache import cache
            from datetime import date, timedelta
            import logging
            
            logger = logging.getLogger(__name__)
            
            # Invalidate cache for next 30 days (reasonable future range)
            today = date.today()
            for i in range(30):
                cache_date = today + timedelta(days=i)
                cache_key = f"working_hours_{doctor.id}_{cache_date}"
                cache.delete(cache_key)
            
            # Also clear availability caches that might be related
            for i in range(30):
                cache_date = today + timedelta(days=i)
                availability_key = f"availability_{doctor.id}_{cache_date}"
                cache.delete(availability_key)
            
            logger.info(f"Cache invalidated for doctor {doctor.id} working hours")
            
        except Exception as e:
            # Don't fail the update if cache invalidation fails
            import logging
            logger = logging.getLogger(__name__)
            logger.warning(f"Error invalidating cache for doctor {doctor.id}: {e}")

    def destroy(self, request, *args, **kwargs):
        """
        Custom destroy method to handle deletion of working hours with cache cleanup.
        """
        try:
            instance = self.get_object()
            doctor = instance.doctor
            instance_id = instance.id
            
            # Delete related working hours items first
            WorkingHoursItems.objects.filter(working_hours=instance).delete()
            
            # Delete the working hours record
            self.perform_destroy(instance)
            
            # Clear cache for this doctor after deletion
            self._invalidate_working_hours_cache(doctor)
            
            return Response(
                {"detail": "Working hours deleted successfully."},
                status=status.HTTP_204_NO_CONTENT
            )
        except WorkingHours.DoesNotExist:
            return Response(
                {"error": "Working hours not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            logger.error(f"Error deleting working hours: {str(e)}")
            return Response(
                {"error": "An error occurred while deleting working hours"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def by_doctor(self, request):
        """
        Get working hours for a specific doctor.
        Query parameters:
        - doctor_id: ID of the doctor (required)
        - is_active: Filter by active status (optional)
        """
        doctor_id = request.query_params.get('doctor_id')
        if not doctor_id:
            return Response(
                {'error': 'doctor_id parameter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            doctor = User.objects.get(id=doctor_id, role='doctor')
        except User.DoesNotExist:
            return Response(
                {'error': 'Doctor not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        queryset = self.get_queryset().filter(doctor=doctor)
        is_active = request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class WorkingHoursItemViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing working hours items (time slots).
    Supports bulk operations for creating/updating multiple time slots at once.
    """
    serializer_class = WorkingHoursItemsSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['working_hours', 'day_of_week']
    search_fields = ['working_hours__doctor__first_name', 'working_hours__doctor__last_name']
    ordering_fields = ['day_of_week', 'start_time']
    ordering = ['day_of_week', 'start_time']

    def get_queryset(self):
        """
        Return working hours items based on user role and permissions.
        """
        user = self.request.user
        queryset = WorkingHoursItems.objects.all()
        
        # Filter by working_hours_id if provided in query params
        working_hours_id = self.request.query_params.get('working_hours_id')
        if working_hours_id:
            queryset = queryset.filter(working_hours_id=working_hours_id)
        
        # Apply role-based filtering
        if user.role == 'doctor':
            queryset = queryset.filter(working_hours__doctor=user)
        elif user.role not in ['admin', 'employee']:
            return WorkingHoursItems.objects.none()
            
        return queryset

    def create(self, request, *args, **kwargs):
        """
        Create working hours items in bulk.
        Expects a list of items in the request data.
        """
        if isinstance(request.data, list):
            return self.bulk_create(request, *args, **kwargs)
        return super().create(request, *args, **kwargs)

    def bulk_create(self, request, *args, **kwargs):
        """
        Handle bulk creation of working hours items.
        """
        serializer = self.get_serializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)
        self.perform_bulk_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )

    def perform_bulk_create(self, serializer):
        """
        Save multiple working hours items at once.
        """
        working_hours_items = [
            WorkingHoursItems(**item) for item in serializer.validated_data
        ]
        WorkingHoursItems.objects.bulk_create(working_hours_items)

    def update(self, request, *args, **kwargs):
        """
        Update working hours item.
        """
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # Check permission for this specific item
        if not self.has_permission(instance):
            return Response(
                {'error': 'You do not have permission to perform this action.'},
                status=status.HTTP_403_FORBIDDEN
            )
            
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(serializer.data)

    def perform_update(self, serializer):
        """
        Save the updated working hours item.
        """
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        """
        Delete working hours item.
        """
        instance = self.get_object()
        
        # Check permission for this specific item
        if not self.has_permission(instance):
            return Response(
                {'error': 'You do not have permission to perform this action.'},
                status=status.HTTP_403_FORBIDDEN
            )
            
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def has_permission(self, instance):
        """
        Check if the current user has permission to modify this working hours item.
        """
        user = self.request.user
        if user.role in ['admin', 'employee']:
            return True
        elif user.role == 'doctor':
            return instance.working_hours.doctor == user
        return False


class BreakTimeViewSet(viewsets.ModelViewSet):
    queryset = BreakTime.objects.all().select_related('doctor').order_by('-created_at')
    serializer_class = BreakTimeSerializer
    permission_classes = [CanManageBreakTimes]
    filterset_fields = ['doctor']
    search_fields = ['doctor__first_name', 'doctor__last_name', 'description']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return BreakTime.objects.none()
        
        # Admin and employees can see all break times
        if user.role in ['admin', 'employee']:
            return self.queryset
        
        # Nurses, secretaries, and doctors can only see their own break times
        elif user.role in ['nurse', 'secretary', 'doctor']:
            return self.queryset.filter(doctor=user)
        
        # All other roles get nothing
        return BreakTime.objects.none()


class WorkingHoursOverrideViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing working hours overrides for specific dates.
    Allows creating date-specific schedule changes that override regular working hours.
    """
    queryset = WorkingHoursOverride.objects.all()
    serializer_class = WorkingHoursOverrideSerializer
    permission_classes = [CanManageWorkingHours]
    filterset_fields = ['doctor', 'date', 'is_day_off']
    search_fields = ['doctor__first_name', 'doctor__last_name', 'reason']
    ordering_fields = ['date', 'doctor__last_name']
    ordering = ['date']
    
    def get_queryset(self):
        """
        Return working hours overrides based on user role and optional filtering.
        - Admin/employees can see all doctors' overrides
        - Secretaries, nurses, and doctors can only see their own overrides
        - Supports filtering by doctor ID via query parameter
        """
        user = self.request.user
        
        # Check if user is authenticated first
        if not user.is_authenticated:
            return WorkingHoursOverride.objects.none()
        
        # Start with base queryset with proper joins
        queryset = WorkingHoursOverride.objects.select_related('doctor').all()
        
        # Role-based filtering
        if user.role in ['admin', 'employee']:
            # Admin and employees can see all overrides
            pass  # Use full queryset
        elif user.role in ['nurse', 'secretary', 'doctor']:
            # Secretaries, nurses, and doctors can only see their own overrides
            queryset = queryset.filter(doctor=user)
        elif user.role == 'patient':
            # Patients cannot access working hours overrides
            return WorkingHoursOverride.objects.none()
        else:
            # All other roles cannot access
            return WorkingHoursOverride.objects.none()
        
        # Optional filtering by doctor ID (for all authenticated users)
        doctor_id = self.request.query_params.get('doctor', None)
        if doctor_id is not None:
            queryset = queryset.filter(doctor_id=doctor_id)
            
        return queryset

    def create(self, request, *args, **kwargs):
        """
        Create or update working hours override with upsert behavior.
        Always replaces existing overrides with the latest data.
        """
        try:
            # First check if we're doing an upsert by looking at the raw data
            raw_doctor_id = request.data.get('doctor')
            raw_date = request.data.get('date')
            
            print(f"Checking for existing override: doctor={raw_doctor_id}, date={raw_date}")
            
            # Check if an override already exists BEFORE serializer validation
            existing_override = None
            if raw_doctor_id and raw_date:
                existing_override = WorkingHoursOverride.objects.filter(
                    doctor_id=raw_doctor_id,
                    date=raw_date
                ).first()
            
            if existing_override:
                print(f"Found existing override {existing_override.id}, will update directly...")
                # Update existing override directly, bypassing serializer unique validation
                existing_override.start_time = request.data.get('start_time')
                existing_override.end_time = request.data.get('end_time') 
                existing_override.is_day_off = request.data.get('is_day_off', False)
                existing_override.reason = request.data.get('reason', '')
                
                try:
                    existing_override.full_clean()
                    existing_override.save()
                    print(f"Successfully updated existing override {existing_override.id}")
                    
                    # Return updated override using serializer for response
                    response_serializer = self.get_serializer(existing_override)
                    return Response(response_serializer.data, status=status.HTTP_200_OK)
                    
                except ValidationError as ve:
                    print(f"Validation error updating override: {ve}")
                    return Response({'detail': str(ve)}, status=status.HTTP_400_BAD_REQUEST)
            else:
                print("No existing override found, proceeding with normal serializer validation...")
                # No existing override, proceed with normal validation
                serializer = self.get_serializer(data=request.data)
                
                if not serializer.is_valid():
                    print(f"Serializer validation errors: {serializer.errors}")
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
                # No existing override found, create new one
                print("Creating new override...")
                try:
                    new_override = serializer.save()
                    print(f"Successfully created new override {new_override.id}")
                    return Response(serializer.data, status=status.HTTP_201_CREATED)
                except Exception as ce:
                    print(f"Error creating new override: {ce}")
                    return Response({'detail': str(ce)}, status=status.HTTP_400_BAD_REQUEST)
                    
        except Exception as e:
            print(f"Unexpected error in create method: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'detail': f'Failed to create/update override: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def perform_create(self, serializer):
        """
        Create working hours override using the doctor selection from frontend.
        """
        user = self.request.user
        
        # Check if user is authenticated first
        if not user.is_authenticated:
            raise PermissionError("Authentication required to create working hours overrides")
        
        # Use the doctor selection from frontend
        serializer.save()

    @action(detail=False, methods=['get'])
    def doctor_overrides(self, request):
        """
        Get all overrides for a specific doctor within a date range.
        """
        doctor_id = request.query_params.get('doctor_id')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        if not doctor_id:
            return Response({'error': 'doctor_id parameter is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        queryset = self.get_queryset().filter(doctor_id=doctor_id)
        
        if start_date:
            try:
                start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
                queryset = queryset.filter(date__gte=start_date)
            except ValueError:
                return Response({'error': 'Invalid start_date format. Use YYYY-MM-DD'}, status=status.HTTP_400_BAD_REQUEST)
                
        if end_date:
            try:
                end_date = datetime.strptime(end_date, '%Y-%m-%d').date()
                queryset = queryset.filter(date__lte=end_date)
            except ValueError:
                return Response({'error': 'Invalid end_date format. Use YYYY-MM-DD'}, status=status.HTTP_400_BAD_REQUEST)
                
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class DayOffViewSet(viewsets.ModelViewSet):
    queryset = DayOff.objects.all().select_related('doctor').order_by('-start_date')
    serializer_class = DayOffSerializer
    permission_classes = [CanManageDayOffs]
    filterset_fields = ['doctor', 'start_date', 'end_date']
    search_fields = ['doctor__first_name', 'doctor__last_name']
    ordering_fields = ['start_date', 'created_at']
    ordering = ['-start_date']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return DayOff.objects.none()
        
        # Admin and employees can see all day-offs
        if user.role in ['admin', 'employee']:
            return self.queryset
        
        # Nurses, secretaries, and doctors can only see their own day-offs
        elif user.role in ['nurse', 'secretary', 'doctor']:
            return self.queryset.filter(doctor=user)
        
        # All other roles get nothing
        return DayOff.objects.none()

    @action(detail=False, methods=['get'])
    def upcoming(self, request):
        return Response({'message': 'Upcoming day offs'})


class ConfigViewSet(viewsets.ModelViewSet):
    queryset = Config.objects.all()
    serializer_class = ConfigSerializer
    permission_classes = [IsNotSecretary]  # Secretary cannot access config

    @action(detail=False, methods=['post'])
    def backup(self, request):
        return Response({'message': 'Config backup'})

    @action(detail=False, methods=['post'])
    def restore(self, request):
        return Response({'message': 'Config restore'})


class ServiceTypeViewSet(viewsets.ModelViewSet):
    queryset = ServiceType.objects.all()
    serializer_class = ServiceTypeSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def pricing(self, request, pk=None):
        return Response({'message': 'Service type pricing'})


class AppointmentStatusViewSet(viewsets.ModelViewSet):
    queryset = AppointmentStatus.objects.all()
    serializer_class = AppointmentStatusSerializer
    permission_classes = [IsNotSecretary]  # Secretary cannot access appointment status


class PrescriptionViewSet(viewsets.ModelViewSet):
    queryset = Prescription.objects.all().select_related('patient', 'doctor').order_by('-created_at')
    serializer_class = PrescriptionSerializer
    permission_classes = [CanAccessPrescriptionsAndLabs]  # Allows nurses, excludes secretary
    filterset_fields = ['patient', 'doctor', 'status']
    search_fields = ['patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at', 'prescription_date']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Prescription.objects.none()
        
        if user.role == 'admin':
            # Admins can see all prescriptions
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can only see prescriptions they wrote themselves
            return self.queryset.filter(doctor=user)
        elif user.role == 'patient':
            # Patients can only see their own prescriptions
            return self.queryset.filter(patient=user)
        elif user.role == 'nurse':
            # Nurses can see all prescriptions (for patient care)
            return self.queryset
        elif user.role == 'employee':
            # Employees can see all prescriptions
            return self.queryset
        else:
            return Prescription.objects.none()

    def _update_medications(self, instance, medications_data):
        """Sync Medication children with provided list."""
        if medications_data is None:
            return

        existing_qs = instance.medications.all()
        existing_by_id = {obj.id: obj for obj in existing_qs}
        seen_ids = set()

        # Apply updates and creates
        for medication in medications_data:
            medication_id = medication.get('id')
            if medication_id:
                obj = existing_by_id.get(int(medication_id))
                if not obj:
                    continue
                serializer = MedicationSerializer(obj, data=medication, partial=True)
                serializer.is_valid(raise_exception=True)
                serializer.save()
                seen_ids.add(int(medication_id))
            else:
                create_payload = {**medication, 'prescription': instance.id}
                serializer = MedicationSerializer(data=create_payload)
                serializer.is_valid(raise_exception=True)
                serializer.save()

        # Delete removed medications
        to_delete_ids = [eid for eid in existing_by_id.keys() if eid not in seen_ids and len(medications_data) > 0]
        if to_delete_ids:
            instance.medications.filter(id__in=to_delete_ids).delete()

    def create(self, request, *args, **kwargs):
        try:
            logger.info(f"Prescription creation request data: {request.data}")
            data = request.data.copy()
            medications_data = data.pop('medications', None)
            logger.info(f"Main data: {data}, Medications data: {medications_data}")

            with transaction.atomic():
                # Handle patient field - convert ID to Patient instance if needed
                if 'patient' in data:
                    patient_id = data['patient']
                    if isinstance(patient_id, (int, str)):
                        try:
                            patient = Patient.objects.get(id=patient_id)
                            data['patient'] = patient.id  # Keep as ID for serializer
                        except Patient.DoesNotExist:
                            return Response(
                                {'error': 'Patient not found'}, 
                                status=status.HTTP_404_NOT_FOUND
                            )

                # Handle doctor field - convert ID to User instance if needed
                if 'doctor' in data:
                    doctor_id = data['doctor']
                    if isinstance(doctor_id, (int, str)):
                        try:
                            doctor = User.objects.get(id=doctor_id, role='doctor')
                            data['doctor'] = doctor.id  # Keep as ID for serializer
                        except User.DoesNotExist:
                            return Response(
                                {'error': 'Doctor not found'}, 
                                status=status.HTTP_404_NOT_FOUND
                            )

                # Validate main prescription data
                serializer = self.get_serializer(data=data)
                if not serializer.is_valid():
                    logger.error(f"Prescription validation errors: {serializer.errors}")
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

                instance = serializer.save()

                # Create nested medications if provided
                if medications_data:
                    if isinstance(medications_data, dict):
                        medications_seq = [medications_data]
                    else:
                        medications_seq = medications_data if isinstance(medications_data, list) else []

                    # Validate each medication before creating
                    for medication_data in medications_seq:
                        medication_payload = {**medication_data, 'prescription': instance.id}
                        medication_serializer = MedicationSerializer(data=medication_payload)
                        if not medication_serializer.is_valid():
                            logger.error(f"Medication validation errors: {medication_serializer.errors}")
                            return Response({
                                'medications': medication_serializer.errors,
                                'detail': 'Invalid medication data'
                            }, status=status.HTTP_400_BAD_REQUEST)
                        medication_serializer.save()

            # Return response with nested medications - use fresh serializer to include nested data
            response_serializer = self.get_serializer(instance)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error creating prescription: {str(e)}")
            return Response({
                'detail': 'Failed to create prescription',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        medications_data = data.pop('medications', None)

        with transaction.atomic():
            # Handle patient field - convert ID to Patient instance if needed
            if 'patient' in data:
                patient_id = data['patient']
                if isinstance(patient_id, (int, str)):
                    try:
                        patient = Patient.objects.get(id=patient_id)
                        data['patient'] = patient.id
                    except Patient.DoesNotExist:
                        return Response(
                            {'error': 'Patient not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Handle doctor field - convert ID to User instance if needed
            if 'doctor' in data:
                doctor_id = data['doctor']
                if isinstance(doctor_id, (int, str)):
                    try:
                        doctor = User.objects.get(id=doctor_id, role='doctor')
                        data['doctor'] = doctor.id
                    except User.DoesNotExist:
                        return Response(
                            {'error': 'Doctor not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            serializer = self.get_serializer(instance, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)

            # Sync nested medications if provided
            if medications_data is not None:
                if isinstance(medications_data, dict):
                    medications_seq = [medications_data]
                else:
                    medications_seq = medications_data
                self._update_medications(instance, medications_seq)

        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        medications_data = data.pop('medications', None)

        with transaction.atomic():
            # Handle patient field - convert ID to Patient instance if needed
            if 'patient' in data:
                patient_id = data['patient']
                if isinstance(patient_id, (int, str)):
                    try:
                        patient = Patient.objects.get(id=patient_id)
                        data['patient'] = patient.id
                    except Patient.DoesNotExist:
                        return Response(
                            {'error': 'Patient not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Handle doctor field - convert ID to User instance if needed
            if 'doctor' in data:
                doctor_id = data['doctor']
                if isinstance(doctor_id, (int, str)):
                    try:
                        doctor = User.objects.get(id=doctor_id, role='doctor')
                        data['doctor'] = doctor.id
                    except User.DoesNotExist:
                        return Response(
                            {'error': 'Doctor not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            serializer = self.get_serializer(instance, data=data, partial=False)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            if medications_data is not None:
                if isinstance(medications_data, dict):
                    medications_seq = [medications_data]
                else:
                    medications_seq = medications_data
                self._update_medications(instance, medications_seq)

        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def active_prescriptions(self, request):
        return Response({'message': 'Active prescriptions'})

    @action(detail=True, methods=['post'])
    def repeat_prescription(self, request, pk=None):
        return Response({'message': 'Repeat prescription'})

    @action(detail=True, methods=['patch'])
    def dispense(self, request, pk=None):
        return Response({'message': 'Dispense prescription'})

    @action(detail=False, methods=['get'])
    def by_patient(self, request):
        return Response({'message': 'Prescriptions by patient'})


class MedicationViewSet(viewsets.ModelViewSet):
    queryset = Medication.objects.all()
    serializer_class = MedicationSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def search(self, request):
        return Response({'message': 'Search medications'})

    @action(detail=True, methods=['get'])
    def interactions(self, request, pk=None):
        return Response({'message': 'Medication interactions'})


class LabResultViewSet(viewsets.ModelViewSet):
    queryset = LabResult.objects.all().select_related('patient').order_by('-created_at')
    serializer_class = LabResultSerializer
    permission_classes = [CanAccessPrescriptionsAndLabs]  # Allows nurses, excludes secretary
    filterset_fields = ['patient', 'test_name', 'status']
    search_fields = ['patient__first_name', 'patient__last_name', 'test_name']
    ordering_fields = ['created_at', 'test_date']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return LabResult.objects.none()
        
        if user.role == 'admin':
            # Admins can see all lab results
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient lab results (for medical care)
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own lab results
            return self.queryset.filter(patient=user)
        elif user.role == 'nurse':
            # Nurses can see all lab results (for patient care)
            return self.queryset
        elif user.role == 'employee':
            # Employees can see all lab results
            return self.queryset
        else:
            return LabResult.objects.none()

    def create(self, request, *args, **kwargs):
        try:
            logger.info(f"Lab result creation request data: {request.data}")
            data = request.data.copy()
            items_data = data.pop('lab_result_items', None)
            logger.info(f"Main data: {data}, Items data: {items_data}")

            with transaction.atomic():
                # Handle patient field - convert ID to Patient instance if needed
                if 'patient' in data:
                    patient_id = data['patient']
                    if isinstance(patient_id, (int, str)):
                        try:
                            patient = Patient.objects.get(id=patient_id)
                            data['patient'] = patient.id  # Keep as ID for serializer
                        except Patient.DoesNotExist:
                            return Response(
                                {'error': 'Patient not found'}, 
                                status=status.HTTP_404_NOT_FOUND
                            )

                # Handle doctor field - convert ID to User instance if needed
                if 'doctor' in data:
                    doctor_id = data['doctor']
                    if isinstance(doctor_id, (int, str)):
                        try:
                            doctor = User.objects.get(id=doctor_id, role='doctor')
                            data['doctor'] = doctor.id  # Keep as ID for serializer
                        except User.DoesNotExist:
                            return Response(
                                {'error': 'Doctor not found'}, 
                                status=status.HTTP_404_NOT_FOUND
                            )

                # Validate main lab result data
                serializer = self.get_serializer(data=data)
                if not serializer.is_valid():
                    logger.error(f"Lab result validation errors: {serializer.errors}")
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

                instance = serializer.save()

                # Create nested items if provided
                if items_data:
                    if isinstance(items_data, dict):
                        items_seq = [items_data]
                    else:
                        items_seq = items_data if isinstance(items_data, list) else []

                    # Validate each item before creating
                    for item_data in items_seq:
                        item_payload = {**item_data, 'lab_result': instance.id}
                        item_serializer = LabResultItemSerializer(data=item_payload)
                        if not item_serializer.is_valid():
                            logger.error(f"Lab result item validation errors: {item_serializer.errors}")
                            return Response({
                                'lab_result_items': item_serializer.errors,
                                'detail': 'Invalid lab result item data'
                            }, status=status.HTTP_400_BAD_REQUEST)
                        item_serializer.save()

            # Return response with nested items - use fresh serializer to include nested data
            response_serializer = self.get_serializer(instance)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error creating lab result: {str(e)}")
            return Response({
                'detail': 'Failed to create lab result',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    def _update_items(self, instance, items_data):
        """Sync LabResultItem children with provided list.
        - Update items that include an id
        - Create items without id
        - Delete items that exist but are not present in payload
        """
        if items_data is None:
            return

        existing_qs = instance.lab_result_items.all()
        existing_by_id = {obj.id: obj for obj in existing_qs}
        seen_ids = set()

        # Apply updates and creates
        for item in items_data:
            item_id = item.get('id')
            if item_id:
                obj = existing_by_id.get(int(item_id))
                if not obj:
                    # Ignore unknown id to avoid leaking info; alternatively return 400
                    continue
                serializer = LabResultItemSerializer(obj, data=item, partial=True)
                serializer.is_valid(raise_exception=True)
                serializer.save()
                seen_ids.add(int(item_id))
            else:
                create_payload = {**item, 'lab_result': instance.id}
                serializer = LabResultItemSerializer(data=create_payload)
                serializer.is_valid(raise_exception=True)
                serializer.save()

        # Delete removed items
        to_delete_ids = [eid for eid in existing_by_id.keys() if eid not in seen_ids and len(items_data) > 0]
        if to_delete_ids:
            instance.lab_result_items.filter(id__in=to_delete_ids).delete()

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        items_data = data.pop('lab_result_items', None)

        with transaction.atomic():
            # Handle patient field - convert ID to Patient instance if needed
            if 'patient' in data:
                patient_id = data['patient']
                if isinstance(patient_id, (int, str)):
                    try:
                        patient = Patient.objects.get(id=patient_id)
                        data['patient'] = patient.id
                    except Patient.DoesNotExist:
                        return Response(
                            {'error': 'Patient not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Handle doctor field - convert ID to User instance if needed
            if 'doctor' in data:
                doctor_id = data['doctor']
                if isinstance(doctor_id, (int, str)):
                    try:
                        doctor = User.objects.get(id=doctor_id, role='doctor')
                        data['doctor'] = doctor.id
                    except User.DoesNotExist:
                        return Response(
                            {'error': 'Doctor not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            serializer = self.get_serializer(instance, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)

            # Sync nested items if provided
            if items_data is not None:
                # Ensure we have a list (handle DRF parsing of JSON/FormData)
                if isinstance(items_data, dict):
                    items_seq = [items_data]
                else:
                    items_seq = items_data
                self._update_items(instance, items_seq)

        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        # Treat PUT similarly but not partial
        instance = self.get_object()
        data = request.data.copy()
        items_data = data.pop('lab_result_items', None)

        with transaction.atomic():
            # Handle patient field - convert ID to Patient instance if needed
            if 'patient' in data:
                patient_id = data['patient']
                if isinstance(patient_id, (int, str)):
                    try:
                        patient = Patient.objects.get(id=patient_id)
                        data['patient'] = patient.id
                    except Patient.DoesNotExist:
                        return Response(
                            {'error': 'Patient not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Handle doctor field - convert ID to User instance if needed
            if 'doctor' in data:
                doctor_id = data['doctor']
                if isinstance(doctor_id, (int, str)):
                    try:
                        doctor = User.objects.get(id=doctor_id, role='doctor')
                        data['doctor'] = doctor.id
                    except User.DoesNotExist:
                        return Response(
                            {'error': 'Doctor not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            serializer = self.get_serializer(instance, data=data, partial=False)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            if items_data is not None:
                if isinstance(items_data, dict):
                    items_seq = [items_data]
                else:
                    items_seq = items_data
                self._update_items(instance, items_seq)

        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def pending_results(self, request):
        return Response({'message': 'Pending lab results'})

    @action(detail=False, methods=['get'])
    def abnormal_results(self, request):
        return Response({'message': 'Abnormal lab results'})

    @action(detail=True, methods=['patch'])
    def update_result(self, request, pk=None):
        return Response({'message': 'Update lab result'})

    @action(detail=True, methods=['patch'])
    def approve(self, request, pk=None):
        return Response({'message': 'Approve lab result'})

    @action(detail=False, methods=['get'])
    def by_patient(self, request):
        return Response({'message': 'Lab results by patient'})


class LabResultItemViewSet(viewsets.ModelViewSet):
    queryset = LabResultItem.objects.all()
    serializer_class = LabResultItemSerializer
    # permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        try:
            logger.info(f"Lab result item creation request data: {request.data}")
            data = request.data.copy()

            # Handle lab_result field - convert ID to LabResult instance if needed
            if 'lab_result' in data:
                lab_result_id = data['lab_result']
                if isinstance(lab_result_id, (int, str)):
                    try:
                        lab_result = LabResult.objects.get(id=lab_result_id)
                        data['lab_result'] = lab_result.id  # Keep as ID for serializer
                    except LabResult.DoesNotExist:
                        return Response(
                            {'error': 'Lab result not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Validate lab result item data
            serializer = self.get_serializer(data=data)
            if not serializer.is_valid():
                logger.error(f"Lab result item validation errors: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

            instance = serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error creating lab result item: {str(e)}")
            return Response({
                'detail': 'Failed to create lab result item',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    def update(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            data = request.data.copy()

            # Handle lab_result field - convert ID to LabResult instance if needed
            if 'lab_result' in data:
                lab_result_id = data['lab_result']
                if isinstance(lab_result_id, (int, str)):
                    try:
                        lab_result = LabResult.objects.get(id=lab_result_id)
                        data['lab_result'] = lab_result.id
                    except LabResult.DoesNotExist:
                        return Response(
                            {'error': 'Lab result not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            serializer = self.get_serializer(instance, data=data, partial=False)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            return Response(serializer.data)

        except Exception as e:
            logger.error(f"Error updating lab result item: {str(e)}")
            return Response({
                'detail': 'Failed to update lab result item',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    def partial_update(self, request, *args, **kwargs):
        try:
            instance = self.get_object()
            data = request.data.copy()

            # Handle lab_result field - convert ID to LabResult instance if needed
            if 'lab_result' in data:
                lab_result_id = data['lab_result']
                if isinstance(lab_result_id, (int, str)):
                    try:
                        lab_result = LabResult.objects.get(id=lab_result_id)
                        data['lab_result'] = lab_result.id
                    except LabResult.DoesNotExist:
                        return Response(
                            {'error': 'Lab result not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            serializer = self.get_serializer(instance, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            return Response(serializer.data)

        except Exception as e:
            logger.error(f"Error updating lab result item: {str(e)}")
            return Response({
                'detail': 'Failed to update lab result item',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """Create multiple lab result items for a lab result in one request.

        Expected payload:
        {
          "lab_result_id": <int>,
          "items": [
            {"test_name": "...", "result": "...", "reference_range": "...", ...},
            ...
          ]
        }
        """
        try:
            lab_result_id = request.data.get('lab_result_id')
            items = request.data.get('items', [])

            if not lab_result_id:
                return Response({"detail": "lab_result_id is required"}, status=status.HTTP_400_BAD_REQUEST)
            if not isinstance(items, list) or not items:
                return Response({"detail": "items must be a non-empty list"}, status=status.HTTP_400_BAD_REQUEST)

            try:
                lab_result = LabResult.objects.get(id=lab_result_id)
            except LabResult.DoesNotExist:
                return Response({"detail": "Lab result not found"}, status=status.HTTP_404_NOT_FOUND)

            created = []
            with transaction.atomic():
                for item in items:
                    item_payload = {**item, 'lab_result': lab_result.id}
                    serializer = self.get_serializer(data=item_payload)
                    serializer.is_valid(raise_exception=True)
                    obj = serializer.save()
                    created.append(serializer.data)

            return Response({"items": created, "lab_result": lab_result.id}, status=status.HTTP_201_CREATED)
        except DRFValidationError as e:
            return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception('Failed bulk create lab result items')
            return Response({"detail": "Failed to bulk create items", "error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'])
    def by_lab_result(self, request):
        """Get all lab result items for a specific lab result."""
        lab_result_id = request.query_params.get('lab_result_id')
        if not lab_result_id:
            return Response({"detail": "lab_result_id parameter is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            lab_result = LabResult.objects.get(id=lab_result_id)
            items = self.queryset.filter(lab_result=lab_result)
            serializer = self.get_serializer(items, many=True)
            return Response(serializer.data)
        except LabResult.DoesNotExist:
            return Response({"detail": "Lab result not found"}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['get'])
    def abnormal_results(self, request):
        """Get all lab result items marked as abnormal."""
        items = self.queryset.filter(is_abnormal=True)
        serializer = self.get_serializer(items, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def by_status(self, request):
        """Get lab result items by status."""
        status_param = request.query_params.get('status')
        if not status_param:
            return Response({"detail": "status parameter is required"}, status=status.HTTP_400_BAD_REQUEST)

        items = self.queryset.filter(status=status_param)
        serializer = self.get_serializer(items, many=True)
        return Response(serializer.data)


class BillingItemViewSet(viewsets.ModelViewSet):
    queryset = BillingItem.objects.all()
    serializer_class = BillingItemSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """Create multiple BillingItem records for a billing in one request.

        Expected payload:
        {
          "billing_id": <int>,
          "items": [
            {"description": "...", "code": "...", "quantity": 1, "unit_price": "10.00", "discount": "0.00", "tax_rate": "0.00"},
            ...
          ]
        }
        """
        try:
            billing_id = request.data.get('billing_id')
            items = request.data.get('items', [])

            if not billing_id:
                return Response({"detail": "billing_id is required"}, status=status.HTTP_400_BAD_REQUEST)
            if not isinstance(items, list) or not items:
                return Response({"detail": "items must be a non-empty list"}, status=status.HTTP_400_BAD_REQUEST)

            try:
                billing = Billing.objects.get(id=billing_id)
            except Billing.DoesNotExist:
                return Response({"detail": "Billing not found"}, status=status.HTTP_404_NOT_FOUND)

            created = []
            with transaction.atomic():
                # Temporarily disconnect signals to prevent auto-recalculation
                from django.db.models.signals import post_save, post_delete
                from .models import _recalc_billing_on_item_save, _recalc_billing_on_item_delete

                post_save.disconnect(_recalc_billing_on_item_save, sender=BillingItem)
                post_delete.disconnect(_recalc_billing_on_item_delete, sender=BillingItem)

                try:
                    for item in items:
                        item_payload = {**item, 'billing': billing.id}
                        serializer = self.get_serializer(data=item_payload)
                        serializer.is_valid(raise_exception=True)
                        obj = serializer.save()
                        created.append(serializer.data)

                    # Manually recalculate totals once at the end
                    billing.recalculate_totals()
                    billing.save(update_fields=['amount', 'updated_at'])
                finally:
                    # Reconnect signals
                    post_save.connect(_recalc_billing_on_item_save, sender=BillingItem)
                    post_delete.connect(_recalc_billing_on_item_delete, sender=BillingItem)

            return Response({"items": created, "billing": billing.id}, status=status.HTTP_201_CREATED)
        except DRFValidationError as e:
            return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception('Failed bulk create billing items')
            return Response({"detail": "Failed to bulk create items", "error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BillingViewSet(viewsets.ModelViewSet):
    queryset = Billing.objects.all().select_related('patient').order_by('-created_at')
    serializer_class = BillingSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['patient', 'status', 'total_amount']
    search_fields = ['patient__first_name', 'patient__last_name', 'description']
    ordering_fields = ['created_at', 'total_amount']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return Billing.objects.none()
        
        if user.role == 'admin':
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient billing (for medical care)
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own billing
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            return self.queryset
        elif user.role == 'secretary':
            # Secretaries can see all billing for administrative purposes
            return self.queryset
        else:
            return Billing.objects.none()

    @action(detail=False, methods=['post'])
    def create_from_medical_record(self, request):
        return Response({'message': 'Create billing from medical record'})

    @action(detail=False, methods=['get'])
    def overdue(self, request):
        return Response({'message': 'Overdue billing'})

    @action(detail=True, methods=['post'])
    def send_reminder(self, request, pk=None):
        return Response({'message': 'Send billing reminder'})

    @action(detail=True, methods=['patch'])
    def apply_discount(self, request, pk=None):
        return Response({'message': 'Apply discount'})

    @action(detail=False, methods=['get'])
    def by_patient(self, request):
        return Response({'message': 'Billing by patient'})

    @action(detail=False, methods=['get'])
    def revenue_report(self, request):
        return Response({'message': 'Revenue report'})

    @action(detail=False, methods=['get'])
    def export(self, request):
        return Response({'message': 'Export billing'})

    def perform_create(self, serializer):
        # Auto-calculate amount from items if provided, but don't require items
        items_data = self.request.data.get('items', [])
        if items_data:
            total = Decimal('0.00')
            for item_data in items_data:
                qty = Decimal(str(item_data.get('quantity', 1)))
                unit_price = Decimal(str(item_data.get('unit_price', 0)))
                discount = Decimal(str(item_data.get('discount', 0)))
                tax_rate = Decimal(str(item_data.get('tax_rate', 0)))

                subtotal = qty * unit_price
                discounted = subtotal - discount
                tax_amount = (discounted * tax_rate) / Decimal('100')
                item_total = discounted + tax_amount

                total += max(item_total, Decimal('0.00'))

            serializer.save(amount=total)
        else:
            # Allow creation without items, use provided amount or 0
            amount = self.request.data.get('amount', '0.00')
            serializer.save(amount=Decimal(str(amount)))

        billing = serializer.instance

        # Create items after billing is saved
        if items_data:
            for item_data in items_data:
                BillingItem.objects.create(
                    billing=billing,
                    **item_data
                )

        # Generate bill number if not provided
        if not billing.bill_number:
            billing.bill_number = f"BILL-{billing.id:06d}"
            billing.save()


class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def refund(self, request, pk=None):
        return Response({'message': 'Refund payment'})

    @action(detail=False, methods=['get'])
    def by_billing(self, request):
        return Response({'message': 'Payments by billing'})

    @action(detail=False, methods=['get'])
    def payment_summary(self, request):
        return Response({'message': 'Payment summary'})

    @action(detail=False, methods=['get'])
    def failed_payments(self, request):
        return Response({'message': 'Failed payments'})


class InsuranceProviderViewSet(viewsets.ModelViewSet):
    queryset = InsuranceProvider.objects.all()
    serializer_class = InsuranceProviderSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def patients(self, request, pk=None):
        return Response({'message': 'Insurance provider patients'})

    @action(detail=True, methods=['get'])
    def claims(self, request, pk=None):
        return Response({'message': 'Insurance claims'})


class RecurringAppointmentViewSet(viewsets.ModelViewSet):
    queryset = RecurringAppointment.objects.all()
    serializer_class = RecurringAppointmentSerializer
    permission_classes = [IsAuthenticated]


class AppointmentWaitlistViewSet(viewsets.ModelViewSet):
    queryset = AppointmentWaitlist.objects.all()
    serializer_class = AppointmentWaitlistSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def notify_patients(self, request):
        return Response({'message': 'Notify waitlist patients'})


class VitalSignViewSet(viewsets.ModelViewSet):
    queryset = VitalSign.objects.all().select_related('patient').order_by('-measurement_date')
    serializer_class = VitalSignSerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access vital signs
    filterset_fields = ['patient', 'measurement_date']
    search_fields = ['patient__first_name', 'patient__last_name']
    ordering_fields = ['measurement_date', 'created_at']
    ordering = ['-measurement_date']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return VitalSign.objects.none()
        
        if user.role == 'admin':
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient vital signs
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own vital signs
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            return self.queryset
        else:
            return VitalSign.objects.none()


class PatientAllergyViewSet(viewsets.ModelViewSet):
    queryset = PatientAllergy.objects.all().select_related('patient').order_by('-created_at')
    serializer_class = PatientAllergySerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access patient allergies
    filterset_fields = ['patient']
    search_fields = ['patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return PatientAllergy.objects.none()
        
        if user.role == 'admin':
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient allergies
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own allergies
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            return self.queryset
        else:
            return PatientAllergy.objects.none()

    def _update_items(self, instance, items_data):
        """Sync PatientAllergyItem children with provided list."""
        if items_data is None:
            return

        existing_qs = instance.allergy_items.all()
        existing_by_id = {obj.id: obj for obj in existing_qs}
        seen_ids = set()

        # Apply updates and creates
        for item in items_data:
            item_id = item.get('id')
            if item_id:
                obj = existing_by_id.get(int(item_id))
                if not obj:
                    continue
                serializer = PatientAllergyItemSerializer(obj, data=item, partial=True)
                serializer.is_valid(raise_exception=True)
                serializer.save()
                seen_ids.add(int(item_id))
            else:
                create_payload = {**item, 'patient_allergy': instance.id}
                serializer = PatientAllergyItemSerializer(data=create_payload)
                serializer.is_valid(raise_exception=True)
                serializer.save()

        # Delete removed items
        to_delete_ids = [eid for eid in existing_by_id.keys() if eid not in seen_ids and len(items_data) > 0]
        if to_delete_ids:
            instance.allergy_items.filter(id__in=to_delete_ids).delete()

    def create(self, request, *args, **kwargs):
        try:
            logger.info(f"Patient allergy creation request data: {request.data}")
            data = request.data.copy()
            items_data = data.pop('allergy_items', None)
            logger.info(f"Main data: {data}, Items data: {items_data}")

            with transaction.atomic():
                # Validate main patient allergy data
                serializer = self.get_serializer(data=data)
                if not serializer.is_valid():
                    logger.error(f"Patient allergy validation errors: {serializer.errors}")
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

                instance = serializer.save()

                # Create nested items if provided
                if items_data:
                    if isinstance(items_data, dict):
                        items_seq = [items_data]
                    else:
                        items_seq = items_data if isinstance(items_data, list) else []

                    # Validate each item before creating
                    for item_data in items_seq:
                        item_payload = {**item_data, 'patient_allergy': instance.id}
                        item_serializer = PatientAllergyItemSerializer(data=item_payload)
                        if not item_serializer.is_valid():
                            logger.error(f"Patient allergy item validation errors: {item_serializer.errors}")
                            return Response({
                                'items': item_serializer.errors,
                                'detail': 'Invalid patient allergy item data'
                            }, status=status.HTTP_400_BAD_REQUEST)
                        item_serializer.save()

            # Return response with nested items
            response_serializer = self.get_serializer(instance)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error creating patient allergy: {str(e)}")
            return Response({
                'detail': 'Failed to create patient allergy',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        items_data = data.pop('allergy_items', None)

        with transaction.atomic():
            serializer = self.get_serializer(instance, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)

            # Sync nested items if provided
            if items_data is not None:
                if isinstance(items_data, dict):
                    items_seq = [items_data]
                else:
                    items_seq = items_data
                self._update_items(instance, items_seq)

        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        items_data = data.pop('allergy_items', None)

        with transaction.atomic():
            serializer = self.get_serializer(instance, data=data, partial=False)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            if items_data is not None:
                if isinstance(items_data, dict):
                    items_seq = [items_data]
                else:
                    items_seq = items_data
                self._update_items(instance, items_seq)

        return Response(serializer.data)


class PatientAllergyItemViewSet(viewsets.ModelViewSet):
    queryset = PatientAllergyItem.objects.all()
    serializer_class = PatientAllergyItemSerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access allergy items


class SurgicalHistoryViewSet(viewsets.ModelViewSet):
    queryset = SurgicalHistory.objects.all().select_related('patient').order_by('-created_at')
    serializer_class = SurgicalHistorySerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access surgical history
    filterset_fields = ['patient']
    search_fields = ['patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return SurgicalHistory.objects.none()
        
        if user.role == 'admin':
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient surgical histories
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own surgical history
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            return self.queryset
        else:
            return SurgicalHistory.objects.none()

    def _update_items(self, instance, items_data):
        """Sync SurgicalHistoryItem children with provided list."""
        if items_data is None:
            return

        existing_qs = instance.items.all()
        existing_by_id = {obj.id: obj for obj in existing_qs}
        seen_ids = set()

        # Apply updates and creates
        for item in items_data:
            item_id = item.get('id')
            if item_id:
                obj = existing_by_id.get(int(item_id))
                if not obj:
                    continue
                serializer = SurgicalHistoryItemSerializer(obj, data=item, partial=True)
                serializer.is_valid(raise_exception=True)
                serializer.save()
                seen_ids.add(int(item_id))
            else:
                create_payload = {**item, 'surgical_history': instance.id}
                serializer = SurgicalHistoryItemSerializer(data=create_payload)
                serializer.is_valid(raise_exception=True)
                serializer.save()

        # Delete removed items
        to_delete_ids = [eid for eid in existing_by_id.keys() if eid not in seen_ids and len(items_data) > 0]
        if to_delete_ids:
            instance.items.filter(id__in=to_delete_ids).delete()

    def create(self, request, *args, **kwargs):
        try:
            logger.info(f"Surgical history creation request data: {request.data}")
            data = request.data.copy()
            items_data = data.pop('items', None)
            logger.info(f"Main data: {data}, Items data: {items_data}")

            with transaction.atomic():
                # Validate main surgical history data
                serializer = self.get_serializer(data=data)
                if not serializer.is_valid():
                    logger.error(f"Surgical history validation errors: {serializer.errors}")
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

                instance = serializer.save()

                # Create nested items if provided
                if items_data:
                    if isinstance(items_data, dict):
                        items_seq = [items_data]
                    else:
                        items_seq = items_data if isinstance(items_data, list) else []

                    # Validate each item before creating
                    for item_data in items_seq:
                        item_payload = {**item_data, 'surgical_history': instance.id}
                        item_serializer = SurgicalHistoryItemSerializer(data=item_payload)
                        if not item_serializer.is_valid():
                            logger.error(f"Surgical history item validation errors: {item_serializer.errors}")
                            return Response({
                                'items': item_serializer.errors,
                                'detail': 'Invalid surgical history item data'
                            }, status=status.HTTP_400_BAD_REQUEST)
                        item_serializer.save()

            # Return response with nested items
            response_serializer = self.get_serializer(instance)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Error creating surgical history: {str(e)}")
            return Response({
                'detail': 'Failed to create surgical history',
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        items_data = data.pop('items', None)

        with transaction.atomic():
            serializer = self.get_serializer(instance, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)

            # Sync nested items if provided
            if items_data is not None:
                if isinstance(items_data, dict):
                    items_seq = [items_data]
                else:
                    items_seq = items_data
                self._update_items(instance, items_seq)

        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        data = request.data.copy()
        items_data = data.pop('items', None)

        with transaction.atomic():
            serializer = self.get_serializer(instance, data=data, partial=False)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            if items_data is not None:
                if isinstance(items_data, dict):
                    items_seq = [items_data]
                else:
                    items_seq = items_data
                self._update_items(instance, items_seq)

        return Response(serializer.data)


class SurgicalHistoryItemViewSet(viewsets.ModelViewSet):
    queryset = SurgicalHistoryItem.objects.all()
    serializer_class = SurgicalHistoryItemSerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access surgical history items


class ChronicConditionViewSet(viewsets.ModelViewSet):
    queryset = ChronicCondition.objects.all().select_related('patient').order_by('-created_at')
    serializer_class = ChronicConditionSerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access chronic conditions
    filterset_fields = ['patient']
    search_fields = ['patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return ChronicCondition.objects.none()
        
        if user.role == 'admin':
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient chronic conditions
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own chronic conditions
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            return self.queryset
        else:
            return ChronicCondition.objects.none()

    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """
        Create chronic condition with multiple items.
        Expected data format:
        {
            "patient_id": 1,
            "conditions": [
                {
                    "condition_name": "Diabetes",
                    "diagnosis_date": "2023-01-01",
                    "severity": "moderate",
                    "status": "active",
                    ...
                }
            ]
        }
        """
        try:
            patient_id = request.data.get('patient_id')
            conditions = request.data.get('conditions', [])

            if not patient_id:
                return Response(
                    {'error': 'patient_id is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not conditions:
                return Response(
                    {'error': 'At least one condition is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get patient and current user (doctor)
            try:
                patient = Patient.objects.get(id=patient_id)
            except Patient.DoesNotExist:
                return Response(
                    {'error': 'Patient not found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )

            # Get doctor - require doctor_id since auth is disabled
            doctor_id = request.data.get('doctor_id')
            if not doctor_id:
                return Response(
                    {'error': 'doctor_id is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                doctor = User.objects.get(id=doctor_id, role='doctor')
            except User.DoesNotExist:
                return Response(
                    {'error': 'Doctor not found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )

            # Create the chronic condition record
            chronic_condition = ChronicCondition.objects.create(
                patient=patient,
                doctor=doctor
            )

            # Create condition items
            created_items = []
            for condition_data in conditions:
                item = ChronicConditionItem.objects.create(
                    chronic_condition=chronic_condition,
                    condition_name=condition_data.get('condition_name', ''),
                    diagnosis_date=condition_data.get('diagnosis_date'),
                    severity=condition_data.get('severity', 'moderate'),
                    status=condition_data.get('status', 'active'),
                    current_treatment=condition_data.get('current_treatment'),
                    managing_doctor=condition_data.get('managing_doctor'),
                    last_review_date=condition_data.get('last_review_date'),
                    next_review_date=condition_data.get('next_review_date'),
                    notes=condition_data.get('notes')
                )
                created_items.append(item)

            # Serialize and return the created record
            serializer = self.get_serializer(chronic_condition)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def partial_update(self, request, *args, **kwargs):
        """
        Update chronic condition with items.
        """
        try:
            instance = self.get_object()
            data = request.data.copy()
            items_data = data.pop('items', [])

            # Handle patient field - convert ID to Patient instance if needed
            if 'patient' in data:
                patient_id = data['patient']
                if isinstance(patient_id, (int, str)):
                    try:
                        patient = Patient.objects.get(id=patient_id)
                        data['patient'] = patient
                    except Patient.DoesNotExist:
                        return Response(
                            {'error': 'Patient not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Handle doctor field - convert ID to User instance if needed
            if 'doctor' in data:
                doctor_id = data['doctor']
                if isinstance(doctor_id, (int, str)):
                    try:
                        doctor = User.objects.get(id=doctor_id, role='doctor')
                        data['doctor'] = doctor
                    except User.DoesNotExist:
                        return Response(
                            {'error': 'Doctor not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Update the main chronic condition fields
            for attr, value in data.items():
                if attr not in ['items']:
                    setattr(instance, attr, value)
            instance.save()

            # Update or create items
            if items_data:
                # Get existing items
                existing_items = {item.id: item for item in instance.items.all()}
                updated_item_ids = set()

                for item_data in items_data:
                    item_id = item_data.get('id')

                    if item_id and item_id in existing_items:
                        # Update existing item
                        item = existing_items[item_id]
                        for attr, value in item_data.items():
                            if attr != 'id':
                                setattr(item, attr, value)
                        item.save()
                        updated_item_ids.add(item_id)
                    else:
                        # Create new item
                        new_item = ChronicConditionItem.objects.create(
                            chronic_condition=instance,
                            condition_name=item_data.get('condition_name', ''),
                            diagnosis_date=item_data.get('diagnosis_date'),
                            severity=item_data.get('severity', 'moderate'),
                            status=item_data.get('status', 'active'),
                            current_treatment=item_data.get('current_treatment'),
                            managing_doctor=item_data.get('managing_doctor'),
                            last_review_date=item_data.get('last_review_date'),
                            next_review_date=item_data.get('next_review_date'),
                            notes=item_data.get('notes')
                        )
                        updated_item_ids.add(new_item.id)

                # Delete items that were not included in the update
                for item_id, item in existing_items.items():
                    if item_id not in updated_item_ids:
                        item.delete()

            # Return updated instance
            serializer = self.get_serializer(instance)
            return Response(serializer.data)

        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def update(self, request, *args, **kwargs):
        """
        Full update chronic condition with items.
        """
        try:
            instance = self.get_object()
            data = request.data.copy()
            items_data = data.pop('items', [])

            # Handle patient field - convert ID to Patient instance if needed
            if 'patient' in data:
                patient_id = data['patient']
                if isinstance(patient_id, (int, str)):
                    try:
                        patient = Patient.objects.get(id=patient_id)
                        data['patient'] = patient
                    except Patient.DoesNotExist:
                        return Response(
                            {'error': 'Patient not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Handle doctor field - convert ID to User instance if needed
            if 'doctor' in data:
                doctor_id = data['doctor']
                if isinstance(doctor_id, (int, str)):
                    try:
                        doctor = User.objects.get(id=doctor_id, role='doctor')
                        data['doctor'] = doctor
                    except User.DoesNotExist:
                        return Response(
                            {'error': 'Doctor not found'}, 
                            status=status.HTTP_404_NOT_FOUND
                        )

            # Update the main chronic condition fields
            for attr, value in data.items():
                if attr not in ['items']:
                    setattr(instance, attr, value)
            instance.save()

            # Update or create items
            if items_data:
                # Get existing items
                existing_items = {item.id: item for item in instance.items.all()}
                updated_item_ids = set()

                for item_data in items_data:
                    item_id = item_data.get('id')

                    if item_id and item_id in existing_items:
                        # Update existing item
                        item = existing_items[item_id]
                        for attr, value in item_data.items():
                            if attr != 'id':
                                setattr(item, attr, value)
                        item.save()
                        updated_item_ids.add(item_id)
                    else:
                        # Create new item
                        new_item = ChronicConditionItem.objects.create(
                            chronic_condition=instance,
                            condition_name=item_data.get('condition_name', ''),
                            diagnosis_date=item_data.get('diagnosis_date'),
                            severity=item_data.get('severity', 'moderate'),
                            status=item_data.get('status', 'active'),
                            current_treatment=item_data.get('current_treatment'),
                            managing_doctor=item_data.get('managing_doctor'),
                            last_review_date=item_data.get('last_review_date'),
                            next_review_date=item_data.get('next_review_date'),
                            notes=item_data.get('notes')
                        )
                        updated_item_ids.add(new_item.id)

                # Delete items that were not included in the update
                for item_id, item in existing_items.items():
                    if item_id not in updated_item_ids:
                        item.delete()

            # Return updated instance
            serializer = self.get_serializer(instance)
            return Response(serializer.data)

        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ChronicConditionItemViewSet(viewsets.ModelViewSet):
    queryset = ChronicConditionItem.objects.all()
    serializer_class = ChronicConditionItemSerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access chronic condition items


class FamilyMedicalHistoryViewSet(viewsets.ModelViewSet):
    queryset = FamilyMedicalHistory.objects.all().select_related('patient').order_by('-created_at')
    serializer_class = FamilyMedicalHistorySerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access family medical history
    filterset_fields = ['patient']
    search_fields = ['patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Restrict queryset based on user role"""
        user = self.request.user
        if not user.is_authenticated:
            return FamilyMedicalHistory.objects.none()
        
        if user.role == 'admin':
            return self.queryset
        elif user.role == 'doctor':
            # Doctors can see ALL patient family medical histories
            return self.queryset
        elif user.role == 'patient':
            # Patients can only see their own family medical history
            return self.queryset.filter(patient=user)
        elif user.role == 'employee':
            return self.queryset
        else:
            return FamilyMedicalHistory.objects.none()

    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """
        Bulk create family medical history items.
        Expected payload: {
            "patient_id": int,
            "doctor_id": int,
            "items": [
                {
                    "relationship": str,
                    "condition": str,
                    "age_of_onset": int (optional),
                    "is_deceased": bool,
                    "cause_of_death": str (optional),
                    "notes": str (optional)
                }
            ]
        }
        """
        try:
            # Validate required fields
            patient_id = request.data.get('patient_id')
            doctor_id = request.data.get('doctor_id')
            items = request.data.get('items', [])

            if not patient_id:
                return Response(
                    {'error': 'patient_id is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not doctor_id:
                return Response(
                    {'error': 'doctor_id is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not items:
                return Response(
                    {'error': 'items list cannot be empty'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get patient
            try:
                patient = Patient.objects.get(id=patient_id)
            except Patient.DoesNotExist:
                return Response(
                    {'error': 'Patient not found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )

            # Get doctor
            try:
                doctor = User.objects.get(id=doctor_id, role='doctor')
            except User.DoesNotExist:
                return Response(
                    {'error': 'Doctor not found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )

            # Create the family medical history record
            family_history = FamilyMedicalHistory.objects.create(
                patient=patient,
                doctor=doctor
            )

            # Create family history items
            family_history_items = []
            for item_data in items:
                family_history_item = FamilyMedicalHistoryItem.objects.create(
                    family_history=family_history,
                    relationship=item_data.get('relationship'),
                    condition=item_data.get('condition'),
                    age_of_onset=item_data.get('age_of_onset'),
                    is_deceased=item_data.get('is_deceased', False),
                    cause_of_death=item_data.get('cause_of_death'),
                    notes=item_data.get('notes')
                )
                family_history_items.append(family_history_item)

            # Serialize and return the created family history
            serializer = self.get_serializer(family_history)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response(
                {'error': f'Error creating family medical history: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def update(self, request, *args, **kwargs):
        """
        Update family medical history with items.
        Expected payload: {
            "patient": int,
            "doctor": int,
            "items": [
                {
                    "relationship": str,
                    "condition": str,
                    "age_of_onset": int (optional),
                    "is_deceased": bool,
                    "cause_of_death": str (optional),
                    "notes": str (optional)
                }
            ]
        }
        """
        try:
            family_history = self.get_object()

            # Update the family history record
            patient_id = request.data.get('patient')
            doctor_id = request.data.get('doctor')

            if patient_id:
                try:
                    patient = Patient.objects.get(id=patient_id)
                    family_history.patient = patient
                except Patient.DoesNotExist:
                    return Response(
                        {'error': 'Patient not found'}, 
                        status=status.HTTP_404_NOT_FOUND
                    )

            if doctor_id:
                try:
                    doctor = User.objects.get(id=doctor_id, role='doctor')
                    family_history.doctor = doctor
                except User.DoesNotExist:
                    return Response(
                        {'error': 'Doctor not found'}, 
                        status=status.HTTP_404_NOT_FOUND
                    )

            family_history.save()

            # Handle items if provided
            items = request.data.get('items', [])
            if items:
                # Delete existing items
                family_history.items.all().delete()

                # Create new items
                for item_data in items:
                    FamilyMedicalHistoryItem.objects.create(
                        family_history=family_history,
                        relationship=item_data.get('relationship'),
                        condition=item_data.get('condition'),
                        age_of_onset=item_data.get('age_of_onset'),
                        is_deceased=item_data.get('is_deceased', False),
                        cause_of_death=item_data.get('cause_of_death'),
                        notes=item_data.get('notes')
                    )

            # Serialize and return the updated family history
            serializer = self.get_serializer(family_history)
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {'error': f'Error updating family medical history: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class FamilyMedicalHistoryItemViewSet(viewsets.ModelViewSet):
    queryset = FamilyMedicalHistoryItem.objects.all()
    serializer_class = FamilyMedicalHistoryItemSerializer
    permission_classes = [CanAccessSensitiveMedicalData]  # Secretary cannot access family medical history items


class MedicalRecordViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only view for a patient's complete medical record, aggregating related data.
    Combines appointments, prescriptions, lab results, allergies, chronic conditions,
    surgical history, family history, vital signs, and hospital information.
    """
    queryset = Patient.objects.all()
    serializer_class = MedicalRecordSerializer
    permission_classes = [IsAuthenticated]  # Simplified permission for migration

    def get_queryset(self):
        """Optimized queryset with prefetch for comprehensive medical data"""
        return Patient.objects.select_related(
            'primary_care_physician'
        ).prefetch_related(
            'insurance_policies',
            'patient_appointments__doctor',
            'patient_appointments__service_type',
            'patient_prescriptions__doctor',
            'patient_prescriptions__medications',
            'patient_lab_results__doctor',
            'patient_lab_results__lab_result_items',
            'patient_allergies__doctor',
            'patient_allergies__allergy_items',
            'chronic_conditions__doctor',
            'chronic_conditions__items',
            'surgical_histories__doctor',
            'surgical_histories__items',
            'family_histories__doctor',
            'family_histories__items',
            'vital_signs__recorded_by'
        )

    @action(detail=False, methods=['get'])
    def by_doctor(self, request):
        """Get medical records for patients treated by a specific doctor"""
        doctor_id = request.query_params.get('doctor_id')
        if not doctor_id:
            return Response(
                {'error': 'doctor_id parameter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            doctor = User.objects.get(id=doctor_id, role='doctor')
        except User.DoesNotExist:
            return Response(
                {'error': 'Doctor not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Get patients who have had appointments, prescriptions, or lab results with this doctor
        patient_ids = set()

        # From appointments
        appointment_patients = Patient.objects.filter(
            patient_appointments__doctor=doctor
        ).values_list('id', flat=True)
        patient_ids.update(appointment_patients)

        # From prescriptions
        prescription_patients = Patient.objects.filter(
            patient_prescriptions__doctor=doctor
        ).values_list('id', flat=True)
        patient_ids.update(prescription_patients)

        # From lab results
        lab_patients = Patient.objects.filter(
            patient_lab_results__doctor=doctor
        ).values_list('id', flat=True)
        patient_ids.update(lab_patients)

        if patient_ids:
            queryset = self.get_queryset().filter(id__in=patient_ids)
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        else:
            return Response([])

        
    @action(detail=True, methods=['get'])
    def summary(self, request, pk=None):
        """Get a summary of the patient's medical record"""
        try:
            patient = self.get_object()

            summary = {
                'patient_info': {
                    'id': patient.id,
                    'name': f"{patient.first_name} {patient.last_name}",
                    'age': self.get_serializer().get_age(patient),
                    'gender': patient.gender,
                    'blood_type': patient.blood_type,
                },
                'counts': {
                    'appointments': patient.patient_appointments.count(),
                    'prescriptions': patient.patient_prescriptions.count(),
                    'lab_results': patient.patient_lab_results.count(),
                    'allergies': patient.patient_allergies.count(),
                    'chronic_conditions': patient.chronic_conditions.count(),
                    'surgical_procedures': sum(
                        history.items.count() for history in patient.surgical_histories.all()
                    ),
                    'vital_signs': patient.vital_signs.count(),
                },
                'recent_activity': {
                    'last_appointment': None,
                    'last_prescription': None,
                    'last_lab_result': None,
                    'last_vital_signs': None,
                }
            }

            # Get recent activity
            last_appointment = patient.patient_appointments.order_by('-date', '-start_time').first()
            if last_appointment:
                summary['recent_activity']['last_appointment'] = {
                    'date': last_appointment.date,
                    'doctor': f"{last_appointment.doctor.first_name} {last_appointment.doctor.last_name}",
                    'service': last_appointment.service_type.name if last_appointment.service_type else None
                }

            last_prescription = patient.patient_prescriptions.order_by('-prescription_date').first()
            if last_prescription:
                summary['recent_activity']['last_prescription'] = {
                    'date': last_prescription.prescription_date.date(),
                    'doctor': f"{last_prescription.doctor.first_name} {last_prescription.doctor.last_name}",
                    'medication_count': last_prescription.medications.count()
                }

            last_lab = patient.patient_lab_results.order_by('-created_at').first()
            if last_lab:
                summary['recent_activity']['last_lab_result'] = {
                    'date': last_lab.created_at.date(),
                    'test_code': last_lab.test_code,
                    'item_count': last_lab.lab_result_items.count()
                }

            last_vitals = patient.vital_signs.order_by('-measurement_date').first()
            if last_vitals:
                summary['recent_activity']['last_vital_signs'] = {
                    'date': last_vitals.measurement_date.date(),
                    'recorded_by': f"{last_vitals.recorded_by.first_name} {last_vitals.recorded_by.last_name}" if last_vitals.recorded_by else None
                }

            return Response(summary)

        except Exception as e:
            logger.error(f"Error generating medical record summary for patient {pk}: {str(e)}")
            return Response(
                {'error': 'Failed to generate summary'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

def _is_request_from_trusted_origin(request) -> bool:
    """Validate Origin/Referer for CSRF-like protection when using credentialed requests.
    Only enforced when not DEBUG. Accept if Origin/Referer matches allowed origins.
    """
    if settings.DEBUG:
        # In debug mode, be more lenient but still log for debugging
        origin = request.META.get('HTTP_ORIGIN', '')
        referer = request.META.get('HTTP_REFERER', '')
        logger.info(f"DEBUG mode - Origin check: Origin={origin}, Referer={referer}")
        return True
    origin = request.META.get('HTTP_ORIGIN') or ''
    referer = request.META.get('HTTP_REFERER') or ''
    allowed = set(getattr(settings, 'CSRF_TRUSTED_ORIGINS', []) + getattr(settings, 'CORS_ALLOWED_ORIGINS', []))
    # Normalize by stripping trailing slashes
    def norm(u: str) -> str:
        return u[:-1] if u.endswith('/') else u
    origin = norm(origin)
    referer = norm(referer)
    allowed = {norm(u) for u in allowed}
    return (origin and origin in allowed) or (referer and any(referer.startswith(u) for u in allowed))


# Import password reset serializers for the views below
from .serializers import PasswordResetRequestSerializer, PasswordResetConfirmSerializer


# Password Reset Views
@api_view(['POST'])
@permission_classes([AllowAny])
def password_reset_request(request):
    """Request password reset - sends email with reset link"""
    serializer = PasswordResetRequestSerializer(data=request.data)
    if serializer.is_valid():
        try:
            serializer.save()
            return Response({
                'message': 'Password reset email sent successfully. Please check your email.'
            }, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Password reset request error: {str(e)}")
            return Response({
                'error': 'Failed to send reset email',
                'message': 'Please try again later.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def password_reset_confirm(request):
    """Confirm password reset with token and new password"""
    serializer = PasswordResetConfirmSerializer(data=request.data)
    if serializer.is_valid():
        try:
            serializer.save()
            return Response({
                'message': 'Password reset successful. You can now log in with your new password.'
            }, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Password reset confirm error: {str(e)}")
            return Response({
                'error': 'Failed to reset password',
                'message': 'Please try again or request a new reset link.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)