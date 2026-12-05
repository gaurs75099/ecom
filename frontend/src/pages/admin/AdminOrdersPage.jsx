import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { getAdminOrders, updateAdminOrderStatus } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export function AdminOrdersPage() {
  const { token } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = useCallback(
    async (signal) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const response = await getAdminOrders(
          token,
          { page, search, status: statusFilter },
          { signal },
        );
        setItems(response.data.items);
        setPagination(response.data.pagination);
        setDrafts((prev) => {
          const next = { ...prev };
          for (const order of response.data.items) {
            next[order.id] = {
              status: order.status,
              carrier: order.tracking?.carrier ?? '',
              trackingNumber: order.tracking?.trackingNumber ?? '',
              note: '',
            };
          }
          return next;
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          setErrorMsg(error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message);
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [token, page, search, statusFilter, lang, t],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders]);

  function updateDraft(orderId, field, value) {
    setDrafts((prev) => ({
      ...prev,
      [orderId]: { ...(prev[orderId] ?? {}), [field]: value },
    }));
  }

  async function handleUpdateOrder(orderId) {
    const draft = drafts[orderId];
    if (!draft) return;

    setSavingId(orderId);
    try {
      const response = await updateAdminOrderStatus(token, orderId, draft);
      showToast({ type: 'success', message: response.message });
      loadOrders();
    } catch (error) {
      showToast({
        type: 'error',
        message: error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message,
      });
    } finally {
      setSavingId(null);
    }
  }

  const dateLocale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const hasFilters = Boolean(searchInput || statusFilter !== 'all');

  return (
    <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography variant="overline" color="text.secondary" fontWeight={700}>
        {t('adminOrdersEyebrow')}
      </Typography>
      <Typography variant="h5" fontWeight={800} mb={2}>
        {t('adminOrdersTitle')}
      </Typography>

      <Stack direction="row" flexWrap="wrap" gap={1.5} alignItems="center" mb={2.5}>
        <TextField
          size="small"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t('searchOrdersPlaceholder')}
          sx={{ flex: '1 1 240px' }}
        />

        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>{t('colStatus')}</InputLabel>
          <Select
            label={t('colStatus')}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="all">{t('filterAllStatus')}</MenuItem>
            {STATUSES.map((st) => (
              <MenuItem key={st} value={st}>
                {st.toUpperCase()}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {hasFilters && (
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setStatusFilter('all');
              setPage(1);
            }}
          >
            {t('resetFilters')}
          </Button>
        )}
      </Stack>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMsg}
        </Alert>
      )}

      {loading ? (
        <Typography color="text.secondary" py={2}>
          {t('loading')}
        </Typography>
      ) : items.length === 0 ? (
        <Typography color="text.secondary" py={2}>
          {t('emptyOrdersMessage')}
        </Typography>
      ) : (
        <>
          <Stack spacing={2}>
            {items.map((order) => {
              const draft = drafts[order.id] ?? {
                status: order.status,
                carrier: '',
                trackingNumber: '',
                note: '',
              };
              const isSaving = savingId === order.id;

              return (
                <Card key={order.id} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1}
                    mb={1.5}
                  >
                    <Box>
                      <Typography fontWeight={800}>{order.orderNumber}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(order.createdAt).toLocaleString(dateLocale)} ·{' '}
                        {order.customer
                          ? `${order.customer.name} (${order.customer.email})`
                          : order.address.fullName}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      color={
                        order.status === 'delivered'
                          ? 'success'
                          : order.status === 'cancelled'
                            ? 'error'
                            : 'primary'
                      }
                      label={order.status.toUpperCase()}
                    />
                  </Stack>

                  <div className="order-body-grid">
                    <Stack spacing={1.25}>
                      {order.items.map((item, idx) => (
                        <Stack key={`${item.productId}-${idx}`} direction="row" spacing={1.25} alignItems="center">
                          <Avatar variant="rounded" src={item.image || undefined} alt={item.name} sx={{ width: 42, height: 42 }}>
                            {item.name?.[0]}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight={700}>
                              {item.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {inrFormatter.format(item.unitPrice)} × {item.quantity} ={' '}
                              <strong>{inrFormatter.format(item.lineTotal)}</strong>
                            </Typography>
                          </Box>
                        </Stack>
                      ))}

                      <Box sx={{ p: 1.25, borderRadius: 2, bgcolor: 'action.hover' }}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          {t('deliveringTo')}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {order.address.fullName} ({order.address.label}) — {order.address.phone}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {order.address.line1}
                          {order.address.line2 ? `, ${order.address.line2}` : ''}, {order.address.city},{' '}
                          {order.address.state} — {order.address.pincode}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack spacing={1.25}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography fontWeight={700}>{t('grandTotal')}</Typography>
                        <Typography variant="h6" fontWeight={800} color="primary">
                          {inrFormatter.format(order.pricing.grandTotal)}
                        </Typography>
                      </Stack>

                      <FormControl size="small" fullWidth>
                        <InputLabel>{t('colStatus')}</InputLabel>
                        <Select
                          label={t('colStatus')}
                          value={draft.status}
                          disabled={isSaving}
                          onChange={(e) => updateDraft(order.id, 'status', e.target.value)}
                        >
                          {STATUSES.map((st) => (
                            <MenuItem key={st} value={st}>
                              {st.toUpperCase()}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <TextField
                        size="small"
                        fullWidth
                        value={draft.carrier}
                        disabled={isSaving}
                        onChange={(e) => updateDraft(order.id, 'carrier', e.target.value)}
                        placeholder={t('carrierPlaceholder')}
                      />

                      <TextField
                        size="small"
                        fullWidth
                        value={draft.trackingNumber}
                        disabled={isSaving}
                        onChange={(e) => updateDraft(order.id, 'trackingNumber', e.target.value)}
                        placeholder={t('trackingNumberPlaceholder')}
                      />

                      <TextField
                        size="small"
                        fullWidth
                        value={draft.note}
                        disabled={isSaving}
                        onChange={(e) => updateDraft(order.id, 'note', e.target.value)}
                        placeholder={t('trackingNotePlaceholder')}
                      />

                      <Button
                        variant="contained"
                        size="small"
                        disabled={isSaving}
                        onClick={() => handleUpdateOrder(order.id)}
                      >
                        {isSaving ? t('updatingStatus') : t('updateStatusButton')}
                      </Button>
                    </Stack>
                  </div>
                </Card>
              );
            })}
          </Stack>

          {pagination.totalPages > 1 && (
            <Box display="flex" justifyContent="center" mt={2.5}>
              <Pagination
                count={pagination.totalPages}
                page={pagination.page}
                onChange={(_e, value) => setPage(value)}
                color="primary"
                shape="rounded"
              />
            </Box>
          )}
        </>
      )}
    </Card>
  );
}
