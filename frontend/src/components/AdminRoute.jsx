import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { ForbiddenPage } from '../pages/ForbiddenPage.jsx';

export function AdminRoute() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <section className="welcome-card">
        <p className="intro">{t('loading')}</p>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') {
    return <ForbiddenPage />;
  }

  return <Outlet />;
}
