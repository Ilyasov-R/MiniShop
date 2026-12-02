import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { api, getErrorMessage } from '../api/client';
import type { RootState } from './index';
import type { Category, Product, ProductFilters, ProductInput } from '../types';

export const PAGE_SIZE = 8;

interface CatalogState {
  items: Product[];
  total: number;
  page: number;
  pages: number;
  filters: ProductFilters;
  categories: Category[];
  loading: boolean;
  error: string | null;
}

export const defaultFilters: ProductFilters = {
  q: '',
  categoryId: null,
  minPrice: '',
  maxPrice: '',
  sort: 'new',
};

const initialState: CatalogState = {
  items: [],
  total: 0,
  page: 1,
  pages: 1,
  filters: defaultFilters,
  categories: [],
  loading: false,
  error: null,
};

interface ListResponse {
  items: Product[];
  total: number;
  page: number;
  pages: number;
}

// Берёт фильтры и страницу прямо из стора — компонентам не нужно их передавать
export const fetchProducts = createAsyncThunk<ListResponse, void, { state: RootState; rejectValue: string }>(
  'catalog/fetchProducts',
  async (_, { getState, rejectWithValue }) => {
    const { filters, page } = getState().catalog;
    try {
      const { data } = await api.get<ListResponse>('/products', {
        params: {
          page,
          limit: PAGE_SIZE,
          q: filters.q || undefined,
          categoryId: filters.categoryId || undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          sort: filters.sort,
        },
      });
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const fetchCategories = createAsyncThunk('catalog/fetchCategories', async () => {
  const { data } = await api.get<Category[]>('/categories');
  return data;
});

export const createProduct = createAsyncThunk<Product, ProductInput, { rejectValue: string }>(
  'catalog/createProduct',
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post<Product>('/products', body);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const updateProduct = createAsyncThunk<Product, { id: number; body: ProductInput }, { rejectValue: string }>(
  'catalog/updateProduct',
  async ({ id, body }, { rejectWithValue }) => {
    try {
      const { data } = await api.put<Product>(`/products/${id}`, body);
      return data;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

export const deleteProduct = createAsyncThunk<number, number, { rejectValue: string }>(
  'catalog/deleteProduct',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/products/${id}`);
      return id;
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  }
);

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<ProductFilters>) {
      state.filters = action.payload;
      state.page = 1; // при смене фильтров возвращаемся на первую страницу
    },
    resetFilters(state) {
      state.filters = defaultFilters;
      state.page = 1;
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.pages = action.payload.pages;
        // если после удаления текущая страница «исчезла» — откатываемся на последнюю
        if (state.page > action.payload.pages) state.page = action.payload.pages;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Ошибка загрузки товаров';
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      });
  },
});

export const { setFilters, resetFilters, setPage } = catalogSlice.actions;
export default catalogSlice.reducer;
