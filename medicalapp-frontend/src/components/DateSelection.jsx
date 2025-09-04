import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  setSelectedDate,
  clearSlots,
  selectSelectedDate // ✅ This was missing
} from '../store/slices/appointmentSlice';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';


const DateSelection = () => {
  const [date, setDate] = useState(new Date());
  const dispatch = useDispatch();
  const selectedDate = useSelector(selectSelectedDate);

  const handleDateChange = (newDate) => {
    setDate(newDate);
    const formattedDate = newDate.toISOString().split('T')[0];
    dispatch(setSelectedDate(formattedDate));
    dispatch(clearSlots());
  };

  useEffect(() => {
    return () => {
      dispatch(clearSlots());
    };
  }, [dispatch]);

  return (
    <div className="date-selection">
      <h3>Select a Date</h3>
      <Calendar
        onChange={handleDateChange}
        value={date}
        minDate={new Date()}
        maxDate={new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)} // 90 days from now
        tileDisabled={({ date, view }) => {
          if (view === 'month') {
            // Disable weekends
            return date.getDay() === 0 || date.getDay() === 6;
          }
        }}
      />
      {selectedDate && (
        <p className="selected-date">Selected: {new Date(selectedDate).toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })}</p>
      )}
    </div>
  );
};

export default DateSelection;
