import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, getErrorMessage } from '../api/client';
import type { Order, OrderStatus } from '../types';

interface OrdersState {
  mine: Order[];
  all: Order[]; // заказы всех пользователей — только для админа
  loading: boolean;
  error: string | null;
}

const initialState: OrdersState = { mine: [], all: [], loading: false, error: null };

interface CreateBody {
  items: { productId: number; quantity: number }[];
  address: string;
}

export const createOrder = createAsyncThunk<Order, CreateBody, { rejectValue: string }>(
  'orders/create',
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post<Order>('/orders', body);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const fetchMyOrders = createAsyncThunk<Order[], void, { rejectValue: string }>(
  'orders/fetchMine',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get<Order[]>('/orders/my');
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const fetchAllOrders = createAsyncThunk<Order[], OrderStatus | '', { rejectValue: string }>(
  'orders/fetchAll',
  async (status, { rejectWithValue }) => {
    try {
      const { data } = await api.get<Order[]>('/orders/admin/all', { params: { status: status || undefined } });
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const payOrder = createAsyncThunk<Order, number, { rejectValue: string }>(
  'orders/pay',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.post<Order>(`/orders/${id}/pay`);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const cancelOrder = createAsyncThunk<Order, number, { rejectValue: string }>(
  'orders/cancel',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.post<Order>(`/orders/${id}/cancel`);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const setOrderStatus = createAsyncThunk<Order, { id: number; status: OrderStatus }, { rejectValue: string }>(
  'orders/setStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch<Order>(`/orders/${id}/status`, { status });
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

const replaceIn = (list: Order[], order: Order) => list.map((o) => (o.id === order.id ? order : o));

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createOrder.fulfilled, (state, action) => {
        state.mine.unshift(action.payload);
      })
      .addCase(fetchMyOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.mine = action.payload;
      })
      .addCase(fetchMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Ошибка загрузки заказов';
      })
      .addCase(fetchAllOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.all = action.payload;
      })
      .addCase(fetchAllOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Ошибка загрузки заказов';
      })
      .addCase(payOrder.fulfilled, (state, action) => {
        state.mine = replaceIn(state.mine, action.payload);
        state.error = null;
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.mine = replaceIn(state.mine, action.payload);
        state.error = null;
      })
      .addCase(setOrderStatus.fulfilled, (state, action) => {
        state.all = replaceIn(state.all, action.payload);
        state.error = null;
      })
      .addCase(payOrder.rejected, (state, action) => {
        state.error = action.payload ?? 'Ошибка';
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.error = action.payload ?? 'Ошибка';
      })
      .addCase(setOrderStatus.rejected, (state, action) => {
        state.error = action.payload ?? 'Ошибка';
      });
  },
});

export default ordersSlice.reducer;
