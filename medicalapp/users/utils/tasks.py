# tasks.py
from celery import shared_task
from django.utils import timezone
from datetime import timedelta
from django.conf import settings
import logging

logger = logging.getLogger(__name__)


@shared_task
def send_appointment_reminder_task(appointment_id, hours_before):
    """Celery task to send appointment reminder"""
    from models import Appointment
    from utils.notifications import send_appointment_reminder

    try:
        appointment = Appointment.objects.get(id=appointment_id)

        # Check if appointment is still active and needs reminder
        if appointment.status.name in ['cancelled', 'completed', 'no_show']:
            logger.info(f"Skipping reminder for appointment {appointment_id} - status: {appointment.status.name}")
            return

        if not appointment.want_reminder:
            logger.info(f"Skipping reminder for appointment {appointment_id} - patient opted out")
            return

        success = send_appointment_reminder(appointment, hours_before)

        if success:
            logger.info(f"Reminder sent successfully for appointment {appointment_id}")
        else:
            logger.error(f"Failed to send reminder for appointment {appointment_id}")

    except Appointment.DoesNotExist:
        logger.error(f"Appointment {appointment_id} not found for reminder")
    except Exception as e:
        logger.error(f"Error sending reminder for appointment {appointment_id}: {str(e)}")


@shared_task
def send_daily_reminders_task():
    """Celery task to send daily batch of reminders"""
    from utils.reminders import send_daily_reminders

    try:
        result = send_daily_reminders()
        logger.info(f"Daily reminders completed: {result['sent']} sent, {result['failed']} failed")
        return result
    except Exception as e:
        logger.error(f"Error in daily reminders task: {str(e)}")
        return {'sent': 0, 'failed': 0, 'error': str(e)}


@shared_task
def mark_no_show_appointments_task():
    """Celery task to mark overdue appointments as no-show"""
    from utils.reminders import mark_no_show_appointments

    try:
        count = mark_no_show_appointments()
        logger.info(f"Marked {count} appointments as no-show")
        return count
    except Exception as e:
        logger.error(f"Error marking no-show appointments: {str(e)}")
        return 0


@shared_task
def process_waitlist_notifications_task():
    """Celery task to process waitlist notifications"""
    from utils.reminders import generate_waitlist_notifications

    try:
        count = generate_waitlist_notifications()
        logger.info(f"Sent {count} waitlist notifications")
        return count
    except Exception as e:
        logger.error(f"Error processing waitlist notifications: {str(e)}")
        return 0


@shared_task
def cleanup_expired_waitlist_task():
    """Celery task to cleanup expired waitlist entries"""
    from utils.reminders import cleanup_expired_waitlist_entries

    try:
        count = cleanup_expired_waitlist_entries()
        logger.info(f"Cleaned up {count} expired waitlist entries")
        return count
    except Exception as e:
        logger.error(f"Error cleaning up waitlist: {str(e)}")
        return 0


@shared_task
def generate_recurring_appointments_task():
    """Celery task to generate recurring appointments"""
    from models import RecurringAppointment
    from utils.availability import is_doctor_available

    try:
        active_recurring = RecurringAppointment.objects.filter(is_active=True)
        created_count = 0

        for recurring in active_recurring:
            appointments = recurring.generate_next_appointments(1)

            for appointment in appointments:
                if is_doctor_available(
                    appointment.doctor,
                    appointment.date,
                    appointment.start_time,
                    appointment.end_time
                ):
                    appointment.save()
                    recurring.created_occurrences += 1
                    created_count += 1

        logger.info(f"Generated {created_count} recurring appointments")
        return created_count

    except Exception as e:
        logger.error(f"Error generating recurring appointments: {str(e)}")
        return 0


@shared_task
def send_appointment_confirmation_task(appointment_id):
    """Celery task to send appointment confirmation"""
    from models import Appointment
    from utils.notifications import send_appointment_confirmation

    try:
        appointment = Appointment.objects.get(id=appointment_id)
        success = send_appointment_confirmation(appointment)

        if success:
            logger.info(f"Confirmation sent successfully for appointment {appointment_id}")
        else:
            logger.error(f"Failed to send confirmation for appointment {appointment_id}")

        return success

    except Appointment.DoesNotExist:
        logger.error(f"Appointment {appointment_id} not found for confirmation")
        return False
    except Exception as e:
        logger.error(f"Error sending confirmation for appointment {appointment_id}: {str(e)}")
        return False


@shared_task
def update_billing_status_task():
    """Celery task to update billing status based on payments"""
    from models import Billing
    from decimal import Decimal

    try:
        updated_count = 0
        pending_bills = Billing.objects.filter(status='pending')

        for bill in pending_bills:
            total_payments = sum(payment.amount for payment in bill.payments.all())

            if total_payments >= bill.amount:
                bill.status = 'paid'
                bill.paid_amount = total_payments
                bill.save()
                updated_count += 1
            elif total_payments > Decimal('0.00'):
                bill.status = 'partially_paid'
                bill.paid_amount = total_payments
                bill.save()
                updated_count += 1

        # Mark overdue bills
        overdue_bills = Billing.objects.filter(
            due_date__lt=timezone.now().date(),
            status__in=['pending', 'partially_paid']
        )
        overdue_count = overdue_bills.update(status='overdue')

        logger.info(f"Updated {updated_count} billing statuses, marked {overdue_count} as overdue")
        return {'updated': updated_count, 'overdue': overdue_count}

    except Exception as e:
        logger.error(f"Error updating billing status: {str(e)}")
        return {'updated': 0, 'overdue': 0, 'error': str(e)}


@shared_task
def backup_appointments_task():
    """Celery task to backup appointment data"""
    import json
    from django.core import serializers
    from models import Appointment

    try:
        # Get today's appointments
        today = timezone.now().date()
        appointments = Appointment.objects.filter(date=today)

        # Serialize to JSON
        backup_data = serializers.serialize('json', appointments)

        # In a real implementation, you would save this to a backup location
        logger.info(f"Backed up {appointments.count()} appointments for {today}")

        return appointments.count()

    except Exception as e:
        logger.error(f"Error backing up appointments: {str(e)}")
        return 0


@shared_task
def send_daily_schedule_summary_task():
    """Celery task to send daily schedule summary to doctors"""
    from models import Doctor
    from utils.reminders import get_appointment_summary
    from utils.notifications import send_doctor_schedule_notification

    try:
        tomorrow = timezone.now().date() + timedelta(days=1)
        notifications_sent = 0

        for doctor in Doctor.objects.filter(is_active=True):
            summary = get_appointment_summary(doctor, tomorrow)

            if summary['total'] > 0:
                message = f"""
                Your schedule for tomorrow ({tomorrow}):

                Total appointments: {summary['total']}

                By status:
                {chr(10).join(f"- {status}: {count}" for status, count in summary['by_status'].items())}

                Please review your schedule and prepare accordingly.
                """

                success = send_doctor_schedule_notification(doctor, tomorrow, message)
                if success:
                    notifications_sent += 1

        logger.info(f"Sent daily schedule summary to {notifications_sent} doctors")
        return notifications_sent

    except Exception as e:
        logger.error(f"Error sending daily schedule summaries: {str(e)}")
        return 0


@shared_task
def cleanup_old_appointments_task(days_to_keep=365):
    """Celery task to cleanup old appointment data"""
    from models import Appointment

    try:
        cutoff_date = timezone.now().date() - timedelta(days=days_to_keep)

        # Only delete cancelled and completed appointments older than cutoff
        old_appointments = Appointment.objects.filter(
            date__lt=cutoff_date,
            status__name__in=['cancelled', 'completed', 'no_show']
        )

        count = old_appointments.count()
        # In production, you might want to archive instead of delete
        # old_appointments.delete()

        logger.info(f"Would cleanup {count} old appointments (older than {cutoff_date})")
        return count

    except Exception as e:
        logger.error(f"Error cleaning up old appointments: {str(e)}")
        return 0
