from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from .models import (
    User, Doctor, Patient, Employee, Nurse, Appointment, Hospital, Department,
    WorkingHours, BreakTime, BreakTimeItems, DayOff, Config, ServiceType, AppointmentStatus,
    Prescription, Medication, LabResult, LabResultItem, Billing, BillingItem, Payment,
    InsuranceProvider, RecurringAppointment, AppointmentWaitlist,
    VitalSign, PatientAllergy, PatientAllergyItem, SurgicalHistory, SurgicalHistoryItem,
    ChronicCondition, ChronicConditionItem, FamilyMedicalHistory, FamilyMedicalHistoryItem, WorkingHoursItems,
    WorkingHoursOverride
)
from .security import SecurityManager
from django.core.mail import send_mail
from django.conf import settings
import logging

logger = logging.getLogger(__name__)


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Get the user
        authenticate_kwargs = {
            self.username_field: attrs[self.username_field],
            'password': attrs['password'],
        }

        try:
            authenticate_kwargs['request'] = self.context['request']
        except KeyError:
            pass

        self.user = authenticate(**authenticate_kwargs)

        if not self.user:
            raise serializers.ValidationError('Invalid credentials')

        # Check if user is active
        if not self.user.is_active:
            raise serializers.ValidationError('User account is disabled')

        # Continue with token generation
        data = super().validate(attrs)

        # Add custom claims
        data.update({
            'user': {
                'id': self.user.id,
                'email': self.user.email,
                'role': self.user.role,
                'first_name': self.user.first_name,
                'last_name': self.user.last_name,
            }
        })

        return data


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    confirm_password = serializers.CharField(write_only=True, required=False)
    department_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'phone_number', 'address', 'gender', 'date_of_birth', 'general_department', 'department_name', 'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def get_department_name(self, obj):
        """Get department name based on user role"""
        # Try specialized department field first (for Doctor, Nurse, Employee models)
        if hasattr(obj, 'department') and obj.department:
            return obj.department.name
        # Try general department field (for base User model)
        elif hasattr(obj, 'general_department') and obj.general_department:
            return obj.general_department.name
        return None

    def validate(self, attrs):
        # Only run password checks if a non-empty password is provided (supports PATCH without password change)
        password = attrs.get('password', None)
        if isinstance(password, str):
            password = password.strip()

        if password:
            # Accept multiple common confirmation keys from frontend
            # Prefer validated data, but fall back to initial_data to support write-only fields being omitted by DRF
            confirm = attrs.get('confirm_password', None)
            if confirm is None and hasattr(self, 'initial_data'):
                for key in [
                    'confirm_password', 'confirmPassword', 'password_confirm',
                    'passwordConfirmation', 'password2', 'confirm', 'passwordConfirm'
                ]:
                    if key in self.initial_data:
                        confirm = self.initial_data.get(key)
                        break
            if isinstance(confirm, str):
                confirm = confirm.strip()

            if confirm in (None, ''):
                # Be lenient during updates: if confirm is missing/empty, assume it matches password
                confirm = password

            if password != confirm:
                # Field-specific error instead of generic non_field_errors
                raise serializers.ValidationError({'confirm_password': ["Passwords don't match."]})

            try:
                validate_password(password)
            except ValidationError as e:
                raise serializers.ValidationError({'password': e.messages})

            # Put back the normalized password value
            attrs['password'] = password
            attrs['confirm_password'] = confirm

        return attrs

    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        user = User(**validated_data)
        if password:
            try:
                user.set_password(password)
            except ValidationError as e:
                # Normalize Django ValidationError from model password checks to DRF 400
                raise serializers.ValidationError({'password': e.messages})
        user.save()
        return user

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            try:
                instance.set_password(password)
            except ValidationError as e:
                # Normalize Django ValidationError from model password checks to DRF 400
                raise serializers.ValidationError({'password': e.messages})
        instance.save()
        return instance


class DoctorSerializer(UserSerializer):
    upcoming_appointments_count = serializers.SerializerMethodField()
    next_appointment = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()

    class Meta:
        model = Doctor
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'gender', 'date_of_birth', 'specialization', 'license_number', 'department', 'department_name', 'phone_number',
            'address', 'years_of_experience', 'consultation_fee', 'qualifications',
            'upcoming_appointments_count', 'next_appointment', 'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def create(self, validated_data):
        # Remove fields handled by password flow
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Extract doctor-specific fields
        doctor_specific = {}
        for f in ['specialization', 'license_number', 'department', 'years_of_experience',
                  'consultation_fee', 'qualifications']:
            if f in validated_data:
                doctor_specific[f] = validated_data.pop(f)

        # Create Doctor instance
        doctor = Doctor(**validated_data, **doctor_specific)
        if password:
            doctor.set_password(password)
        doctor.save()
        return doctor

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Update base fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Ensure doctor-specific fields use validated_data (not raw initial_data)
        for f in ['specialization', 'license_number', 'department', 'years_of_experience',
                  'consultation_fee', 'qualifications']:
            if f in validated_data:
                setattr(instance, f, validated_data.get(f))

        if password:
            instance.set_password(password)
        instance.save()
        return instance

    def get_upcoming_appointments_count(self, obj):
        return getattr(obj, 'upcoming_appointments_count', 0)

    def get_next_appointment(self, obj):
        return getattr(obj, 'next_appointment', None)

    def get_department_name(self, obj):
        """Get department name"""
        return obj.department.name if obj.department else None


class PatientSerializer(UserSerializer):
    upcoming_appointments_count = serializers.SerializerMethodField()
    last_appointment = serializers.SerializerMethodField()
    age = serializers.SerializerMethodField()
    primary_care_physician_name = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'date_of_birth', 'gender', 'phone_number', 'address',
            'social_security_number', 'emergency_contact', 'blood_type',
            'allergies', 'medical_history', 'primary_care_physician', 'primary_care_physician_name',
            'upcoming_appointments_count', 'last_appointment', 'age', 'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        patient = Patient(**validated_data)
        if password:
            try:
                patient.set_password(password)
            except ValidationError as e:
                raise serializers.ValidationError({'password': e.messages})
        patient.save()
        return patient

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            try:
                instance.set_password(password)
            except ValidationError as e:
                raise serializers.ValidationError({'password': e.messages})
        instance.save()
        return instance
    def get_upcoming_appointments_count(self, obj):
        return getattr(obj, 'upcoming_appointments_count', 0)

    def get_last_appointment(self, obj):
        return getattr(obj, 'last_appointment', None)

    def get_age(self, obj):
        if obj.date_of_birth:
            from datetime import date
            today = date.today()
            return today.year - obj.date_of_birth.year - ((today.month, today.day) < (obj.date_of_birth.month, obj.date_of_birth.day))
        return None

    def get_primary_care_physician_name(self, obj):
        if obj.primary_care_physician:
            return f"Dr. {obj.primary_care_physician.first_name} {obj.primary_care_physician.last_name}"
        return None
    
    def validate_social_security_number(self, value):
        """Convert empty strings to None for social security number to avoid unique constraint issues"""
        if value == '':
            return None
        return value


class EmployeeSerializer(UserSerializer):
    class Meta:
        model = Employee
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'department', 'position', 'phone_number', 'address',
            'hire_date', 'salary', 'employee_id'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }


class NurseSerializer(UserSerializer):
    department_name = serializers.SerializerMethodField()
    certification_status = serializers.SerializerMethodField()
    upcoming_shifts_count = serializers.SerializerMethodField()

    class Meta:
        model = Nurse
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'gender', 'date_of_birth', 'phone_number', 'address',
            'nursing_license_number', 'certification_level', 'specialization', 'department', 'department_name',
            'shift_preference', 'years_of_experience', 'certification_expiry_date', 'qualifications',
            'certification_status', 'upcoming_shifts_count', 'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def create(self, validated_data):
        # Remove fields handled by password flow
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Extract nurse-specific fields
        nurse_specific = {}
        for f in ['nursing_license_number', 'certification_level', 'specialization', 'department',
                  'shift_preference', 'years_of_experience', 'certification_expiry_date', 'qualifications']:
            if f in validated_data:
                nurse_specific[f] = validated_data.pop(f)

        # Create Nurse instance
        nurse = Nurse(**validated_data, **nurse_specific)
        if password:
            nurse.set_password(password)
        nurse.save()
        return nurse

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Update base fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Ensure nurse-specific fields use validated_data
        for f in ['nursing_license_number', 'certification_level', 'specialization', 'department',
                  'shift_preference', 'years_of_experience', 'certification_expiry_date', 'qualifications']:
            if f in validated_data:
                setattr(instance, f, validated_data.get(f))

        if password:
            instance.set_password(password)
        instance.save()
        return instance

    def get_department_name(self, obj):
        """Get department name"""
        if hasattr(obj, 'department') and obj.department:
            return obj.department.name
        return None

    def get_certification_status(self, obj):
        """Check if certification is current"""
        if hasattr(obj, 'certification_expiry_date') and obj.certification_expiry_date:
            from datetime import date
            return 'expired' if obj.certification_expiry_date < date.today() else 'current'
        return 'unknown'

    def get_upcoming_shifts_count(self, obj):
        """Get upcoming shifts count - placeholder for future shift management"""
        return getattr(obj, 'upcoming_shifts_count', 0)


class SecretarySerializer(UserSerializer):
    """Specialized serializer for Secretary users"""
    
    # For now, secretaries don't have a department field in the model
    # We'll just use the base UserSerializer functionality
    
    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        validated_data['role'] = 'secretary'  # Ensure role is secretary
        secretary = User(**validated_data)
        if password:
            secretary.set_password(password)
        secretary.save()
        return secretary

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        validated_data['role'] = 'secretary'  # Ensure role remains secretary
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class AppointmentSerializer(serializers.ModelSerializer):
    status_display = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()
    service_type_name = serializers.SerializerMethodField()
    start_time_display = serializers.SerializerMethodField()
    end_time_display = serializers.SerializerMethodField()
    duration = serializers.SerializerMethodField()
    doctor_specialization = serializers.SerializerMethodField()
    confirmed_by_name = serializers.SerializerMethodField()
    cancelled_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = '__all__'

    def get_status_display(self, obj):
        """Get the human-readable status name"""
        if obj.status:
            return obj.status.name
        return 'pending'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"{obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_service_type_name(self, obj):
        """Get service type name"""
        if obj.service_type:
            return obj.service_type.name
        return 'General Consultation'

    def get_start_time_display(self, obj):
        """Get formatted start time"""
        if obj.start_time:
            return obj.start_time.strftime('%H:%M')
        return None

    def get_end_time_display(self, obj):
        """Get formatted end time"""
        if obj.end_time:
            return obj.end_time.strftime('%H:%M')
        return None

    def get_duration(self, obj):
        """Calculate appointment duration in minutes"""
        if obj.start_time and obj.end_time:
            from datetime import datetime, timedelta
            start = datetime.combine(datetime.min, obj.start_time)
            end = datetime.combine(datetime.min, obj.end_time)
            duration = end - start
            return int(duration.total_seconds() / 60)
        return None

    def get_doctor_specialization(self, obj):
        """Get doctor specialization"""
        if obj.doctor and hasattr(obj.doctor, 'specialization'):
            return obj.doctor.specialization
        try:
            from .models import Doctor
            doctor = Doctor.objects.get(id=obj.doctor.id)
            return doctor.specialization if doctor.specialization else None
        except:
            return None

    def get_confirmed_by_name(self, obj):
        """Get name of person who confirmed the appointment"""
        if obj.confirmed_by:
            return f"{obj.confirmed_by.first_name} {obj.confirmed_by.last_name}".strip()
        return None

    def get_cancelled_by_name(self, obj):
        """Get name of person who cancelled the appointment"""
        if obj.cancelled_by:
            return f"{obj.cancelled_by.first_name} {obj.cancelled_by.last_name}".strip()
        return None


class HospitalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = '__all__'


class DepartmentSerializer(serializers.ModelSerializer):
    hospital_name = serializers.SerializerMethodField()
    head_of_department_name = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = '__all__'

    def get_hospital_name(self, obj):
        """Get hospital name"""
        return obj.hospital.name if obj.hospital else None

    def get_head_of_department_name(self, obj):
        """Get head of department full name"""
        if obj.headed_department:
            return f"{obj.headed_department.first_name} {obj.headed_department.last_name}".strip()
        return None


class WorkingHoursItemsSerializer(serializers.ModelSerializer):
    break_times = serializers.SerializerMethodField()
    day_of_week_display = serializers.SerializerMethodField()

    class Meta:
        model = WorkingHoursItems
        fields = ['id', 'day_of_week', 'day_of_week_display', 'start_time', 'end_time', 'break_times']

    def get_break_times(self, obj):
        """Get all break times for this working hours item"""
        try:
            # Since break_times relation doesn't exist, get break times by doctor and day
            from .models import BreakTime
            break_times = BreakTime.objects.filter(
                doctor=obj.working_hours.doctor,
                day_of_week=obj.day_of_week,
                is_active=True
            )
            return [{
                'id': bt.id,
                'start_time': bt.start_time.strftime('%H:%M') if bt.start_time else None,
                'end_time': bt.end_time.strftime('%H:%M') if bt.end_time else None,
                'description': bt.description,
                'is_active': bt.is_active
            } for bt in break_times]
        except Exception:
            return []
    
    def get_day_of_week_display(self, obj):
        """Get formatted day of week display"""
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        return days[obj.day_of_week] if 0 <= obj.day_of_week <= 6 else obj.day_of_week

    def validate(self, attrs):
        if attrs['start_time'] >= attrs['end_time']:
            raise serializers.ValidationError("Start time must be before end time.")
        return attrs

class WorkingHoursSerializer(serializers.ModelSerializer):
    items = WorkingHoursItemsSerializer(many=True)
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = WorkingHours
        fields = ['id', 'doctor', 'doctor_name', 'is_active', 'items', 'created_at', 'updated_at']

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return None

    def validate_doctor(self, value):
        if value.role not in ['admin', 'doctor', 'nurse', 'employee']:
            raise serializers.ValidationError("Working hours can only be assigned to employees (admin, doctor, nurse, employee).")
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        working_hours = WorkingHours.objects.create(**validated_data)
        
        # Create all time slots
        working_hours_items = []
        for item_data in items_data:
            working_hours_items.append(WorkingHoursItems(working_hours=working_hours, **item_data))
        
        if working_hours_items:
            WorkingHoursItems.objects.bulk_create(working_hours_items)
        
        # Refresh the instance to get the ID and related data
        working_hours.refresh_from_db()
        return working_hours

    @transaction.atomic
    def update(self, instance, validated_data):
        items_data = validated_data.pop('items', [])
        
        # Update the main working hours fields
        instance.is_active = validated_data.get('is_active', instance.is_active)
        instance.save()
        
        # Smart update strategy: update existing, create new, delete removed
        with transaction.atomic():
            existing_items = {item.day_of_week: item for item in WorkingHoursItems.objects.filter(working_hours=instance)}
            new_items = {item_data['day_of_week']: item_data for item_data in items_data}
            
            # Update existing items or create new ones
            for day_of_week, item_data in new_items.items():
                if day_of_week in existing_items:
                    # Update existing item
                    existing_item = existing_items[day_of_week]
                    existing_item.start_time = item_data['start_time']
                    existing_item.end_time = item_data['end_time']
                    existing_item.save()
                else:
                    # Create new item
                    WorkingHoursItems.objects.create(working_hours=instance, **item_data)
            
            # Delete items that are no longer needed
            for day_of_week, existing_item in existing_items.items():
                if day_of_week not in new_items:
                    existing_item.delete()
        
        # Refresh the instance to get updated data
        instance.refresh_from_db()
        return instance


class WorkingHoursOverrideSerializer(serializers.ModelSerializer):
    doctor_name = serializers.SerializerMethodField()
    
    class Meta:
        model = WorkingHoursOverride
        fields = ['id', 'doctor', 'doctor_name', 'date', 'start_time', 'end_time', 'is_day_off', 'reason', 'created_at', 'updated_at']
        
    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return None
        
    def validate_doctor(self, value):
        if value.role not in ['admin', 'doctor', 'nurse', 'employee']:
            raise serializers.ValidationError("Working hours overrides can only be assigned to employees (admin, doctor, nurse, employee).")
        return value
        
    def validate(self, attrs):
        # Validate that override date is not in the past (allow today)
        from django.utils import timezone
        if attrs.get('date') and attrs['date'] < timezone.now().date():
            raise serializers.ValidationError({"date": "Cannot create overrides for past dates."})
            
        # If not a day off, both start and end time are required
        if not attrs.get('is_day_off', False):
            if not attrs.get('start_time') or not attrs.get('end_time'):
                raise serializers.ValidationError("Start time and end time are required when not marking as day off.")
            if attrs.get('start_time') and attrs.get('end_time') and attrs['start_time'] >= attrs['end_time']:
                raise serializers.ValidationError("Start time must be before end time.")
                
            # Additional validation: Reasonable working hours (not earlier than 6AM, not later than midnight)
            start_time = attrs.get('start_time')
            end_time = attrs.get('end_time')
            if start_time and start_time < timezone.datetime.strptime('06:00', '%H:%M').time():
                raise serializers.ValidationError("Working hours cannot start earlier than 6:00 AM.")
            if end_time and end_time > timezone.datetime.strptime('23:59', '%H:%M').time():
                raise serializers.ValidationError("Working hours cannot end later than 11:59 PM.")
                
            # Warn about excessively long shifts (more than 16 hours)
            if start_time and end_time:
                from datetime import datetime, timedelta
                start_dt = datetime.combine(timezone.now().date(), start_time)
                end_dt = datetime.combine(timezone.now().date(), end_time)
                
                # Handle overnight shifts
                if end_dt <= start_dt:
                    end_dt += timedelta(days=1)
                    
                duration = end_dt - start_dt
                if duration.total_seconds() > 16 * 3600:  # 16 hours
                    raise serializers.ValidationError("Working hours cannot exceed 16 hours in a single day for safety reasons.")
        
        return attrs

class BreakTimeItemsSerializer(serializers.ModelSerializer):
    """Serializer for individual break time entries"""
    day_of_week_display = serializers.SerializerMethodField()
    
    class Meta:
        model = BreakTimeItems
        fields = ['id', 'day_of_week', 'day_of_week_display', 'start_time', 'end_time', 'description']
        
    def get_day_of_week_display(self, obj):
        """Get formatted day of week display"""
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        return days[obj.day_of_week] if 0 <= obj.day_of_week <= 6 else obj.day_of_week


class BreakTimeSerializer(serializers.ModelSerializer):
    doctor = serializers.SerializerMethodField()  # Add doctor ID field
    doctor_name = serializers.SerializerMethodField()
    day_of_week_display = serializers.SerializerMethodField()
    working_hours_item_details = serializers.SerializerMethodField()
    items = BreakTimeItemsSerializer(many=True, required=False)

    class Meta:
        model = BreakTime
        fields = '__all__'
        
    def get_doctor(self, obj):
        """Get doctor ID"""
        # Try to get doctor from property
        if obj.doctor:
            return obj.doctor.id
            
        # If uses_items, try to get doctor from the first item's working hours
        if obj.uses_items and obj.items.exists():
            first_item = obj.items.first()
            if first_item:
                from .models import WorkingHoursItems
                # Find working hours for this day
                working_hours_item = WorkingHoursItems.objects.filter(
                    day_of_week=first_item.day_of_week
                ).select_related('working_hours__doctor').first()
                
                if working_hours_item and working_hours_item.working_hours.doctor:
                    return working_hours_item.working_hours.doctor.id
        
        return None

    def get_doctor_name(self, obj):
        """Get doctor full name through working hours relationship or items"""
        # Try to get doctor from property
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        
        # If uses_items, try to get doctor from the first item's working hours
        if obj.uses_items and obj.items.exists():
            # For new structure, we need to find any working hours that match the days
            first_item = obj.items.first()
            if first_item:
                from .models import WorkingHoursItems
                # Find working hours for this day
                working_hours_item = WorkingHoursItems.objects.filter(
                    day_of_week=first_item.day_of_week
                ).select_related('working_hours__doctor').first()
                
                if working_hours_item and working_hours_item.working_hours.doctor:
                    doctor = working_hours_item.working_hours.doctor
                    return f"Dr. {doctor.first_name} {doctor.last_name}".strip()
        
        return None

    def get_day_of_week_display(self, obj):
        """Get formatted day of week display from the first item"""
        if obj.uses_items and obj.items.exists():
            first_item = obj.items.first()
            days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            return days[first_item.day_of_week] if 0 <= first_item.day_of_week <= 6 else first_item.day_of_week
        elif obj.day_of_week is not None:
            # Fallback for legacy single break times
            days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            return days[obj.day_of_week] if 0 <= obj.day_of_week <= 6 else obj.day_of_week
        return None
    
    def get_working_hours_item_details(self, obj):
        """Get working hours item details"""
        # Since working_hours_item is commented out in the model, return None for now
        return None
    
    def create(self, validated_data):
        """Create break time with optional items"""
        items_data = validated_data.pop('items', [])
        
        # If items are provided, use the new structure
        if items_data:
            validated_data['uses_items'] = True
            validated_data.pop('start_time', None)  # Remove single break times
            validated_data.pop('end_time', None)
            # Set day_of_week to first item's day (database requires a value)
            if items_data and 'day_of_week' in items_data[0]:
                validated_data['day_of_week'] = items_data[0]['day_of_week']
            else:
                validated_data.pop('day_of_week', None)
            break_time = BreakTime.objects.create(**validated_data)
            
            # Create individual break time items
            for item_data in items_data:
                BreakTimeItems.objects.create(break_time=break_time, **item_data)
        else:
            # Legacy single break time
            validated_data['uses_items'] = False
            break_time = BreakTime.objects.create(**validated_data)
        
        return break_time

    @transaction.atomic
    def update(self, instance, validated_data):
        """Update break time with optional items"""
        items_data = validated_data.pop('items', [])
        
        # Update main break time fields
        for field, value in validated_data.items():
            setattr(instance, field, value)
        
        # Handle items if provided
        if items_data:
            instance.uses_items = True
            instance.start_time = None  # Clear single break times
            instance.end_time = None
            instance.save()
            
            # Clear all existing items first to avoid constraint violations
            instance.items.all().delete()
            
            # Create new items from the provided data
            for item_data in items_data:
                # Remove 'id' from item_data as we're creating fresh items
                item_data_clean = {k: v for k, v in item_data.items() if k != 'id'}
                BreakTimeItems.objects.create(break_time=instance, **item_data_clean)
        else:
            # Legacy single break time update
            instance.uses_items = False
            # Clear items when switching back to legacy mode
            instance.items.all().delete()
            instance.save()
        
        return instance


class DayOffSerializer(serializers.ModelSerializer):
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = DayOff
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return None


class ConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = Config
        fields = '__all__'


class ServiceTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceType
        fields = '__all__'


class AppointmentStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentStatus
        fields = '__all__'


class MedicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medication
        fields = '__all__'


class LabResultItemSerializer(serializers.ModelSerializer):
    lab_result_test_code = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = LabResultItem
        fields = '__all__'

    def get_lab_result_test_code(self, obj):
        """Get the test code from the parent lab result."""
        return obj.lab_result.test_code if obj.lab_result else None

    def get_patient_name(self, obj):
        """Get the patient name from the parent lab result."""
        if obj.lab_result and obj.lab_result.patient:
            return f"{obj.lab_result.patient.first_name} {obj.lab_result.patient.last_name}"
        return None


class PrescriptionSerializer(serializers.ModelSerializer):
    medications = MedicationSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    # Expose patient demographic fields directly for frontend convenience
    patient_address = serializers.SerializerMethodField()
    patient_phone_number = serializers.SerializerMethodField()
    patient_age = serializers.SerializerMethodField()
    patient_gender = serializers.SerializerMethodField()

    class Meta:
        model = Prescription
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_patient_address(self, obj):
        """Get patient address"""
        try:
            return obj.patient.address if obj.patient else None
        except Exception:
            return None

    def get_patient_phone_number(self, obj):
        """Get patient phone number"""
        try:
            return obj.patient.phone_number if obj.patient else None
        except Exception:
            return None

    def get_patient_age(self, obj):
        """Get patient age"""
        try:
            dob = obj.patient.date_of_birth if obj.patient else None
            if dob:
                from datetime import date
                today = date.today()
                return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
            return None
        except Exception:
            return None

    def get_patient_gender(self, obj):
        """Get patient gender"""
        try:
            return obj.patient.gender if obj.patient else None
        except Exception:
            return None

    def to_representation(self, instance):
        """Ensure medications are always included in the response."""
        data = super().to_representation(instance)
        # Force include medications even if empty
        if 'medications' not in data:
            data['medications'] = []
        return data


class LabResultSerializer(serializers.ModelSerializer):
    lab_result_items = LabResultItemSerializer(many=True, read_only=True)
    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()
    doctor_specialization = serializers.SerializerMethodField()
    test_date_display = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()
    abnormal_items_count = serializers.SerializerMethodField()
    # Expose patient demographic fields directly for frontend convenience
    patient_date_of_birth = serializers.SerializerMethodField()
    patient_gender = serializers.SerializerMethodField()
    patient_phone_number = serializers.SerializerMethodField()
    patient_address = serializers.SerializerMethodField()
    patient_age = serializers.SerializerMethodField()
    # Expose hospital information (via doctor -> department -> hospital)
    hospital_name = serializers.SerializerMethodField()
    hospital_description = serializers.SerializerMethodField()
    hospital_address = serializers.SerializerMethodField()
    hospital_email = serializers.SerializerMethodField()
    hospital_phone = serializers.SerializerMethodField()
    hospital_website = serializers.SerializerMethodField()
    hospital = serializers.SerializerMethodField()

    class Meta:
        model = LabResult
        fields = '__all__'

    def get_patient_name(self, obj):
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}"
        return None

    def get_doctor_name(self, obj):
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
        return None

    def get_patient_date_of_birth(self, obj):
        try:
            return obj.patient.date_of_birth if obj.patient else None
        except Exception:
            return None

    def get_patient_gender(self, obj):
        try:
            return obj.patient.gender if obj.patient else None
        except Exception:
            return None

    def get_patient_phone_number(self, obj):
        try:
            return obj.patient.phone_number if obj.patient else None
        except Exception:
            return None

    def get_patient_address(self, obj):
        try:
            return obj.patient.address if obj.patient else None
        except Exception:
            return None

    def get_patient_age(self, obj):
        try:
            dob = obj.patient.date_of_birth if obj.patient else None
            if dob:
                from datetime import date
                today = date.today()
                return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
            return None
        except Exception:
            return None

    # --- Hospital helpers ---
    def _get_hospital(self, obj):
        """Resolve hospital via doctor -> department -> hospital.
        Note: LabResult.doctor is a ForeignKey to User, while Doctor is a
        multi-table subclass of User. Accessing subclass fields (department)
        requires fetching the Doctor instance.
        """
        try:
            # First attempt: resolve hospital via the lab result's doctor (if any)
            doctor_instance = None
            doctor_user = getattr(obj, 'doctor', None)
            if doctor_user:
                # If we already have a Doctor instance attached to the User via inheritance
                # Django provides reverse accessor as lowercase subclass name: user.doctor
                if hasattr(doctor_user, 'doctor'):
                    doctor_instance = getattr(doctor_user, 'doctor', None)
                else:
                    # Fallback: fetch Doctor row by matching the same PK
                    from .models import Doctor
                    try:
                        doctor_instance = Doctor.objects.select_related('department__hospital').get(id=doctor_user.id)
                    except Doctor.DoesNotExist:
                        doctor_instance = None
            if hasattr(doctor_user, 'doctor') and doctor_user.doctor:
                doctor_instance = doctor_user.doctor
            if doctor_instance and doctor_instance.department and doctor_instance.department.hospital:
                return doctor_instance.department.hospital

            # Secondary fallback: infer hospital from patient's most recent appointment (like MedicalRecordSerializer)
            try:
                recent_appointment = obj.patient.patient_appointments.select_related('doctor').order_by('-date', '-start_time').first()
                if recent_appointment and recent_appointment.doctor:
                    # Try direct department on user
                    if hasattr(recent_appointment.doctor, 'department') and recent_appointment.doctor.department and recent_appointment.doctor.department.hospital:
                        return recent_appointment.doctor.department.hospital
                    # Otherwise resolve Doctor subclass
                    from .models import Doctor as DoctorModel
                    try:
                        appt_doctor = DoctorModel.objects.select_related('department__hospital').get(id=recent_appointment.doctor.id)
                        if appt_doctor.department and appt_doctor.department.hospital:
                            return appt_doctor.department.hospital
                    except DoctorModel.DoesNotExist:
                        pass
            except Exception:
                pass

            # Final fallback: use a default active hospital if present
            from .models import Hospital
            default_hospital = Hospital.objects.filter(is_active=True).first()
            if default_hospital:
                return default_hospital
        except Exception:
            pass
        return None

    def get_hospital_name(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.name if hospital else None

    def get_hospital_description(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.description if hospital else None

    def get_hospital_address(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.address if hospital else None

    def get_hospital_email(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.email if hospital else None

    def get_hospital_phone(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.phone if hospital else None

    def get_hospital_website(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.website if hospital else None

    def get_hospital(self, obj):
        """Return full hospital object like in MedicalRecordSerializer"""
        try:
            hospital = self._get_hospital(obj)
            if hospital:
                return HospitalSerializer(hospital).data
            return None
        except Exception:
            return None

    def get_doctor_specialization(self, obj):
        """Get doctor specialization"""
        if obj.doctor and hasattr(obj.doctor, 'specialization'):
            return obj.doctor.specialization
        try:
            from .models import Doctor
            doctor = Doctor.objects.get(id=obj.doctor.id)
            return doctor.specialization if doctor.specialization else None
        except:
            return None

    def get_test_date_display(self, obj):
        """Get formatted test date"""
        if obj.created_at:
            return obj.created_at.strftime('%Y-%m-%d %H:%M')
        return None

    def get_total_items(self, obj):
        """Get total number of lab result items"""
        return obj.lab_result_items.count()

    def get_abnormal_items_count(self, obj):
        """Get count of abnormal results"""
        return obj.lab_result_items.filter(is_abnormal=True).count()

    def to_representation(self, instance):
        """Ensure lab_result_items are always included in the response."""
        data = super().to_representation(instance)
        # Force include lab_result_items even if empty
        if 'lab_result_items' not in data:
            data['lab_result_items'] = []
        return data


class BillingItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = BillingItem
        fields = ['id', 'billing', 'description', 'code', 'quantity', 'unit_price', 'discount', 'tax_rate', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class BillingSerializer(serializers.ModelSerializer):
    # Expose items as read-only list to mirror simple CRUD pattern
    items = BillingItemSerializer(many=True, read_only=True)
    hospital_details = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    patient_address = serializers.SerializerMethodField()
    patient_phone = serializers.SerializerMethodField()
    patient_email = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = Billing
        fields = '__all__'
        read_only_fields = ['id', 'amount', 'bill_number', 'paid_amount', 'outstanding_amount', 'created_at', 'updated_at']

    def get_hospital_details(self, obj):
        """Get hospital details from the first available hospital"""
        try:
            hospital = Hospital.objects.filter(is_active=True).first()
            if hospital:
                return HospitalSerializer(hospital).data
        except Exception:
            pass
        return None

    def get_patient_name(self, obj):
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return None

    def get_patient_address(self, obj):
        if obj.patient:
            return obj.patient.address
        return None

    def get_patient_phone(self, obj):
        if obj.patient:
            return obj.patient.phone_number
        return None

    def get_patient_email(self, obj):
        if obj.patient:
            return obj.patient.email
        return None

    def get_doctor_name(self, obj):
        if obj.appointment and obj.appointment.doctor:
            return f"Dr. {obj.appointment.doctor.first_name} {obj.appointment.doctor.last_name}".strip()
        return None


class PaymentSerializer(serializers.ModelSerializer):
    processed_by_name = serializers.SerializerMethodField()
    billing_patient_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = '__all__'

    def get_processed_by_name(self, obj):
        """Get processor full name"""
        if obj.processed_by:
            return f"{obj.processed_by.first_name} {obj.processed_by.last_name}".strip()
        return None

    def get_billing_patient_name(self, obj):
        """Get patient name from billing"""
        if obj.billing and obj.billing.patient:
            return f"{obj.billing.patient.first_name} {obj.billing.patient.last_name}".strip()
        return None


class InsuranceProviderSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = InsuranceProvider
        fields = '__all__'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return None


class RecurringAppointmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecurringAppointment
        fields = '__all__'


class AppointmentWaitlistSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentWaitlist
        fields = '__all__'


class VitalSignSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    bmi = serializers.SerializerMethodField()
    measurement_date_display = serializers.SerializerMethodField()

    class Meta:
        model = VitalSign
        fields = '__all__'

    def get_recorded_by_name(self, obj):
        """Get name of person who recorded the vital signs"""
        if obj.recorded_by:
            return f"{obj.recorded_by.first_name} {obj.recorded_by.last_name}".strip()
        return 'Medical Staff'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_bmi(self, obj):
        """Calculate BMI if height and weight are available"""
        if obj.weight and obj.height:
            try:
                height_m = float(obj.height)
                weight_kg = float(obj.weight)
                if height_m > 0:
                    bmi = weight_kg / (height_m ** 2)
                    return round(bmi, 1)
            except (ValueError, ZeroDivisionError):
                pass
        return None

    def get_measurement_date_display(self, obj):
        """Get formatted measurement date"""
        if obj.measurement_date:
            return obj.measurement_date.strftime('%Y-%m-%d %H:%M')
        return None


# Import additional models for nested serializers
from .models import (
    User, Doctor, Patient, Employee, Appointment, Hospital, Department,
    WorkingHours, BreakTime, DayOff, Config, ServiceType, AppointmentStatus,
    Prescription, Medication, LabResult, LabResultItem, Billing, BillingItem, Payment,
    InsuranceProvider, RecurringAppointment, AppointmentWaitlist,
    VitalSign, PatientAllergy, PatientAllergyItem, SurgicalHistory, SurgicalHistoryItem,
    ChronicCondition, ChronicConditionItem, FamilyMedicalHistory, FamilyMedicalHistoryItem
)

class PatientAllergyItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientAllergyItem
        fields = '__all__'

class PatientAllergySerializer(serializers.ModelSerializer):
    allergy_items = PatientAllergyItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_allergies = serializers.SerializerMethodField()
    severe_allergies_count = serializers.SerializerMethodField()

    class Meta:
        model = PatientAllergy
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_allergies(self, obj):
        """Get total number of allergy items"""
        return obj.allergy_items.count()

    def get_severe_allergies_count(self, obj):
        """Get count of severe allergies"""
        return obj.allergy_items.filter(severity='severe').count()

    def to_representation(self, instance):
        """Ensure items are always included in the response."""
        data = super().to_representation(instance)
        # Force include items even if empty
        if 'allergy_items' not in data:
            data['allergy_items'] = []
        return data

class SurgicalHistoryItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurgicalHistoryItem
        fields = '__all__'

    def validate(self, attrs):
        """Custom validation for surgical history items."""
        # Ensure surgical_history exists if provided
        if 'surgical_history' in attrs and attrs['surgical_history']:
            try:
                if hasattr(attrs['surgical_history'], 'id'):
                    SurgicalHistory.objects.get(id=attrs['surgical_history'].id)
                else:
                    SurgicalHistory.objects.get(id=attrs['surgical_history'])
            except SurgicalHistory.DoesNotExist:
                raise serializers.ValidationError({'surgical_history': 'Surgical history does not exist.'})

        return attrs

class SurgicalHistorySerializer(serializers.ModelSerializer):
    items = SurgicalHistoryItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_surgeries = serializers.SerializerMethodField()
    recent_surgery = serializers.SerializerMethodField()

    class Meta:
        model = SurgicalHistory
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_surgeries(self, obj):
        """Get total number of surgeries"""
        return obj.items.count()

    def get_recent_surgery(self, obj):
        """Get most recent surgery date"""
        recent_item = obj.items.order_by('-procedure_date').first()
        if recent_item and recent_item.procedure_date:
            return recent_item.procedure_date.strftime('%Y-%m-%d')
        return None

    def validate(self, attrs):
        """Custom validation for surgical history."""
        # Ensure patient exists if provided
        if 'patient' in attrs and attrs['patient']:
            try:
                Patient.objects.get(id=attrs['patient'].id)
            except Patient.DoesNotExist:
                raise serializers.ValidationError({'patient': 'Patient does not exist.'})

        return attrs

    def to_representation(self, instance):
        """Ensure items are always included in the response."""
        data = super().to_representation(instance)
        # Force include items even if empty
        if 'items' not in data:
            data['items'] = []
        return data

class ChronicConditionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChronicConditionItem
        fields = '__all__'

class ChronicConditionSerializer(serializers.ModelSerializer):
    items = ChronicConditionItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_conditions = serializers.SerializerMethodField()
    severe_conditions_count = serializers.SerializerMethodField()

    class Meta:
        model = ChronicCondition
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_conditions(self, obj):
        """Get total number of chronic conditions"""
        return obj.items.count()

    def get_severe_conditions_count(self, obj):
        """Get count of severe conditions"""
        return obj.items.filter(severity='severe').count()

class FamilyMedicalHistoryItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FamilyMedicalHistoryItem
        fields = '__all__'

class FamilyMedicalHistorySerializer(serializers.ModelSerializer):
    items = FamilyMedicalHistoryItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()
    deceased_count = serializers.SerializerMethodField()

    class Meta:
        model = FamilyMedicalHistory
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_items(self, obj):
        """Get total number of family history items"""
        return obj.items.count()

    def get_deceased_count(self, obj):
        """Get count of deceased family members"""
        return obj.items.filter(is_deceased=True).count()


class AppointmentRescheduleSerializer(serializers.Serializer):
    """Serializer for rescheduling an appointment."""
    date = serializers.DateField(required=True)
    start_time = serializers.TimeField(required=True)
    end_time = serializers.TimeField(required=True)

    def validate(self, attrs):
        start = attrs['start_time']
        end = attrs['end_time']
        if start >= end:
            raise serializers.ValidationError({'end_time': ['End time must be after start time.']})
        return attrs


class MedicalRecordSerializer(serializers.ModelSerializer):
    """Comprehensive medical record serializer with all related medical data"""
    age = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    appointments = serializers.SerializerMethodField()
    prescriptions = serializers.SerializerMethodField()
    lab_results = serializers.SerializerMethodField()
    allergies = serializers.SerializerMethodField()
    chronic_conditions = serializers.SerializerMethodField()
    surgical_history = serializers.SerializerMethodField()
    family_history = serializers.SerializerMethodField()
    vital_signs = serializers.SerializerMethodField()
    insurance_provider = serializers.SerializerMethodField()
    doctors = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            'id', 'email', 'first_name', 'last_name', 'date_of_birth', 'blood_type', 'phone_number', 'address', 'gender',
            'emergency_contact', 'social_security_number', 'allergies', 'medical_history', 'age', 'full_name',
            'appointments', 'prescriptions', 'lab_results', 'chronic_conditions', 'surgical_history', 
            'family_history', 'vital_signs', 'insurance_provider', 'doctors', 'created_at', 'updated_at'
        ]

    def get_full_name(self, obj):
        """Get patient's full name"""
        return f"{obj.first_name} {obj.last_name}".strip()

    def get_age(self, obj):
        """Calculate patient's age from date of birth"""
        if obj.date_of_birth:
            from datetime import date
            today = date.today()
            return today.year - obj.date_of_birth.year - ((today.month, today.day) < (obj.date_of_birth.month, obj.date_of_birth.day))
        return None

    def get_appointments(self, obj):
        """Get patient's appointments"""
        appointments = obj.patient_appointments.select_related('doctor', 'service_type').order_by('-date', '-start_time')
        return [{
            'id': apt.id,
            'date': apt.date,
            'start_time': apt.start_time,
            'end_time': apt.end_time,
            'start_time_display': apt.start_time.strftime('%I:%M %p') if apt.start_time else None,
            'end_time_display': apt.end_time.strftime('%I:%M %p') if apt.end_time else None,
            'doctor_name': f"{apt.doctor.first_name} {apt.doctor.last_name}" if apt.doctor else None,
            'doctor_specialization': self._get_doctor_specialization(apt.doctor),
            'service_type_name': apt.service_type.name if apt.service_type else None,
            'status_display': apt.get_status_display() if hasattr(apt, 'get_status_display') else str(apt.status),
            'status': str(apt.status) if apt.status else None,
            'location': getattr(apt, 'location', None),
            'additional_info': getattr(apt, 'additional_info', None),
            'duration': getattr(apt, 'duration', None),
            'priority': getattr(apt, 'priority', 'normal'),
        } for apt in appointments]

    def get_prescriptions(self, obj):
        """Get patient's prescriptions"""
        prescriptions = obj.patient_prescriptions.select_related('doctor').prefetch_related('medications').order_by('-prescription_date')
        return [{
            'id': rx.id,
            'prescription_number': rx.prescription_number,
            'prescription_date': rx.prescription_date,
            'doctor_name': f"{rx.doctor.first_name} {rx.doctor.last_name}" if rx.doctor else None,
            'is_active': getattr(rx, 'is_active', True),
            'is_repeatable': getattr(rx, 'is_repeatable', False),
            'medications': [{
                'id': med.id,
                'medication': med.medication,
                'dosage': med.dosage,
                'frequency': med.frequency,
                'duration_days': med.duration_days,
                'start_date': med.start_date,
                'instructions': med.instructions,
                'is_active': getattr(med, 'is_active', True),
                'is_chronic': getattr(med, 'is_chronic', False),
            } for med in rx.medications.all()]
        } for rx in prescriptions]

    def get_lab_results(self, obj):
        """Get patient's lab results"""
        lab_results = obj.patient_lab_results.select_related('doctor').prefetch_related('lab_result_items').order_by('-created_at')
        return [{
            'id': lab.id,
            'test_code': lab.test_code,
            'created_at': lab.created_at,
            'doctor_name': f"{lab.doctor.first_name} {lab.doctor.last_name}" if lab.doctor else None,
            'lab_result_items': [{
                'id': item.id,
                'test_name': item.test_name,
                'test_code': getattr(item, 'test_code', None),
                'test_category': getattr(item, 'test_category', None),
                'result': item.result,
                'unit': item.unit,
                'reference_range': item.reference_range,
                'is_abnormal': getattr(item, 'is_abnormal', False),
                'status': str(item.status) if item.status else None,
                'ordered_at': getattr(item, 'ordered_at', None),
                'tested_at': getattr(item, 'tested_at', None),
                'reported_at': getattr(item, 'reported_at', None),
                'notes': item.notes,
                'technician_notes': getattr(item, 'technician_notes', None),
                'lab_number': getattr(item, 'lab_number', None),
            } for item in lab.lab_result_items.all()]
        } for lab in lab_results]

    def get_allergies(self, obj):
        """Get patient's allergies"""
        allergies = obj.patient_allergies.select_related('doctor').prefetch_related('allergy_items').order_by('-created_at')
        return [{
            'id': allergy.id,
            'created_at': allergy.created_at,
            'doctor_name': f"{allergy.doctor.first_name} {allergy.doctor.last_name}" if allergy.doctor else None,
            'allergy_items': [{
                'id': item.id,
                'allergen': item.allergy_name,
                'allergy_type': item.allergy_type,
                'reaction': item.reaction_description,
                'severity': item.severity,
                'onset_date': item.date_discovered,
                'is_active': item.is_active,
                'notes': item.notes,
            } for item in allergy.allergy_items.all()]
        } for allergy in allergies]

    def get_chronic_conditions(self, obj):
        """Get patient's chronic conditions"""
        conditions = obj.chronic_conditions.select_related('doctor').prefetch_related('items').order_by('-created_at')
        return [{
            'id': condition.id,
            'created_at': condition.created_at,
            'doctor_name': f"{condition.doctor.first_name} {condition.doctor.last_name}" if condition.doctor else None,
            'items': [{
                'id': item.id,
                'condition_name': item.condition_name,
                'diagnosis_date': item.diagnosis_date,
                'managing_doctor': item.managing_doctor,
                'severity': item.severity,
                'current_treatment': item.current_treatment,
                'last_review_date': item.last_review_date,
                'next_review_date': item.next_review_date,
                'notes': item.notes,
            } for item in condition.items.all()]
        } for condition in conditions]

    def get_surgical_history(self, obj):
        """Get patient's surgical history"""
        surgeries = obj.surgical_histories.select_related('doctor').prefetch_related('items').order_by('-created_at')
        return [{
            'id': surgery.id,
            'created_at': surgery.created_at,
            'doctor_name': f"{surgery.doctor.first_name} {surgery.doctor.last_name}" if surgery.doctor else None,
            'items': [{
                'id': item.id,
                'procedure_date': item.procedure_date,
                'hospital': item.hospital,
                'surgeon': item.surgeon,
                'indication': item.indication,
                'complications': item.complications,
                'outcome': item.outcome,
                'notes': item.notes,
            } for item in surgery.items.all()]
        } for surgery in surgeries]

    def get_family_history(self, obj):
        """Get patient's family history"""
        family_history = obj.family_histories.select_related('doctor').prefetch_related('items').order_by('-created_at')
        return [{
            'id': history.id,
            'created_at': history.created_at,
            'doctor_name': f"{history.doctor.first_name} {history.doctor.last_name}" if history.doctor else None,
            'items': [{
                'id': item.id,
                'relationship': item.relationship,
                'condition': item.condition,
                'age_of_onset': item.age_of_onset,
                'is_deceased': item.is_deceased,
                'cause_of_death': item.cause_of_death,
                'notes': item.notes,
            } for item in history.items.all()]
        } for history in family_history]

    def get_vital_signs(self, obj):
        """Get patient's vital signs"""
        vital_signs = obj.vital_signs.order_by('-measurement_date')
        return [{
            'id': vs.id,
            'measurement_date': vs.measurement_date,
            'systolic_bp': vs.blood_pressure_systolic,
            'diastolic_bp': vs.blood_pressure_diastolic,
            'heart_rate': vs.heart_rate,
            'temperature': vs.temperature,
            'respiratory_rate': vs.respiratory_rate,
            'oxygen_saturation': vs.oxygen_saturation,
            'weight': vs.weight,
            'height': vs.height,
            'is_abnormal': vs.is_abnormal,
            'recorded_by_name': f"{vs.recorded_by.first_name} {vs.recorded_by.last_name}" if vs.recorded_by else None,
            'notes': vs.notes,
        } for vs in vital_signs]

    def get_insurance_provider(self, obj):
        """Get patient's insurance information"""
        # Get the most recent active insurance policy
        insurance_policies = obj.insurance_policies.all()
        if insurance_policies:
            # Get the most recent policy or active one
            from datetime import date
            today = date.today()
            active_policies = [p for p in insurance_policies if p.valid_from <= today <= p.valid_until]
            
            if active_policies:
                insurance = active_policies[0]  # Take the first active policy
            else:
                insurance = insurance_policies.first()  # Take the most recent policy
            
            if insurance:
                return {
                    'id': insurance.id,
                    'insurance_company': insurance.insurance_company,
                    'policy_number': insurance.policy_number,
                    'valid_from': insurance.valid_from,
                    'valid_until': insurance.valid_until,
                    'coverage_percentage': insurance.coverage_percentage,
                    'max_coverage_amount': insurance.max_coverage_amount,
                    'is_valid_now': insurance.valid_from <= today <= insurance.valid_until,
                }
        return None

    def get_doctors(self, obj):
        """Get all doctors associated with this patient"""
        doctor_ids = set()
        
        # From appointments
        for apt in obj.patient_appointments.select_related('doctor'):
            if apt.doctor:
                doctor_ids.add(apt.doctor.id)
        
        # From prescriptions
        for rx in obj.patient_prescriptions.select_related('doctor'):
            if rx.doctor:
                doctor_ids.add(rx.doctor.id)
        
        # From lab results
        for lab in obj.patient_lab_results.select_related('doctor'):
            if lab.doctor:
                doctor_ids.add(lab.doctor.id)
        
        if doctor_ids:
            from .models import Doctor
            try:
                doctors = Doctor.objects.filter(id__in=doctor_ids).select_related('department')
                return [{
                    'id': doc.id,
                    'first_name': doc.first_name,
                    'last_name': doc.last_name,
                    'specialization': doc.specialization,
                    'phone_number': doc.phone_number,
                    'department_name': doc.department.name if doc.department else None,
                } for doc in doctors]
            except Exception:
                # Fallback: get basic info from User objects
                from .models import User
                doctors = User.objects.filter(id__in=doctor_ids, role='doctor')
                return [{
                    'id': doc.id,
                    'first_name': doc.first_name,
                    'last_name': doc.last_name,
                    'specialization': None,
                    'phone_number': doc.phone_number,
                    'department_name': None,
                } for doc in doctors]
        return []

    def _get_doctor_specialization(self, doctor):
        """Helper to safely get doctor specialization"""
        if doctor and doctor.role == 'doctor':
            try:
                from .models import Doctor
                doctor_obj = Doctor.objects.get(id=doctor.id)
                return doctor_obj.specialization
            except Exception:
                pass
        return None


    def to_representation(self, instance):
        """Override to add debugging and ensure all data is properly serialized"""
        logger.debug(f"Serializing medical record for patient: {instance.id}")
        try:
            ret = super().to_representation(instance)
            logger.debug(f"Successfully serialized medical record for patient: {instance.id}")
            return ret
        except Exception as e:
            logger.error(f"Error serializing medical record for patient {instance.id}: {str(e)}")
            raise


# Password Reset Serializers
class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        try:
            user = User.objects.get(email=value)
            if not user.is_active:
                raise serializers.ValidationError("User account is disabled.")
        except User.DoesNotExist:
            raise serializers.ValidationError("No user found with this email address.")
        return value

    def save(self):
        email = self.validated_data['email']
        user = User.objects.get(email=email)
        
        # Generate reset token
        token = SecurityManager.generate_password_reset_token(user.id)
        
        # Send email (for local testing, this will go to console)
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
        
        subject = 'Password Reset Request - MediCore'
        message = f"""
Hello {user.first_name or user.email},

You have requested to reset your password for your MediCore account.

Click the link below to reset your password:
{reset_url}

This link will expire in 1 hour.

If you did not request this password reset, please ignore this email.

Best regards,
MediCore Team
        """
        
        try:
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [email],
                fail_silently=False,
            )
            logger.info(f"Password reset email sent to {email}")
        except Exception as e:
            logger.error(f"Failed to send password reset email to {email}: {str(e)}")
            raise serializers.ValidationError("Failed to send reset email. Please try again later.")
        
        return user


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate_token(self, value):
        user_id = SecurityManager.verify_password_reset_token(value)
        if not user_id:
            raise serializers.ValidationError("Invalid or expired reset token.")
        
        try:
            user = User.objects.get(id=user_id)
            if not user.is_active:
                raise serializers.ValidationError("User account is disabled.")
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid reset token.")
        
        return value

    def validate(self, attrs):
        password = attrs.get('password')
        confirm_password = attrs.get('confirm_password')
        
        if password != confirm_password:
            raise serializers.ValidationError({"confirm_password": "Passwords don't match."})
        
        # Validate password strength
        try:
            validate_password(password)
        except ValidationError as e:
            raise serializers.ValidationError({"password": e.messages})
        
        return attrs

    def save(self):
        token = self.validated_data['token']
        password = self.validated_data['password']
        
        # Get user from token
        user_id = SecurityManager.verify_password_reset_token(token)
        user = User.objects.get(id=user_id)
        
        # Update password
        user.set_password(password)
        user.save()
        
        # Invalidate the reset token
        SecurityManager.invalidate_password_reset_token(token)
        
        logger.info(f"Password reset successful for user {user.email}")
        return user
