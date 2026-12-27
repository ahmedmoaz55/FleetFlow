import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import vehicleReducer from './slices/vehicleSlice';
import bookingReducer from './slices/bookingSlice';
import cartReducer from './slices/cartSlice';
import usersReducer from './slices/usersSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    vehicles: vehicleReducer,
    bookings: bookingReducer,
    cart: cartReducer,
    users: usersReducer,
  },
});

store.subscribe(() => {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('drivesync_cart', JSON.stringify(store.getState().cart.items));
    } catch (error) {
      console.error('Unable to save the cart in this browser.', error);
    }
  }
});

export default store;
