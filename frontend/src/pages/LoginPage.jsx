import { Box, Card, Tab, Tabs, Typography } from '@mui/material';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OtpLoginForm } from '../components/OtpLoginForm.jsx';
import { PasswordLoginForm } from '../components/PasswordLoginForm.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export function LoginPage() {
  const { t } = useLanguage();
  const [mode, setMode] = useState('password');

  return (
    <Card variant="outlined" className="welcome-card" sx={{ borderRadius: 4 }}>
      <Typography variant="overline" color="text.secondary" fontWeight={700}>
        {t('loginEyebrow')}
      </Typography>
      <Typography variant="h3" fontWeight={800} sx={{ letterSpacing: '-0.03em' }}>
        {t('loginTitle')}
      </Typography>
      <Typography color="text.secondary" mt={1} mb={2}>
        {t('loginIntro')}
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={mode} onChange={(_e, val) => setMode(val)} aria-label={t('loginTitle')}>
          <Tab value="password" label={t('tabPassword')} />
          <Tab value="otp" label={t('tabOtp')} />
        </Tabs>
      </Box>

      {mode === 'password' ? <PasswordLoginForm /> : <OtpLoginForm />}

      <Typography variant="body2" color="text.secondary" mt={2}>
        {t('noAccountPrompt')}{' '}
        <Link className="home-link" to="/register">
          {t('navRegister')}
        </Link>
      </Typography>
    </Card>
  );
}
