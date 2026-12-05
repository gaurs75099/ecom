import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import catalogReducer from './catalogSlice.js';
import guestCartReducer from './guestCartSlice.js';
import { productsApi } from './productsApi.js';
import { shopApi } from './shopApi.js';

export const store = configureStore({
  reducer: {
    catalog: catalogReducer,
    guestCart: guestCartReducer,
    [productsApi.reducerPath]: productsApi.reducer,
    [shopApi.reducerPath]: shopApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(productsApi.middleware, shopApi.middleware),
});

setupListeners(store.dispatch);
