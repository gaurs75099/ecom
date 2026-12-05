import { Backdrop, CircularProgress, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { subscribeApiActivity } from '../utils/apiActivity.js';

export function GlobalLoader() {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let showTimer = null;

    const unsubscribe = subscribeApiActivity((count) => {
      if (count > 0) {
        if (!showTimer) {
          showTimer = setTimeout(() => {
            setVisible(true);
          }, 120);
        }
      } else {
        if (showTimer) {
          clearTimeout(showTimer);
          showTimer = null;
        }
        setVisible(false);
      }
    });

    return () => {
      if (showTimer) clearTimeout(showTimer);
      unsubscribe();
    };
  }, []);

  return (
    <Backdrop
      open={visible}
      sx={(theme) => ({
        color: '#fff',
        zIndex: theme.zIndex.modal + 200,
        backdropFilter: 'blur(4px)',
        bgcolor: 'rgba(14, 18, 14, 0.45)',
      })}
    >
      <Stack alignItems="center" spacing={1.5}>
        <CircularProgress color="inherit" size={44} thickness={4} />
        <Typography variant="body2" fontWeight={600} sx={{ letterSpacing: '0.03em' }}>
          {t('loading')}
        </Typography>
      </Stack>
    </Backdrop>
  );
}
