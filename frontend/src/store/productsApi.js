import { createApi } from '@reduxjs/toolkit/query/react';
import { endApiCall, startApiCall } from '../utils/apiActivity.js';
import { readCache, writeCache } from './offlineCache.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

function buildProductQuery(params = {}) {
  const sp = new URLSearchParams();
  const keys = ['page', 'limit', 'search', 'category', 'minPrice', 'maxPrice', 'inStock', 'sort'];
  for (const key of keys) {
    const val = params[key];
    if (val !== undefined && val !== null && val !== '' && val !== false) {
      sp.set(key, String(val));
    }
  }
  const qs = sp.toString();
  return qs ? `/api/products?${qs}` : '/api/products';
}

const offlineAwareBaseQuery = async (path) => {
  const lang = localStorage.getItem('lang') === 'hi' ? 'hi' : 'en';
  const cacheKey = `${lang}:${path}`;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const cached = readCache(cacheKey);
    if (cached) {
      return {
        data: {
          ...cached.data,
          _fromCache: true,
          _cachedAt: cached.savedAt,
        },
      };
    }
    return {
      error: {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'NETWORK_ERROR',
      },
    };
  }

  startApiCall();
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers: { 'Accept-Language': lang },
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
        },
      };
    }

    const payload = {
      code: json.code,
      message: json.message,
      data: json.data,
    };
    writeCache(cacheKey, payload);

    return {
      data: {
        ...payload,
        _fromCache: false,
      },
    };
  } catch {
    const cached = readCache(cacheKey);
    if (cached) {
      return {
        data: {
          ...cached.data,
          _fromCache: true,
          _cachedAt: cached.savedAt,
        },
      };
    }
    return {
      error: {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'NETWORK_ERROR',
      },
    };
  } finally {
    endApiCall();
  }
};

export const productsApi = createApi({
  reducerPath: 'productsApi',
  baseQuery: offlineAwareBaseQuery,
  tagTypes: ['Product', 'Categories'],
  keepUnusedDataFor: 300, // 5 minutes in-memory cache
  refetchOnFocus: false,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    getProducts: builder.query({
      query: (params = {}) => buildProductQuery(params),
      providesTags: (result) =>
        result?.data?.items
          ? [
              { type: 'Product', id: 'LIST' },
              ...result.data.items.map((item) => ({ type: 'Product', id: item.slug })),
            ]
          : [{ type: 'Product', id: 'LIST' }],
    }),
    getCategories: builder.query({
      query: () => '/api/products/categories',
      providesTags: ['Categories'],
    }),
    getProductBySlug: builder.query({
      query: (idOrSlug) => `/api/products/${encodeURIComponent(idOrSlug)}`,
      providesTags: (_result, _error, idOrSlug) => [{ type: 'Product', id: idOrSlug }],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetProductBySlugQuery,
  usePrefetch: usePrefetchProducts,
} = productsApi;
