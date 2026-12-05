import StorefrontIcon from '@mui/icons-material/Storefront';
import { Box, Container, Divider, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        borderTop: '1px solid var(--border)',
        bgcolor: 'background.paper',
        py: { xs: 4, sm: 5 },
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1.5fr 1fr 1fr' },
            gap: 4,
          }}
        >
          <Stack spacing={1.25}>
            <Typography
              component={Link}
              to="/"
              variant="h6"
              sx={{
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                color: 'text.primary',
                textDecoration: 'none',
              }}
            >
              <StorefrontIcon color="primary" />
              {t('brand')}
            </Typography>
            <Typography variant="body2" color="text.secondary" maxWidth={340}>
              {t('footerTagline')}
            </Typography>
          </Stack>

          <Stack spacing={1}>
            <Typography variant="subtitle2" fontWeight={750}>
              {t('footerShopTitle')}
            </Typography>
            <Link className="footer-link" to="/">
              {t('navShop')}
            </Link>
            <Link className="footer-link" to="/cart">
              {t('navCart')}
            </Link>
            <Link className="footer-link" to="/orders">
              {t('navOrders')}
            </Link>
            <Link className="footer-link" to="/profile">
              {t('navProfile')}
            </Link>
          </Stack>

          <Stack spacing={1}>
            <Typography variant="subtitle2" fontWeight={750}>
              {t('footerLegalTitle')}
            </Typography>
            <Link className="footer-link" to="/privacy-policy">
              {t('privacyPolicyTitle')}
            </Link>
            <Link className="footer-link" to="/terms">
              {t('termsTitle')}
            </Link>
          </Stack>
        </Box>

        <Divider sx={{ my: 3 }} />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1}
        >
          <Typography variant="caption" color="text.secondary">
            © {year} {t('brand')}. {t('footerRights')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('footerSupport')}
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
