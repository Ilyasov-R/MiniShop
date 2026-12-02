import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from './index';
import type { CartItem, Product } from '../types';

export const CART_KEY = 'minishop_cart';

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface CartState {
  items: CartItem[];
}

const initialState: CartState = { items: loadCart() };

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<Product>) {
      const p = action.payload;
      const existing = state.items.find((i) => i.productId === p.id);
      if (existing) {
        // количество не может превышать остаток на складе
        existing.quantity = Math.min(existing.quantity + 1, p.stock);
        existing.stock = p.stock;
        existing.price = p.price;
      } else if (p.stock > 0) {
        state.items.push({
          productId: p.id,
          title: p.title,
          price: p.price,
          imageUrl: p.imageUrl,
          stock: p.stock,
          quantity: 1,
        });
      }
    },
    setQuantity(state, action: PayloadAction<{ productId: number; quantity: number }>) {
      const item = state.items.find((i) => i.productId === action.payload.productId);
      if (!item) return;
      item.quantity = Math.max(1, Math.min(action.payload.quantity, item.stock));
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.productId !== action.payload);
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

export const { addToCart, setQuantity, removeFromCart, clearCart } = cartSlice.actions;

export const selectCartCount = (s: RootState) => s.cart.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectCartTotal = (s: RootState) =>
  Math.round(s.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;

export default cartSlice.reducer;
