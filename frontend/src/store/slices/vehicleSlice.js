import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosInstance from '../../api/axiosInstance';

export const fetchVehicles = createAsyncThunk(
  'vehicles/fetchVehicles',
  async ({ category = 'All', search = '', sortBy = 'id', order = 'ASC', page = 1, limit = 100 } = {}, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get('/vehicles', {
        params: { category, search, sortBy, order, page, limit },
      });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to fetch vehicles');
    }
  }
);

export const fetchAdminVehicles = createAsyncThunk(
  'vehicles/fetchAdminVehicles',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get('/vehicles/admin');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load fleet inventory');
    }
  }
);

export const createVehicle = createAsyncThunk(
  'vehicles/createVehicle',
  async (vehicleData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post('/vehicles', vehicleData);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to add vehicle');
    }
  }
);

export const uploadVehicleImage = createAsyncThunk(
  'vehicles/uploadVehicleImage',
  async ({ id, image }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(`/vehicles/${id}/image`, image);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update vehicle photo');
    }
  }
);

export const updateVehicle = createAsyncThunk(
  'vehicles/updateVehicle',
  async ({ id, ...updates }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(`/vehicles/${id}`, updates);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update vehicle');
    }
  }
);

export const deleteVehicle = createAsyncThunk(
  'vehicles/deleteVehicle',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.delete(`/vehicles/${id}`);
      return data.vehicle;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to remove vehicle');
    }
  }
);

export const restoreVehicle = createAsyncThunk(
  'vehicles/restoreVehicle',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(`/vehicles/${id}/restore`);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to restore vehicle');
    }
  }
);

const vehicleSlice = createSlice({
  name: 'vehicles',
  initialState: {
    items: [],
    adminItems: [],
    total: 0,
    currentPage: 1,
    totalPages: 1,
    loading: false,
    error: null,
    adminLoading: false,
    adminError: null,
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
      .addCase(fetchAdminVehicles.fulfilled, (state, action) => {
        state.adminLoading = false;
        state.adminError = null;
        state.adminItems = action.payload;
      })
      .addCase(fetchAdminVehicles.pending, (state) => {
        state.adminLoading = true;
        state.adminError = null;
      })
      .addCase(fetchAdminVehicles.rejected, (state, action) => {
        state.adminLoading = false;
        state.adminError = action.payload;
      })
      .addCase(createVehicle.fulfilled, (state, action) => {
        state.adminItems.unshift(action.payload);
        if (action.payload.is_active) state.items.unshift(action.payload);
      })
      .addCase(uploadVehicleImage.fulfilled, (state, action) => {
        state.adminItems = state.adminItems.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle
        );
        state.items = state.items.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle
        );
      })
      .addCase(updateVehicle.fulfilled, (state, action) => {
        state.adminItems = state.adminItems.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle
        );
        state.items = state.items.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle
        );
      })
      .addCase(deleteVehicle.fulfilled, (state, action) => {
        state.adminItems = state.adminItems.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle
        );
        state.items = state.items.filter((vehicle) => vehicle.id !== action.payload.id);
      })
      .addCase(restoreVehicle.fulfilled, (state, action) => {
        state.adminItems = state.adminItems.map((vehicle) =>
          vehicle.id === action.payload.id ? action.payload : vehicle
        );
        state.items.unshift(action.payload);
      });
  },
});

export default vehicleSlice.reducer;
