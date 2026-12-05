import AddIcon from '@mui/icons-material/Add';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import RemoveIcon from '@mui/icons-material/Remove';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Checkbox,
  Chip,
  Collapse,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../hooks/useCart.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import {
  resetFilters,
  setCategory,
  setInStock,
  setMaxPrice,
  setMinPrice,
  setPage,
  setSearch,
  setSort,
} from '../store/catalogSlice.js';
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  usePrefetchProducts,
} from '../store/productsApi.js';
import { useSubscribeStockAlertMutation } from '../store/shopApi.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

function getDiscountPercent(price, discountPrice) {
  if (discountPrice === null || discountPrice === undefined || price <= 0 || discountPrice >= price) {
    return 0;
  }
  return Math.round(((price - discountPrice) / price) * 100);
}

export function HomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isOnline = useOnlineStatus();
  const { items: cartItems, addItem, updateQty } = useCart();

  const filters = useSelector((state) => state.catalog);
  const [searchInput, setSearchInput] = useState(filters.search);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [busyProductId, setBusyProductId] = useState(null);
  const [notifiedIds, setNotifiedIds] = useState(() => new Set());

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== filters.search) {
        dispatch(setSearch(trimmed));
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, dispatch]);

  const {
    data: productsResponse,
    isLoading,
    isFetching,
    error: productsError,
  } = useGetProductsQuery(filters);

  const { data: categoriesResponse } = useGetCategoriesQuery();
  const [subscribeStockAlert] = useSubscribeStockAlertMutation();
  const prefetchProduct = usePrefetchProducts('getProductBySlug');

  const items = productsResponse?.data?.items ?? [];
  const pagination = productsResponse?.data?.pagination ?? {
    page: filters.page,
    totalPages: 1,
    total: 0,
  };
  const categories = categoriesResponse?.data?.categories ?? [];
  const cartQtyMap = new Map(cartItems.map((item) => [item.productId, item.quantity]));
  const showingCached = !isOnline || Boolean(productsResponse?._fromCache);

  const advancedFilterCount =
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.inStock ? 1 : 0) +
    (filters.sort !== 'newest' ? 1 : 0);

  const hasActiveFilters = Boolean(
    filters.search || filters.category || advancedFilterCount > 0,
  );

  async function handleAdd(product) {
    setBusyProductId(product.id);
    try {
      await addItem(product);
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleQtyChange(product, nextQty) {
    setBusyProductId(product.id);
    try {
      await updateQty(product.id, nextQty, product.stock);
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleNotify(product) {
    if (!user) {
      showToast({ type: 'info', message: t('loginRequiredToast') });
      navigate(`/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    setBusyProductId(product.id);
    try {
      const res = await subscribeStockAlert(product.id).unwrap();
      setNotifiedIds((prev) => new Set(prev).add(product.id));
      showToast({ type: 'success', message: res.message });
    } catch (error) {
      showToast({
        type: 'error',
        message: error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message,
      });
    } finally {
      setBusyProductId(null);
    }
  }

  const catalogErrorMessage = productsError
    ? productsError.code === 'NETWORK_ERROR'
      ? t('NETWORK_ERROR')
      : productsError.message
    : '';

  return (
    <div className="catalog-shell">
      {/* Olive-Forest Hero Banner inspired by Dribbble */}
      <Box className="hero-banner">
        <Stack spacing={2} maxWidth={560}>
          <Chip
            label={t('heroBadge')}
            size="small"
            sx={{
              alignSelf: 'flex-start',
              bgcolor: 'rgba(255,255,255,0.16)',
              color: '#fff',
              fontWeight: 700,
              backdropFilter: 'blur(6px)',
            }}
          />
          <Typography
            variant="h3"
            fontWeight={800}
            sx={{
              color: '#fff',
              fontSize: { xs: '1.85rem', sm: '2.5rem' },
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
            }}
          >
            {t('heroTitle')}
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: 'rgba(255,255,255,0.86)', lineHeight: 1.6 }}
          >
            {t('heroSubtitle')}
          </Typography>
          <Stack direction="row" spacing={1.5} pt={0.5} flexWrap="wrap" useFlexGap>
            <Button
              href="#catalog"
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              sx={{
                bgcolor: '#ffffff',
                color: '#141414',
                px: 3,
                py: 1.1,
                fontWeight: 750,
                '&:hover': { bgcolor: '#ecece7' },
              }}
            >
              {t('heroCta')}
            </Button>
            {!user && (
              <Button
                component={Link}
                to="/login"
                variant="outlined"
                sx={{
                  borderColor: 'rgba(255,255,255,0.45)',
                  color: '#fff',
                  px: 2.5,
                  '&:hover': {
                    borderColor: '#fff',
                    bgcolor: 'rgba(255,255,255,0.1)',
                  },
                }}
              >
                {t('navLogin')}
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {/* Catalog Section */}
      <Box id="catalog" sx={{ scrollMarginTop: 88 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap={1.5}
          mb={2.5}
        >
          <Box>
            <Typography variant="overline" color="primary" fontWeight={800}>
              {t('catalogEyebrow')}
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: '-0.02em' }}>
              {t('catalogTitle')}
            </Typography>
          </Box>
          <Chip
            label={`${t('catalogTotalCount', { count: pagination.total })}${
              isFetching && !isLoading ? ` · ${t('refreshingShort')}` : ''
            }`}
            variant="outlined"
            size="small"
            sx={{ fontWeight: 600 }}
          />
        </Stack>

        {showingCached && (
          <Alert severity="info" sx={{ mb: 2, borderRadius: 3 }}>
            {t('offlineCachedBanner')}
          </Alert>
        )}

        {/* Search Pill + Filter Toggle Button */}
        <Stack direction="row" spacing={1.25} alignItems="center" mb={2}>
          <TextField
            fullWidth
            size="medium"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('catalogSearchPlaceholder')}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
              sx: {
                borderRadius: 999,
                bgcolor: 'background.paper',
                '& fieldset': { borderColor: 'var(--border)' },
              },
            }}
          />

          <Badge badgeContent={advancedFilterCount} color="primary">
            <Button
              variant={filtersOpen || advancedFilterCount > 0 ? 'contained' : 'outlined'}
              color={filtersOpen || advancedFilterCount > 0 ? 'secondary' : 'inherit'}
              startIcon={<TuneIcon />}
              onClick={() => setFiltersOpen((prev) => !prev)}
              sx={{
                height: 52,
                px: 2.5,
                whiteSpace: 'nowrap',
                bgcolor: filtersOpen || advancedFilterCount > 0 ? undefined : 'background.paper',
                borderColor: 'var(--border)',
              }}
            >
              {t('filtersButton')}
            </Button>
          </Badge>
        </Stack>

        {/* Collapsible Advanced Filters Panel */}
        <Collapse in={filtersOpen}>
          <Card
            variant="outlined"
            sx={{
              p: 2.25,
              mb: 2.25,
              borderRadius: 4,
              bgcolor: 'background.paper',
            }}
          >
            <Stack direction="row" flexWrap="wrap" gap={1.5} alignItems="center">
              <TextField
                size="small"
                type="number"
                inputProps={{ min: 0 }}
                value={filters.minPrice}
                onChange={(e) => dispatch(setMinPrice(e.target.value))}
                label={t('minPricePlaceholder')}
                sx={{ width: { xs: '46%', sm: 130 } }}
              />

              <TextField
                size="small"
                type="number"
                inputProps={{ min: 0 }}
                value={filters.maxPrice}
                onChange={(e) => dispatch(setMaxPrice(e.target.value))}
                label={t('maxPricePlaceholder')}
                sx={{ width: { xs: '46%', sm: 130 } }}
              />

              <FormControl size="small" sx={{ minWidth: 185, flex: { xs: '1 1 180px', sm: '0 0 auto' } }}>
                <InputLabel>{t('sortLabel')}</InputLabel>
                <Select
                  label={t('sortLabel')}
                  value={filters.sort}
                  onChange={(e) => dispatch(setSort(e.target.value))}
                >
                  <MenuItem value="newest">{t('sortNewest')}</MenuItem>
                  <MenuItem value="price_asc">{t('sortPriceAsc')}</MenuItem>
                  <MenuItem value="price_desc">{t('sortPriceDesc')}</MenuItem>
                  <MenuItem value="name_asc">{t('sortNameAsc')}</MenuItem>
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={filters.inStock}
                    onChange={(e) => dispatch(setInStock(e.target.checked))}
                  />
                }
                label={t('inStockOnly')}
              />

              {hasActiveFilters && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<RestartAltIcon />}
                  onClick={() => {
                    setSearchInput('');
                    dispatch(resetFilters());
                  }}
                >
                  {t('resetFilters')}
                </Button>
              )}
            </Stack>
          </Card>
        </Collapse>

        {/* Horizontal Pill Category Chips */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            overflowX: 'auto',
            pb: 1.5,
            mb: 2,
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          <Chip
            label={t('filterAllCategories')}
            clickable
            onClick={() => dispatch(setCategory(''))}
            sx={{
              px: 1.25,
              height: 36,
              fontWeight: 700,
              borderRadius: 999,
              bgcolor: filters.category === '' ? 'secondary.main' : 'background.paper',
              color: filters.category === '' ? 'secondary.contrastText' : 'text.primary',
              border: '1px solid',
              borderColor: filters.category === '' ? 'secondary.main' : 'var(--border)',
              '&:hover': {
                bgcolor: filters.category === '' ? 'secondary.main' : 'action.hover',
              },
            }}
          />
          {categories.map((cat) => {
            const active = filters.category === cat;
            return (
              <Chip
                key={cat}
                label={cat}
                clickable
                onClick={() => dispatch(setCategory(cat))}
                sx={{
                  px: 1.25,
                  height: 36,
                  fontWeight: 700,
                  borderRadius: 999,
                  bgcolor: active ? 'secondary.main' : 'background.paper',
                  color: active ? 'secondary.contrastText' : 'text.primary',
                  border: '1px solid',
                  borderColor: active ? 'secondary.main' : 'var(--border)',
                  '&:hover': {
                    bgcolor: active ? 'secondary.main' : 'action.hover',
                  },
                }}
              />
            );
          })}
        </Stack>

        {catalogErrorMessage && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {catalogErrorMessage}
          </Alert>
        )}

        {/* Product Grid */}
        {isLoading ? (
          <div className="product-grid">
            {Array.from({ length: 8 }).map((_, idx) => (
              <Skeleton key={idx} variant="rounded" height={360} sx={{ borderRadius: 5 }} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Card variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 4 }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              {t('emptyProducts')}
            </Typography>
            {hasActiveFilters && (
              <Button
                variant="contained"
                startIcon={<RestartAltIcon />}
                sx={{ mt: 1 }}
                onClick={() => {
                  setSearchInput('');
                  dispatch(resetFilters());
                }}
              >
                {t('resetFilters')}
              </Button>
            )}
          </Card>
        ) : (
          <>
            <div className="product-grid">
              {items.map((product) => {
                const discountPct = getDiscountPercent(product.price, product.discountPrice);
                const inStock = product.stock > 0;
                const qtyInCart = cartQtyMap.get(product.id) ?? 0;
                const isUpdating = busyProductId === product.id;
                const isNotified = notifiedIds.has(product.id);

                return (
                  <Card
                    key={product.id}
                    variant="outlined"
                    onMouseEnter={() => prefetchProduct(product.slug)}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: 5,
                      overflow: 'hidden',
                      bgcolor: 'background.paper',
                      opacity: inStock ? 1 : 0.88,
                      transition: 'transform 0.18s ease, box-shadow 0.18s ease',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: '0 14px 32px rgba(20, 20, 20, 0.08)',
                      },
                    }}
                  >
                    <Box
                      component={Link}
                      to={`/products/${product.slug}`}
                      sx={{
                        position: 'relative',
                        display: 'block',
                        bgcolor: 'action.hover',
                        overflow: 'hidden',
                      }}
                    >
                      {product.thumbUrl ? (
                        <CardMedia
                          component="img"
                          height="210"
                          image={product.thumbUrl}
                          alt={product.name}
                          loading="lazy"
                          sx={{
                            objectFit: 'cover',
                            transition: 'transform 0.3s ease',
                            '&:hover': { transform: 'scale(1.04)' },
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            height: 210,
                            display: 'grid',
                            placeItems: 'center',
                            color: 'text.secondary',
                          }}
                        >
                          {t('noImage')}
                        </Box>
                      )}

                      {/* Floating Pill Badges */}
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ position: 'absolute', top: 12, left: 12 }}
                      >
                        {product.isNew && (
                          <Chip
                            label={t('newBadge')}
                            size="small"
                            sx={{
                              bgcolor: 'primary.main',
                              color: '#fff',
                              fontWeight: 800,
                              height: 24,
                              borderRadius: 999,
                            }}
                          />
                        )}
                      </Stack>

                      {discountPct > 0 && (
                        <Chip
                          label={`-${discountPct}%`}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            bgcolor: '#141414',
                            color: '#fff',
                            fontWeight: 800,
                            height: 24,
                            borderRadius: 999,
                          }}
                        />
                      )}
                    </Box>

                    <CardContent sx={{ flex: 1, pb: 1.25, pt: 1.75 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                          }}
                        >
                          {product.category}
                        </Typography>
                        {!inStock && (
                          <Chip
                            size="small"
                            label={t('outOfStockLabel')}
                            color="error"
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        )}
                      </Stack>

                      <Typography
                        component={Link}
                        to={`/products/${product.slug}`}
                        variant="subtitle1"
                        fontWeight={750}
                        sx={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          color: 'text.primary',
                          textDecoration: 'none',
                          lineHeight: 1.35,
                          minHeight: '2.7em',
                          '&:hover': { color: 'primary.main' },
                        }}
                      >
                        {product.name}
                      </Typography>

                      <Stack direction="row" spacing={1} alignItems="baseline" mt={1}>
                        <Typography variant="h6" fontWeight={800}>
                          {inrFormatter.format(
                            product.discountPrice !== null ? product.discountPrice : product.price,
                          )}
                        </Typography>
                        {product.discountPrice !== null && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ textDecoration: 'line-through' }}
                          >
                            {inrFormatter.format(product.price)}
                          </Typography>
                        )}
                      </Stack>

                      {!inStock && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          mt={0.75}
                        >
                          {t('outOfStockNotifyHint')}
                        </Typography>
                      )}
                    </CardContent>

                    <CardActions sx={{ px: 2, pb: 2, pt: 0, flexDirection: 'column', gap: 0.75 }}>
                      {!inStock ? (
                        <Button
                          fullWidth
                          size="medium"
                          variant={isNotified ? 'outlined' : 'contained'}
                          color="warning"
                          startIcon={<NotificationsActiveIcon />}
                          disabled={isUpdating}
                          onClick={() => handleNotify(product)}
                        >
                          {isUpdating
                            ? t('notifying')
                            : isNotified
                              ? t('notifiedBadge')
                              : t('notifyMe')}
                        </Button>
                      ) : qtyInCart > 0 ? (
                        <Box sx={{ width: '100%' }}>
                          <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{
                              border: '1px solid',
                              borderColor: 'divider',
                              borderRadius: 999,
                              px: 0.75,
                              py: 0.25,
                            }}
                          >
                            <IconButton
                              size="small"
                              disabled={isUpdating}
                              onClick={() => handleQtyChange(product, qtyInCart - 1)}
                              aria-label={t('decreaseQty')}
                            >
                              <RemoveIcon fontSize="small" />
                            </IconButton>
                            <Typography fontWeight={800}>{qtyInCart}</Typography>
                            <IconButton
                              size="small"
                              disabled={isUpdating}
                              onClick={() => handleQtyChange(product, qtyInCart + 1)}
                              aria-label={t('increaseQty')}
                            >
                              <AddIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                          {qtyInCart >= product.stock && (
                            <Typography
                              variant="caption"
                              color="warning.main"
                              display="block"
                              textAlign="center"
                              mt={0.4}
                            >
                              {t('maxStockReached', { stock: product.stock })}
                            </Typography>
                          )}
                        </Box>
                      ) : (
                        <Button
                          fullWidth
                          size="medium"
                          variant="contained"
                          color="secondary"
                          startIcon={<AddShoppingCartIcon />}
                          disabled={isUpdating}
                          onClick={() => handleAdd(product)}
                        >
                          {isUpdating ? t('addingToCart') : t('addToCart')}
                        </Button>
                      )}
                    </CardActions>
                  </Card>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <Stack alignItems="center" mt={4}>
                <Pagination
                  count={pagination.totalPages}
                  page={pagination.page}
                  onChange={(_e, value) => dispatch(setPage(value))}
                  color="primary"
                  shape="rounded"
                />
              </Stack>
            )}
          </>
        )}
      </Box>
    </div>
  );
}
