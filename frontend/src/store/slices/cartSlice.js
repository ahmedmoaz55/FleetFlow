import { createSlice } from '@reduxjs/toolkit';

function readSavedItems() {
  try {
    const saved = typeof window === 'undefined'
      ? null
      : JSON.parse(window.localStorage.getItem('drivesync_cart') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    console.warn('Ignoring invalid saved cart data.');
    return [];
  }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: readSavedItems() },
  reducers: {
    addToCart(state, action) {
      const vehicle = action.payload;
      if (Number(vehicle.quantity) < 1 || vehicle.status === 'maintenance') return;
      const existing = state.items.find((item) => item.id === vehicle.id);
      if (existing) {
        const stock = Number(vehicle.quantity);
        const quantity = Math.min(stock, existing.quantity + 1);
        Object.assign(existing, {
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          category: vehicle.category,
          daily_rate: Number(vehicle.daily_rate),
          image_src: vehicle.image_src,
          stock,
          quantity,
        });
      } else {
        state.items.push({
          id: vehicle.id,
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          category: vehicle.category,
          daily_rate: Number(vehicle.daily_rate),
          image_src: vehicle.image_src,
          stock: Number(vehicle.quantity),
          quantity: 1,
        });
      }
    },
    setCartQuantity(state, action) {
      const { id, quantity } = action.payload;
      const item = state.items.find((cartItem) => cartItem.id === id);
      if (!item) return;
      if (quantity < 1) {
        state.items = state.items.filter((cartItem) => cartItem.id !== id);
        return;
      }
      item.quantity = Math.min(item.stock, quantity);
    },
    removeFromCart(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

export const { addToCart, setCartQuantity, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
