import { Route, Routes } from 'react-router-dom';
import { AdminRoute } from '../components/AdminRoute.jsx';
import { AdminLayout } from '../components/admin/AdminLayout.jsx';
import { AppLayout } from '../components/AppLayout.jsx';
import { GuestRoute } from '../components/GuestRoute.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { CartPage } from '../pages/CartPage.jsx';
import { CheckoutPage } from '../pages/CheckoutPage.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage.jsx';
import { HomePage } from '../pages/HomePage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';
import { OrdersPage } from '../pages/OrdersPage.jsx';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage.jsx';
import { ProductDetailPage } from '../pages/ProductDetailPage.jsx';
import { ProfilePage } from '../pages/ProfilePage.jsx';
import { RegisterPage } from '../pages/RegisterPage.jsx';
import { TermsPage } from '../pages/TermsPage.jsx';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage.jsx';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage.jsx';
import { AdminProductFormPage } from '../pages/admin/AdminProductFormPage.jsx';
import { AdminProductsPage } from '../pages/admin/AdminProductsPage.jsx';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage.jsx';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public routes — accessible without login */}
        <Route index element={<HomePage />} />
        <Route path="products/:slug" element={<ProductDetailPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="terms" element={<TermsPage />} />

        {/* Guest-only auth routes */}
        <Route element={<GuestRoute />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Authenticated customer routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrdersPage />} />
        </Route>

        {/* Admin portal */}
        <Route path="admin" element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/new" element={<AdminProductFormPage />} />
            <Route path="products/:id/edit" element={<AdminProductFormPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
