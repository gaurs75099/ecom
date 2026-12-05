import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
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
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { deleteProduct, getAdminProducts } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { clearProductCache } from '../../store/offlineCache.js';
import { productsApi, useGetCategoriesQuery } from '../../store/productsApi.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export function AdminProductsPage() {
  const { token } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();
  const dispatch = useDispatch();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const { data: categoriesRes } = useGetCategoriesQuery();
  const categories = categoriesRes?.data?.categories ?? [];

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadProducts = useCallback(
    async (signal) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const response = await getAdminProducts(
          token,
          { page, search, category, status },
          { signal },
        );
        setItems(response.data.items);
        setPagination(response.data.pagination);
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
    [token, page, search, category, status, lang, t],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  async function handleDelete(product) {
    if (!window.confirm(t('confirmDeleteProduct', { name: product.name }))) {
      return;
    }

    try {
      const response = await deleteProduct(token, product.id);
      clearProductCache();
      dispatch(productsApi.util.invalidateTags(['Product', 'Categories']));
      showToast({ type: 'success', message: response.message });
      loadProducts();
    } catch (error) {
      showToast({
        type: 'error',
        message: error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message,
      });
    }
  }

  const hasFilters = Boolean(searchInput || category || status !== 'all');

  return (
    <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
        <Box>
          <Typography variant="overline" color="text.secondary" fontWeight={700}>
            {t('adminProductsEyebrow')}
          </Typography>
          <Typography variant="h5" fontWeight={800}>
            {t('adminProductsTitle')}
          </Typography>
        </Box>
        <Button component={Link} to="/admin/products/new" variant="contained" startIcon={<AddIcon />}>
          {t('addProductButton')}
        </Button>
      </Stack>

      <Stack direction="row" flexWrap="wrap" gap={1.5} alignItems="center" mb={2.5}>
        <TextField
          size="small"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t('searchProductsPlaceholder')}
          sx={{ flex: '1 1 220px' }}
        />

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>{t('colCategory')}</InputLabel>
          <Select
            label={t('colCategory')}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">{t('filterAllCategories')}</MenuItem>
            {categories.map((cat) => (
              <MenuItem key={cat} value={cat}>
                {cat}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>{t('colStatus')}</InputLabel>
          <Select
            label={t('colStatus')}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="all">{t('filterAllStatus')}</MenuItem>
            <MenuItem value="active">{t('statusActive')}</MenuItem>
            <MenuItem value="inactive">{t('statusInactive')}</MenuItem>
          </Select>
        </FormControl>

        {hasFilters && (
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setCategory('');
              setStatus('all');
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
          {t('emptyProducts')}
        </Typography>
      ) : (
        <>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('colProduct')}</TableCell>
                  <TableCell>{t('colCategory')}</TableCell>
                  <TableCell>{t('colPrice')}</TableCell>
                  <TableCell>{t('colStock')}</TableCell>
                  <TableCell>{t('colStatus')}</TableCell>
                  <TableCell>{t('colActions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((product) => (
                  <TableRow key={product.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <Avatar variant="rounded" src={product.thumbUrl || undefined} alt={product.name}>
                          {product.name?.[0]}
                        </Avatar>
                        <Typography variant="body2" fontWeight={600}>
                          {product.name}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{product.category}</TableCell>
                    <TableCell>
                      {product.discountPrice !== null ? (
                        <span className="price-stack">
                          <strong>{inrFormatter.format(product.discountPrice)}</strong>
                          <del>{inrFormatter.format(product.price)}</del>
                        </span>
                      ) : (
                        inrFormatter.format(product.price)
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={product.stock > 0 ? 'success' : 'error'}
                        variant="outlined"
                        label={product.stock}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={product.isActive ? 'success' : 'default'}
                        label={product.isActive ? t('statusActive') : t('statusInactive')}
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.75}>
                        <Button
                          component={Link}
                          to={`/admin/products/${product.id}/edit`}
                          size="small"
                          variant="outlined"
                          startIcon={<EditIcon fontSize="small" />}
                        >
                          {t('editButton')}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteIcon fontSize="small" />}
                          onClick={() => handleDelete(product)}
                        >
                          {t('deleteButton')}
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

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
