from datetime import datetime, timedelta, time
from django.utils import timezone
from django.conf import settings

# Import all models at the top to avoid repeated imports
from users.models import (
    Appointment, WorkingHours, DayOff, Config, BreakTime,
    AppointmentStatus, ServiceType, WorkingHoursOverride
)


def get_doctor_working_hours(doctor, date):
    """
    Get working hours for a doctor on a specific date with clear data hierarchy:
    1. Day offs (DayOff model) - highest priority
    2. Date-specific overrides (WorkingHoursOverride model)  
    3. Regular weekly pattern (WorkingHours/WorkingHoursItems models)
    4. Default: no working hours available
    
    Returns: (start_time, end_time) tuple or (None, None) if not available
    """
    import logging
    from django.core.cache import cache
    
    # Validate inputs
    if not doctor or not date:
        return None, None
    
    # Create cache key for this lookup
    cache_key = f"working_hours_{doctor.id}_{date}"
    
    # Try to get from cache first (5 minute cache)
    cached_result = cache.get(cache_key)
    if cached_result is not None:
        return cached_result
    
    logger = logging.getLogger(__name__)
    
    try:
        # PRIORITY 1: Check if doctor has a general day off (DayOff model)
        if is_doctor_on_day_off(doctor, date):
            logger.debug(f"Doctor {doctor.id} is on day off on {date}")
            cache.set(cache_key, (None, None), 300)  # Cache for 5 minutes
            return None, None
        
        # PRIORITY 2: Check for specific date overrides (WorkingHoursOverride model)
        try:
            override = WorkingHoursOverride.objects.select_related('doctor').get(
                doctor=doctor,
                date=date
            )
            if override.is_day_off:
                logger.debug(f"Doctor {doctor.id} has day off override on {date}")
                cache.set(cache_key, (None, None), 300)
                return None, None
            
            result = (override.start_time, override.end_time)
            logger.debug(f"Doctor {doctor.id} has override on {date}: {result[0]} - {result[1]}")
            cache.set(cache_key, result, 300)
            return result
            
        except WorkingHoursOverride.DoesNotExist:
            # No override found, continue to regular schedule
            pass
        except Exception as e:
            # Log error but continue with fallback to weekly pattern
            logger.warning(f"Error checking override for doctor {doctor.id} on {date}: {e}")
        
        # PRIORITY 3: Fall back to regular weekly pattern
        weekday = date.weekday()
        from users.models import WorkingHoursItems
        
        working_hours_item = WorkingHoursItems.objects.select_related('working_hours', 'working_hours__doctor').filter(
            working_hours__doctor=doctor,
            working_hours__is_active=True,
            day_of_week=weekday
        ).first()
        
        if working_hours_item:
            result = (working_hours_item.start_time, working_hours_item.end_time)
            logger.debug(f"Doctor {doctor.id} regular hours on {date} ({weekday}): {result[0]} - {result[1]}")
            cache.set(cache_key, result, 300)
            return result
        
        # PRIORITY 4: No working hours available
        logger.debug(f"Doctor {doctor.id} has no working hours on {date}")
        cache.set(cache_key, (None, None), 300)
        return None, None
        
    except Exception as e:
        # Log error and return None to indicate no working hours available
        logger.error(f"Error getting working hours for doctor {doctor.id} on {date}: {e}")
        cache.set(cache_key, (None, None), 60)  # Short cache on error
        return None, None


def get_doctor_break_times(doctor, date):
    """Get break times for a doctor on a specific date"""
    weekday = date.weekday()
    from users.models import WorkingHoursItems, BreakTime, BreakTimeItems
    
    break_periods = []
    
    # Method 1: Get break times through working hours items (legacy structure)
    working_hours_items = WorkingHoursItems.objects.filter(
        working_hours__doctor=doctor,
        working_hours__is_active=True,
        day_of_week=weekday
    )
    
    # Legacy break times linked to doctor and day (updated field reference)
    legacy_break_times = BreakTime.objects.filter(
        doctor=doctor,
        day_of_week=weekday,
        is_active=True,
        uses_items=False  # Only legacy structure
    )
    
    for break_time in legacy_break_times:
        if break_time.start_time and break_time.end_time:
            break_periods.append((break_time.start_time, break_time.end_time))
    
    # Method 2: Get break times with individual items (new structure)
    new_break_times = BreakTime.objects.filter(
        is_active=True,
        uses_items=True
    ).prefetch_related('items')
    
    for break_time in new_break_times:
        # Get items for this specific weekday
        items_for_day = break_time.items.filter(day_of_week=weekday)
        
        for item in items_for_day:
            # Check if this break time belongs to this doctor by checking working hours
            doctor_has_working_hours = WorkingHoursItems.objects.filter(
                working_hours__doctor=doctor,
                working_hours__is_active=True,
                day_of_week=weekday
            ).exists()
            
            if doctor_has_working_hours and item.start_time and item.end_time:
                break_periods.append((item.start_time, item.end_time))
    
    # Remove duplicates and sort by start time
    break_periods = sorted(list(set(break_periods)))
    return break_periods


def is_doctor_on_day_off(doctor, date):
    """Check if doctor is on day off for the given date"""
    return DayOff.objects.filter(
        doctor=doctor,
        start_date__lte=date,
        end_date__gte=date,
        is_approved=True
    ).exists()


def get_config_settings():
    """Get configuration settings"""
    try:
        config = Config.objects.first()
        return {
            'slot_duration': config.slot_duration if config and config.slot_duration else 30,
            'buffer_time': config.appointment_buffer_time if config and config.appointment_buffer_time else 5,
        }
    except Config.DoesNotExist:
        return {
            'slot_duration': 30,
            'buffer_time': 5,
        }


def is_doctor_available(doctor, date, start_time, end_time):
    """Check if doctor is available at given time"""
    # Check if doctor has day off
    if is_doctor_on_day_off(doctor, date):
        return False

    # Check working hours
    work_start, work_end = get_doctor_working_hours(doctor, date)
    if not work_start or not work_end:
        return False

    if start_time < work_start or end_time > work_end:
        return False

    # Check break times
    break_times = get_doctor_break_times(doctor, date)
    for break_start, break_end in break_times:
        # Check if appointment overlaps with break time
        if not (end_time <= break_start or start_time >= break_end):
            return False

    # Check for overlapping appointments
    overlapping = Appointment.objects.filter(
        doctor=doctor,
        date=date,
        start_time__lt=end_time,
        end_time__gt=start_time
    ).exclude(status__name__in=['cancelled', 'no_show']).exists()

    return not overlapping


def get_doctor_available_slots(doctor, date, service_type=None, duration_minutes=None):
    """Get available time slots for a doctor on a specific date"""
    work_start, work_end = get_doctor_working_hours(doctor, date)
    if not work_start or not work_end:
        return []

    # Check if doctor is on day off
    if is_doctor_on_day_off(doctor, date):
        return []

    # Get config settings
    config = get_config_settings()
    default_slot_duration = config['slot_duration']
    buffer_time = config['buffer_time']

    # Use service type duration if provided, otherwise use default
    if service_type and hasattr(service_type, 'duration_minutes') and service_type.duration_minutes:
        slot_duration = service_type.duration_minutes
    elif duration_minutes:
        slot_duration = duration_minutes
    else:
        slot_duration = default_slot_duration

    duration = timedelta(minutes=slot_duration)
    buffer = timedelta(minutes=buffer_time)
    current_time = datetime.combine(date, work_start)
    end_datetime = datetime.combine(date, work_end)

    # Get break times
    break_times = get_doctor_break_times(doctor, date)

    # Get existing appointments
    existing_appointments = Appointment.objects.filter(
        doctor=doctor,
        date=date
    ).exclude(status__name__in=['cancelled', 'no_show']).order_by('start_time')

    available_slots = []

    while current_time + duration <= end_datetime:
        slot_start = current_time.time()
        slot_end = (current_time + duration).time()

        # Check if slot conflicts with break times
        conflicts_with_break = False
        for break_start, break_end in break_times:
            # Skip break times with None values
            if break_start is None or break_end is None:
                continue
            if not (slot_end <= break_start or slot_start >= break_end):
                conflicts_with_break = True
                break

        # Check if slot conflicts with existing appointments
        conflicts_with_appointment = False
        for appointment in existing_appointments:
            # Add buffer time around appointments
            appointment_start = (datetime.combine(date, appointment.start_time) - buffer).time()
            appointment_end = (datetime.combine(date, appointment.end_time) + buffer).time()

            if not (slot_end <= appointment_start or slot_start >= appointment_end):
                conflicts_with_appointment = True
                break

        if not conflicts_with_break and not conflicts_with_appointment:
            available_slots.append({
                'start_time': slot_start.strftime('%H:%M'),
                'end_time': slot_end.strftime('%H:%M'),
                'date': date.strftime('%Y-%m-%d'),
                'duration_minutes': slot_duration
            })

        current_time += duration

    return available_slots


def get_doctor_booked_slots(doctor, date):
    """Get booked time slots for a doctor on a specific date"""
    appointments = Appointment.objects.filter(
        doctor=doctor,
        date=date
    ).exclude(status__name__in=['cancelled', 'no_show']).order_by('start_time')

    return [{
        'start_time': app.start_time.strftime('%H:%M'),
        'end_time': app.end_time.strftime('%H:%M'),
        'date': app.date.strftime('%Y-%m-%d'),
        'patient': f"{app.patient.first_name} {app.patient.last_name}",
        'service': app.service_type.name,
        'status': app.status.get_name_display(),
        'appointment_id': app.id
    } for app in appointments]


def check_appointment_conflicts(doctor, date, start_time, end_time, exclude_id=None):
    """Check for conflicts with existing appointments"""
    conflicts = []

    # Check appointment conflicts
    query = Appointment.objects.filter(
        doctor=doctor,
        date=date,
        start_time__lt=end_time,
        end_time__gt=start_time
    ).exclude(status__name__in=['cancelled', 'no_show'])

    if exclude_id:
        query = query.exclude(id=exclude_id)

    for appointment in query:
        conflicts.append({
            'type': 'appointment',
            'start_time': appointment.start_time.strftime('%H:%M'),
            'end_time': appointment.end_time.strftime('%H:%M'),
            'patient': f"{appointment.patient.first_name} {appointment.patient.last_name}",
            'service': appointment.service_type.name,
            'id': appointment.id
        })

    # Check break time conflicts
    break_times = get_doctor_break_times(doctor, date)
    for break_start, break_end in break_times:
        if not (end_time <= break_start or start_time >= break_end):
            conflicts.append({
                'type': 'break',
                'start_time': break_start.strftime('%H:%M'),
                'end_time': break_end.strftime('%H:%M'),
                'description': 'Doctor break time'
            })

    # Check if outside working hours
    work_start, work_end = get_doctor_working_hours(doctor, date)
    if work_start and work_end:
        if start_time < work_start or end_time > work_end:
            conflicts.append({
                'type': 'working_hours',
                'start_time': work_start.strftime('%H:%M'),
                'end_time': work_end.strftime('%H:%M'),
                'description': 'Outside working hours'
            })

    # Check day off
    if is_doctor_on_day_off(doctor, date):
        conflicts.append({
            'type': 'day_off',
            'description': 'Doctor is on day off'
        })

    return conflicts


def get_doctor_schedule(doctor, date):
    """Get comprehensive schedule information for a doctor on a specific date"""
    work_start, work_end = get_doctor_working_hours(doctor, date)

    # Check if doctor is on day off
    if is_doctor_on_day_off(doctor, date):
        return {
            'is_available': False,
            'reason': 'Doctor is on day off',
            'working_hours': None,
            'available_slots': [],
            'booked_slots': [],
            'break_times': [],
            'day_off': True
        }

    if not work_start or not work_end:
        return {
            'is_available': False,
            'reason': 'No working hours set for this day',
            'working_hours': None,
            'available_slots': [],
            'booked_slots': [],
            'break_times': [],
            'day_off': False
        }

    # Get break times
    break_times = get_doctor_break_times(doctor, date)
    formatted_break_times = [{
        'start_time': bt[0].strftime('%H:%M'),
        'end_time': bt[1].strftime('%H:%M')
    } for bt in break_times]

    return {
        'is_available': True,
        'working_hours': {
            'start_time': work_start.strftime('%H:%M'),
            'end_time': work_end.strftime('%H:%M')
        },
        'available_slots': get_doctor_available_slots(doctor, date),
        'booked_slots': get_doctor_booked_slots(doctor, date),
        'break_times': formatted_break_times,
        'day_off': False
    }


def get_next_available_slot(doctor, service_type=None, start_date=None, days_ahead=30):
    """Find the next available slot for a doctor"""
    if start_date is None:
        start_date = timezone.now().date()

    for i in range(days_ahead):
        check_date = start_date + timedelta(days=i)
        available_slots = get_doctor_available_slots(doctor, check_date, service_type)

        if available_slots:
            return {
                'date': check_date,
                'slot': available_slots[0]
            }

    return None


def calculate_appointment_end_time(start_time, service_type, buffer_time=0):
    """Calculate appointment end time based on service type and buffer"""
    duration = service_type.duration_minutes + buffer_time
    start_datetime = datetime.combine(datetime.today(), start_time)
    end_datetime = start_datetime + timedelta(minutes=duration)
    return end_datetime.time()


def get_optimal_appointment_time(doctor, date, service_type, preferred_time=None):
    """Get optimal appointment time considering doctor's schedule and preferences"""
    available_slots = get_doctor_available_slots(doctor, date, service_type)

    if not available_slots:
        return None

    if preferred_time:
        # Find closest slot to preferred time
        preferred_minutes = preferred_time.hour * 60 + preferred_time.minute
        closest_slot = min(available_slots, key=lambda slot: abs(
            (datetime.strptime(slot['start_time'], '%H:%M').time().hour * 60 +
             datetime.strptime(slot['start_time'], '%H:%M').time().minute) - preferred_minutes
        ))
        return closest_slot

    # Return first available slot
    return available_slots[0]


def validate_appointment_timing(doctor, date, start_time, end_time, service_type):
    """Validate appointment timing against various constraints"""
    errors = []

    # Check if date is in the past
    if date < timezone.now().date():
        errors.append("Appointment date cannot be in the past")

    # Check advance booking limit
    advance_booking_days = getattr(settings, 'APPOINTMENT_SETTINGS', {}).get('ADVANCE_BOOKING_DAYS', 90)
    max_future_date = timezone.now().date() + timedelta(days=advance_booking_days)
    if date > max_future_date:
        errors.append(f"Cannot book appointments more than {advance_booking_days} days in advance")

    # Check time order
    if start_time >= end_time:
        errors.append("Start time must be before end time")

    # Check duration matches service type
    duration_minutes = (datetime.combine(date, end_time) - datetime.combine(date, start_time)).total_seconds() / 60
    expected_duration = service_type.duration_minutes
    if abs(duration_minutes - expected_duration) > 5:  # 5 minute tolerance
        errors.append(f"Appointment duration must be approximately {expected_duration} minutes")

    # Check availability
    if not is_doctor_available(doctor, date, start_time, end_time):
        conflicts = check_appointment_conflicts(doctor, date, start_time, end_time)
        if conflicts:
            conflict_descriptions = [c.get('description', f"{c['type']} conflict") for c in conflicts]
            errors.append(f"Time slot conflicts: {', '.join(conflict_descriptions)}")
        else:
            errors.append("Doctor is not available at this time")

    return errors
