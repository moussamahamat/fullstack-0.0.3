import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { appointmentApi } from './appointmentApi';

// Async thunks
export const fetchAvailableSlots = createAsyncThunk(
  'appointment/fetchAvailableSlots',
  async ({ doctorId, date, serviceTypeId }, { rejectWithValue }) => {
    try {
      const response = await appointmentApi.endpoints.getDoctorAvailability.initiate({
        doctorId,
        date,
        serviceId: serviceTypeId
      });
      return response.data;
    } catch (err) {
      return rejectWithValue(err.data);
    }
  }
);

export const bookAppointment = createAsyncThunk(
  'appointment/bookAppointment',
  async (appointmentData, { rejectWithValue }) => {
    try {
      const response = await appointmentApi.endpoints.createAppointment.initiate(appointmentData);
      return response.data;
    } catch (err) {
      return rejectWithValue(err.data);
    }
  }
);

export const fetchDoctorSchedule = createAsyncThunk(
  'appointment/fetchDoctorSchedule',
  async ({ doctorId, date }, { rejectWithValue }) => {
    try {
      const response = await appointmentApi.endpoints.getDoctorSchedule.initiate({ doctorId, date });
      return response.data;
    } catch (err) {
      return rejectWithValue(err.data);
    }
  }
);

const initialState = {
  availableSlots: [],
  bookedSlots: [],
  workingHours: null,
  breakTimes: [],
  selectedDate: null,
  selectedDoctor: null,
  selectedService: null,
  selectedSlot: null,
  status: 'idle',
  error: null,
  bookingStatus: 'idle',
  bookingError: null,
};

const appointmentSlice = createSlice({
  name: 'appointment',
  initialState,
  reducers: {
    setSelectedDate: (state, action) => {
      state.selectedDate = action.payload;
    },
    setSelectedDoctor: (state, action) => {
      state.selectedDoctor = action.payload;
    },
    setSelectedService: (state, action) => {
      state.selectedService = action.payload;
    },
    setSelectedSlot: (state, action) => {
      state.selectedSlot = action.payload;
    },
    resetBookingStatus: (state) => {
      state.bookingStatus = 'idle';
      state.bookingError = null;
    },
    clearSlots: (state) => {
      state.availableSlots = [];
      state.bookedSlots = [];
      state.workingHours = null;
      state.breakTimes = [];
      state.selectedSlot = null;
    },
    resetAppointmentState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      // Fetch available slots
      .addCase(fetchAvailableSlots.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchAvailableSlots.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.availableSlots = action.payload.available_slots || [];
        state.bookedSlots = action.payload.booked_slots || [];
        state.workingHours = action.payload.working_hours || null;
        state.breakTimes = action.payload.break_times || [];
      })
      .addCase(fetchAvailableSlots.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || action.error.message;
      })

      // Book appointment
      .addCase(bookAppointment.pending, (state) => {
        state.bookingStatus = 'loading';
      })
      .addCase(bookAppointment.fulfilled, (state) => {
        state.bookingStatus = 'succeeded';
      })
      .addCase(bookAppointment.rejected, (state, action) => {
        state.bookingStatus = 'failed';
        state.bookingError = action.payload?.message || action.error.message;
      })

      // Fetch doctor schedule
      .addCase(fetchDoctorSchedule.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchDoctorSchedule.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.availableSlots = action.payload.available_slots || [];
        state.bookedSlots = action.payload.booked_slots || [];
        state.workingHours = action.payload.working_hours || null;
        state.breakTimes = action.payload.break_times || [];
      })
      .addCase(fetchDoctorSchedule.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || action.error.message;
      });
  },
});

export const {
  setSelectedDate,
  setSelectedDoctor,
  setSelectedService,
  setSelectedSlot,
  resetBookingStatus,
  clearSlots,
  resetAppointmentState,
} = appointmentSlice.actions;

export default appointmentSlice.reducer;

// Selectors
export const selectAvailableSlots = (state) => state.appointment.availableSlots;
export const selectBookedSlots = (state) => state.appointment.bookedSlots;
export const selectWorkingHours = (state) => state.appointment.workingHours;
export const selectBreakTimes = (state) => state.appointment.breakTimes;
export const selectAppointmentStatus = (state) => state.appointment.status;
export const selectAppointmentError = (state) => state.appointment.error;
export const selectBookingStatus = (state) => state.appointment.bookingStatus;
export const selectBookingError = (state) => state.appointment.bookingError;
export const selectSelectedDate = (state) => state.appointment.selectedDate;
export const selectSelectedDoctor = (state) => state.appointment.selectedDoctor;
export const selectSelectedService = (state) => state.appointment.selectedService;
export const selectSelectedSlot = (state) => state.appointment.selectedSlot;
