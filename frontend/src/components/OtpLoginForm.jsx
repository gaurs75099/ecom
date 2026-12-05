import { Button } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCountdown } from '../hooks/useCountdown.js';
import { FormAlert } from './FormAlert.jsx';
import { FormField } from './FormField.jsx';

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OtpLoginForm() {
  const { requestLoginOtp, loginWithOtp } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const resendTimer = useCountdown();
  const expiryTimer = useCountdown();

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState({ type: 'info', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (step === 'verify' && expiryTimer.seconds === 0) {
      setAlert({ type: 'error', message: t('otpExpiredLocal') });
    }
  }, [step, expiryTimer.seconds, t]);

  function getErrorMessage(error) {
    return error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message;
  }

  function handleChangeEmail() {
    setStep('email');
    setOtp('');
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
      const response = await requestLoginOtp(email);
      setEmail(response.data.email);
      setOtp('');
      resendTimer.start(response.data.resendAfterSeconds);
      expiryTimer.start(response.data.expiresInSeconds);
      setStep('verify');
      setAlert({ type: 'success', message: response.message });
      showToast({ type: 'success', message: response.message });
    } catch (error) {
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlert({ type: 'error', message: getErrorMessage(error) });
      if (fieldErrors.email) {
        document.getElementById('otp-login-email')?.focus();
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
      const response = await requestLoginOtp(email);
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

  async function handleVerifyOtp(event) {
    event.preventDefault();
    setAlert({ type: 'info', message: '' });
    setErrors({});
    setSubmitting(true);

    try {
      const response = await loginWithOtp(email, otp);
      showToast({ type: 'success', message: response.message });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error.code === 'OTP_EXPIRED' || error.code === 'OTP_TOO_MANY_ATTEMPTS') {
        setOtp('');
      }
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlert({ type: 'error', message: getErrorMessage(error) });
      if (fieldErrors.otp) {
        document.getElementById('otp-login-code')?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'email') {
    return (
      <form className="auth-form" onSubmit={handleSendOtp} noValidate>
        <FormAlert type={alert.type} message={alert.message} />

        <FormField
          id="otp-login-email"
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
    );
  }

  return (
    <form className="auth-form" onSubmit={handleVerifyOtp} noValidate>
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
        id="otp-login-code"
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

      <Button
        variant="contained"
        size="large"
        type="submit"
        fullWidth
        disabled={submitting || resending || expiryTimer.seconds === 0}
      >
        {submitting ? t('verifyingButton') : t('verifyLoginButton')}
      </Button>
    </form>
  );
}
