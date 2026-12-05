import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  search: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  inStock: false,
  sort: 'newest',
  page: 1,
  limit: 8,
};

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    setSearch(state, action) {
      state.search = action.payload;
      state.page = 1;
    },
    setCategory(state, action) {
      state.category = action.payload;
      state.page = 1;
    },
    setMinPrice(state, action) {
      state.minPrice = action.payload;
      state.page = 1;
    },
    setMaxPrice(state, action) {
      state.maxPrice = action.payload;
      state.page = 1;
    },
    setInStock(state, action) {
      state.inStock = Boolean(action.payload);
      state.page = 1;
    },
    setSort(state, action) {
      state.sort = action.payload;
      state.page = 1;
    },
    setPage(state, action) {
      state.page = Math.max(1, Number(action.payload) || 1);
    },
    resetFilters() {
      return initialState;
    },
  },
});

export const {
  setSearch,
  setCategory,
  setMinPrice,
  setMaxPrice,
  setInStock,
  setSort,
  setPage,
  resetFilters,
} = catalogSlice.actions;

export default catalogSlice.reducer;
