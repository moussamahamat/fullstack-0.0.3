from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django.core.exceptions import ValidationError
from django.conf import settings
from datetime import datetime, timedelta, time, date
from decimal import Decimal
from django.db import transaction
from django.dispatch import receiver
from django.db.models.signals import post_save, post_delete, pre_delete
from django.contrib.auth.hashers import make_password, check_password
from django.core.cache import cache
from .security import SecurityManager
import logging

logger = logging.getLogger(__name__)


class TimestampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True

class Hospital(TimestampedModel):
    name = models.CharField(max_length=255, verbose_name="Hospital Name", unique=True)
    description = models.TextField(blank=True, null=True, verbose_name="Description")
    address = models.CharField(max_length=255, verbose_name="Address")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Phone Number")
    website = models.URLField(blank=True, null=True, verbose_name="Website")
    email = models.EmailField(blank=True, null=True, verbose_name="Contact Email")
    is_active = models.BooleanField(default=True, verbose_name="Active")

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "Hospital"
        verbose_name_plural = "Hospitals"
        ordering = ['-created_at']


class Department(TimestampedModel):
    hospital = models.ForeignKey(Hospital, related_name='departments', on_delete=models.CASCADE)
    name = models.CharField(max_length=255, verbose_name="Department Name")
    description = models.TextField(blank=True, null=True, verbose_name="Description")
    is_active = models.BooleanField(default=True, verbose_name="Active")
    headed_department = models.ForeignKey( 'User', related_name='headed_departments', on_delete=models.SET_NULL, null=True, blank=True, limit_choices_to={'role__in': ['admin', 'employee', 'doctor']}, verbose_name="Head of Department" )

    class Meta:
        unique_together = ('hospital', 'name')
        verbose_name = "Department"
        verbose_name_plural = "Departments"
        ordering = ['-created_at']

    def clean(self):
        if self.headed_department and self.headed_department.role == 'patient':
            raise ValidationError("Head of department cannot be a user with patient role.")
        if self.headed_department and self.headed_department.role == 'doctor' and hasattr(self.headed_department, 'doctor') and self.headed_department.doctor.department != self:
            raise ValidationError("Head of department, if a doctor, must be assigned to this department.")

    def __str__(self):
        return f'{self.name} - {self.hospital.name}'


class ServiceType(TimestampedModel):
    """Service types with specific durations and pricing"""
    department = models.ForeignKey(Department, related_name='service_types', on_delete=models.CASCADE)
    name = models.CharField(max_length=255, verbose_name="Service Name")
    description = models.TextField(blank=True, null=True, verbose_name="Description")
    duration_minutes = models.PositiveIntegerField(verbose_name="Duration (minutes)")
    base_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Base Price")
    is_active = models.BooleanField(default=True, verbose_name="Active")
    requires_preparation = models.BooleanField(default=False, verbose_name="Requires Preparation")
    preparation_time_minutes = models.PositiveIntegerField(default=0, verbose_name="Preparation Time (minutes)")

    class Meta:
        unique_together = ('department', 'name')
        verbose_name = "Service Type"
        verbose_name_plural = "Service Types"
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.name} - {self.department.name} ({self.duration_minutes}min)'


class UserManager(BaseUserManager):
    def create_user(self, email, first_name, last_name, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")

        # Validate password strength
        if password:
            validation = SecurityManager.validate_password_strength(password)
            if not validation['is_valid']:
                raise ValidationError(f"Password validation failed: {', '.join(validation['errors'])}")

        email = self.normalize_email(email)

        # Sanitize input fields
        first_name = SecurityManager.sanitize_input(first_name)
        last_name = SecurityManager.sanitize_input(last_name)

        user = self.model(email=email, first_name=first_name, last_name=last_name, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, first_name, last_name, password=None, **extra_fields):
        user = self.create_user(email, first_name, last_name, password, **extra_fields)
        user.is_staff = True
        user.is_superuser = True
        user.save(using=self._db)
        return user


class User(AbstractBaseUser, PermissionsMixin, TimestampedModel):
    ROLE_CHOICES = [
        ('patient', 'Patient'),
        ('admin', 'Admin'),
        ('employee', 'Employee'),
        ('doctor', 'Doctor'),
        ('nurse', 'Nurse'),
        ('secretary', 'Secretary'),
    ]

    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('Other', 'Other'),
    ]

    email = models.EmailField(unique=True, verbose_name="Email Address")
    first_name = models.CharField(max_length=30, verbose_name="First Name")
    last_name = models.CharField(max_length=30, verbose_name="Last Name")
    role = models.CharField(max_length=30, choices=ROLE_CHOICES, verbose_name="Role")
    address = models.TextField(blank=True, null=True, verbose_name="Address")
    gender = models.CharField(max_length=6, choices=GENDER_CHOICES, default='Male')
    phone_number = models.CharField(max_length=25, blank=True, null=True, verbose_name="Phone Number")
    date_of_birth = models.DateField(null=True, blank=True, verbose_name="Date of Birth")
    # Add department for all user types (secretaries, etc.) - but avoid conflicts with specialized models
    general_department = models.ForeignKey('Department', related_name='general_staff', on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Department")

    is_staff = models.BooleanField(default=False, verbose_name="Staff Status")
    is_active = models.BooleanField(default=True, verbose_name="Active")
    is_superuser = models.BooleanField(default=False, verbose_name="Superuser status")

    # Security fields
    password_changed_at = models.DateTimeField(auto_now_add=True, verbose_name="Password Last Changed")
    failed_login_attempts = models.PositiveIntegerField(default=0, verbose_name="Failed Login Attempts")
    account_locked_until = models.DateTimeField(null=True, blank=True, default=None, verbose_name="Account Locked Until")
    last_login_ip = models.GenericIPAddressField(null=True, blank=True, verbose_name="Last Login IP")
    security_question = models.CharField(max_length=255, blank=True, null=True, verbose_name="Security Question")
    security_answer_hash = models.CharField(max_length=255, blank=True, null=True, verbose_name="Security Answer Hash")
    two_factor_enabled = models.BooleanField(default=False, verbose_name="Two Factor Authentication Enabled")
    two_factor_secret = models.CharField(max_length=32, blank=True, null=True, verbose_name="2FA Secret")
    email_verified = models.BooleanField(default=False, verbose_name="Email Verified")
    email_verification_token = models.CharField(max_length=255, blank=True, null=True, verbose_name="Email Verification Token")
    password_reset_token = models.CharField(max_length=255, blank=True, null=True, verbose_name="Password Reset Token")
    password_reset_expires = models.DateTimeField(null=True, blank=True, verbose_name="Password Reset Expires")

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name', 'role']

    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.get_role_display()}"

    def is_doctor(self):
        return self.role == 'doctor'

    def is_patient(self):
        return self.role == 'patient'

    def is_employee(self):
        return self.role == 'employee'

    def is_secretary(self):
        return self.role == 'secretary'

    def is_account_locked(self):
        """Check if account is currently locked"""
        if self.account_locked_until:
            return timezone.now() < self.account_locked_until
        return False

    def lock_account(self, duration_minutes=15):
        """Lock account for specified duration"""
        self.account_locked_until = timezone.now() + timedelta(minutes=duration_minutes)
        self.save(update_fields=['account_locked_until'])

    def unlock_account(self):
        """Unlock account"""
        self.account_locked_until = None
        self.failed_login_attempts = 0
        self.save(update_fields=['account_locked_until', 'failed_login_attempts'])

    def increment_failed_login(self):
        """Increment failed login attempts"""
        self.failed_login_attempts += 1
        if self.failed_login_attempts >= 5:
            self.lock_account()
        self.save(update_fields=['failed_login_attempts'])

    def reset_failed_login_attempts(self):
        """Reset failed login attempts on successful login"""
        self.failed_login_attempts = 0
        self.save(update_fields=['failed_login_attempts'])

    def set_password(self, raw_password):
        """Override to track password changes and validate strength"""
        if raw_password:
            validation = SecurityManager.validate_password_strength(raw_password)
            if not validation['is_valid']:
                raise ValidationError(f"Password validation failed: {', '.join(validation['errors'])}")

        super().set_password(raw_password)
        self.password_changed_at = timezone.now()

    def save(self, *args, **kwargs):
        # Sanitize text fields
        self.first_name = SecurityManager.sanitize_input(self.first_name)
        self.last_name = SecurityManager.sanitize_input(self.last_name)
        if self.address:
            self.address = SecurityManager.sanitize_input(self.address)

        super().save(*args, **kwargs)

    class Meta:
        verbose_name = "User"
        verbose_name_plural = "Users"
        ordering = ['-created_at']


class Doctor(User):
    specialization = models.CharField(max_length=100, verbose_name="Specialization")
    license_number = models.CharField(max_length=50, verbose_name="License Number", unique=True)
    department = models.ForeignKey(Department, related_name='doctors', on_delete=models.CASCADE, null=True, blank=True)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'), verbose_name="Consultation Fee")
    years_of_experience = models.PositiveIntegerField(default=0, verbose_name="Years of Experience")
    qualifications = models.TextField(blank=True, null=True, verbose_name="Educational Qualifications")

    class Meta:
        verbose_name = "Doctor"
        verbose_name_plural = "Doctors"
        ordering = ['-created_at']

    def __str__(self):
        return f"Dr. {self.first_name} {self.last_name}"

    def save(self, *args, **kwargs):
        self.role = 'doctor'
        super().save(*args, **kwargs)


class Patient(User):
    social_security_number = models.CharField(max_length=50, blank=True, null=True, verbose_name="Social Security Number", unique=True)
    emergency_contact = models.CharField(max_length=20, blank=True, null=True, verbose_name="Emergency Contact")
    blood_type = models.CharField(max_length=5, blank=True, null=True, verbose_name="Blood Type")
    allergies = models.TextField(blank=True, null=True, verbose_name="Known Allergies")
    medical_history = models.TextField(blank=True, null=True, verbose_name="Medical History")
    primary_care_physician = models.ForeignKey(
        'User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        limit_choices_to={'role': 'doctor'},
        related_name='patients_as_primary_care',
        verbose_name="Primary Care Physician"
    )

    class Meta:
        verbose_name = "Patient"
        verbose_name_plural = "Patients"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    def save(self, *args, **kwargs):
        self.role = 'patient'
        # Convert empty social security number to None to avoid unique constraint issues
        if self.social_security_number == '':
            self.social_security_number = None
        super().save(*args, **kwargs)


class Employee(User):
    employee_id = models.CharField(max_length=50, verbose_name="Employee ID", unique=True)
    job_title = models.CharField(max_length=50, verbose_name="Job Title")
    department = models.ForeignKey(Department, related_name='employees', on_delete=models.CASCADE)
    salary = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True, verbose_name="Salary")
    hire_date = models.DateField(auto_now_add=True, verbose_name="Hire Date")

    class Meta:
        verbose_name = "Employee"
        verbose_name_plural = "Employees"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    def save(self, *args, **kwargs):
        self.role = 'employee'
        super().save(*args, **kwargs)


class Nurse(User):
    CERTIFICATION_CHOICES = [
        ('RN', 'Registered Nurse'),
        ('LPN', 'Licensed Practical Nurse'),
        ('CNA', 'Certified Nursing Assistant'),
        ('NP', 'Nurse Practitioner'),
        ('CNS', 'Clinical Nurse Specialist'),
    ]
    
    SHIFT_CHOICES = [
        ('day', 'Day Shift'),
        ('night', 'Night Shift'),
        ('weekend', 'Weekend Shift'),
        ('rotating', 'Rotating Shift'),
    ]
    
    nursing_license_number = models.CharField(max_length=50, verbose_name="Nursing License Number", unique=True)
    certification_level = models.CharField(max_length=10, choices=CERTIFICATION_CHOICES, verbose_name="Certification Level")
    specialization = models.CharField(max_length=100, blank=True, null=True, verbose_name="Specialization")
    department = models.ForeignKey(Department, related_name='nurses', on_delete=models.CASCADE, null=True, blank=True)
    shift_preference = models.CharField(max_length=10, choices=SHIFT_CHOICES, default='day', verbose_name="Shift Preference")
    years_of_experience = models.PositiveIntegerField(default=0, verbose_name="Years of Experience")
    certification_expiry_date = models.DateField(blank=True, null=True, verbose_name="Certification Expiry Date")
    qualifications = models.TextField(blank=True, null=True, verbose_name="Additional Qualifications")

    class Meta:
        verbose_name = "Nurse"
        verbose_name_plural = "Nurses"
        ordering = ['-created_at']

    def __str__(self):
        return f"Nurse {self.first_name} {self.last_name}"

    def save(self, *args, **kwargs):
        self.role = 'nurse'
        super().save(*args, **kwargs)


class WorkingHours(TimestampedModel):
    DAY_OF_WEEK_CHOICES = [
        (0, 'Monday'),
        (1, 'Tuesday'),
        (2, 'Wednesday'),
        (3, 'Thursday'),
        (4, 'Friday'),
        (5, 'Saturday'),
        (6, 'Sunday'),
    ]
    
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='working_hours',
        limit_choices_to={'role__in': ['admin', 'doctor', 'nurse', 'employee']}
    )
    is_active = models.BooleanField(default=True, verbose_name="Active")

    def clean(self):
        if self.doctor and self.doctor.role not in ['admin', 'doctor', 'nurse', 'employee']:
            raise ValidationError("Working hours can only be assigned to employees (admin, doctor, nurse, employee).")

    def __str__(self):
        return f"{self.doctor.first_name} {self.doctor.last_name} - Working Hours"


class WorkingHoursItems(TimestampedModel):
    working_hours = models.ForeignKey(
        WorkingHours,
        on_delete=models.CASCADE,
        related_name='items'
    )
    day_of_week = models.IntegerField(choices=WorkingHours.DAY_OF_WEEK_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        unique_together = ('working_hours', 'day_of_week')
        verbose_name = "Working Hours Item"
        verbose_name_plural = "Working Hours Items"
        ordering = ['-id']

    def clean(self):
        if self.start_time >= self.end_time:
            raise ValidationError("Start time must be before end time.")

    def __str__(self):
        return f"{self.get_day_of_week_display()}: {self.start_time} - {self.end_time}"


class WorkingHoursOverride(TimestampedModel):
    """Specific date overrides for working hours - allows modifying individual dates without affecting weekly pattern"""
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='working_hours_overrides',
        limit_choices_to={'role__in': ['admin', 'doctor', 'nurse', 'employee']}
    )
    date = models.DateField(verbose_name="Override Date")
    start_time = models.TimeField(null=True, blank=True, verbose_name="Start Time")
    end_time = models.TimeField(null=True, blank=True, verbose_name="End Time") 
    is_day_off = models.BooleanField(default=False, verbose_name="Day Off")
    reason = models.CharField(max_length=255, blank=True, verbose_name="Reason")
    
    class Meta:
        unique_together = ('doctor', 'date')
        verbose_name = "Working Hours Override"
        verbose_name_plural = "Working Hours Overrides"
        ordering = ['-date']
        
    def clean(self):
        from django.utils import timezone
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Working hours overrides can only be assigned to doctors.")
        
        # Validate that override date is not in the past
        if self.date and self.date < timezone.now().date():
            raise ValidationError("Cannot create overrides for past dates.")
            
        # If not a day off, both start and end time are required
        if not self.is_day_off:
            if not self.start_time or not self.end_time:
                raise ValidationError("Start time and end time are required when not marking as day off.")
            if self.start_time >= self.end_time:
                raise ValidationError("Start time must be before end time.")
        else:
            # If it's a day off, clear the times
            self.start_time = None
            self.end_time = None
            
    def invalidate_cache(self):
        """Invalidate cache entries for this doctor after override changes"""
        try:
            today = date.today()
            doctor_id = self.doctor.id
            
            # Invalidate cache for next 30 days
            for i in range(30):
                cache_date = today + timedelta(days=i)
                cache_keys = [
                    f'working_hours_{doctor_id}_{cache_date}',
                    f'availability_{doctor_id}_{cache_date}',
                    f'doctor_slots_{doctor_id}_{cache_date}'
                ]
                for key in cache_keys:
                    cache.delete(key)
            
            logger.info(f"Cache invalidated for doctor {doctor_id} after override change")
            
        except Exception as e:
            logger.error(f"Error invalidating cache for doctor {self.doctor.id}: {e}")
            
    def __str__(self):
        if self.is_day_off:
            return f"Dr. {self.doctor.first_name} {self.doctor.last_name} - {self.date} (Day Off)"
        return f"Dr. {self.doctor.first_name} {self.doctor.last_name} - {self.date}: {self.start_time} - {self.end_time}"


# ========================
# DJANGO SIGNALS FOR AUTOMATIC CACHE MANAGEMENT
# ========================

@receiver(post_save, sender='users.WorkingHours')
def invalidate_cache_on_working_hours_save(sender, instance, **kwargs):
    """Automatically invalidate cache when working hours are saved"""
    try:
        today = date.today()
        doctor_id = instance.doctor.id
        
        # Clear cache for next 30 days
        for i in range(30):
            cache_date = today + timedelta(days=i)
            cache_keys = [
                f'working_hours_{doctor_id}_{cache_date}',
                f'availability_{doctor_id}_{cache_date}',
                f'doctor_slots_{doctor_id}_{cache_date}'
            ]
            for key in cache_keys:
                cache.delete(key)
        
        logger.info(f"Auto-invalidated cache for doctor {doctor_id} working hours")
        
    except Exception as e:
        logger.error(f"Error in working hours save signal: {e}")


@receiver(post_delete, sender='users.WorkingHours')  
def invalidate_cache_on_working_hours_delete(sender, instance, **kwargs):
    """Automatically invalidate cache when working hours are deleted"""
    try:
        today = date.today()
        doctor_id = instance.doctor.id
        
        # Clear cache for next 30 days
        for i in range(30):
            cache_date = today + timedelta(days=i)
            cache_keys = [
                f'working_hours_{doctor_id}_{cache_date}',
                f'availability_{doctor_id}_{cache_date}',
                f'doctor_slots_{doctor_id}_{cache_date}'
            ]
            for key in cache_keys:
                cache.delete(key)
        
        logger.info(f"Auto-invalidated cache for doctor {doctor_id} working hours deletion")
        
    except Exception as e:
        logger.error(f"Error in working hours delete signal: {e}")


@receiver(post_save, sender='users.WorkingHoursOverride')
def invalidate_cache_on_override_save(sender, instance, **kwargs):
    """Automatically invalidate cache when overrides are saved"""
    instance.invalidate_cache()


@receiver(post_delete, sender='users.WorkingHoursOverride')
def invalidate_cache_on_override_delete(sender, instance, **kwargs):
    """Automatically invalidate cache when overrides are deleted"""
    instance.invalidate_cache()


@receiver(post_save, sender='users.WorkingHoursItems')
def invalidate_cache_on_items_save(sender, instance, **kwargs):
    """Automatically invalidate cache when working hours items are saved"""
    try:
        today = date.today()
        doctor_id = instance.working_hours.doctor.id
        
        # Clear cache for next 30 days
        for i in range(30):
            cache_date = today + timedelta(days=i)
            cache_keys = [
                f'working_hours_{doctor_id}_{cache_date}',
                f'availability_{doctor_id}_{cache_date}',
                f'doctor_slots_{doctor_id}_{cache_date}'
            ]
            for key in cache_keys:
                cache.delete(key)
        
        logger.info(f"Auto-invalidated cache for doctor {doctor_id} working hours items")
        
    except Exception as e:
        logger.error(f"Error in working hours items save signal: {e}")


@receiver(post_delete, sender='users.WorkingHoursItems')
def invalidate_cache_on_items_delete(sender, instance, **kwargs):
    """Automatically invalidate cache when working hours items are deleted"""
    try:
        today = date.today()  
        doctor_id = instance.working_hours.doctor.id
        
        # Clear cache for next 30 days
        for i in range(30):
            cache_date = today + timedelta(days=i)
            cache_keys = [
                f'working_hours_{doctor_id}_{cache_date}',
                f'availability_{doctor_id}_{cache_date}',
                f'doctor_slots_{doctor_id}_{cache_date}'
            ]
            for key in cache_keys:
                cache.delete(key)
        
        logger.info(f"Auto-invalidated cache for doctor {doctor_id} working hours items deletion")
        
    except Exception as e:
        logger.error(f"Error in working hours items delete signal: {e}")


class BreakTime(TimestampedModel):
    """Break times within working hours"""
    # Temporarily comment out to match existing database schema
    # working_hours_item = models.ForeignKey(
    #     WorkingHoursItems,
    #     on_delete=models.CASCADE,
    #     related_name='break_times',
    #     verbose_name="Working Hours Item",
    #     null=True,
    #     blank=True
    # )
    
    # Use existing database fields
    doctor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='break_times',
        limit_choices_to={'role__in': ['admin', 'doctor', 'nurse', 'employee']},
        null=True,
        blank=True
    )
    day_of_week = models.IntegerField(
        choices=WorkingHours.DAY_OF_WEEK_CHOICES,
        verbose_name="Day of Week",
        null=True,
        blank=True
    )
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)
    description = models.CharField(max_length=255, blank=True, null=True, verbose_name="Break Description")
    is_active = models.BooleanField(default=True, verbose_name="Active")
    # New field to indicate if this uses the new items structure
    uses_items = models.BooleanField(default=False, verbose_name="Uses Items Structure")

    class Meta:
        verbose_name = "Break Time"
        verbose_name_plural = "Break Times"
        ordering = ['-created_at']

    def clean(self):
        if not self.uses_items:
            # Legacy validation for single break times
            if self.start_time and self.end_time and self.start_time >= self.end_time:
                raise ValidationError("Break start time must be before end time.")
            
            # Basic validation for employee role
            if self.doctor and self.doctor.role not in ['admin', 'doctor', 'nurse', 'employee']:
                raise ValidationError("Break times can only be assigned to employees (admin, doctor, nurse, employee).")

    def __str__(self):
        if self.doctor:
            day_display = self.get_day_of_week_display() if self.day_of_week is not None else "Unknown Day"
            if self.uses_items:
                items_count = self.items.count()
                return f"{self.doctor.first_name} {self.doctor.last_name} - {items_count} breaks on {day_display}"
            else:
                return f"{self.doctor.first_name} {self.doctor.last_name} - Break on {day_display}: {self.start_time} - {self.end_time}"
        return f"Break: {self.start_time} - {self.end_time}"
    
    def get_day_of_week_display(self):
        """Get formatted day of week display"""
        if self.day_of_week is None:
            return "Unknown Day"
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        return days[self.day_of_week] if 0 <= self.day_of_week <= 6 else str(self.day_of_week)


class BreakTimeItems(models.Model):
    """Individual break time entries for multiple breaks per working hours"""
    break_time = models.ForeignKey(
        BreakTime,
        on_delete=models.CASCADE,
        related_name='items'
    )
    day_of_week = models.IntegerField(choices=WorkingHours.DAY_OF_WEEK_CHOICES, verbose_name="Day of Week")
    start_time = models.TimeField(verbose_name="Start Time")
    end_time = models.TimeField(verbose_name="End Time")
    description = models.CharField(max_length=255, blank=True, null=True, verbose_name="Break Description")

    class Meta:
        verbose_name = "Break Time Item"
        verbose_name_plural = "Break Time Items"
        unique_together = ('break_time', 'day_of_week', 'start_time')
        ordering = ['-id']

    def clean(self):
        if self.start_time >= self.end_time:
            raise ValidationError("Break start time must be before end time.")
    
    def get_day_of_week_display(self):
        """Get formatted day of week display"""
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        return days[self.day_of_week] if 0 <= self.day_of_week <= 6 else self.day_of_week

    def __str__(self):
        day_display = self.get_day_of_week_display()
        return f"Break on {day_display}: {self.start_time} - {self.end_time}"


class DayOff(TimestampedModel):
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='day_offs',
                              limit_choices_to={'role__in': ['admin', 'doctor', 'nurse', 'employee']})
    start_date = models.DateField(verbose_name="Start Date")
    end_date = models.DateField(verbose_name="End Date")
    description = models.CharField(max_length=255, blank=True, null=True)
    is_approved = models.BooleanField(default=False, verbose_name="Approved")
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='approved_day_offs',
                                   limit_choices_to={'role__in': ['admin', 'employee']})

    class Meta:
        verbose_name = "Day Off"
        verbose_name_plural = "Days Off"
        ordering = ['start_date']

    def clean(self):
        if self.start_date > self.end_date:
            raise ValidationError("Start date must be before or equal to end date.")
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Day offs can only be requested by doctors.")
        # Prevent creating day offs for past dates
        from django.utils import timezone
        if self.start_date < timezone.now().date():
            raise ValidationError("Cannot create day off requests for past dates.")

    def __str__(self):
        return f"{self.doctor} - Off from {self.start_date} to {self.end_date}"


class AppointmentStatus(TimestampedModel):
    """Appointment status workflow"""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('checked_in', 'Checked In'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('no_show', 'No Show'),
        ('rescheduled', 'Rescheduled'),
    ]

    name = models.CharField(max_length=20, choices=STATUS_CHOICES, unique=True)
    description = models.TextField(blank=True, null=True)
    color_code = models.CharField(max_length=7, default='#007bff', verbose_name="Color Code (Hex)")
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0, verbose_name="Display Order")

    class Meta:
        verbose_name = "Appointment Status"
        verbose_name_plural = "Appointment Statuses"
        ordering = ['order']

    def __str__(self):
        return self.get_name_display()

class VitalSign(TimestampedModel):
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='vital_signs',
                                limit_choices_to={'role': 'patient'})
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                    related_name='recorded_vital_signs',
                                    limit_choices_to={'role__in': ['doctor', 'employee']})
    measurement_date = models.DateTimeField(default=timezone.now, verbose_name="Measurement Date")

    temperature = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True, verbose_name="Temperature (°C)")
    blood_pressure_systolic = models.IntegerField(blank=True, null=True, verbose_name="Systolic BP")
    blood_pressure_diastolic = models.IntegerField(blank=True, null=True, verbose_name="Diastolic BP")
    heart_rate = models.IntegerField(blank=True, null=True, verbose_name="Heart Rate (bpm)")
    weight = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True, verbose_name="Weight (kg)")
    height = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True, verbose_name="Height (cm)")
    respiratory_rate = models.IntegerField(blank=True, null=True, verbose_name="Respiratory Rate (breaths/min)")
    oxygen_saturation = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True, verbose_name="Oxygen Saturation (%)")

    notes = models.TextField(blank=True, null=True, verbose_name="Vital Sign Notes")
    is_abnormal = models.BooleanField(default=False, verbose_name="Abnormal Reading")

    class Meta:
        verbose_name = "Vital Sign"
        verbose_name_plural = "Vital Signs"
        ordering = ['-measurement_date']
        indexes = [
            models.Index(fields=['patient', 'measurement_date']),
        ]

class Appointment(TimestampedModel):
    PAYMENT_TYPE_CHOICES = [
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('insurance', 'Insurance'),
        ('online', 'Online Payment'),
    ]

    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('normal', 'Normal'),
        ('high', 'High'),
        ('emergency', 'Emergency'),
    ]

    # Use User model with role validation and unique related_names
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='patient_appointments',
                               limit_choices_to={'role': 'patient'})
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='doctor_appointments',
                              limit_choices_to={'role': 'doctor'})
    service_type = models.ForeignKey(ServiceType, on_delete=models.CASCADE, related_name='appointments')

    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()

    status = models.ForeignKey(AppointmentStatus, on_delete=models.PROTECT, default=1, null=True, blank=True)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='normal', null=True, blank=True)

    confirmed_at = models.DateTimeField(null=True, blank=True)
    confirmed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='confirmed_appointments',
                                   limit_choices_to={'role__in': ['admin', 'employee', 'doctor']})

    want_reminder = models.BooleanField(default=True)
    reminder_sent = models.BooleanField(default=False)
    additional_info = models.TextField(blank=True, null=True)

    payment_type = models.CharField(max_length=20, choices=PAYMENT_TYPE_CHOICES, default='cash')
    paid = models.BooleanField(default=False)
    amount_to_pay = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)

    reschedule_attempts = models.PositiveIntegerField(default=0)
    cancellation_reason = models.TextField(blank=True, null=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    cancelled_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='cancelled_appointments',
                                   limit_choices_to={'role__in': ['admin', 'employee', 'doctor', 'patient']})

    class Meta:
        verbose_name = "Appointment"
        verbose_name_plural = "Appointments"
        ordering = ['date', 'start_time']

    def clean(self):
        if self.start_time >= self.end_time:
            raise ValidationError("Start time must be before end time.")
        if self.date < timezone.now().date():
            raise ValidationError("Appointment date cannot be in the past.")
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Appointment patient must be a user with patient role.")
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Appointment doctor must be a user with doctor role.")

    def save(self, *args, **kwargs):
        self.clean()
        # Auto-set amount_to_pay if not provided
        if not self.amount_to_pay and self.service_type:
            self.amount_to_pay = self.service_type.base_price

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.patient.first_name} {self.patient.last_name} - {self.doctor.first_name} {self.doctor.last_name} ({self.date} {self.start_time})"

    @property
    def duration_minutes(self):
        """Calculate appointment duration in minutes"""
        start_datetime = datetime.combine(self.date, self.start_time)
        end_datetime = datetime.combine(self.date, self.end_time)
        return int((end_datetime - start_datetime).total_seconds() / 60)

    def can_be_cancelled(self):
        """Check if appointment can be cancelled based on cancellation policy"""
        from django.conf import settings
        deadline_hours = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('CANCELLATION_DEADLINE_HOURS', 24)
        appointment_datetime = datetime.combine(self.date, self.start_time)
        deadline = appointment_datetime - timedelta(hours=deadline_hours)
        return timezone.now() < timezone.make_aware(deadline)

    def can_be_rescheduled(self):
        """Check if appointment can be rescheduled"""
        from django.conf import settings
        max_attempts = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('MAX_RESCHEDULE_ATTEMPTS', 3)
        return self.reschedule_attempts < max_attempts and self.can_be_cancelled()

    # Add this property to your Appointment model
    @property
    def has_billing(self):
        return self.bills.exists()

class Prescription(TimestampedModel):
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='doctor_prescriptions',
                              limit_choices_to={'role': 'doctor'})
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='patient_prescriptions',
                               limit_choices_to={'role': 'patient'})
    appointment = models.ForeignKey(Appointment, on_delete=models.CASCADE, blank=True, null=True,
                                  related_name='prescriptions')
    prescription_date = models.DateTimeField(default=timezone.now)
    instructions = models.TextField(blank=True, null=True, verbose_name="General Instructions")
    is_active = models.BooleanField(default=True)
    prescription_number = models.CharField(max_length=50, unique=True, blank=True, verbose_name="Prescription Number")
    is_repeatable = models.BooleanField(default=False, verbose_name="Can be Repeated")
    repeat_count = models.PositiveIntegerField(default=0, verbose_name="Times Repeated")
    max_repeats = models.PositiveIntegerField(default=0, verbose_name="Maximum Repeats Allowed")

    def clean(self):
        """Validate user roles"""
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Selected user must be a patient.")
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Selected user must be a doctor.")

    def save(self, *args, **kwargs):
        self.clean()
        # Auto-generate prescription number
        if not self.prescription_number:
            self.prescription_number = f"RX-{timezone.now().strftime('%Y%m%d')}-{timezone.now().microsecond}"

        super().save(*args, **kwargs)

    def __str__(self):
        return f"Prescription {self.prescription_number} for {self.patient} by {self.doctor}"

    class Meta:
        verbose_name = "Prescription"
        verbose_name_plural = "Prescriptions"
        ordering = ['-prescription_date']


class Medication(TimestampedModel):
    prescription = models.ForeignKey(Prescription, on_delete=models.CASCADE, related_name='medications')
    medication = models.CharField(max_length=255, verbose_name="Medication")
    dosage = models.CharField(max_length=100, verbose_name="Dosage")
    frequency = models.CharField(max_length=100, verbose_name="Frequency")
    duration_days = models.PositiveIntegerField(verbose_name="Duration (days)")
    instructions = models.TextField(verbose_name="Instructions", blank=True)
    start_date = models.DateField(default=timezone.now, verbose_name="Start Date")
    end_date = models.DateField(blank=True, null=True, verbose_name="End Date")
    is_chronic = models.BooleanField(default=False, verbose_name="Chronic Medication")

    def save(self, *args, **kwargs):
        # Auto-calculate end date if not provided
        if not self.end_date and self.duration_days:
            self.end_date = self.start_date + timedelta(days=self.duration_days)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.medication} for Prescription {self.prescription.prescription_number}"

    class Meta:
        verbose_name = "Medication"
        verbose_name_plural = "Medications"
        ordering = ['-created_at']

class LabResult(TimestampedModel):
    patient = models.ForeignKey('User', related_name='patient_lab_results', on_delete=models.CASCADE, limit_choices_to={'role': 'patient'} )
    doctor = models.ForeignKey('User', related_name='doctor_lab_results', on_delete=models.SET_NULL, null=True, blank=True, limit_choices_to={'role': 'doctor'})
    test_code = models.CharField(max_length=50, blank=True, null=True)

    def clean(self):
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Selected user must be a patient.")
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Selected user must be a doctor.")

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}"

    def get_doctor_name(self, obj):
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
        return None

    class Meta:
        ordering = ['-created_at']

class LabResultItem(TimestampedModel):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('requires_repeat', 'Requires Repeat'),
    ]
    PRIORITY_CHOICES = [
        ('low', 'Low Priority'),
        ('normal', 'Normal'),
        ('high', 'High Priority'),
        ('urgent', 'Urgent'),
    ]
    lab_result = models.ForeignKey(
        LabResult,
        related_name='lab_result_items',
        on_delete=models.CASCADE
    )
    test_name = models.CharField(max_length=255)
    test_category = models.CharField(max_length=100, blank=True, null=True)
    result = models.TextField(blank=True, null=True)
    reference_range = models.CharField(max_length=255, blank=True, null=True)
    unit = models.CharField(max_length=50, blank=True, null=True)
    is_abnormal = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='completed')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='normal')
    notes = models.TextField(blank=True, null=True)
    technician_notes = models.TextField(blank=True, null=True)
    lab_number = models.CharField(max_length=50, unique=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.lab_number:
            self.lab_number = f"LAB-{timezone.now().strftime('%Y%m%d')}-{timezone.now().microsecond}"
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-created_at']

class RecurringAppointment(TimestampedModel):
    """Recurring appointment template"""
    FREQUENCY_CHOICES = [
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('biweekly', 'Bi-weekly'),
        ('monthly', 'Monthly'),
        ('quarterly', 'Quarterly'),
    ]

    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='recurring_appointments',
                               limit_choices_to={'role': 'patient'})
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='recurring_doctor_appointments',
                              limit_choices_to={'role': 'doctor'})
    service_type = models.ForeignKey(ServiceType, on_delete=models.CASCADE)

    start_date = models.DateField()
    end_date = models.DateField(blank=True, null=True)
    frequency = models.CharField(max_length=20, choices=FREQUENCY_CHOICES)

    start_time = models.TimeField()
    duration_minutes = models.PositiveIntegerField()

    is_active = models.BooleanField(default=True)
    max_occurrences = models.PositiveIntegerField(blank=True, null=True, verbose_name="Maximum Occurrences")
    created_occurrences = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "Recurring Appointment"
        verbose_name_plural = "Recurring Appointments"

    def clean(self):
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Recurring appointment patient must be a user with patient role.")
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Recurring appointment doctor must be a user with doctor role.")

    def __str__(self):
        return f"Recurring: {self.patient} - {self.doctor} ({self.frequency})"

    def generate_next_appointments(self, count=1):
        """Generate next appointment instances"""
        appointments = []
        current_date = self.start_date

        for i in range(count):
            if self.end_date and current_date > self.end_date:
                break
            if self.max_occurrences and self.created_occurrences >= self.max_occurrences:
                break

            end_time = (datetime.combine(current_date, self.start_time) +
                       timedelta(minutes=self.duration_minutes)).time()

            appointment = Appointment(
                patient=self.patient,
                doctor=self.doctor,
                service_type=self.service_type,
                date=current_date,
                start_time=self.start_time,
                end_time=end_time,
                amount_to_pay=self.service_type.base_price,
            )
            appointments.append(appointment)

            # Calculate next date based on frequency
            if self.frequency == 'daily':
                current_date += timedelta(days=1)
            elif self.frequency == 'weekly':
                current_date += timedelta(weeks=1)
            elif self.frequency == 'biweekly':
                current_date += timedelta(weeks=2)
            elif self.frequency == 'monthly':
                current_date += timedelta(days=30)  # Approximate
            elif self.frequency == 'quarterly':
                current_date += timedelta(days=90)  # Approximate

        return appointments


class AppointmentWaitlist(TimestampedModel):
    """Waitlist for fully booked appointment slots"""
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='waitlist_entries',
                               limit_choices_to={'role': 'patient'})
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='doctor_waitlist',
                              limit_choices_to={'role': 'doctor'})
    service_type = models.ForeignKey(ServiceType, on_delete=models.CASCADE)

    preferred_date = models.DateField()
    preferred_time_start = models.TimeField(blank=True, null=True)
    preferred_time_end = models.TimeField(blank=True, null=True)

    is_active = models.BooleanField(default=True)
    notified_at = models.DateTimeField(null=True, blank=True)
    response_deadline = models.DateTimeField(null=True, blank=True)

    priority_score = models.PositiveIntegerField(default=0)  # For priority ordering
    notes = models.TextField(blank=True, null=True)

    class Meta:
        verbose_name = "Appointment Waitlist"
        verbose_name_plural = "Appointment Waitlists"
        ordering = ['-priority_score', 'created_at']

    def clean(self):
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Waitlist patient must be a user with patient role.")
        if self.doctor and self.doctor.role != 'doctor':
            raise ValidationError("Waitlist doctor must be a user with doctor role.")

    def __str__(self):
        return f"Waitlist: {self.patient} - {self.doctor} ({self.preferred_date})"

    def notify_patient(self):
        """Notify patient about available slot"""
        from django.conf import settings
        # from utils.notifications import send_waitlist_notification

        expiry_hours = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('WAITLIST_EXPIRY_HOURS', 2)
        self.notified_at = timezone.now()
        self.response_deadline = timezone.now() + timedelta(hours=expiry_hours)
        self.save()

class Config(TimestampedModel):
    slot_duration = models.PositiveIntegerField(default=30, verbose_name="Default Slot Duration (minutes)")
    lead_time = models.TimeField(null=True, blank=True, verbose_name="Lead Time")
    finish_time = models.TimeField(null=True, blank=True, verbose_name="Finish Time")
    appointment_buffer_time = models.PositiveIntegerField(default=5, verbose_name="Buffer Time Between Appointments (minutes)")
    website_name = models.CharField(max_length=255, default="Medical Appointment System")
    app_offered_by_label = models.CharField(max_length=255, default=_("Offered by"))
    default_reschedule_limit = models.PositiveIntegerField(default=3)
    allow_staff_change_on_reschedule = models.BooleanField(default=True)
    advance_booking_days = models.PositiveIntegerField(default=90, verbose_name="Advance Booking Days")
    cancellation_deadline_hours = models.PositiveIntegerField(default=24, verbose_name="Cancellation Deadline (hours)")
    enable_waitlist = models.BooleanField(default=True, verbose_name="Enable Waitlist")
    auto_confirm_appointments = models.BooleanField(default=False, verbose_name="Auto Confirm Appointments")
    send_email_reminders = models.BooleanField(default=True, verbose_name="Send Email Reminders")
    send_sms_reminders = models.BooleanField(default=False, verbose_name="Send SMS Reminders")

    def clean(self):
        if self.slot_duration and self.slot_duration < 15:
            raise ValidationError({"slot_duration": _("Slot duration must be at least 15 minutes.")})

        if self.lead_time and self.finish_time and self.lead_time >= self.finish_time:
            raise ValidationError({"lead_time": _("Lead time must be before finish time.")})

    def save(self, *args, **kwargs):
        if Config.objects.exists() and not self.pk:
            raise ValueError("Only one Config object can exist.")
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return "Appointment System Configuration"

    class Meta:
        verbose_name = "System Configuration"
        verbose_name_plural = "System Configuration"


class InsuranceProvider(TimestampedModel):
    patient = models.ForeignKey(User, related_name="insurance_policies", on_delete=models.CASCADE,
                               limit_choices_to={'role': 'patient'})
    insurance_company = models.CharField(max_length=255, verbose_name="Insurance Company")
    policy_number = models.CharField(max_length=50, verbose_name="Policy Number")
    valid_from = models.DateField(verbose_name="Valid From")
    valid_until = models.DateField(verbose_name="Valid Until")
    coverage_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('100.00'),
                                            verbose_name="Coverage Percentage")
    max_coverage_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True,
                                            verbose_name="Maximum Coverage Amount")

    class Meta:
        verbose_name = "Insurance Provider"
        verbose_name_plural = "Insurance Providers"

    def clean(self):
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Insurance can only be assigned to patients.")

    def __str__(self):
        return f"{self.insurance_company} - {self.patient}"

    def is_valid(self, date=None):
        """Check if insurance is valid on given date"""
        if date is None:
            date = timezone.now().date()
        return self.valid_from <= date <= self.valid_until

class Billing(TimestampedModel):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
    ]

    patient = models.ForeignKey(User, related_name='bills', on_delete=models.CASCADE,
                                limit_choices_to={'role': 'patient'})
    appointment = models.ForeignKey(Appointment, on_delete=models.CASCADE, blank=True, null=True,
                                    related_name='bills')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'), verbose_name="Total Amount")
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'),
                                      verbose_name="Paid Amount")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', verbose_name="Status")
    insurance_provider = models.ForeignKey(InsuranceProvider, related_name='bills', on_delete=models.SET_NULL,
                                           blank=True, null=True, verbose_name="Insurance Provider")
    insurance_covered_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'),
                                                   verbose_name="Insurance Covered Amount")
    description = models.TextField(blank=True, verbose_name="Bill Description")
    due_date = models.DateField(blank=True, null=True, verbose_name="Due Date")
    bill_number = models.CharField(max_length=50, unique=True, verbose_name="Bill Number")

    def clean(self):
        if self.patient and self.patient.role != 'patient':
            raise ValidationError("Billing can only be created for patients.")

    def save(self, *args, **kwargs):
        self.clean()
        # Only recalculate totals on creation, not on updates to avoid double calculation
        # Updates will be handled explicitly by the API when items change
        if not self.pk:
            try:
                self.recalculate_totals()
            except Exception:
                # Do not break existing behavior if items are not available yet
                pass
        # Auto-generate bill number
        if not self.bill_number:
            self.bill_number = f"BILL-{timezone.now().strftime('%Y%m%d')}-{timezone.now().microsecond}"
        # Auto-set due date if not provided (30 days from creation)
        if not self.due_date:
            self.due_date = timezone.now().date() + timedelta(days=30)
        super().save(*args, **kwargs)

    # --- Dynamic items support ---
    def items_total(self):
        """Sum of all associated BillingItem totals."""
        total = Decimal('0.00')
        # Use getattr to avoid ImportError if relation not yet migrated
        items_qs = getattr(self, 'items', None)
        if items_qs is not None:
            for it in items_qs.all():
                total += it.total_amount()
        return total

    def legacy_fees_total(self):
        """Sum of legacy fee fields to preserve backward compatibility."""
        # Legacy fields were removed in migration 0020, so return 0
        # This method is kept for backward compatibility but no longer used
        return Decimal('0.00')

    def recalculate_totals(self):
        """Compute the billing amount from items if present; otherwise from legacy fees.

        Insurance covered amount remains externally set for now; this method only
        recalculates the gross amount (before payments) to avoid breaking existing flows.
        """
        items_qs = getattr(self, 'items', None)
        if items_qs is not None and items_qs.exists():
            gross = self.items_total()
        else:
            gross = self.legacy_fees_total()
        # Ensure non-negative and quantized to 2 decimals
        self.amount = (gross or Decimal('0.00')).quantize(Decimal('0.01'))

    def __str__(self):
        return f"Bill {self.bill_number} - {self.amount} for {self.patient}"

    @property
    def outstanding_amount(self):
        return self.amount - self.paid_amount - self.insurance_covered_amount

    class Meta:
        verbose_name = "Billing"
        verbose_name_plural = "Billings"
        ordering = ['-created_at']


class BillingItem(models.Model):
    """A single line item belonging to a Billing record.

    This enables dynamic billing instead of hardcoded fee buckets.
    """
    billing = models.ForeignKey('Billing', related_name='items', on_delete=models.CASCADE)
    description = models.CharField(max_length=255)
    code = models.CharField(max_length=50, blank=True, null=True, help_text="Procedure/Service code (optional)")
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'), help_text="Absolute discount per line")
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('0.00'), help_text="Tax rate in % (e.g., 18.00)")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Billing Item'
        verbose_name_plural = 'Billing Items'

    def clean(self):
        if self.quantity < 1:
            raise ValidationError("Quantity must be at least 1")
        if self.unit_price is None or self.unit_price < 0:
            raise ValidationError("Unit price must be non-negative")
        if self.discount is not None and self.discount < 0:
            raise ValidationError("Discount cannot be negative")
        if self.tax_rate is not None and (self.tax_rate < 0 or self.tax_rate > 100):
            raise ValidationError("Tax rate must be between 0 and 100")

    def line_subtotal(self):
        return (Decimal(self.quantity) * (self.unit_price or Decimal('0.00'))).quantize(Decimal('0.01'))

    def line_discounted(self):
        return max(self.line_subtotal() - (self.discount or Decimal('0.00')), Decimal('0.00'))

    def line_tax(self):
        # tax_rate as percentage
        rate = (self.tax_rate or Decimal('0.00')) / Decimal('100.00')
        return (self.line_discounted() * rate).quantize(Decimal('0.01'))

    def total_amount(self):
        return (self.line_discounted() + self.line_tax()).quantize(Decimal('0.01'))


# Keep billing totals in sync when items change
@receiver(post_save, sender=BillingItem)
def _recalc_billing_on_item_save(sender, instance, **kwargs):
    billing = instance.billing
    billing.recalculate_totals()
    billing.save(update_fields=['amount', 'updated_at'])


@receiver(post_delete, sender=BillingItem)
def _recalc_billing_on_item_delete(sender, instance, **kwargs):
    billing = instance.billing
    billing.recalculate_totals()
    billing.save(update_fields=['amount', 'updated_at'])

class Payment(TimestampedModel):
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('card', 'Credit/Debit Card'),
        ('bank_transfer', 'Bank Transfer'),
        ('online', 'Online Payment'),
        ('insurance', 'Insurance'),
        ('check', 'Check'),
    ]

    billing = models.ForeignKey('Billing', related_name='payments', on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Payment Amount")
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, verbose_name="Payment Method")
    notes = models.TextField(blank=True, null=True, verbose_name="Payment Notes")
    processed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='processed_payments',
                                   limit_choices_to={'role__in': ['admin', 'employee', 'doctor']})
    status = models.CharField(
        max_length=20,
        choices=[('success', 'Success'), ('failed', 'Failed'), ('pending', 'Pending')],
        default='pending',
        verbose_name="Status"
    )

    # Payment identification
    payment_reference = models.CharField(max_length=100, blank=True, null=True, verbose_name="Payment Reference")
    transaction_id = models.CharField(max_length=100, blank=True, null=True, verbose_name="Transaction ID")

    def clean(self):
        if self.processed_by and self.processed_by.role not in ['admin', 'employee', 'doctor']:
            raise ValidationError("Payment can only be processed by admin, employee, or doctor.")

    def save(self, *args, **kwargs):
        self.clean()
        # Auto-generate payment reference
        if not self.payment_reference:
            self.payment_reference = f"PAY-{timezone.now().strftime('%Y%m%d')}-{timezone.now().microsecond}"

        super().save(*args, **kwargs)

        # Update billing status when payment is successful
        if self.status == 'success':
            self.update_billing_status()

    def update_billing_status(self):
        """Update billing status based on payment amount"""
        billing = self.billing
        total_paid = billing.payments.filter(status='success').aggregate(
            total=models.Sum('amount'))['total'] or Decimal('0.00')

        billing.paid_amount = total_paid

        if total_paid >= billing.amount:
            billing.status = 'paid'
        elif total_paid > 0:
            billing.status = 'partially_paid'
        else:
            billing.status = 'pending'

        billing.save()

    def __str__(self):
        return f"Payment {self.payment_reference} of {self.amount} for {self.billing.bill_number}"

    class Meta:
        verbose_name = "Payment"
        verbose_name_plural = "Payments"
        ordering = ['-created_at']

class PatientAllergy(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='patient_allergies')
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='doctor_allergies',
                              limit_choices_to={'role': 'doctor'})
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Patient Allergy'
        verbose_name_plural = 'Patient Allergies'

    def __str__(self):
        return f"{self.patient} - Allergy (Doctor: {self.doctor})"


class PatientAllergyItem(models.Model):
    ALLERGY_TYPE_CHOICES = [
        ('food', 'Food'),
        ('drug', 'Drug'),
        ('environmental', 'Environmental'),
        ('other', 'Other'),
    ]

    SEVERITY_CHOICES = [
        ('mild', 'Mild'),
        ('moderate', 'Moderate'),
        ('severe', 'Severe'),
    ]

    patient_allergy = models.ForeignKey(PatientAllergy, on_delete=models.CASCADE, related_name='allergy_items')
    allergy_name = models.CharField(max_length=100)
    allergy_type = models.CharField(max_length=20, choices=ALLERGY_TYPE_CHOICES)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES)
    reaction_description = models.TextField(blank=True)
    date_discovered = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Patient Allergy Item'
        verbose_name_plural = 'Patient Allergy Items'

    def __str__(self):
        return f"{self.allergy_name} ({self.allergy_type}) - {self.severity}"

class SurgicalHistory(TimestampedModel):
    patient = models.ForeignKey(Patient, related_name='surgical_histories', on_delete=models.CASCADE)
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='surgical_doctor_histories',
                              limit_choices_to={'role': 'doctor'})

    class Meta:
        verbose_name = "Surgical History"
        verbose_name_plural = "Surgical Histories"
        ordering = ['-created_at']

    def __str__(self):
        return f"Surgical History for {self.patient}"

class SurgicalHistoryItem(TimestampedModel):
    surgical_history = models.ForeignKey(SurgicalHistory, related_name='items', on_delete=models.CASCADE)
    procedure_date = models.DateField(verbose_name="Procedure Date")
    hospital = models.CharField(max_length=255, blank=True, null=True, verbose_name="Hospital/Facility")
    surgeon = models.CharField(max_length=255, blank=True, null=True, verbose_name="Surgeon Name")
    indication = models.TextField(blank=True, null=True, verbose_name="Indication for Surgery")
    complications = models.TextField(blank=True, null=True, verbose_name="Complications")
    outcome = models.TextField(blank=True, null=True, verbose_name="Outcome")
    notes = models.TextField(blank=True, null=True, verbose_name="Additional Notes")

    class Meta:
        verbose_name = "Surgical History Item"
        verbose_name_plural = "Surgical History Items"
        ordering = ['-procedure_date']

    def __str__(self):
        return f"{self.surgical_history.patient} - {self.procedure_date}"

class ChronicCondition(TimestampedModel):
    patient = models.ForeignKey(Patient, related_name='chronic_conditions', on_delete=models.CASCADE)
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chronic_condition_doctor',
                             limit_choices_to={'role': 'doctor'})

    class Meta:
        verbose_name = "Chronic Condition"
        verbose_name_plural = "Chronic Conditions"
        ordering = ['-created_at']

    def __str__(self):
        return f"Chronic Condition for {self.patient}"

class ChronicConditionItem(TimestampedModel):
    SEVERITY_CHOICES = [
        ('mild', 'Mild'),
        ('moderate', 'Moderate'),
        ('severe', 'Severe'),
    ]

    STATUS_CHOICES = [
        ('active', 'Active'),
        ('managed', 'Well Managed'),
        ('resolved', 'Resolved'),
        ('inactive', 'Inactive'),
    ]

    chronic_condition = models.ForeignKey(ChronicCondition, related_name='items', on_delete=models.CASCADE)
    condition_name = models.CharField(max_length=255, verbose_name="Condition Name")
    diagnosis_date = models.DateField(blank=True, null=True, verbose_name="Diagnosis Date")
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='moderate', verbose_name="Severity")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active', verbose_name="Current Status")
    current_treatment = models.TextField(blank=True, null=True, verbose_name="Current Treatment")
    managing_doctor = models.CharField(max_length=255, blank=True, null=True, verbose_name="Managing Doctor")
    last_review_date = models.DateField(blank=True, null=True, verbose_name="Last Review Date")
    next_review_date = models.DateField(blank=True, null=True, verbose_name="Next Review Date")
    notes = models.TextField(blank=True, null=True, verbose_name="Notes")

    class Meta:
        verbose_name = "Chronic Condition Item"
        verbose_name_plural = "Chronic Condition Items"
        ordering = ['-diagnosis_date']
        unique_together = ('chronic_condition', 'condition_name')

    def __str__(self):
        return f"{self.chronic_condition.patient} - {self.condition_name} ({self.status})"


class FamilyMedicalHistory(TimestampedModel):
    patient = models.ForeignKey(Patient, related_name='family_histories', on_delete=models.CASCADE)
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='doctor_histories',
                             limit_choices_to={'role': 'doctor'})

    class Meta:
        verbose_name = "Family Medical History"
        verbose_name_plural = "Family Medical Histories"

    def __str__(self):
        return f"Family History for {self.patient}"

class FamilyMedicalHistoryItem(TimestampedModel):
    RELATIONSHIP_CHOICES = [
        ('mother', 'Mother'),
        ('father', 'Father'),
        ('sister', 'Sister'),
        ('brother', 'Brother'),
        ('maternal_grandmother', 'Maternal Grandmother'),
        ('maternal_grandfather', 'Maternal Grandfather'),
        ('paternal_grandmother', 'Paternal Grandmother'),
        ('paternal_grandfather', 'Paternal Grandfather'),
        ('aunt', 'Aunt'),
        ('uncle', 'Uncle'),
        ('cousin', 'Cousin'),
        ('other', 'Other'),
    ]

    family_history = models.ForeignKey(FamilyMedicalHistory, related_name='items', on_delete=models.CASCADE)
    relationship = models.CharField(max_length=30, choices=RELATIONSHIP_CHOICES, verbose_name="Relationship")
    condition = models.CharField(max_length=255, verbose_name="Medical Condition")
    age_of_onset = models.PositiveIntegerField(blank=True, null=True, verbose_name="Age of Onset")
    is_deceased = models.BooleanField(default=False, verbose_name="Deceased")
    cause_of_death = models.CharField(max_length=255, blank=True, null=True, verbose_name="Cause of Death")
    notes = models.TextField(blank=True, null=True, verbose_name="Additional Notes")

    class Meta:
        verbose_name = "Family Medical History Item"
        verbose_name_plural = "Family Medical History Items"

    def __str__(self):
        return f"{self.family_history.patient} - {self.relationship}: {self.condition}"

@receiver(post_save, sender=Billing)
def auto_update_billing_from_appointment(sender, instance, created, **kwargs):
    """Auto-update billing when appointment is completed"""
    if instance.appointment and instance.appointment.status:
        if instance.appointment.status.name == 'completed':
            # Auto-calculate billing amounts if not set
            if not instance.consultation_fee and hasattr(instance.appointment.doctor, 'consultation_fee'):
                # Try to get consultation fee from Doctor model if it exists
                try:
                    doctor = Doctor.objects.get(id=instance.appointment.doctor.id)
                    instance.consultation_fee = doctor.consultation_fee
                except Doctor.DoesNotExist:
                    pass

            if not instance.service_charges and instance.appointment.service_type:
                instance.service_charges = instance.appointment.service_type.base_price

            # Recalculate total if auto-calculated fields were updated
            if not instance.amount or instance.amount == 0:
                instance.amount = (instance.consultation_fee + instance.service_charges +
                                 instance.lab_charges + instance.medication_charges + instance.other_charges)
                instance.save(update_fields=['consultation_fee', 'service_charges', 'amount'])
