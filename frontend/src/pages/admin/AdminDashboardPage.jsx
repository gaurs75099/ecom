import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboard } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export function AdminDashboardPage() {
  const { token } = useAuth();
  const { t, lang } = useLanguage();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg('');

    getAdminDashboard(token)
      .then((response) => {
        if (!cancelled) {
          setData(response.data);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMsg(error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, lang, t]);

  if (loading) {
    return (
      <Card variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Typography color="text.secondary">{t('loading')}</Typography>
      </Card>
    );
  }

  if (errorMsg) {
    return <Alert severity="error">{errorMsg}</Alert>;
  }

  const { stats, recentUsers, recentProducts } = data;
  const dateLocale = lang === 'hi' ? 'hi-IN' : 'en-IN';

  const statItems = [
    { label: t('statTotalUsers'), value: stats.totalUsers },
    { label: t('statTotalAdmins'), value: stats.totalAdmins },
    { label: t('statTotalProducts'), value: stats.totalProducts },
    { label: t('statActiveProducts'), value: stats.activeProducts },
    { label: t('statOutOfStock'), value: stats.outOfStock },
    { label: t('statActiveSessions'), value: stats.activeSessions },
    { label: t('statTotalOrders'), value: stats.totalOrders ?? 0 },
    { label: t('statPendingOrders'), value: stats.pendingOrders ?? 0 },
  ];

  return (
    <Stack spacing={2.5}>
      <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Typography variant="overline" color="text.secondary" fontWeight={700}>
          {t('adminDashboardEyebrow')}
        </Typography>
        <Typography variant="h5" fontWeight={800}>
          {t('adminDashboardTitle')}
        </Typography>

        <div className="stat-grid">
          {statItems.map((item) => (
            <Paper key={item.label} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                {item.label}
              </Typography>
              <Typography variant="h4" fontWeight={800} mt={0.5}>
                {item.value}
              </Typography>
            </Paper>
          ))}
        </div>
      </Card>

      <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" fontWeight={750}>
            {t('recentUsersTitle')}
          </Typography>
          <Button component={Link} to="/admin/users" size="small">
            {t('viewAllLink')}
          </Button>
        </Stack>

        {recentUsers.length === 0 ? (
          <Typography color="text.secondary">{t('emptyUsers')}</Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('colUser')}</TableCell>
                  <TableCell>{t('colEmail')}</TableCell>
                  <TableCell>{t('colRole')}</TableCell>
                  <TableCell>{t('colJoined')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentUsers.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell>{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={u.role === 'admin' ? 'primary' : 'default'}
                        label={u.role === 'admin' ? t('roleAdmin') : t('roleUser')}
                      />
                    </TableCell>
                    <TableCell>{new Date(u.createdAt).toLocaleDateString(dateLocale)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <Card variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" fontWeight={750}>
            {t('recentProductsTitle')}
          </Typography>
          <Button component={Link} to="/admin/products" size="small">
            {t('viewAllLink')}
          </Button>
        </Stack>

        {recentProducts.length === 0 ? (
          <Typography color="text.secondary">{t('emptyProducts')}</Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('colProduct')}</TableCell>
                  <TableCell>{t('colCategory')}</TableCell>
                  <TableCell>{t('colPrice')}</TableCell>
                  <TableCell>{t('colStock')}</TableCell>
                  <TableCell>{t('colStatus')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentProducts.map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <Avatar variant="rounded" src={p.thumbUrl || undefined} alt={p.name} sx={{ width: 36, height: 36 }}>
                          {p.name?.[0]}
                        </Avatar>
                        <Box>{p.name}</Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{p.category}</TableCell>
                    <TableCell>
                      {p.discountPrice !== null ? (
                        <span className="price-stack">
                          <strong>{inrFormatter.format(p.discountPrice)}</strong>
                          <del>{inrFormatter.format(p.price)}</del>
                        </span>
                      ) : (
                        inrFormatter.format(p.price)
                      )}
                    </TableCell>
                    <TableCell>{p.stock}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={p.isActive ? 'success' : 'default'}
                        label={p.isActive ? t('statusActive') : t('statusInactive')}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Stack>
  );
}
