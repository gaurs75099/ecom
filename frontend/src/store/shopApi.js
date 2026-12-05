import { createApi } from '@reduxjs/toolkit/query/react';
import { endApiCall, startApiCall } from '../utils/apiActivity.js';
import { clearProductCache } from './offlineCache.js';
import { productsApi } from './productsApi.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const authedBaseQuery = async (args) => {
  const { url, method = 'GET', body } = typeof args === 'string' ? { url: args } : args;
  const token = localStorage.getItem('token');
  const lang = localStorage.getItem('lang') === 'hi' ? 'hi' : 'en';

  const headers = {
    'Accept-Language': lang,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  startApiCall();
  try {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    let json = {};
    try {
      json = await response.json();
    } catch {
      json = {};
    }

    if (!response.ok) {
      return {
        error: {
          status: response.status,
          code: json.code,
          message: json.message ?? `Request failed (status ${response.status})`,
          fieldErrors: json.errors ?? {},
        },
      };
    }

    return {
      data: {
        code: json.code,
        message: json.message,
        data: json.data,
      },
    };
  } catch {
    return {
      error: {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'NETWORK_ERROR',
        fieldErrors: {},
      },
    };
  } finally {
    endApiCall();
  }
};

export const shopApi = createApi({
  reducerPath: 'shopApi',
  baseQuery: authedBaseQuery,
  tagTypes: ['Cart', 'Addresses', 'Orders'],
  keepUnusedDataFor: 300,
  refetchOnFocus: false,
  endpoints: (builder) => ({
    // Cart
    getCart: builder.query({
      query: () => '/api/cart',
      providesTags: ['Cart'],
    }),
    addToCart: builder.mutation({
      query: ({ productId, quantity = 1 }) => ({
        url: '/api/cart/items',
        method: 'POST',
        body: { productId, quantity },
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(shopApi.util.upsertQueryData('getCart', undefined, data));
        } catch {
          // Handled by caller
        }
      },
    }),
    updateCartItem: builder.mutation({
      query: ({ productId, quantity }) => ({
        url: `/api/cart/items/${productId}`,
        method: 'PATCH',
        body: { quantity },
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(shopApi.util.upsertQueryData('getCart', undefined, data));
        } catch {
          // Handled by caller
        }
      },
    }),
    removeFromCart: builder.mutation({
      query: (productId) => ({
        url: `/api/cart/items/${productId}`,
        method: 'DELETE',
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(shopApi.util.upsertQueryData('getCart', undefined, data));
        } catch {
          // Handled by caller
        }
      },
    }),
    clearCart: builder.mutation({
      query: () => ({
        url: '/api/cart',
        method: 'DELETE',
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(shopApi.util.upsertQueryData('getCart', undefined, data));
        } catch {
          // Handled by caller
        }
      },
    }),

    // Addresses
    getAddresses: builder.query({
      query: () => '/api/addresses',
      providesTags: ['Addresses'],
    }),
    createAddress: builder.mutation({
      query: (body) => ({
        url: '/api/addresses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Addresses'],
    }),
    updateAddress: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/api/addresses/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Addresses'],
    }),
    deleteAddress: builder.mutation({
      query: (id) => ({
        url: `/api/addresses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Addresses'],
    }),

    // Orders
    getOrders: builder.query({
      query: () => '/api/orders',
      providesTags: ['Orders'],
    }),
    placeOrder: builder.mutation({
      query: (body) => ({
        url: '/api/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Cart', 'Orders'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          clearProductCache();
          dispatch(productsApi.util.invalidateTags(['Product']));
        } catch {
          // Handled by caller
        }
      },
    }),

    // Back-in-stock alert
    subscribeStockAlert: builder.mutation({
      query: (productId) => ({
        url: `/api/products/${productId}/notify-stock`,
        method: 'POST',
      }),
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveFromCartMutation,
  useClearCartMutation,
  useGetAddressesQuery,
  useCreateAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useGetOrdersQuery,
  usePlaceOrderMutation,
  useSubscribeStockAlertMutation,
} = shopApi;
