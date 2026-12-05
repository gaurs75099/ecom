import { Button } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormAlert } from '../components/FormAlert.jsx';
import { FormField } from '../components/FormField.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCountdown } from '../hooks/useCountdown.js';
import { getPasswordChecklist } from '../utils/passwordRules.js';

const RULE_KEYS = {
  len: 'ruleLen',
  space: 'ruleSpace',
  upper: 'ruleUpper',
  lower: 'ruleLower',
  digit: 'ruleDigit',
  special: 'ruleSpecial',
};

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ForgotPasswordPage() {
  const { requestPasswordReset, resetPassword } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const resendTimer = useCountdown();
  const expiryTimer = useCountdown();

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState({ type: 'info', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const checklist = getPasswordChecklist(password);

  useEffect(() => {
    if (step === 'reset' && expiryTimer.seconds === 0) {
      setAlert({ type: 'error', message: t('otpExpiredLocal') });
    }
  }, [step, expiryTimer.seconds, t]);

  function getErrorMessage(error) {
    return error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message;
  }

  function handleChangeEmail() {
    setStep('email');
    setOtp('');
    setPassword('');
    setConfirmPassword('');
    setErrors({});
    setAlert({ type: 'info', message: '' });
    resendTimer.reset();
    expiryTimer.reset();
  }

  async function handleSendOtp(event) {
    event.preventDefault();
    setAlert({ type: 'info', message: '' });
    setErrors({});
    setSubmitting(true);

    try {
      const response = await requestPasswordReset(email);
      setEmail(response.data.email);
      setOtp('');
      resendTimer.start(response.data.resendAfterSeconds);
      expiryTimer.start(response.data.expiresInSeconds);
      setStep('reset');
      setAlert({ type: 'success', message: response.message });
      showToast({ type: 'success', message: response.message });
    } catch (error) {
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlert({ type: 'error', message: getErrorMessage(error) });
      if (fieldErrors.email) {
        document.getElementById('forgot-email')?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setAlert({ type: 'info', message: '' });
    setErrors({});
    setResending(true);

    try {
      const response = await requestPasswordReset(email);
      setOtp('');
      resendTimer.start(response.data.resendAfterSeconds);
      expiryTimer.start(response.data.expiresInSeconds);
      setAlert({ type: 'success', message: response.message });
      showToast({ type: 'success', message: response.message });
    } catch (error) {
      if (error.retryAfter) {
        resendTimer.start(error.retryAfter);
      }
      setErrors(error.fieldErrors ?? {});
      setAlert({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setResending(false);
    }
  }

  async function handleReset(event) {
    event.preventDefault();
    setAlert({ type: 'info', message: '' });
    setErrors({});
    setSubmitting(true);

    try {
      const response = await resetPassword({ email, otp, password, confirmPassword });
      showToast({ type: 'success', message: response.message });
      navigate('/login');
    } catch (error) {
      if (error.code === 'OTP_EXPIRED' || error.code === 'OTP_TOO_MANY_ATTEMPTS') {
        setOtp('');
      }
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlert({ type: 'error', message: getErrorMessage(error) });

      const firstInvalid = ['otp', 'password', 'confirmPassword'].find(
        (field) => fieldErrors[field],
      );
      if (firstInvalid) {
        document.getElementById(`forgot-${firstInvalid}`)?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="welcome-card">
      <p className="eyebrow">{t('forgotEyebrow')}</p>
      <h1>{t('forgotTitle')}</h1>
      <p className="intro">
        {step === 'email' ? t('forgotIntroEmail') : t('forgotIntroReset')}
      </p>

      {step === 'email' ? (
        <form className="auth-form" onSubmit={handleSendOtp} noValidate>
          <FormAlert type={alert.type} message={alert.message} />

          <FormField
            id="forgot-email"
            label={t('emailLabel')}
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((prev) => ({ ...prev, email: '' }));
              setAlert({ type: 'info', message: '' });
            }}
            error={errors.email}
            autoComplete="email"
            placeholder={t('emailPlaceholder')}
            disabled={submitting}
          />

          <Button variant="contained" size="large" type="submit" disabled={submitting} fullWidth>
            {submitting ? t('sendingOtpButton') : t('sendOtpButton')}
          </Button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleReset} noValidate>
          <FormAlert type={alert.type} message={alert.message} />

          <div className="otp-meta">
            <span>{t('otpSentTo', { email })}</span>
            <button
              type="button"
              className="link-button"
              onClick={handleChangeEmail}
              disabled={submitting || resending}
            >
              {t('changeEmail')}
            </button>
          </div>

          <FormField
            id="forgot-otp"
            label={t('otpLabel')}
            type="text"
            value={otp}
            onChange={(event) => {
              setOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
              setErrors((prev) => ({ ...prev, otp: '' }));
              if (alert.type === 'error') {
                setAlert({ type: 'info', message: '' });
              }
            }}
            error={errors.otp}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder={t('otpPlaceholder')}
            disabled={submitting || resending}
          />

          <div className="otp-meta">
            <span>{t('otpExpiresIn', { time: formatTimer(expiryTimer.seconds) })}</span>
            <button
              type="button"
              className="link-button"
              onClick={handleResend}
              disabled={resendTimer.seconds > 0 || resending || submitting}
            >
              {resendTimer.seconds > 0
                ? t('resendOtpIn', { seconds: resendTimer.seconds })
                : resending
                  ? t('sendingShort')
                  : t('resendOtp')}
            </button>
          </div>

          <PasswordInput
            id="forgot-password"
            label={t('newPasswordLabel')}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((prev) => ({ ...prev, password: '' }));
              if (alert.type === 'error') {
                setAlert({ type: 'info', message: '' });
              }
            }}
            error={errors.password}
            autoComplete="new-password"
            placeholder={t('newPasswordPlaceholder')}
            disabled={submitting || resending}
          />

          <ul className="hint-list" aria-label={t('passwordRulesLabel')}>
            {checklist.map((item) => (
              <li key={item.id} className={item.met ? 'ok' : undefined}>
                {t(RULE_KEYS[item.id])}
              </li>
            ))}
          </ul>

          <PasswordInput
            id="forgot-confirmPassword"
            label={t('confirmPasswordLabel')}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setErrors((prev) => ({ ...prev, confirmPassword: '' }));
              if (alert.type === 'error') {
                setAlert({ type: 'info', message: '' });
              }
            }}
            error={errors.confirmPassword}
            autoComplete="new-password"
            placeholder={t('confirmPasswordPlaceholder')}
            disabled={submitting || resending}
          />

          <Button
            variant="contained"
            size="large"
            type="submit"
            fullWidth
            disabled={submitting || resending || expiryTimer.seconds === 0}
          >
            {submitting ? t('resettingPasswordButton') : t('resetPasswordButton')}
          </Button>
        </form>
      )}

      <p className="form-footer">
        <Link to="/login">{t('backToLogin')}</Link>
      </p>
    </section>
  );
}
