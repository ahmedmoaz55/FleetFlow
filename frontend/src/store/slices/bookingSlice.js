import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../../api/axiosInstance';

export const createBooking = createAsyncThunk('bookings/create', async (bookingData, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.post('/bookings', bookingData);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Booking failed');
  }
});

export const fetchMyBookings = createAsyncThunk('bookings/fetchMy', async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get('/bookings/my');
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load bookings');
  }
});

export const fetchAllBookings = createAsyncThunk('bookings/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get('/bookings');
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load all bookings');
  }
});

export const updateBookingStatus = createAsyncThunk('bookings/updateStatus', async ({ id, status }, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.patch(`/bookings/${id}/status`, { status });
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to update status');
  }
});

export const fetchAnalytics = createAsyncThunk('bookings/analytics', async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosInstance.get('/bookings/analytics/summary');
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load analytics');
  }
});

const bookingSlice = createSlice({
  name: 'bookings',
  initialState: {
    myBookings: [],
    allBookings: [],
    analytics: null,
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyBookings.pending, (state) => { state.loading = true; })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.myBookings = action.payload;
      })
      .addCase(fetchAllBookings.fulfilled, (state, action) => {
        state.allBookings = action.payload;
      })
      .addCase(updateBookingStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        state.myBookings = state.myBookings.map((b) => (b.id === updated.id ? { ...b, status: updated.status } : b));
        state.allBookings = state.allBookings.map((b) => (b.id === updated.id ? { ...b, status: updated.status } : b));
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analytics = action.payload;
      });
  },
});

export default bookingSlice.reducer;
