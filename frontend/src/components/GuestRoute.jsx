import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export function GuestRoute() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();

  if (loading) {
    return (
      <section className="welcome-card">
        <p className="intro">{t('loading')}</p>
      </section>
    );
  }

  if (user) {
    const rawRedirect = searchParams.get('redirect');
    const safeRedirect =
      rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
        ? rawRedirect
        : '/';
    return <Navigate to={safeRedirect} replace />;
  }

  return <Outlet />;
}
