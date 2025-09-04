# utils/notifications.py
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
import logging

logger = logging.getLogger(__name__)


def send_appointment_confirmation(appointment):
    """Send appointment confirmation email to patient"""
    try:
        subject = f"Appointment Confirmation - {appointment.date}"

        context = {
            'appointment': appointment,
            'patient': appointment.patient,
            'doctor': appointment.doctor,
            'service_type': appointment.service_type,
            'hospital_name': getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('HOSPITAL_NAME', 'Hospital'),
        }

        html_message = render_to_string('appointment_confirmation.html', context)
        plain_message = f"""
        Dear {appointment.patient.first_name} {appointment.patient.last_name},

        Your appointment has been confirmed!

        Details:
        - Date: {appointment.date}
        - Time: {appointment.start_time} - {appointment.end_time}
        - Doctor: Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
        - Service: {appointment.service_type.name}
        - Location: {appointment.service_type.department.hospital.address}

        Please arrive 15 minutes before your scheduled time.

        If you need to reschedule or cancel, please contact us at least 24 hours in advance.

        Thank you for choosing our services.
        """

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[appointment.patient.email],
            html_message=html_message,
            fail_silently=False,
        )

        logger.info(f"Confirmation email sent for appointment {appointment.id}")
        return True

    except Exception as e:
        logger.error(f"Failed to send confirmation email for appointment {appointment.id}: {str(e)}")
        return False


def send_appointment_reminder(appointment, hours_before=24):
    """Send appointment reminder email to patient"""
    try:
        subject = f"Appointment Reminder - Tomorrow at {appointment.start_time}"
        if hours_before == 2:
            subject = f"Appointment Reminder - Today at {appointment.start_time}"

        context = {
            'appointment': appointment,
            'patient': appointment.patient,
            'doctor': appointment.doctor,
            'service_type': appointment.service_type,
            'hours_before': hours_before,
            'hospital_name': getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('HOSPITAL_NAME', 'Hospital'),
        }

        html_message = render_to_string('appointment_reminder.html', context)

        if hours_before == 24:
            plain_message = f"""
            Dear {appointment.patient.first_name} {appointment.patient.last_name},

            This is a reminder that you have an appointment scheduled for tomorrow.

            Details:
            - Date: {appointment.date}
            - Time: {appointment.start_time} - {appointment.end_time}
            - Doctor: Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
            - Service: {appointment.service_type.name}
            - Location: {appointment.service_type.department.hospital.address}

            Please arrive 15 minutes before your scheduled time.

            If you need to reschedule or cancel, please contact us as soon as possible.
            """
        else:
            plain_message = f"""
            Dear {appointment.patient.first_name} {appointment.patient.last_name},

            This is a reminder that you have an appointment scheduled for today.

            Details:
            - Time: {appointment.start_time} - {appointment.end_time}
            - Doctor: Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
            - Service: {appointment.service_type.name}
            - Location: {appointment.service_type.department.hospital.address}

            Please arrive 15 minutes before your scheduled time.
            """

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[appointment.patient.email],
            html_message=html_message,
            fail_silently=False,
        )

        # Mark reminder as sent
        appointment.reminder_sent = True
        appointment.save(update_fields=['reminder_sent'])

        logger.info(f"Reminder email sent for appointment {appointment.id} ({hours_before}h before)")
        return True

    except Exception as e:
        logger.error(f"Failed to send reminder email for appointment {appointment.id}: {str(e)}")
        return False


def send_cancellation_notification(appointment):
    """Send appointment cancellation notification to patient"""
    try:
        subject = f"Appointment Cancelled - {appointment.date}"

        context = {
            'appointment': appointment,
            'patient': appointment.patient,
            'doctor': appointment.doctor,
            'service_type': appointment.service_type,
            'cancellation_reason': appointment.cancellation_reason,
            'hospital_name': getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('HOSPITAL_NAME', 'Hospital'),
        }

        html_message = render_to_string('appointment_cancellation.html', context)
        plain_message = f"""
        Dear {appointment.patient.first_name} {appointment.patient.last_name},

        Your appointment scheduled for {appointment.date} at {appointment.start_time} has been cancelled.

        Original appointment details:
        - Date: {appointment.date}
        - Time: {appointment.start_time} - {appointment.end_time}
        - Doctor: Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
        - Service: {appointment.service_type.name}

        {f'Reason: {appointment.cancellation_reason}' if appointment.cancellation_reason else ''}

        If you would like to reschedule, please contact us to book a new appointment.

        We apologize for any inconvenience caused.
        """

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[appointment.patient.email],
            html_message=html_message,
            fail_silently=False,
        )

        logger.info(f"Cancellation email sent for appointment {appointment.id}")
        return True

    except Exception as e:
        logger.error(f"Failed to send cancellation email for appointment {appointment.id}: {str(e)}")
        return False


def send_waitlist_notification(waitlist_entry):
    """Send notification to patient when a slot becomes available"""
    try:
        subject = f"Appointment Slot Available - {waitlist_entry.preferred_date}"

        context = {
            'waitlist_entry': waitlist_entry,
            'patient': waitlist_entry.patient,
            'doctor': waitlist_entry.doctor,
            'service_type': waitlist_entry.service_type,
            'response_deadline': waitlist_entry.response_deadline,
            'hospital_name': getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('HOSPITAL_NAME', 'Hospital'),
        }

        html_message = render_to_string('waitlist_notification.html', context)
        plain_message = f"""
        Dear {waitlist_entry.patient.first_name} {waitlist_entry.patient.last_name},

        Good news! A slot has become available for your requested appointment.

        Details:
        - Date: {waitlist_entry.preferred_date}
        - Doctor: Dr. {waitlist_entry.doctor.first_name} {waitlist_entry.doctor.last_name}
        - Service: {waitlist_entry.service_type.name}

        Please respond by {waitlist_entry.response_deadline.strftime('%Y-%m-%d %H:%M')} to confirm your appointment.

        Contact us immediately to secure this slot.
        """

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[waitlist_entry.patient.email],
            html_message=html_message,
            fail_silently=False,
        )

        logger.info(f"Waitlist notification sent for entry {waitlist_entry.id}")
        return True

    except Exception as e:
        logger.error(f"Failed to send waitlist notification for entry {waitlist_entry.id}: {str(e)}")
        return False


def send_doctor_schedule_notification(doctor, date, message):
    """Send schedule-related notifications to doctor"""
    try:
        subject = f"Schedule Update - {date}"

        plain_message = f"""
        Dear Dr. {doctor.first_name} {doctor.last_name},

        {message}

        Date: {date}

        Please review your schedule and contact administration if you have any questions.
        """

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[doctor.email],
            fail_silently=False,
        )

        logger.info(f"Schedule notification sent to doctor {doctor.id}")
        return True

    except Exception as e:
        logger.error(f"Failed to send schedule notification to doctor {doctor.id}: {str(e)}")
        return False


def send_bulk_reminders(appointments):
    """Send reminder emails to multiple appointments"""
    successful = 0
    failed = 0

    for appointment in appointments:
        appointment_datetime = timezone.datetime.combine(appointment.date, appointment.start_time)
        appointment_datetime = timezone.make_aware(appointment_datetime)
        hours_until = (appointment_datetime - timezone.now()).total_seconds() / 3600

        # Determine which reminder to send
        if 23 <= hours_until <= 25:  # 24 hour reminder
            if send_appointment_reminder(appointment, 24):
                successful += 1
            else:
                failed += 1
        elif 1 <= hours_until <= 3:  # 2 hour reminder
            if send_appointment_reminder(appointment, 2):
                successful += 1
            else:
                failed += 1

    logger.info(f"Bulk reminders sent: {successful} successful, {failed} failed")
    return {'successful': successful, 'failed': failed}


def notify_appointment_status_change(appointment, old_status, new_status):
    """Send notification when appointment status changes"""
    try:
        status_messages = {
            'confirmed': 'Your appointment has been confirmed.',
            'rescheduled': 'Your appointment has been rescheduled.',
            'cancelled': 'Your appointment has been cancelled.',
            'completed': 'Your appointment has been completed.',
            'no_show': 'You missed your scheduled appointment.',
        }

        if new_status.name in status_messages:
            subject = f"Appointment Status Update - {appointment.date}"
            message = status_messages[new_status.name]

            plain_message = f"""
            Dear {appointment.patient.first_name} {appointment.patient.last_name},

            {message}

            Appointment Details:
            - Date: {appointment.date}
            - Time: {appointment.start_time} - {appointment.end_time}
            - Doctor: Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
            - Service: {appointment.service_type.name}

            If you have any questions, please contact us.
            """

            send_mail(
                subject=subject,
                message=plain_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[appointment.patient.email],
                fail_silently=False,
            )

            logger.info(f"Status change notification sent for appointment {appointment.id}: {old_status} -> {new_status}")
            return True

    except Exception as e:
        logger.error(f"Failed to send status change notification for appointment {appointment.id}: {str(e)}")
        return False
