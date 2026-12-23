import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Async thunk to fetch vehicles with category, search, sorting, and pagination parameters
export const fetchVehicles = createAsyncThunk(
  'vehicles/fetchVehicles',
  async ({ category = 'All', search = '', sortBy = 'id', order = 'ASC', page = 1 } = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get('http://localhost:5001/api/vehicles', {
        params: { category, search, sortBy, order, page, limit: 6 }
      });
      return response.data; // Returns { vehicles, total, currentPage, totalPages }
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to fetch vehicles');
    }
  }
);

// Async thunk to create a new vehicle (used in AdminDashboard)
export const createVehicle = createAsyncThunk(
  'vehicles/createVehicle',
  async (vehicleData, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5001/api/vehicles', vehicleData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to create vehicle');
    }
  }
);

const vehicleSlice = createSlice({
  name: 'vehicles',
  initialState: {
    items: [],
    total: 0,
    currentPage: 1,
    totalPages: 1,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchVehicles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVehicles.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.vehicles;
        state.total = action.payload.total;
        state.currentPage = action.payload.currentPage;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(fetchVehicles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createVehicle.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      });
  },
});

export default vehicleSlice.reducer;