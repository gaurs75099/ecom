import { Button } from '@mui/material';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { FormAlert } from './FormAlert.jsx';
import { FormField } from './FormField.jsx';
import { PasswordInput } from './PasswordInput.jsx';

export function PasswordLoginForm() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [alertMessage, setAlertMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setAlertMessage('');
    setErrors({});
    setSubmitting(true);

    try {
      const response = await login({ email, password });
      showToast({ type: 'success', message: response.message });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlertMessage(error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message);

      const firstInvalid = ['email', 'password'].find((field) => fieldErrors[field]);
      if (firstInvalid) {
        document.getElementById(`pw-login-${firstInvalid}`)?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <FormAlert type="error" message={alertMessage} />

      <FormField
        id="pw-login-email"
        label={t('emailLabel')}
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setErrors((prev) => ({ ...prev, email: '' }));
          setAlertMessage('');
        }}
        error={errors.email}
        autoComplete="email"
        placeholder={t('emailPlaceholder')}
        disabled={submitting}
      />

      <PasswordInput
        id="pw-login-password"
        label={t('passwordLabel')}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setErrors((prev) => ({ ...prev, password: '' }));
          setAlertMessage('');
        }}
        error={errors.password}
        autoComplete="current-password"
        placeholder={t('passwordPlaceholder')}
        disabled={submitting}
      />

      <div className="form-inline-row">
        <Link className="home-link" to="/forgot-password">
          {t('forgotPasswordLink')}
        </Link>
      </div>

      <Button variant="contained" size="large" type="submit" disabled={submitting} fullWidth>
        {submitting ? t('loggingInButton') : t('loginButton')}
      </Button>
    </form>
  );
}
