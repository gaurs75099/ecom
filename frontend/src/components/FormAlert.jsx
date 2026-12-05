import { Alert } from '@mui/material';

export function FormAlert({ type = 'info', message }) {
  if (!message) {
    return null;
  }

  return (
    <Alert severity={type === 'error' ? 'error' : type === 'success' ? 'success' : 'info'}>
      {message}
    </Alert>
  );
}
