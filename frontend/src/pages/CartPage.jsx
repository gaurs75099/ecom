import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import RemoveIcon from '@mui/icons-material/Remove';
import { Alert, Box, Button, Card, Chip, Divider, IconButton, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../hooks/useCart.js';
import { useSubscribeStockAlertMutation } from '../store/shopApi.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export function CartPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    items,
    pricing,
    hasStockIssues,
    isLoading,
    error,
    updateQty,
    removeItem,
    clearAll,
  } = useCart();

  const [subscribeStockAlert] = useSubscribeStockAlertMutation();

  const [busyId, setBusyId] = useState(null);
  const [clearing, setClearing] = useState(false);

  async function handleQty(item, quantity) {
    setBusyId(item.productId);
    try {
      await updateQty(item.productId, quantity, item.stock);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(productId) {
    setBusyId(productId);
    try {
      await removeItem(productId);
    } finally {
      setBusyId(null);
    }
  }

  async function handleNotify(productId) {
    if (!user) {
      showToast({ type: 'info', message: t('loginRequiredToast') });
      navigate('/login?redirect=/cart');
      return;
    }
    setBusyId(productId);
    try {
      const res = await subscribeStockAlert(productId).unwrap();
      showToast({ type: 'success', message: res.message });
    } catch (err) {
      showToast({
        type: 'error',
        message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleClear() {
    if (!window.confirm(t('confirmClearCart'))) {
      return;
    }
    setClearing(true);
    try {
      await clearAll();
    } finally {
      setClearing(false);
    }
  }

  function handleCheckout() {
    if (!user) {
      showToast({ type: 'info', message: t('loginToCheckout') });
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  }

  if (isLoading) {
    return (
      <div className="catalog-shell">
        <Card variant="outlined" sx={{ p: 3, borderRadius: 4 }}>
          <Typography color="text.secondary">{t('loading')}</Typography>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="catalog-shell">
        <Alert severity="error">
          {error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message}
        </Alert>
      </div>
    );
  }

  const remainingForFreeDelivery =
    pricing && pricing.deliveryCharge > 0
      ? Math.max(0, pricing.freeDeliveryThreshold - pricing.itemsSubtotal)
      : 0;

  return (
    <div className="catalog-shell">
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
        <Box>
          <Typography variant="overline" color="primary" fontWeight={800}>
            {t('cartEyebrow')}
          </Typography>
          <Typography variant="h4" fontWeight={800}>
            {t('cartTitle')}
          </Typography>
        </Box>
        {items.length > 0 && (
          <Button variant="outlined" size="small" onClick={handleClear} disabled={clearing}>
            {t('clearCartButton')}
          </Button>
        )}
      </Stack>

      {hasStockIssues && <Alert severity="error">{t('cartHasStockIssues')}</Alert>}

      {items.length === 0 ? (
        <Card variant="outlined" sx={{ p: 4, borderRadius: 4 }}>
          <Typography color="text.secondary" mb={2}>
            {t('emptyCartMessage')}
          </Typography>
          <Button component={Link} to="/" variant="contained" color="secondary">
            {t('continueShopping')}
          </Button>
        </Card>
      ) : (
        <div className="cart-layout">
          <Card variant="outlined" sx={{ p: 2.5, borderRadius: 4 }}>
            <Stack divider={<Divider />} spacing={2}>
              {items.map((item) => {
                const isBusy = busyId === item.productId;
                return (
                  <Box key={item.productId} sx={{ opacity: item.isOutOfStock ? 0.85 : 1 }}>
                    <div className="cart-item-row" style={{ borderBottom: 'none', paddingBottom: 0 }}>
                      <Link to={`/products/${item.slug}`} className="cart-item-thumb">
                        {item.image ? (
                          <img src={item.image} alt={item.name} />
                        ) : (
                          <div className="product-placeholder">{t('noImage')}</div>
                        )}
                      </Link>

                      <div className="cart-item-info">
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <span className="product-card-category">{item.category}</span>
                          {item.isOutOfStock && (
                            <Chip label={t('outOfStockLabel')} color="error" size="small" />
                          )}
                        </Stack>
                        <Link to={`/products/${item.slug}`} className="cart-item-name">
                          {item.name}
                        </Link>
                        <div className="product-card-price">
                          {item.discountPrice !== null ? (
                            <span className="price-stack">
                              <strong>{inrFormatter.format(item.unitPrice)}</strong>
                              <del>{inrFormatter.format(item.price)}</del>
                            </span>
                          ) : (
                            <strong>{inrFormatter.format(item.unitPrice)}</strong>
                          )}
                        </div>
                      </div>

                      <div className="cart-item-controls">
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={0.5}
                          sx={{
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 999,
                            px: 0.5,
                          }}
                        >
                          <IconButton
                            size="small"
                            disabled={isBusy}
                            onClick={() => handleQty(item, item.quantity - 1)}
                            aria-label={t('decreaseQty')}
                          >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography fontWeight={700} px={0.75}>
                            {item.quantity}
                          </Typography>
                          <IconButton
                            size="small"
                            disabled={isBusy || item.isOutOfStock}
                            onClick={() => handleQty(item, item.quantity + 1)}
                            aria-label={t('increaseQty')}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Stack>

                        <strong className="cart-line-total">
                          {inrFormatter.format(item.lineTotal)}
                        </strong>

                        <Button
                          size="small"
                          color="error"
                          startIcon={<DeleteIcon fontSize="small" />}
                          disabled={isBusy}
                          onClick={() => handleRemove(item.productId)}
                        >
                          {t('removeFromCart')}
                        </Button>
                      </div>
                    </div>

                    {item.isOutOfStock && (
                      <Alert
                        severity="error"
                        sx={{ mt: 1.25 }}
                        action={
                          <Button
                            size="small"
                            color="inherit"
                            startIcon={<NotificationsActiveIcon fontSize="small" />}
                            disabled={isBusy}
                            onClick={() => handleNotify(item.productId)}
                          >
                            {t('notifyMe')}
                          </Button>
                        }
                      >
                        {t('cartItemOutOfStock')}
                      </Alert>
                    )}

                    {item.exceedsStock && (
                      <Alert severity="warning" sx={{ mt: 1.25 }}>
                        {t('cartItemExceedsStock', { stock: item.stock })}
                      </Alert>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </Card>

          {pricing && (
            <Card variant="outlined" sx={{ p: 2.5, borderRadius: 4 }} className="summary-card">
              <Typography variant="h6" fontWeight={750}>
                {t('priceDetailsTitle')}
              </Typography>

              {remainingForFreeDelivery > 0 && (
                <Alert severity="info" sx={{ py: 0.5 }}>
                  {t('freeDeliveryHint', {
                    amount: inrFormatter.format(remainingForFreeDelivery),
                  })}
                </Alert>
              )}

              <dl className="summary-list">
                <div className="summary-row">
                  <dt>{t('mrpTotal')}</dt>
                  <dd>{inrFormatter.format(pricing.mrpTotal)}</dd>
                </div>

                {pricing.productDiscount > 0 && (
                  <div className="summary-row summary-discount">
                    <dt>{t('productDiscount')}</dt>
                    <dd>−{inrFormatter.format(pricing.productDiscount)}</dd>
                  </div>
                )}

                <div className="summary-row">
                  <dt>{t('itemsSubtotal')}</dt>
                  <dd>{inrFormatter.format(pricing.itemsSubtotal)}</dd>
                </div>

                <div className="summary-row">
                  <dt>{t('deliveryCharge')}</dt>
                  <dd className={pricing.deliveryCharge === 0 ? 'summary-free' : undefined}>
                    {pricing.deliveryCharge === 0
                      ? t('freeLabel')
                      : inrFormatter.format(pricing.deliveryCharge)}
                  </dd>
                </div>

                <div className="summary-row">
                  <dt>{t('taxLabel', { rate: pricing.taxRatePercent })}</dt>
                  <dd>{inrFormatter.format(pricing.taxAmount)}</dd>
                </div>

                <div className="summary-row summary-total">
                  <dt>{t('grandTotal')}</dt>
                  <dd>{inrFormatter.format(pricing.grandTotal)}</dd>
                </div>
              </dl>

              <Button
                variant="contained"
                color="secondary"
                fullWidth
                size="large"
                disabled={hasStockIssues}
                onClick={handleCheckout}
              >
                {t('proceedToCheckout')}
              </Button>
              <Button component={Link} to="/" variant="outlined" fullWidth>
                {t('continueShopping')}
              </Button>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
