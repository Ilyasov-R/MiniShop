import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, getErrorMessage, TOKEN_KEY } from '../api/client';
import type { User } from '../types';

interface AuthResponse {
  user: User;
  token: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface RegisterBody extends LoginBody {
  name: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean; // идёт запрос логина или регистрации
  initialized: boolean; // проверили ли токен при старте приложения
  error: string | null;
}

const initialToken = localStorage.getItem(TOKEN_KEY);

const initialState: AuthState = {
  user: null,
  token: initialToken,
  loading: false,
  initialized: !initialToken, // если токена нет — проверять нечего
  error: null,
};

export const login = createAsyncThunk<AuthResponse, LoginBody, { rejectValue: string }>(
  'auth/login',
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', body);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const register = createAsyncThunk<AuthResponse, RegisterBody, { rejectValue: string }>(
  'auth/register',
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', body);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

// Восстанавливаем сессию по токену из localStorage
export const fetchMe = createAsyncThunk<User, void, { rejectValue: string }>(
  'auth/fetchMe',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get<{ user: User }>('/auth/me');
      return data.user;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      state.error = null;
      localStorage.removeItem(TOKEN_KEY);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const onPending = (state: AuthState) => {
      state.loading = true;
      state.error = null;
    };
    const onSuccess = (state: AuthState, action: { payload: AuthResponse }) => {
      state.loading = false;
      state.user = action.payload.user;
      state.token = action.payload.token;
      localStorage.setItem(TOKEN_KEY, action.payload.token);
    };
    const onError = (state: AuthState, action: { payload?: string }) => {
      state.loading = false;
      state.error = action.payload ?? 'Ошибка';
    };

    builder
      .addCase(login.pending, onPending)
      .addCase(login.fulfilled, onSuccess)
      .addCase(login.rejected, onError)
      .addCase(register.pending, onPending)
      .addCase(register.fulfilled, onSuccess)
      .addCase(register.rejected, onError)
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(fetchMe.rejected, (state) => {
        // токен протух или недействителен
        state.token = null;
        state.user = null;
        state.initialized = true;
        localStorage.removeItem(TOKEN_KEY);
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
