import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PolicyIcon from '@mui/icons-material/Policy';
import { Box, Button, Card, Divider, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export function PrivacyPolicyPage() {
  const { t } = useLanguage();

  const sections = [
    { title: t('privacySec1Title'), body: t('privacySec1Body') },
    { title: t('privacySec2Title'), body: t('privacySec2Body') },
    { title: t('privacySec3Title'), body: t('privacySec3Body') },
    { title: t('privacySec4Title'), body: t('privacySec4Body') },
    { title: t('privacySec5Title'), body: t('privacySec5Body') },
  ];

  return (
    <Box sx={{ maxWidth: 860, mx: 'auto', width: '100%' }}>
      <Button component={Link} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        {t('backToCatalog')}
      </Button>

      <Card variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, borderRadius: 4 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
          <PolicyIcon color="primary" fontSize="large" />
          <Typography variant="h4" fontWeight={800}>
            {t('privacyPolicyTitle')}
          </Typography>
        </Stack>

        <Typography variant="body2" color="text.secondary" mb={3}>
          {t('legalLastUpdated')}
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.75 }} mb={3}>
          {t('privacyIntro')}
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
