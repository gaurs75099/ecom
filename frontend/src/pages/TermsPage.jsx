import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GavelIcon from '@mui/icons-material/Gavel';
import { Box, Button, Card, Divider, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export function TermsPage() {
  const { t } = useLanguage();

  const sections = [
    { title: t('termsSec1Title'), body: t('termsSec1Body') },
    { title: t('termsSec2Title'), body: t('termsSec2Body') },
    { title: t('termsSec3Title'), body: t('termsSec3Body') },
    { title: t('termsSec4Title'), body: t('termsSec4Body') },
    { title: t('termsSec5Title'), body: t('termsSec5Body') },
  ];

  return (
    <Box sx={{ maxWidth: 860, mx: 'auto', width: '100%' }}>
      <Button component={Link} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        {t('backToCatalog')}
      </Button>

      <Card variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, borderRadius: 4 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
          <GavelIcon color="primary" fontSize="large" />
          <Typography variant="h4" fontWeight={800}>
            {t('termsTitle')}
          </Typography>
        </Stack>

        <Typography variant="body2" color="text.secondary" mb={3}>
          {t('legalLastUpdated')}
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.75 }} mb={3}>
          {t('termsIntro')}
        </Typography>

        <Stack spacing={3} divider={<Divider />}>
          {sections.map((section) => (
            <Box key={section.title}>
              <Typography variant="h6" fontWeight={750} gutterBottom>
                {section.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.75 }}>
                {section.body}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Card>
    </Box>
  );
}
