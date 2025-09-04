# # admin.py
# from django.contrib import admin
# from django.utils.html import format_html
# from django.urls import reverse
# from django.utils import timezone
# from django.db.models import Count, Q
# from .models import (
#     User, Doctor, Patient, Employee, Hospital, Department, ServiceType,
#     Appointment, AppointmentStatus, RecurringAppointment, AppointmentWaitlist,
#     WorkingHours, BreakTime, DayOff, Config, Prescription, LabResult,
#     MedicalRecord, InsuranceProvider, Billing, Payment
# )
#
#
# @admin.register(User)
# class UserAdmin(admin.ModelAdmin):
#     list_display = ['email', 'first_name', 'last_name', 'role', 'is_active', 'created_at']
#     list_filter = ['role', 'is_active', 'gender', 'created_at']
#     search_fields = ['email', 'first_name', 'last_name', 'phone_number']
#     ordering = ['-created_at']
#     readonly_fields = ['created_at', 'updated_at']
#
#     fieldsets = (
#         ('Personal Information', {
#             'fields': ('email', 'first_name', 'last_name', 'role', 'gender', 'date_of_birth')
#         }),
#         ('Contact Information', {
#             'fields': ('phone_number', 'address')
#         }),
#         ('Permissions', {
#             'fields': ('is_active', 'is_staff', 'is_superuser')
#         }),
#         ('Timestamps', {
#             'fields': ('created_at', 'updated_at'),
#             'classes': ('collapse',)
#         })
#     )
#
#
# @admin.register(Hospital)
# class HospitalAdmin(admin.ModelAdmin):
#     list_display = ['name', 'address', 'phone', 'is_active', 'departments_count']
#     list_filter = ['is_active', 'created_at']
#     search_fields = ['name', 'address', 'phone']
#     readonly_fields = ['created_at', 'updated_at']
#
#     def departments_count(self, obj):
#         return obj.departments.count()
#     departments_count.short_description = 'Departments'
#
#
# @admin.register(Department)
# class DepartmentAdmin(admin.ModelAdmin):
#     list_display = ['name', 'hospital', 'is_active', 'doctors_count', 'service_types_count']
#     list_filter = ['hospital', 'is_active', 'created_at']
#     search_fields = ['name', 'description', 'hospital__name']
#     readonly_fields = ['created_at', 'updated_at']
#
#     def doctors_count(self, obj):
#         return obj.doctors.count()
#     doctors_count.short_description = 'Doctors'
#
#     def service_types_count(self, obj):
#         return obj.service_types.count()
#     service_types_count.short_description = 'Service Types'
#
#
# @admin.register(ServiceType)
# class ServiceTypeAdmin(admin.ModelAdmin):
#     list_display = ['name', 'department', 'duration_minutes', 'base_price', 'is_active']
#     list_filter = ['department', 'is_active', 'requires_preparation']
#     search_fields = ['name', 'description']
#     readonly_fields = ['created_at', 'updated_at']
#
#
# class WorkingHoursInline(admin.TabularInline):
#     model = WorkingHours
#     extra = 0
#
#
# class BreakTimeInline(admin.TabularInline):
#     model = BreakTime
#     extra = 0
#
#
# @admin.register(Doctor)
# class DoctorAdmin(admin.ModelAdmin):
#     list_display = ['full_name', 'specialization', 'department', 'license_number', 'is_active']
#     list_filter = ['specialization', 'department', 'is_active', 'years_of_experience']
#     search_fields = ['first_name', 'last_name', 'specialization', 'license_number']
#     readonly_fields = ['created_at', 'updated_at']
#     inlines = [WorkingHoursInline, BreakTimeInline]
#
#     fieldsets = (
#         ('Personal Information', {
#             'fields': ('email', 'first_name', 'last_name', 'gender', 'date_of_birth')
#         }),
#         ('Contact Information', {
#             'fields': ('phone_number', 'address')
#         }),
#         ('Professional Information', {
#             'fields': ('specialization', 'license_number', 'department', 'consultation_fee',
#                       'years_of_experience', 'qualifications')
#         }),
#         ('System', {
#             'fields': ('is_active', 'is_staff'),
#             'classes': ('collapse',)
#         }),
#         ('Timestamps', {
#             'fields': ('created_at', 'updated_at'),
#             'classes': ('collapse',)
#         })
#     )
#
#     def full_name(self, obj):
#         return f"Dr. {obj.first_name} {obj.last_name}"
#     full_name.short_description = 'Name'
#
#
# @admin.register(Patient)
# class PatientAdmin(admin.ModelAdmin):
#     list_display = ['full_name', 'email', 'phone_number', 'blood_type', 'is_active']
#     list_filter = ['blood_type', 'gender', 'is_active', 'created_at']
#     search_fields = ['first_name', 'last_name', 'email', 'phone_number', 'social_security_number']
#     readonly_fields = ['created_at', 'updated_at']
#
#     fieldsets = (
#         ('Personal Information', {
#             'fields': ('email', 'first_name', 'last_name', 'gender', 'date_of_birth')
#         }),
#         ('Contact Information', {
#             'fields': ('phone_number', 'address', 'emergency_contact')
#         }),
#         ('Medical Information', {
#             'fields': ('blood_type', 'allergies', 'medical_history')
#         }),
#         ('Administrative', {
#             'fields': ('social_security_number', 'is_active'),
#             'classes': ('collapse',)
#         }),
#         ('Timestamps', {
#             'fields': ('created_at', 'updated_at'),
#             'classes': ('collapse',)
#         })
#     )
#
#     def full_name(self, obj):
#         return f"{obj.first_name} {obj.last_name}"
#     full_name.short_description = 'Name'
#
#
# @admin.register(Employee)
# class EmployeeAdmin(admin.ModelAdmin):
#     list_display = ['full_name', 'employee_id', 'job_title', 'department', 'hire_date', 'is_active']
#     list_filter = ['department', 'job_title', 'is_active', 'hire_date']
#     search_fields = ['first_name', 'last_name', 'employee_id', 'email']
#     readonly_fields = ['created_at', 'updated_at', 'hire_date']
#
#     def full_name(self, obj):
#         return f"{obj.first_name} {obj.last_name}"
#     full_name.short_description = 'Name'
#
#
# @admin.register(AppointmentStatus)
# class AppointmentStatusAdmin(admin.ModelAdmin):
#     list_display = ['name', 'description', 'color_code', 'order', 'is_active']
#     list_filter = ['is_active']
#     ordering = ['order']
#
#
# @admin.register(Appointment)
# class AppointmentAdmin(admin.ModelAdmin):
#     list_display = ['patient_name', 'doctor_name', 'service_type', 'date', 'start_time',
#                    'status_colored', 'priority', 'paid']
#     list_filter = ['priority', 'paid', 'date', 'doctor', 'service_type']
#     search_fields = ['patient__first_name', 'patient__last_name',
#                     'doctor__first_name', 'doctor__last_name']
#     readonly_fields = ['created_at', 'updated_at', 'confirmed_at', 'cancelled_at', 'duration_minutes']
#     date_hierarchy = 'date'
#
#     fieldsets = (
#         ('Appointment Details', {
#             'fields': ('patient', 'doctor', 'service_type', 'service')
#         }),
#         ('Scheduling', {
#             'fields': ('date', 'start_time', 'end_time', 'duration_minutes')
#         }),
#         ('Status & Priority', {
#             'fields': ('status', 'priority', 'confirmed_at', 'confirmed_by')
#         }),
#         ('Payment', {
#             'fields': ('payment_type', 'paid', 'amount_to_pay')
#         }),
#         ('Additional Information', {
#             'fields': ('want_reminder', 'reminder_sent', 'additional_info')
#         }),
#         ('Cancellation', {
#             'fields': ('cancellation_reason', 'cancelled_at', 'cancelled_by'),
#             'classes': ('collapse',)
#         }),
#         ('System', {
#             'fields': ('reschedule_attempts', 'created_at', 'updated_at'),
#             'classes': ('collapse',)
#         })
#     )
#
#     def patient_name(self, obj):
#         return f"{obj.patient.first_name} {obj.patient.last_name}"
#     patient_name.short_description = 'Patient'
#
#     def doctor_name(self, obj):
#         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
#     doctor_name.short_description = 'Doctor'
#
#     def status_colored(self, obj):
#         color = obj.status.color_code if obj.status else '#000000'
#         return format_html(
#             '<span style="color: {};">{}</span>',
#             color,
#             obj.status.get_name_display() if obj.status else 'Unknown'
#         )
#     status_colored.short_description = 'Status'
#
#     actions = ['mark_as_confirmed', 'mark_as_completed', 'mark_as_cancelled']
#
#     def mark_as_confirmed(self, request, queryset):
#         confirmed_status = AppointmentStatus.objects.get(name='confirmed')
#         count = queryset.update(status=confirmed_status, confirmed_at=timezone.now())
#         self.message_user(request, f'{count} appointments marked as confirmed.')
#     mark_as_confirmed.short_description = 'Mark selected appointments as confirmed'
#
#     def mark_as_completed(self, request, queryset):
#         completed_status = AppointmentStatus.objects.get(name='completed')
#         count = queryset.update(status=completed_status)
#         self.message_user(request, f'{count} appointments marked as completed.')
#     mark_as_completed.short_description = 'Mark selected appointments as completed'
#
#     def mark_as_cancelled(self, request, queryset):
#         cancelled_status = AppointmentStatus.objects.get(name='cancelled')
#         count = queryset.update(status=cancelled_status, cancelled_at=timezone.now())
#         self.message_user(request, f'{count} appointments marked as cancelled.')
#     mark_as_cancelled.short_description = 'Mark selected appointments as cancelled'
#
#
# @admin.register(RecurringAppointment)
# class RecurringAppointmentAdmin(admin.ModelAdmin):
#     list_display = ['patient_name', 'doctor_name', 'service_type', 'frequency',
#                    'start_date', 'is_active', 'created_occurrences']
#     list_filter = ['frequency', 'is_active', 'start_date']
#     search_fields = ['patient__first_name', 'patient__last_name',
#                     'doctor__first_name', 'doctor__last_name']
#     readonly_fields = ['created_at', 'updated_at', 'created_occurrences']
#
#     def patient_name(self, obj):
#         return f"{obj.patient.first_name} {obj.patient.last_name}"
#     patient_name.short_description = 'Patient'
#
#     def doctor_name(self, obj):
#         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
#     doctor_name.short_description = 'Doctor'
#
#
# @admin.register(AppointmentWaitlist)
# class AppointmentWaitlistAdmin(admin.ModelAdmin):
#     list_display = ['patient_name', 'doctor_name', 'service_type', 'preferred_date',
#                    'priority_score', 'is_active', 'notified_at']
#     list_filter = ['is_active', 'preferred_date', 'notified_at']
#     search_fields = ['patient__first_name', 'patient__last_name',
#                     'doctor__first_name', 'doctor__last_name']
#     readonly_fields = ['created_at', 'updated_at', 'notified_at', 'response_deadline']
#
#     def patient_name(self, obj):
#         return f"{obj.patient.first_name} {obj.patient.last_name}"
#     patient_name.short_description = 'Patient'
#
#     def doctor_name(self, obj):
#         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
#     doctor_name.short_description = 'Doctor'
#
#
# @admin.register(WorkingHours)
# class WorkingHoursAdmin(admin.ModelAdmin):
#     list_display = ['doctor_name', 'day_of_week_display', 'start_time', 'end_time', 'is_active']
#     list_filter = ['day_of_week', 'is_active']
#     search_fields = ['doctor__first_name', 'doctor__last_name']
#
#     def doctor_name(self, obj):
#         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
#     doctor_name.short_description = 'Doctor'
#
#     def day_of_week_display(self, obj):
#         return obj.get_day_of_week_display()
#     day_of_week_display.short_description = 'Day'
#
#
# @admin.register(BreakTime)
# class BreakTimeAdmin(admin.ModelAdmin):
#     list_display = ['doctor_name', 'day_of_week_display', 'start_time', 'end_time', 'description', 'is_active']
#     list_filter = ['day_of_week', 'is_active']
#     search_fields = ['doctor__first_name', 'doctor__last_name', 'description']
#     readonly_fields = ['created_at', 'updated_at']
#
#     def doctor_name(self, obj):
#         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
#     doctor_name.short_description = 'Doctor'
#
#     def day_of_week_display(self, obj):
#         return obj.get_day_of_week_display()
#     day_of_week_display.short_description = 'Day'
#
#
# @admin.register(DayOff)
# class DayOffAdmin(admin.ModelAdmin):
#     list_display = ['doctor_name', 'start_date', 'end_date', 'duration_days', 'is_approved', 'approved_by']
#     list_filter = ['is_approved', 'start_date']
#     search_fields = ['doctor__first_name', 'doctor__last_name', 'description']
#     readonly_fields = ['created_at', 'updated_at']
#
#     def doctor_name(self, obj):
#         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
#     doctor_name.short_description = 'Doctor'
#
#     def duration_days(self, obj):
#         return (obj.end_date - obj.start_date).days + 1
#     duration_days.short_description = 'Duration (days)'
#
#     actions = ['approve_day_off']
#
#     def approve_day_off(self, request, queryset):
#         count = queryset.update(is_approved=True, approved_by=request.user)
#         self.message_user(request, f'{count} day off requests approved.')
#     approve_day_off.short_description = 'Approve selected day off requests'
#
#
# @admin.register(Config)
# class ConfigAdmin(admin.ModelAdmin):
#     list_display = ['website_name', 'slot_duration', 'advance_booking_days',
#                    'cancellation_deadline_hours', 'enable_waitlist']
#     readonly_fields = ['created_at', 'updated_at']
#
#     fieldsets = (
#         ('Basic Settings', {
#             'fields': ('website_name', 'app_offered_by_label')
#         }),
#         ('Appointment Settings', {
#             'fields': ('slot_duration', 'appointment_buffer_time', 'advance_booking_days',
#                       'cancellation_deadline_hours', 'default_reschedule_limit')
#         }),
#         ('Feature Toggles', {
#             'fields': ('enable_waitlist', 'auto_confirm_appointments',
#                       'allow_staff_change_on_reschedule')
#         }),
#         ('Notification Settings', {
#             'fields': ('send_email_reminders', 'send_sms_reminders')
#         }),
#         ('Time Settings', {
#             'fields': ('lead_time', 'finish_time'),
#             'classes': ('collapse',)
#         }),
#         ('Timestamps', {
#             'fields': ('created_at', 'updated_at'),
#             'classes': ('collapse',)
#         })
#     )
#
#     def has_add_permission(self, request):
#         # Only allow one config instance
#         return not Config.objects.exists()
#
#
# # @admin.register(Prescription)
# # class PrescriptionAdmin(admin.ModelAdmin):
# #     list_display = ['patient_name', 'doctor_name', 'medication', 'dosage', ]
# #     list_filter = ['doctor']
# #     search_fields = ['patient__first_name', 'patient__last_name', 'medication']
# #     # readonly_fields = ['created_at', 'updated_at', 'issued_at']
# #
# #     def patient_name(self, obj):
# #         return f"{obj.patient.first_name} {obj.patient.last_name}"
# #     patient_name.short_description = 'Patient'
# #
# #     def doctor_name(self, obj):
# #         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
# #     doctor_name.short_description = 'Doctor'
#
#
# # @admin.register(LabResult)
# # class LabResultAdmin(admin.ModelAdmin):
# #     list_display = ['patient_name', 'test_name', 'status', 'tested_at', 'doctor_name']
# #     list_filter = ['status', 'tested_at', 'doctor']
# #     search_fields = ['patient__first_name', 'patient__last_name', 'test_name', 'test_code']
# #     readonly_fields = ['created_at', 'updated_at']
# #
# #     def patient_name(self, obj):
# #         return f"{obj.patient.first_name} {obj.patient.last_name}"
# #     patient_name.short_description = 'Patient'
# #
# #     def doctor_name(self, obj):
# #         if obj.doctor:
# #             return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
# #         return '-'
# #     doctor_name.short_description = 'Doctor'
#
#
# # @admin.register(MedicalRecord)
# # class MedicalRecordAdmin(admin.ModelAdmin):
# #     list_display = ['patient_name', 'doctor_name', 'diagnosis_short', 'created_at', 'is_confidential']
# #     list_filter = ['is_confidential', 'created_at', 'doctor']
# #     search_fields = ['patient__first_name', 'patient__last_name', 'diagnosis']
# #     readonly_fields = ['created_at', 'updated_at']
# #
# #     def patient_name(self, obj):
# #         return f"{obj.patient.first_name} {obj.patient.last_name}"
# #     patient_name.short_description = 'Patient'
# #
# #     def doctor_name(self, obj):
# #         return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
# #     doctor_name.short_description = 'Doctor'
# #
# #     def diagnosis_short(self, obj):
# #         return obj.diagnosis[:50] + '...' if len(obj.diagnosis) > 50 else obj.diagnosis
# #     diagnosis_short.short_description = 'Diagnosis'
#
#
# @admin.register(InsuranceProvider)
# class InsuranceProviderAdmin(admin.ModelAdmin):
#     list_display = ['patient_name', 'insurance_company', 'policy_number',
#                    'valid_from', 'valid_until', 'is_valid_now']
#     list_filter = ['insurance_company', 'valid_until']
#     search_fields = ['patient__first_name', 'patient__last_name', 'insurance_company', 'policy_number']
#     readonly_fields = ['created_at', 'updated_at']
#
#     def patient_name(self, obj):
#         return f"{obj.patient.first_name} {obj.patient.last_name}"
#     patient_name.short_description = 'Patient'
#
#     def is_valid_now(self, obj):
#         return obj.is_valid()
#     is_valid_now.boolean = True
#     is_valid_now.short_description = 'Currently Valid'
#
#
# @admin.register(Billing)
# class BillingAdmin(admin.ModelAdmin):
#     list_display = ['bill_number', 'patient_name', 'amount', 'paid_amount',
#                    'outstanding_amount', 'status', 'due_date']
#     list_filter = ['status', 'due_date', 'created_at']
#     search_fields = ['bill_number', 'patient__first_name', 'patient__last_name']
#     readonly_fields = ['created_at', 'updated_at', 'bill_number', 'outstanding_amount']
#
#     def patient_name(self, obj):
#         return f"{obj.patient.first_name} {obj.patient.last_name}"
#     patient_name.short_description = 'Patient'
#
#
# @admin.register(Payment)
# class PaymentAdmin(admin.ModelAdmin):
#     list_display = ['billing_bill_number', 'amount', 'payment_method',
#                    'processed_by_name']
#     list_filter = ['payment_method']
#     search_fields = ['billing__bill_number']
#     readonly_fields = ['created_at', 'updated_at']
#
#     def billing_bill_number(self, obj):
#         return obj.billing.bill_number
#     billing_bill_number.short_description = 'Bill Number'
#
#     def processed_by_name(self, obj):
#         if obj.processed_by:
#             return f"{obj.processed_by.first_name} {obj.processed_by.last_name}"
#         return '-'
#     processed_by_name.short_description = 'Processed By'
#
#
# # Custom admin site configuration
# admin.site.site_header = 'Medical Appointment System Administration'
# admin.site.site_title = 'Medical Appointments Admin'
# admin.site.index_title = 'Welcome to Medical Appointment System Administration'
