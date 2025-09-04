from rest_framework.permissions import BasePermission
from rest_framework.response import Response
from rest_framework import status


class IsAdmin(BasePermission):
    """Admin users have full access to all resources"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


class IsDoctor(BasePermission):
    """Doctor users can access doctor-specific resources"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'doctor'

    def has_object_permission(self, request, view, obj):
        # Doctors can only access their own resources
        if hasattr(obj, 'doctor'):
            return obj.doctor == request.user
        if hasattr(obj, 'user') and obj.user.role == 'doctor':
            return obj.user == request.user
        return True


class IsPatient(BasePermission):
    """Patient users can access patient-specific resources"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'patient'

    def has_object_permission(self, request, view, obj):
        # Patients can only access their own resources
        if hasattr(obj, 'patient'):
            return obj.patient == request.user
        if hasattr(obj, 'user') and obj.user.role == 'patient':
            return obj.user == request.user
        return True


class IsEmployee(BasePermission):
    """Employee users can access employee-specific resources"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'employee'


class IsNurse(BasePermission):
    """Nurse users can access nurse-specific resources"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'nurse'

    def has_object_permission(self, request, view, obj):
        # Nurses can only access their own resources
        if hasattr(obj, 'nurse'):
            return obj.nurse == request.user
        if hasattr(obj, 'user') and obj.user.role == 'nurse':
            return obj.user == request.user
        return True


class IsDoctorOrEmployee(BasePermission):
    """Allow access to doctors and employees"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'employee'])


class IsDoctorOrNurse(BasePermission):
    """Allow access to doctors and nurses"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse'])


class IsNurseOrEmployee(BasePermission):
    """Allow access to nurses and employees"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['nurse', 'employee'])


class IsMedicalStaff(BasePermission):
    """Allow access to medical staff (doctors and nurses)"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse'])


class CanAccessPrescriptionsAndLabs(BasePermission):
    """Permission for prescriptions and lab results - doctors, nurses, employees, admins, and patients"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'employee', 'admin', 'patient'])

    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Admins and employees have full access
        if user.role in ['admin', 'employee']:
            return True
            
        # Patients can only access their own data
        if user.role == 'patient':
            if hasattr(obj, 'patient'):
                return obj.patient == user
            if hasattr(obj, 'user') and obj.user.role == 'patient':
                return obj.user == user
                
        # Doctors can access their patients' data
        if user.role == 'doctor':
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
            if hasattr(obj, 'patient'):
                from .models import Appointment
                return Appointment.objects.filter(
                    patient=obj.patient, 
                    doctor=user,
                    status__in=['confirmed', 'completed']
                ).exists()
                
        # Nurses can access prescriptions and lab results for patient care
        if user.role == 'nurse':
            if hasattr(obj, 'patient'):
                # Nurses can access prescriptions and lab results for patients with appointments
                from .models import Appointment
                return Appointment.objects.filter(
                    patient=obj.patient
                ).exists()
                
        return False


class IsAdminOrEmployee(BasePermission):
    """Allow access to admins and employees"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['admin', 'employee'])


class IsAdminOrMedicalStaff(BasePermission):
    """Allow access to admins, doctors, and nurses"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['admin', 'doctor', 'nurse'])


class IsOwnerOrReadOnly(BasePermission):
    """
    Custom permission to only allow owners of an object to edit it.
    """
    def has_object_permission(self, request, view, obj):
        # Read permissions for any authenticated user
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        # Write permissions only to the owner of the object
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'patient'):
            return obj.patient == request.user
        if hasattr(obj, 'doctor'):
            return obj.doctor == request.user
        
        return False


class CanAccessPatientData(BasePermission):
    """Permission for accessing patient data - doctors, nurses, employees, admins, and the patient themselves"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'employee', 'admin', 'patient'])

    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Admins and employees have full access
        if user.role in ['admin', 'employee']:
            return True
            
        # Patients can only access their own data
        if user.role == 'patient':
            if hasattr(obj, 'patient'):
                return obj.patient == user
            if hasattr(obj, 'user') and obj.user.role == 'patient':
                return obj.user == user
                
        # Doctors can access their patients' data
        if user.role == 'doctor':
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
            # Additional logic for appointments, medical records, etc.
            if hasattr(obj, 'patient'):
                # Check if doctor has treated this patient
                from .models import Appointment
                return Appointment.objects.filter(
                    patient=obj.patient, 
                    doctor=user,
                    status__in=['confirmed', 'completed']
                ).exists()
                
        # Nurses can access patient data for care purposes
        if user.role == 'nurse':
            if hasattr(obj, 'nurse'):
                return obj.nurse == user
            # Nurses can access patient data in their department
            if hasattr(obj, 'patient'):
                # Check if nurse is in the same department
                if hasattr(user, 'department') and hasattr(obj.patient, 'primary_care_physician'):
                    if obj.patient.primary_care_physician and hasattr(obj.patient.primary_care_physician, 'department'):
                        return user.department == obj.patient.primary_care_physician.department
                # Otherwise, nurses have general patient data access for care
                return True
                
        return False


class IsSecretary(BasePermission):
    """Secretary users can access general information but not sensitive medical data"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'secretary'


class IsSecretaryOrHigher(BasePermission):
    """Allow access to secretary, employee, admin roles - for general data"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['secretary', 'employee', 'admin'])


class IsNotSecretary(BasePermission):
    """Restrict secretary access - for sensitive medical data"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role != 'secretary')


class CanAccessGeneralData(BasePermission):
    """Permission for general data that secretary can access"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'employee', 'admin', 'secretary', 'patient'])

    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Admins, employees, and secretaries have access to general data
        if user.role in ['admin', 'employee', 'secretary']:
            return True
            
        # Nurses have access to general medical data
        if user.role == 'nurse':
            return True
            
        # Patients can only access their own data
        if user.role == 'patient':
            if hasattr(obj, 'patient'):
                return obj.patient == user
            if hasattr(obj, 'user') and obj.user.role == 'patient':
                return obj.user == user
                
        # Doctors can access their related data
        if user.role == 'doctor':
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
                
        return False


class CanAccessSensitiveMedicalData(BasePermission):
    """Permission for sensitive medical data - excludes secretary and nurse"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'employee', 'admin', 'patient'])

    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Admins and employees have full access to sensitive medical data
        if user.role in ['admin', 'employee']:
            return True
            
        # Patients can only access their own sensitive medical data
        if user.role == 'patient':
            if hasattr(obj, 'patient'):
                return obj.patient == user
            if hasattr(obj, 'user') and obj.user.role == 'patient':
                return obj.user == user
                
        # Doctors can access their patients' sensitive medical data
        if user.role == 'doctor':
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
            # Check if doctor has treated this patient
            if hasattr(obj, 'patient'):
                from .models import Appointment
                return Appointment.objects.filter(
                    patient=obj.patient, 
                    doctor=user,
                    status__in=['confirmed', 'completed']
                ).exists()
                
        # Nurses no longer have access to sensitive medical data
                
        return False


class CanManageAppointments(BasePermission):
    """Permission for managing appointments - secretary can view but not see status"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'employee', 'admin', 'patient', 'secretary'])

    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Admins and employees can manage all appointments
        if user.role in ['admin', 'employee']:
            return True
            
        # Secretaries can view and manage appointments (cancel/reschedule only)
        if user.role == 'secretary':
            # Allow read access and specific write operations for canceling/rescheduling
            if request.method in ['GET', 'HEAD', 'OPTIONS']:
                return True
            # Allow PATCH for cancel and reschedule operations
            if request.method == 'PATCH':
                # Check if this is a cancel or reschedule operation
                if hasattr(request, 'resolver_match') and request.resolver_match:
                    view_name = getattr(request.resolver_match, 'url_name', '')
                    if 'cancel' in view_name or 'reschedule' in view_name:
                        return True
                # Also check the view action if available
                view = getattr(request, 'view', None)
                if view and hasattr(view, 'action'):
                    if view.action in ['cancel', 'reschedule']:
                        return True
            return False
            
        # Patients can only view/cancel their own appointments
        if user.role == 'patient':
            if request.method in ['GET', 'HEAD', 'OPTIONS', 'DELETE']:
                return obj.patient == user
            return False
            
        # Doctors can manage appointments assigned to them
        if user.role == 'doctor':
            return obj.doctor == user
            
        # Nurses can view and manage appointments for patient care
        if user.role == 'nurse':
            return True
            
        return False


class CanManageWorkingHours(BasePermission):
    """
    Role-based working hours management permissions:
    - Secretaries, nurses, and doctors can edit/add/view their own working hours
    - No delete permissions for any role
    - Admins and employees can manage all working hours (except delete)
    """
    def has_permission(self, request, view):
        # Only authenticated users with specific roles can access working hours
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'secretary', 'employee', 'admin'])
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Block delete operations for all roles
        if request.method == 'DELETE' or (hasattr(view, 'action') and view.action == 'destroy'):
            return False
        
        # Admins and employees have full access (except delete)
        if user.role in ['admin', 'employee']:
            return True
        
        # Secretaries, nurses, and doctors can edit/add/view their own working hours only
        if user.role in ['nurse', 'secretary', 'doctor']:
            # Check if they own this working hour record
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
            return True
        
        return False


class CanManageDayOffs(BasePermission):
    """
    Role-based day-offs management permissions:
    - Secretaries, nurses, and doctors can edit/add/view their own day-offs
    - No delete permissions for any role
    - Admins and employees can manage all day-offs (except delete)
    """
    def has_permission(self, request, view):
        # Only authenticated users with specific roles can access day-offs
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'secretary', 'employee', 'admin'])
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Block delete operations for all roles
        if request.method == 'DELETE' or (hasattr(view, 'action') and view.action == 'destroy'):
            return False
        
        # Admins and employees have full access (except delete)
        if user.role in ['admin', 'employee']:
            return True
        
        # Secretaries, nurses, and doctors can edit/add/view their own day-offs only
        if user.role in ['nurse', 'secretary', 'doctor']:
            # Check if they own this day-off record
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
            elif hasattr(obj, 'user'):
                return obj.user == user
            return True
        
        return False


class CanManageBreakTimes(BasePermission):
    """
    Role-based break times management permissions:
    - Secretaries, nurses, and doctors can edit/add/view their own break times
    - No delete permissions for any role
    - Admins and employees can manage all break times (except delete)
    """
    def has_permission(self, request, view):
        # Only authenticated users with specific roles can access break times
        return (request.user.is_authenticated and 
                request.user.role in ['doctor', 'nurse', 'secretary', 'employee', 'admin'])
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Block delete operations for all roles
        if request.method == 'DELETE' or (hasattr(view, 'action') and view.action == 'destroy'):
            return False
        
        # Admins and employees have full access (except delete)
        if user.role in ['admin', 'employee']:
            return True
        
        # Secretaries, nurses, and doctors can edit/add/view their own break times only
        if user.role in ['nurse', 'secretary', 'doctor']:
            # Check if they own this break time record
            if hasattr(obj, 'doctor'):
                return obj.doctor == user
            elif hasattr(obj, 'user'):
                return obj.user == user
            elif hasattr(obj, 'working_hours') and hasattr(obj.working_hours, 'doctor'):
                return obj.working_hours.doctor == user
            return True
        
        return False
