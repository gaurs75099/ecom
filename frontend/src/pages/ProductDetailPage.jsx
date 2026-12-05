import AddIcon from '@mui/icons-material/Add';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import RemoveIcon from '@mui/icons-material/Remove';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import { Alert, Box, Button, Card, Chip, IconButton, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../hooks/useCart.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { useGetProductBySlugQuery } from '../store/productsApi.js';
import { useSubscribeStockAlertMutation } from '../store/shopApi.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export function ProductDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { items: cartItems, addItem, updateQty } = useCart();

  const { data: response, isLoading, error } = useGetProductBySlugQuery(slug);
  const [subscribeStockAlert] = useSubscribeStockAlertMutation();

  const product = response?.data?.product ?? null;
  const showingCached = !isOnline || Boolean(response?._fromCache);

  const [activeIndex, setActiveIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notified, setNotified] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setNotified(false);
  }, [slug]);

  if (isLoading) {
    return (
      <div className="catalog-shell">
        <Card variant="outlined" sx={{ p: 3, borderRadius: 4 }}>
          <Typography color="text.secondary">{t('loading')}</Typography>
        </Card>
      </div>
    );
  }

  if (error || !product) {
    const message = error
      ? error.code === 'NETWORK_ERROR'
        ? t('NETWORK_ERROR')
        : error.message
      : t('emptyProducts');

    return (
      <div className="catalog-shell">
        <Card variant="outlined" sx={{ p: 3, borderRadius: 4 }}>
          <Button component={Link} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
            {t('backToCatalog')}
          </Button>
          <Alert severity="error">{message}</Alert>
        </Card>
      </div>
    );
  }

  const images = product.images ?? [];
  const activeImage = images[activeIndex] ?? images[0] ?? null;
  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;
  const inStock = product.stock > 0;

  const cartItem = cartItems.find((item) => item.productId === product.id);
  const qtyInCart = cartItem?.quantity ?? 0;

  async function handleAdd() {
    setBusy(true);
    try {
      await addItem({
        ...product,
        thumbUrl: product.thumbUrl ?? images[0]?.url ?? null,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleQtyChange(nextQty) {
    setBusy(true);
    try {
      await updateQty(product.id, nextQty, product.stock);
    } finally {
      setBusy(false);
    }
  }

  async function handleNotify() {
    if (!user) {
      showToast({ type: 'info', message: t('loginRequiredToast') });
      navigate(`/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await subscribeStockAlert(product.id).unwrap();
      setNotified(true);
      showToast({ type: 'success', message: res.message });
    } catch (err) {
      showToast({
        type: 'error',
        message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="catalog-shell">
      <Box>
        <Button component={Link} to="/" startIcon={<ArrowBackIcon />}>
          {t('backToCatalog')}
        </Button>
      </Box>

      {showingCached && <Alert severity="info">{t('offlineCachedBanner')}</Alert>}

      <Card variant="outlined" sx={{ p: { xs: 2, sm: 3.5 }, borderRadius: 4 }}>
        <div className="product-detail-grid">
          <div className="detail-gallery">
            <div className="detail-main-image">
              {activeImage ? (
                <img src={activeImage.url} alt={product.name} />
              ) : (
                <div className="product-placeholder">{t('noImage')}</div>
              )}
            </div>

            {images.length > 1 && (
              <div className="detail-thumbs">
                {images.map((img, idx) => (
                  <button
                    key={img.publicId ?? idx}
                    type="button"
                    className={`detail-thumb-btn ${idx === activeIndex ? 'active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`${product.name} ${idx + 1}`}
                  >
                    <img src={img.url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <Stack spacing={2}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip label={product.category} color="primary" variant="outlined" size="small" />
              {product.isNew && (
                <Chip label={t('newBadge')} color="primary" size="small" sx={{ fontWeight: 800 }} />
              )}
              <Chip
                label={
                  inStock ? t('inStockCount', { count: product.stock }) : t('outOfStockLabel')
                }
                color={inStock ? 'success' : 'error'}
                size="small"
              />
            </Stack>

            <Typography variant="h4" fontWeight={800}>
              {product.name}
            </Typography>

            <Stack direction="row" spacing={1.5} alignItems="baseline" flexWrap="wrap">
              <Typography variant="h4" fontWeight={800} color="primary">
                {inrFormatter.format(hasDiscount ? product.discountPrice : product.price)}
              </Typography>
              {hasDiscount && (
                <>
                  <Typography
                    variant="h6"
                    color="text.secondary"
                    sx={{ textDecoration: 'line-through' }}
                  >
                    {inrFormatter.format(product.price)}
                  </Typography>
                  <Chip
                    label={t('savePercent', { percent: discountPct })}
                    color="success"
                    size="small"
                  />
                </>
              )}
            </Stack>

            {!inStock ? (
              <Stack spacing={1.25}>
                <Alert severity="warning">{t('outOfStockNotifyHint')}</Alert>
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                  <Button variant="outlined" disabled>
                    {t('outOfStockLabel')}
                  </Button>
                  <Button
                    variant={notified ? 'outlined' : 'contained'}
                    color="warning"
                    startIcon={<NotificationsActiveIcon />}
                    disabled={busy}
                    onClick={handleNotify}
                  >
                    {busy ? t('notifying') : notified ? t('notifiedBadge') : t('notifyMe')}
                  </Button>
                </Stack>
              </Stack>
            ) : qtyInCart > 0 ? (
              <Box>
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 999,
                      px: 1,
                      py: 0.25,
                    }}
                  >
                    <IconButton
                      size="small"
                      disabled={busy}
                      onClick={() => handleQtyChange(qtyInCart - 1)}
                      aria-label={t('decreaseQty')}
                    >
                      <RemoveIcon fontSize="small" />
                    </IconButton>
                    <Typography fontWeight={800}>{qtyInCart}</Typography>
                    <IconButton
                      size="small"
                      disabled={busy}
                      onClick={() => handleQtyChange(qtyInCart + 1)}
                      aria-label={t('increaseQty')}
                    >
                      <AddIcon fontSize="small" />
                    </IconButton>
                  </Stack>

                  <Button
                    component={Link}
                    to="/cart"
                    variant="contained"
                    color="secondary"
                    startIcon={<ShoppingCartIcon />}
                  >
                    {t('goToCart')}
                  </Button>
                </Stack>
                {qtyInCart >= product.stock && (
                  <Typography variant="caption" color="warning.main" display="block" mt={0.75}>
                    {t('maxStockReached', { stock: product.stock })}
                  </Typography>
                )}
              </Box>
            ) : (
              <Box>
                <Button
                  variant="contained"
                  color="secondary"
                  size="large"
                  startIcon={<AddShoppingCartIcon />}
                  disabled={busy}
                  onClick={handleAdd}
                >
                  {busy ? t('addingToCart') : t('addToCart')}
                </Button>
              </Box>
            )}

            <Box>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                {t('productDescLabel')}
              </Typography>
              <Typography color="text.secondary" sx={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                {product.description || t('noDescription')}
              </Typography>
            </Box>

            <Typography variant="caption" color="text.secondary">
              {t('productSlugLabel')}: <code>{product.slug}</code>
            </Typography>
          </Stack>
        </div>
      </Card>
    </div>
  );
}
