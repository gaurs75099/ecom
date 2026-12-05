import { NavLink, Outlet } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function AdminLayout() {
  const { t } = useLanguage();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <p className="eyebrow admin-portal-label">{t('adminPortalTitle')}</p>
        <nav className="admin-nav" aria-label={t('adminPortalTitle')}>
          <NavLink to="/admin" end>
            {t('adminNavDashboard')}
          </NavLink>
          <NavLink to="/admin/products" end>
            {t('adminNavProducts')}
          </NavLink>
          <NavLink to="/admin/products/new">{t('adminNavAddProduct')}</NavLink>
          <NavLink to="/admin/orders">{t('adminNavOrders')}</NavLink>
          <NavLink to="/admin/users">{t('adminNavUsers')}</NavLink>
        </nav>
      </aside>
      <div className="admin-content">
        <Outlet />
      </div>
    </div>
  );
}
