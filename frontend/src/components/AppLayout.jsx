import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import PersonIcon from '@mui/icons-material/Person';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import StorefrontIcon from '@mui/icons-material/Storefront';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../hooks/useCart.js';
import { Footer } from './Footer.jsx';
import { GlobalLoader } from './GlobalLoader.jsx';
import { LanguageSwitcher } from './LanguageSwitcher.jsx';

export function AppLayout() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const { itemCount: cartCount } = useCart();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);

  async function handleLogout() {
    setDrawerOpen(false);
    const response = await logout();
    if (response?.message) {
      showToast({ type: 'success', message: response.message });
    }
    navigate('/');
  }

  function go(path) {
    setDrawerOpen(false);
    navigate(path);
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <GlobalLoader />

      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          borderBottom: '1px solid var(--border)',
          bgcolor: 'background.paper',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Toolbar
          sx={{
            maxWidth: 1280,
            width: '100%',
            mx: 'auto',
            px: { xs: 1.5, sm: 3 },
            gap: 1,
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconButton
              sx={{ display: { xs: 'inline-flex', md: 'none' } }}
              onClick={() => setDrawerOpen(true)}
              aria-label="Menu"
              edge="start"
            >
              <MenuIcon />
            </IconButton>

            <Typography
              component={Link}
              to="/"
              variant="h6"
              sx={{
                fontWeight: 800,
                letterSpacing: '-0.02em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                color: 'text.primary',
                textDecoration: 'none',
                fontSize: { xs: '1.02rem', sm: '1.2rem' },
              }}
            >
              <StorefrontIcon color="primary" />
              {t('brand')}
            </Typography>
          </Stack>

          <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.75 }}>
            <Button component={Link} to="/" size="small" color="inherit">
              {t('navShop')}
            </Button>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <Button
                    component={Link}
                    to="/admin"
                    size="small"
                    color="primary"
                    startIcon={<AdminPanelSettingsIcon fontSize="small" />}
                  >
                    {t('navAdmin')}
                  </Button>
                )}
                <Button
                  component={Link}
                  to="/orders"
                  size="small"
                  color="inherit"
                  startIcon={<LocalShippingIcon fontSize="small" />}
                >
                  {t('navOrders')}
                </Button>
                <Tooltip title={t('navProfile')}>
                  <Button
                    component={Link}
                    to="/profile"
                    size="small"
                    color="inherit"
                    sx={{ px: 1, gap: 0.75 }}
                  >
                    <Avatar
                      src={user.avatar?.url || undefined}
                      alt={user.name}
                      sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: '0.82rem' }}
                    >
                      {!user.avatar?.url &&
                        (user.name?.[0]?.toUpperCase() || <PersonIcon fontSize="small" />)}
                    </Avatar>
                    <span>{t('navProfile')}</span>
                  </Button>
                </Tooltip>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleLogout}
                  startIcon={<LogoutIcon fontSize="small" />}
                >
                  {t('navLogout')}
                </Button>
              </>
            ) : (
              <>
                <Button component={Link} to="/login" size="small" variant="outlined">
                  {t('navLogin')}
                </Button>
                <Button component={Link} to="/register" size="small" variant="contained">
                  {t('navRegister')}
                </Button>
              </>
            )}
          </Box>

          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Tooltip title={t('navCart')}>
              <IconButton
                component={Link}
                to="/cart"
                color="inherit"
                aria-label={t('navCart')}
                sx={{ bgcolor: 'action.hover' }}
              >
                <Badge badgeContent={cartCount} color="primary">
                  <ShoppingBagIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            <LanguageSwitcher />

            <Tooltip title={theme === 'dark' ? t('switchToLight') : t('switchToDark')}>
              <IconButton
                onClick={toggleTheme}
                size="small"
                aria-label={theme === 'dark' ? t('switchToLight') : t('switchToDark')}
              >
                {theme === 'dark' ? (
                  <LightModeIcon fontSize="small" />
                ) : (
                  <DarkModeIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
          </Stack>
        </Toolbar>
      </AppBar>

      <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 270, p: 2 }} role="presentation">
          {user && (
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              onClick={() => go('/profile')}
              sx={{ cursor: 'pointer', mb: 1.5 }}
            >
              <Avatar
                src={user.avatar?.url || undefined}
                alt={user.name}
                sx={{ width: 42, height: 42, bgcolor: 'primary.main' }}
              >
                {!user.avatar?.url && (user.name?.[0]?.toUpperCase() || <PersonIcon />)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontWeight={700} noWrap>
                  {user.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap display="block">
                  {user.email}
                </Typography>
              </Box>
            </Stack>
          )}

          <Divider sx={{ mb: 1 }} />

          <List dense>
            <ListItemButton onClick={() => go('/')}>
              <ListItemIcon>
                <StorefrontIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('navShop')} />
            </ListItemButton>

            <ListItemButton onClick={() => go('/cart')}>
              <ListItemIcon>
                <Badge badgeContent={cartCount} color="primary">
                  <ShoppingBagIcon fontSize="small" />
                </Badge>
              </ListItemIcon>
              <ListItemText primary={t('navCart')} />
            </ListItemButton>

            {user ? (
              <>
                <ListItemButton onClick={() => go('/profile')}>
                  <ListItemIcon>
                    <PersonIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={t('navProfile')} />
                </ListItemButton>
                <ListItemButton onClick={() => go('/orders')}>
                  <ListItemIcon>
                    <LocalShippingIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={t('navOrders')} />
                </ListItemButton>
                {user.role === 'admin' && (
                  <ListItemButton onClick={() => go('/admin')}>
                    <ListItemIcon>
                      <AdminPanelSettingsIcon fontSize="small" color="primary" />
                    </ListItemIcon>
                    <ListItemText primary={t('navAdmin')} />
                  </ListItemButton>
                )}
                <Divider sx={{ my: 1 }} />
                <ListItemButton onClick={handleLogout}>
                  <ListItemIcon>
                    <LogoutIcon fontSize="small" color="error" />
                  </ListItemIcon>
                  <ListItemText primary={t('navLogout')} />
                </ListItemButton>
              </>
            ) : (
              <>
                <Divider sx={{ my: 1 }} />
                <ListItemButton onClick={() => go('/login')}>
                  <ListItemText primary={t('navLogin')} />
                </ListItemButton>
                <ListItemButton onClick={() => go('/register')}>
                  <ListItemText primary={t('navRegister')} />
                </ListItemButton>
              </>
            )}

            <Divider sx={{ my: 1 }} />
            <ListItemButton onClick={() => go('/privacy-policy')}>
              <ListItemText primary={t('privacyPolicyTitle')} />
            </ListItemButton>
            <ListItemButton onClick={() => go('/terms')}>
              <ListItemText primary={t('termsTitle')} />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

      <main className="main-content" style={{ flex: 1 }}>
        <Outlet />
      </main>

      <Footer />
    </Box>
  );
}
