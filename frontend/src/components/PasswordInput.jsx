import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { IconButton, InputAdornment } from '@mui/material';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { FormField } from './FormField.jsx';

export function PasswordInput(props) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      {...props}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <InputAdornment position="end">
          <IconButton
            size="small"
            onClick={() => setVisible((prev) => !prev)}
            disabled={props.disabled}
            aria-label={visible ? t('hidePassword') : t('showPassword')}
            edge="end"
          >
            {visible ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
          </IconButton>
        </InputAdornment>
      }
    />
  );
}
