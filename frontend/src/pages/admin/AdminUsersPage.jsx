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
import { getAdminUsers, updateUserRole } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function AdminUsersPage() {
  const { token, user: currentUser } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(
    async (signal) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const response = await getAdminUsers(token, { page, search, role: roleFilter }, { signal });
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
    [token, page, search, roleFilter, lang, t],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadUsers(controller.signal);
    return () => controller.abort();
  }, [loadUsers]);

  async function handleRoleChange(targetUser, nextRole) {
    if (nextRole === targetUser.role) {
      return;
    }

    if (!window.confirm(t('confirmRoleChange', { name: targetUser.name, role: nextRole }))) {
      return;
    }

    try {
      const response = await updateUserRole(token, targetUser.id, nextRole);
      showToast({ type: 'success', message: response.message });
      loadUsers();
    } catch (error) {
      showToast({
        type: 'error',
        message: error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message,
      });
    }
  }

  const dateLocale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const hasFilters = Boolean(searchInput || roleFilter);

  return (
    <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Typography variant="overline" color="text.secondary" fontWeight={700}>
        {t('adminUsersEyebrow')}
      </Typography>
      <Typography variant="h5" fontWeight={800} mb={2}>
        {t('adminUsersTitle')}
      </Typography>

      <Stack direction="row" flexWrap="wrap" gap={1.5} alignItems="center" mb={2.5}>
        <TextField
          size="small"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t('searchUsersPlaceholder')}
          sx={{ flex: '1 1 240px' }}
        />

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>{t('colRole')}</InputLabel>
          <Select
            label={t('colRole')}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">{t('filterAllRoles')}</MenuItem>
            <MenuItem value="user">{t('roleUser')}</MenuItem>
            <MenuItem value="admin">{t('roleAdmin')}</MenuItem>
          </Select>
        </FormControl>

        {hasFilters && (
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setRoleFilter('');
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
          {t('emptyUsers')}
        </Typography>
      ) : (
        <>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('colUser')}</TableCell>
                  <TableCell>{t('colEmail')}</TableCell>
                  <TableCell>{t('colRole')}</TableCell>
                  <TableCell>{t('colJoined')}</TableCell>
                  <TableCell>{t('colActions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 28, height: 28, fontSize: '0.8rem', bgcolor: 'primary.main' }}>
                          {u.name?.[0]?.toUpperCase()}
                        </Avatar>
                        <Typography variant="body2" fontWeight={600}>
                          {u.name}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={u.role === 'admin' ? 'primary' : 'default'}
                        label={u.role === 'admin' ? t('roleAdmin') : t('roleUser')}
                      />
                    </TableCell>
                    <TableCell>{new Date(u.createdAt).toLocaleDateString(dateLocale)}</TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={u.role}
                        disabled={u.id === currentUser?.id}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        sx={{ minWidth: 110, height: 32, fontSize: '0.85rem' }}
                      >
                        <MenuItem value="user">{t('roleUser')}</MenuItem>
                        <MenuItem value="admin">{t('roleAdmin')}</MenuItem>
                      </Select>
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
