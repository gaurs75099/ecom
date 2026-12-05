import { Button } from '@mui/material';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FormAlert } from '../components/FormAlert.jsx';
import { FormField } from '../components/FormField.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getPasswordChecklist } from '../utils/passwordRules.js';

const RULE_KEYS = {
  len: 'ruleLen',
  space: 'ruleSpace',
  upper: 'ruleUpper',
  lower: 'ruleLower',
  digit: 'ruleDigit',
  special: 'ruleSpecial',
};

export function RegisterPage() {
  const { register } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [alertMessage, setAlertMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checklist = getPasswordChecklist(password);

  async function handleSubmit(event) {
    event.preventDefault();
    setAlertMessage('');
    setErrors({});
    setSubmitting(true);

    try {
      const response = await register({ name, email, password, confirmPassword });
      showToast({ type: 'success', message: response.message });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlertMessage(error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message);

      const firstInvalid = ['name', 'email', 'password', 'confirmPassword'].find(
        (field) => fieldErrors[field],
      );
      if (firstInvalid) {
        document.getElementById(`reg-${firstInvalid}`)?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="welcome-card">
      <p className="eyebrow">{t('registerEyebrow')}</p>
      <h1>{t('registerTitle')}</h1>
      <p className="intro">{t('registerIntro')}</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormAlert type="error" message={alertMessage} />

        <FormField
          id="reg-name"
          label={t('nameLabel')}
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((prev) => ({ ...prev, name: '' }));
            setAlertMessage('');
          }}
          error={errors.name}
          autoComplete="name"
          placeholder={t('namePlaceholder')}
          disabled={submitting}
        />

        <FormField
          id="reg-email"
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
          id="reg-password"
          label={t('passwordLabel')}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((prev) => ({ ...prev, password: '' }));
            setAlertMessage('');
          }}
          error={errors.password}
          autoComplete="new-password"
          placeholder={t('newPasswordPlaceholder')}
          disabled={submitting}
        />

        <ul className="hint-list" aria-label={t('passwordRulesLabel')}>
          {checklist.map((item) => (
            <li key={item.id} className={item.met ? 'ok' : undefined}>
              {t(RULE_KEYS[item.id])}
            </li>
          ))}
        </ul>

        <PasswordInput
          id="reg-confirmPassword"
          label={t('confirmPasswordLabel')}
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            setErrors((prev) => ({ ...prev, confirmPassword: '' }));
            setAlertMessage('');
          }}
          error={errors.confirmPassword}
          autoComplete="new-password"
          placeholder={t('confirmPasswordPlaceholder')}
          disabled={submitting}
        />

        <Button variant="contained" size="large" type="submit" disabled={submitting} fullWidth>
          {submitting ? t('registeringButton') : t('registerButton')}
        </Button>
      </form>

      <p className="form-footer">
        {t('haveAccountPrompt')} <Link to="/login">{t('navLogin')}</Link>
      </p>
    </section>
  );
}
