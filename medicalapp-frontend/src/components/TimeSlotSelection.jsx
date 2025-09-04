import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchAvailableSlots, selectAvailableSlots, selectBookedSlots,
  selectWorkingHours, selectBreakTimes, selectAppointmentStatus,
  selectAppointmentError, setSelectedSlot } from '../store/slices/appointmentSlice';

const TimeSlotSelection = () => {
  const dispatch = useDispatch();
  const selectedDoctor = useSelector(selectSelectedDoctor);
  const selectedService = useSelector(selectSelectedService);
  const selectedDate = useSelector(selectSelectedDate);
  const availableSlots = useSelector(selectAvailableSlots);
  const bookedSlots = useSelector(selectBookedSlots);
  const workingHours = useSelector(selectWorkingHours);
  const breakTimes = useSelector(selectBreakTimes);
  const status = useSelector(selectAppointmentStatus);
  const error = useSelector(selectAppointmentError);

  useEffect(() => {
    if (selectedDoctor && selectedService && selectedDate) {
      dispatch(fetchAvailableSlots({
        doctorId: selectedDoctor.id,
        date: selectedDate,
        serviceTypeId: selectedService.id,
      }));
    }
  }, [dispatch, selectedDoctor, selectedService, selectedDate]);

  const isSlotBooked = (slot) => {
    return bookedSlots.some(
      bookedSlot =>
        bookedSlot.start_time === slot.start_time &&
        bookedSlot.end_time === slot.end_time
    );
  };

  const isSlotDuringBreak = (slot) => {
    return breakTimes.some(breakTime => {
      const breakStart = breakTime.start_time;
      const breakEnd = breakTime.end_time;
      return (
        (slot.start_time >= breakStart && slot.start_time < breakEnd) ||
        (slot.end_time > breakStart && slot.end_time <= breakEnd) ||
        (slot.start_time <= breakStart && slot.end_time >= breakEnd)
      );
    });
  };

  const handleSlotClick = (slot) => {
    dispatch(setSelectedSlot(slot));
  };

  if (!selectedDoctor || !selectedService || !selectedDate) {
    return <div className="selection-required">Please select a doctor, service, and date first.</div>;
  }

  if (status === 'loading') return <div className="loading">Loading available slots...</div>;
  if (status === 'failed') return <div className="error">Error: {error}</div>;

  return (
    <div className="time-slot-selection">
      <h3>Available Time Slots</h3>
      {workingHours && (
        <p className="working-hours">
          <strong>Working hours:</strong> {workingHours.start_time} - {workingHours.end_time}
        </p>
      )}
      {breakTimes.length > 0 && (
        <p className="break-times">
          <strong>Break times:</strong> {breakTimes.map(b => `${b.start_time}-${b.end_time}`).join(', ')}
        </p>
      )}
      <div className="time-slots-container">
        {availableSlots.length > 0 ? (
          <div className="time-slots-grid">
            {availableSlots.map((slot) => {
              const isBooked = isSlotBooked(slot);
              const isBreak = isSlotDuringBreak(slot);
              const isDisabled = isBooked || isBreak;

              return (
                <button
                  key={`${slot.start_time}-${slot.end_time}`}
                  className={`time-slot ${isDisabled ? 'disabled' : ''}`}
                  disabled={isDisabled}
                  onClick={() => !isDisabled && handleSlotClick(slot)}
                >
                  <span className="time-range">{slot.start_time} - {slot.end_time}</span>
                  {isBooked && <span className="slot-status">Booked</span>}
                  {isBreak && <span className="slot-status">Break</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="no-slots">No available slots for this day.</p>
        )}
      </div>
    </div>
  );
};

export default TimeSlotSelection;
