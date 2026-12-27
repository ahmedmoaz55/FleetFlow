import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosInstance from '../../api/axiosInstance';

export const createBooking = createAsyncThunk(
  'bookings/create',
  async (bookingData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post('/bookings', bookingData);
      return data.bookings;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Booking failed');
    }
  }
);

export const fetchMyBookings = createAsyncThunk(
  'bookings/fetchMy',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get('/bookings/my');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load your bookings');
    }
  }
);

export const clearMyBookingHistory = createAsyncThunk(
  'bookings/clearMyHistory',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post('/bookings/my/clear-closed');
      return data.clearedCount;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to clear closed bookings');
    }
  }
);

export const fetchAllBookings = createAsyncThunk(
  'bookings/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get('/bookings');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load bookings');
    }
  }
);

export const updateBookingStatus = createAsyncThunk(
  'bookings/updateStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(`/bookings/${id}/status`, { status });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update booking');
    }
  }
);

export const fetchAnalytics = createAsyncThunk(
  'bookings/analytics',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get('/bookings/analytics/summary');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load analytics');
    }
  }
);

const bookingSlice = createSlice({
  name: 'bookings',
  initialState: {
    myBookings: [],
    allBookings: [],
    analytics: null,
    loading: false,
    error: null,
    adminError: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createBooking.fulfilled, (state, action) => {
        state.myBookings = [...action.payload, ...state.myBookings];
      })
      .addCase(fetchMyBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.myBookings = action.payload;
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(clearMyBookingHistory.fulfilled, (state) => {
        state.myBookings = state.myBookings.filter(
          (booking) => booking.status !== 'cancelled' && booking.status !== 'completed'
        );
      })
      .addCase(fetchAllBookings.fulfilled, (state, action) => {
        state.adminError = null;
        state.allBookings = action.payload;
      })
      .addCase(fetchAllBookings.rejected, (state, action) => {
        state.adminError = action.payload;
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        state.adminError = action.payload;
      })
      .addCase(updateBookingStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        state.myBookings = state.myBookings.map((booking) =>
          booking.id === updated.id ? { ...booking, status: updated.status } : booking
        );
        state.allBookings = state.allBookings.map((booking) =>
          booking.id === updated.id ? { ...booking, status: updated.status } : booking
        );
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analytics = action.payload;
      });
  },
});

export default bookingSlice.reducer;
