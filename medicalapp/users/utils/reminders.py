# utils/reminders.py
from django.utils import timezone
from datetime import timedelta
from django.conf import settings
from .notifications import send_appointment_reminder, send_bulk_reminders
import logging

logger = logging.getLogger(__name__)


def get_appointments_needing_reminders():
    """Get appointments that need reminder notifications"""
    from models import Appointment, AppointmentStatus

    now = timezone.now()
    reminder_hours = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('REMINDER_HOURS_BEFORE', [24, 2])

    appointments_to_remind = []

    for hours in reminder_hours:
        # Calculate the time window for reminders
        target_time = now + timedelta(hours=hours)
        window_start = target_time - timedelta(minutes=30)  # 30-minute window
        window_end = target_time + timedelta(minutes=30)

        # Find appointments in the time window that haven't been reminded yet
        appointments = Appointment.objects.filter(
            date=target_time.date(),
            start_time__time__range=(window_start.time(), window_end.time()),
            want_reminder=True,
            reminder_sent=False,
            status__name__in=['confirmed', 'rescheduled']
        ).select_related('patient', 'doctor', 'service_type')

        appointments_to_remind.extend(appointments)

    return appointments_to_remind


def send_daily_reminders():
    """Send all due reminder notifications"""
    appointments = get_appointments_needing_reminders()

    if not appointments:
        logger.info("No appointments need reminders at this time")
        return {'sent': 0, 'failed': 0}

    logger.info(f"Sending reminders for {len(appointments)} appointments")
    result = send_bulk_reminders(appointments)

    return result


def schedule_appointment_reminders(appointment):
    """Schedule reminder tasks for a new appointment"""
    from tasks import send_appointment_reminder_task

    if not appointment.want_reminder:
        return

    reminder_hours = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('REMINDER_HOURS_BEFORE', [24, 2])
    appointment_datetime = timezone.datetime.combine(appointment.date, appointment.start_time)
    appointment_datetime = timezone.make_aware(appointment_datetime)

    for hours in reminder_hours:
        reminder_time = appointment_datetime - timedelta(hours=hours)

        # Only schedule if reminder time is in the future
        if reminder_time > timezone.now():
            send_appointment_reminder_task.apply_async(
                args=[appointment.id, hours],
                eta=reminder_time
            )
            logger.info(f"Scheduled {hours}h reminder for appointment {appointment.id} at {reminder_time}")


def cancel_appointment_reminders(appointment):
    """Cancel scheduled reminder tasks for an appointment"""
    # Note: This would require task tracking to implement properly
    # For now, we'll rely on checking appointment status in the task
    logger.info(f"Reminder cancellation requested for appointment {appointment.id}")


def get_overdue_appointments():
    """Get appointments that are overdue (past scheduled time with no status update)"""
    from models import Appointment

    now = timezone.now()
    overdue_threshold = now - timedelta(hours=2)  # 2 hours past appointment time

    overdue_appointments = Appointment.objects.filter(
        date__lt=now.date(),
        status__name__in=['confirmed', 'pending'],
    ).union(
        Appointment.objects.filter(
            date=now.date(),
            start_time__lt=overdue_threshold.time(),
            status__name__in=['confirmed', 'pending'],
        )
    )

    return overdue_appointments


def mark_no_show_appointments():
    """Mark overdue appointments as no-show"""
    from models import AppointmentStatus

    overdue_appointments = get_overdue_appointments()
    no_show_status = AppointmentStatus.objects.get(name='no_show')

    count = 0
    for appointment in overdue_appointments:
        appointment.status = no_show_status
        appointment.save()

        logger.info(f"Marked appointment {appointment.id} as no-show")
        count += 1

    return count


def get_upcoming_appointments(days_ahead=7):
    """Get upcoming appointments for the next specified days"""
    from models import Appointment

    start_date = timezone.now().date()
    end_date = start_date + timedelta(days=days_ahead)

    upcoming = Appointment.objects.filter(
        date__range=(start_date, end_date),
        status__name__in=['confirmed', 'pending', 'rescheduled']
    ).select_related('patient', 'doctor', 'service_type').order_by('date', 'start_time')

    return upcoming


def get_appointment_summary(doctor=None, date=None):
    """Get appointment summary for a doctor or date"""
    from models import Appointment

    if date is None:
        date = timezone.now().date()

    query = Appointment.objects.filter(date=date)
    if doctor:
        query = query.filter(doctor=doctor)

    appointments = query.select_related('patient', 'doctor', 'service_type', 'status')

    summary = {
        'total': appointments.count(),
        'by_status': {},
        'by_doctor': {},
        'time_slots': []
    }

    for appointment in appointments:
        # Count by status
        status_name = appointment.status.get_name_display()
        summary['by_status'][status_name] = summary['by_status'].get(status_name, 0) + 1

        # Count by doctor
        doctor_name = f"Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}"
        summary['by_doctor'][doctor_name] = summary['by_doctor'].get(doctor_name, 0) + 1

        # Add time slot info
        summary['time_slots'].append({
            'time': f"{appointment.start_time} - {appointment.end_time}",
            'patient': f"{appointment.patient.first_name} {appointment.patient.last_name}",
            'doctor': doctor_name,
            'service': appointment.service_type.name,
            'status': status_name
        })

    summary['time_slots'].sort(key=lambda x: x['time'])

    return summary


def check_appointment_capacity(doctor, date):
    """Check appointment capacity for a doctor on a specific date"""
    from utils.availability import get_doctor_available_slots, get_doctor_booked_slots

    available_slots = get_doctor_available_slots(doctor, date)
    booked_slots = get_doctor_booked_slots(doctor, date)

    total_capacity = len(available_slots) + len(booked_slots)
    utilization = len(booked_slots) / total_capacity if total_capacity > 0 else 0

    return {
        'total_capacity': total_capacity,
        'booked_slots': len(booked_slots),
        'available_slots': len(available_slots),
        'utilization_percentage': round(utilization * 100, 2),
        'is_fully_booked': len(available_slots) == 0,
        'next_available': available_slots[0] if available_slots else None
    }


def generate_waitlist_notifications():
    """Generate notifications for waitlist entries when slots become available"""
    from models import AppointmentWaitlist
    from utils.availability import get_doctor_available_slots

    active_waitlist = AppointmentWaitlist.objects.filter(
        is_active=True,
        preferred_date__gte=timezone.now().date()
    ).select_related('patient', 'doctor', 'service_type')

    notifications_sent = 0

    for entry in active_waitlist:
        available_slots = get_doctor_available_slots(
            entry.doctor,
            entry.preferred_date,
            entry.service_type
        )

        if available_slots:
            # Check if any slot matches the preferred time range
            suitable_slots = available_slots
            if entry.preferred_time_start or entry.preferred_time_end:
                suitable_slots = []
                for slot in available_slots:
                    slot_start = timezone.datetime.strptime(slot['start_time'], '%H:%M').time()
                    slot_end = timezone.datetime.strptime(slot['end_time'], '%H:%M').time()

                    if entry.preferred_time_start and slot_start < entry.preferred_time_start:
                        continue
                    if entry.preferred_time_end and slot_end > entry.preferred_time_end:
                        continue

                    suitable_slots.append(slot)

            if suitable_slots:
                entry.notify_patient()
                notifications_sent += 1

    logger.info(f"Sent {notifications_sent} waitlist notifications")
    return notifications_sent


def cleanup_expired_waitlist_entries():
    """Remove expired waitlist entries"""
    from models import AppointmentWaitlist

    expired_entries = AppointmentWaitlist.objects.filter(
        response_deadline__lt=timezone.now(),
        is_active=True
    )

    count = expired_entries.count()
    expired_entries.update(is_active=False)

    logger.info(f"Cleaned up {count} expired waitlist entries")
    return count
