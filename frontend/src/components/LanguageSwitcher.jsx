import { MenuItem, Select } from '@mui/material';
import { useLanguage } from '../context/LanguageContext.jsx';

export function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();

  return (
    <Select
      size="small"
      value={lang}
      onChange={(event) => setLang(event.target.value)}
      inputProps={{ 'aria-label': t('languageLabel') }}
      sx={{ minWidth: 96, height: 34, fontSize: '0.85rem' }}
    >
      <MenuItem value="en">English</MenuItem>
      <MenuItem value="hi">हिंदी</MenuItem>
    </Select>
  );
}
