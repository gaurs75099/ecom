import { Link } from 'react-router-dom';
import { FormAlert } from '../components/FormAlert.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useGetOrdersQuery } from '../store/shopApi.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export function OrdersPage() {
  const { t, lang } = useLanguage();
  const { data: ordersResponse, isLoading, error } = useGetOrdersQuery();
  const orders = ordersResponse?.data?.items ?? [];
  const dateLocale = lang === 'hi' ? 'hi-IN' : 'en-IN';

  if (isLoading) {
    return (
      <div className="catalog-shell">
        <section className="admin-card">
          <p className="intro">{t('loading')}</p>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="catalog-shell">
        <section className="admin-card">
          <FormAlert
            type="error"
            message={error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message}
          />
        </section>
      </div>
    );
  }

  return (
    <div className="catalog-shell">
      <div className="section-head">
        <div>
          <p className="eyebrow">{t('ordersEyebrow')}</p>
          <h1 className="admin-h1">{t('ordersTitle')}</h1>
        </div>
        <Link className="btn btn-ghost btn-sm" to="/dashboard">
          {t('continueShopping')}
        </Link>
      </div>

      {orders.length === 0 ? (
        <section className="admin-card">
          <p className="empty-state">{t('emptyOrdersMessage')}</p>
          <Link className="btn" to="/dashboard">
            {t('continueShopping')}
          </Link>
        </section>
      ) : (
        <div className="admin-stack">
          {orders.map((order) => (
            <section key={order.id} className="admin-card order-card">
              <div className="order-card-head">
                <div>
                  <strong>{order.orderNumber}</strong>
                  <p className="order-date">
                    {new Date(order.createdAt).toLocaleString(dateLocale)} · {order.paymentMethod}
                  </p>
                </div>
                <span className="badge badge-success">{order.status.toUpperCase()}</span>
              </div>

              <div className="order-body-grid">
                <div className="order-items-col">
                  {order.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="order-item-mini">
                      {item.image && <img className="thumb" src={item.image} alt={item.name} />}
                      <div>
                        <Link to={`/products/${item.slug}`} className="cart-item-name">
                          {item.name}
                        </Link>
                        <p className="order-date">
                          {inrFormatter.format(item.unitPrice)} × {item.quantity} ={' '}
                          <strong>{inrFormatter.format(item.lineTotal)}</strong>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="order-meta-col">
                  <div className="order-address-box">
                    <span className="eyebrow">{t('deliveringTo')}</span>
                    <p>
                      <strong>{order.address.fullName}</strong> ({order.address.label})
                    </p>
                    <p className="address-text">
                      {order.address.line1}
                      {order.address.line2 ? `, ${order.address.line2}` : ''}, {order.address.city},{' '}
                      {order.address.state} — {order.address.pincode}
                    </p>
                    <p className="address-phone">
                      {t('phoneLabel')}: {order.address.phone}
                    </p>
                  </div>

                  <dl className="summary-list compact-summary">
                    <div className="summary-row">
                      <dt>{t('itemsSubtotal')}</dt>
                      <dd>{inrFormatter.format(order.pricing.itemsSubtotal)}</dd>
                    </div>
                    {order.pricing.productDiscount > 0 && (
                      <div className="summary-row summary-discount">
                        <dt>{t('productDiscount')}</dt>
                        <dd>−{inrFormatter.format(order.pricing.productDiscount)}</dd>
                      </div>
                    )}
                    <div className="summary-row">
                      <dt>{t('deliveryCharge')}</dt>
                      <dd>
                        {order.pricing.deliveryCharge === 0
                          ? t('freeLabel')
                          : inrFormatter.format(order.pricing.deliveryCharge)}
                      </dd>
                    </div>
                    <div className="summary-row">
                      <dt>{t('taxLabel', { rate: order.pricing.taxRatePercent })}</dt>
                      <dd>{inrFormatter.format(order.pricing.taxAmount)}</dd>
                    </div>
                    <div className="summary-row summary-total">
                      <dt>{t('grandTotal')}</dt>
                      <dd>{inrFormatter.format(order.pricing.grandTotal)}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              {(order.tracking?.trackingNumber ||
                order.tracking?.carrier ||
                (order.statusHistory?.length ?? 0) > 0) && (
                <div className="tracking-timeline">
                  <span className="eyebrow">{t('orderTrackingTitle')}</span>
                  {(order.tracking?.carrier || order.tracking?.trackingNumber) && (
                    <p className="tracking-meta">
                      {order.tracking.carrier ? `${order.tracking.carrier} · ` : ''}
                      {order.tracking.trackingNumber ? `#${order.tracking.trackingNumber}` : ''}
                    </p>
                  )}
                  <ul className="timeline-list">
                    {(order.statusHistory ?? []).map((entry, idx) => (
                      <li key={`${entry.status}-${idx}`} className="timeline-item">
                        <span className="badge badge-admin">{entry.status.toUpperCase()}</span>
                        <span>{entry.note}</span>
                        <span className="timeline-date">
                          {new Date(entry.updatedAt).toLocaleString(dateLocale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
