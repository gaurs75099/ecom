import { Button, Checkbox, FormControl, FormControlLabel, InputLabel, MenuItem, Select } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormAlert } from '../components/FormAlert.jsx';
import { FormField } from '../components/FormField.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useGetAddressesQuery,
  useGetCartQuery,
  usePlaceOrderMutation,
} from '../store/shopApi.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
};

export function CheckoutPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const { data: cartResponse, isLoading: cartLoading } = useGetCartQuery();
  const { data: addressResponse, isLoading: addrLoading } = useGetAddressesQuery();
  const [createAddress] = useCreateAddressMutation();
  const [deleteAddress] = useDeleteAddressMutation();
  const [placeOrder] = usePlaceOrderMutation();

  const items = cartResponse?.data?.items ?? [];
  const pricing = cartResponse?.data?.pricing;
  const hasStockIssues = Boolean(cartResponse?.data?.hasStockIssues);
  const addresses = addressResponse?.data?.items ?? [];

  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [formErrors, setFormErrors] = useState({});
  const [formAlert, setFormAlert] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderAlert, setOrderAlert] = useState('');

  useEffect(() => {
    if (addresses.length > 0) {
      const stillExists = addresses.some((a) => a.id === selectedAddressId);
      if (!stillExists) {
        const def = addresses.find((a) => a.isDefault) ?? addresses[0];
        setSelectedAddressId(def.id);
      }
    } else if (!addrLoading) {
      setSelectedAddressId('');
      setShowAddForm(true);
    }
  }, [addresses, addrLoading, selectedAddressId]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => ({ ...prev, [field]: '' }));
    setFormAlert('');
  }

  async function handleSaveAddress(event) {
    event.preventDefault();
    setFormErrors({});
    setFormAlert('');
    setSavingAddress(true);

    try {
      const res = await createAddress(form).unwrap();
      showToast({ type: 'success', message: res.message });
      setSelectedAddressId(res.data.address.id);
      setForm(EMPTY_ADDRESS);
      setShowAddForm(false);
    } catch (err) {
      setFormErrors(err.fieldErrors ?? {});
      setFormAlert(err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message);
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleDeleteAddress(id) {
    if (!window.confirm(t('confirmDeleteAddress'))) {
      return;
    }
    try {
      const res = await deleteAddress(id).unwrap();
      showToast({ type: 'info', message: res.message });
    } catch (err) {
      showToast({
        type: 'error',
        message: err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message,
      });
    }
  }

  async function handlePlaceOrder() {
    setOrderAlert('');
    setPlacingOrder(true);
    try {
      const res = await placeOrder({
        addressId: selectedAddressId,
        paymentMethod: 'COD',
      }).unwrap();
      showToast({ type: 'success', message: res.message });
      navigate('/orders');
    } catch (err) {
      setOrderAlert(err.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : err.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  if (cartLoading || addrLoading) {
    return (
      <div className="catalog-shell">
        <section className="admin-card">
          <p className="intro">{t('loading')}</p>
        </section>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="catalog-shell">
        <section className="admin-card">
          <p className="empty-state">{t('emptyCartMessage')}</p>
          <Link className="btn" to="/dashboard">
            {t('continueShopping')}
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="catalog-shell">
      <div className="section-head">
        <div>
          <p className="eyebrow">{t('checkoutEyebrow')}</p>
          <h1 className="admin-h1">{t('checkoutTitle')}</h1>
        </div>
        <Link className="home-link" to="/cart">
          ← {t('backToCart')}
        </Link>
      </div>

      <div className="cart-layout">
        <div className="admin-stack">
          <section className="admin-card">
            <div className="section-head">
              <h2>{t('selectAddressTitle')}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowAddForm((prev) => !prev)}
              >
                {showAddForm ? t('cancelButton') : `+ ${t('addNewAddress')}`}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="address-grid">
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      className={`address-card ${selected ? 'selected' : ''}`}
                    >
                      <div className="address-card-head">
                        <div className="address-radio-wrap">
                          <input
                            type="radio"
                            name="deliveryAddress"
                            checked={selected}
                            onChange={() => {
                              setSelectedAddressId(addr.id);
                              setOrderAlert('');
                            }}
                          />
                          <span className="badge badge-admin">{addr.label}</span>
                          {addr.isDefault && (
                            <span className="badge badge-success">{t('defaultBadge')}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="link-button danger-link"
                          onClick={(event) => {
                            event.preventDefault();
                            handleDeleteAddress(addr.id);
                          }}
                        >
                          {t('deleteButton')}
                        </button>
                      </div>
                      <strong>{addr.fullName}</strong>
                      <p className="address-text">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} —{' '}
                        {addr.pincode}
                      </p>
                      <span className="address-phone">
                        {t('phoneLabel')}: {addr.phone}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {showAddForm && (
              <form className="auth-form address-form" onSubmit={handleSaveAddress} noValidate>
                <h3>{t('addNewAddress')}</h3>
                <FormAlert type="error" message={formAlert} />

                <div className="form-grid-2">
                  <FormField
                    id="addr-fullName"
                    label={t('fullNameLabel')}
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    error={formErrors.fullName}
                    placeholder={t('namePlaceholder')}
                    disabled={savingAddress}
                  />

                  <FormField
                    id="addr-phone"
                    label={t('phoneLabel')}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                    error={formErrors.phone}
                    placeholder="9876543210"
                    disabled={savingAddress}
                  />

                  <FormField
                    id="addr-line1"
                    label={t('addressLine1Label')}
                    value={form.line1}
                    onChange={(e) => updateField('line1', e.target.value)}
                    error={formErrors.line1}
                    placeholder={t('addressLine1Placeholder')}
                    disabled={savingAddress}
                  />

                  <FormField
                    id="addr-line2"
                    label={t('addressLine2Label')}
                    value={form.line2}
                    onChange={(e) => updateField('line2', e.target.value)}
                    error={formErrors.line2}
                    placeholder={t('addressLine2Placeholder')}
                    disabled={savingAddress}
                  />

                  <FormField
                    id="addr-city"
                    label={t('cityLabel')}
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    error={formErrors.city}
                    placeholder="New Delhi"
                    disabled={savingAddress}
                  />

                  <FormField
                    id="addr-state"
                    label={t('stateLabel')}
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    error={formErrors.state}
                    placeholder="Delhi"
                    disabled={savingAddress}
                  />

                  <FormField
                    id="addr-pincode"
                    label={t('pincodeLabel')}
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                    error={formErrors.pincode}
                    placeholder="110001"
                    disabled={savingAddress}
                  />

                  <FormControl size="small" fullWidth>
                    <InputLabel id="addr-label-lbl">{t('addressTypeLabel')}</InputLabel>
                    <Select
                      labelId="addr-label-lbl"
                      id="addr-label"
                      label={t('addressTypeLabel')}
                      value={form.label}
                      onChange={(e) => updateField('label', e.target.value)}
                      disabled={savingAddress}
                    >
                      <MenuItem value="Home">{t('addressHome')}</MenuItem>
                      <MenuItem value="Work">{t('addressWork')}</MenuItem>
                      <MenuItem value="Other">{t('addressOther')}</MenuItem>
                    </Select>
                  </FormControl>
                </div>

                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={form.isDefault}
                      onChange={(e) => updateField('isDefault', e.target.checked)}
                      disabled={savingAddress}
                    />
                  }
                  label={t('setDefaultAddress')}
                />

                <Button variant="contained" type="submit" disabled={savingAddress}>
                  {savingAddress ? t('savingAddress') : t('saveAddressButton')}
                </Button>
              </form>
            )}
          </section>

          <section className="admin-card">
            <h2>{t('paymentMethodTitle')}</h2>
            <label className="address-card selected" style={{ marginTop: '0.75rem' }}>
              <div className="address-radio-wrap">
                <input type="radio" checked readOnly />
                <strong>{t('codLabel')}</strong>
              </div>
              <p className="address-text">{t('codDescription')}</p>
            </label>
          </section>
        </div>

        {pricing && (
          <aside className="admin-card summary-card">
            <h2>{t('orderSummaryTitle')}</h2>

            <div className="checkout-items-mini">
              {items.map((item) => (
                <div key={item.productId} className="summary-row">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>{inrFormatter.format(item.lineTotal)}</strong>
                </div>
              ))}
            </div>

            <dl className="summary-list">
              <div className="summary-row">
                <dt>{t('mrpTotal')}</dt>
                <dd>{inrFormatter.format(pricing.mrpTotal)}</dd>
              </div>
              {pricing.productDiscount > 0 && (
                <div className="summary-row summary-discount">
                  <dt>{t('productDiscount')}</dt>
                  <dd>−{inrFormatter.format(pricing.productDiscount)}</dd>
                </div>
              )}
              <div className="summary-row">
                <dt>{t('itemsSubtotal')}</dt>
                <dd>{inrFormatter.format(pricing.itemsSubtotal)}</dd>
              </div>
              <div className="summary-row">
                <dt>{t('deliveryCharge')}</dt>
                <dd className={pricing.deliveryCharge === 0 ? 'summary-free' : undefined}>
                  {pricing.deliveryCharge === 0
                    ? t('freeLabel')
                    : inrFormatter.format(pricing.deliveryCharge)}
                </dd>
              </div>
              <div className="summary-row">
                <dt>{t('taxLabel', { rate: pricing.taxRatePercent })}</dt>
                <dd>{inrFormatter.format(pricing.taxAmount)}</dd>
              </div>
              <div className="summary-row summary-total">
                <dt>{t('grandTotal')}</dt>
                <dd>{inrFormatter.format(pricing.grandTotal)}</dd>
              </div>
            </dl>

            {hasStockIssues && (
              <FormAlert type="error" message={t('cartHasStockIssues')} />
            )}

            <FormAlert type="error" message={orderAlert} />

            <Button
              variant="contained"
              size="large"
              fullWidth
              disabled={placingOrder || !selectedAddressId || hasStockIssues}
              onClick={handlePlaceOrder}
            >
              {placingOrder ? t('placingOrder') : t('placeOrderButton')}
            </Button>
          </aside>
        )}
      </div>
    </div>
  );
}
