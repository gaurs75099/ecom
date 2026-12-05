import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { createProduct, getAdminProduct, updateProduct } from '../../api/client.js';
import { FormAlert } from '../../components/FormAlert.jsx';
import { FormField } from '../../components/FormField.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { clearProductCache } from '../../store/offlineCache.js';
import { productsApi } from '../../store/productsApi.js';

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { token } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const [existingImages, setExistingImages] = useState([]);
  const [removeImageIds, setRemoveImageIds] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const previewsRef = useRef([]);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    previewsRef.current = newPreviews;
  }, [newPreviews]);

  useEffect(() => {
    return () => {
      for (const item of previewsRef.current) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, []);

  useEffect(() => {
    if (!isEdit) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setAlertMessage('');

    getAdminProduct(token, id)
      .then((response) => {
        if (cancelled) return;
        const p = response.data.product;
        setName(p.name ?? '');
        setDescription(p.description ?? '');
        setPrice(String(p.price ?? ''));
        setDiscountPrice(p.discountPrice !== null && p.discountPrice !== undefined ? String(p.discountPrice) : '');
        setCategory(p.category ?? '');
        setStock(String(p.stock ?? 0));
        setIsActive(Boolean(p.isActive));
        setExistingImages(p.images ?? []);
        setRemoveImageIds([]);
      })
      .catch((error) => {
        if (!cancelled) {
          setAlertMessage(error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isEdit, id, token, lang, t]);

  function handleFileChange(event) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    const mapped = files.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
      url: URL.createObjectURL(file),
    }));

    setNewPreviews((prev) => [...prev, ...mapped]);
    setErrors((prev) => ({ ...prev, images: '' }));
    setAlertMessage('');
    event.target.value = '';
  }

  function removePreview(previewId) {
    setNewPreviews((prev) => {
      const target = prev.find((item) => item.id === previewId);
      if (target) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((item) => item.id !== previewId);
    });
  }

  function toggleExistingRemove(publicId) {
    setRemoveImageIds((prev) =>
      prev.includes(publicId) ? prev.filter((item) => item !== publicId) : [...prev, publicId],
    );
    setErrors((prev) => ({ ...prev, images: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setAlertMessage('');
    setErrors({});
    setSubmitting(true);

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('discountPrice', discountPrice);
    formData.append('category', category);
    formData.append('stock', stock);
    formData.append('isActive', String(isActive));

    if (isEdit) {
      formData.append('removeImageIds', JSON.stringify(removeImageIds));
    }

    for (const item of newPreviews) {
      formData.append('images', item.file);
    }

    try {
      const response = isEdit
        ? await updateProduct(token, id, formData)
        : await createProduct(token, formData);

      clearProductCache();
      dispatch(productsApi.util.invalidateTags(['Product', 'Categories']));
      showToast({ type: 'success', message: response.message });
      navigate('/admin/products');
    } catch (error) {
      const fieldErrors = error.fieldErrors ?? {};
      setErrors(fieldErrors);
      setAlertMessage(error.code === 'NETWORK_ERROR' ? t('NETWORK_ERROR') : error.message);

      const firstInvalid = [
        'name',
        'price',
        'discountPrice',
        'category',
        'stock',
        'description',
        'images',
      ].find((field) => fieldErrors[field]);
      if (firstInvalid) {
        document.getElementById(`prod-${firstInvalid}`)?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="admin-card">
        <p className="intro">{t('loading')}</p>
      </section>
    );
  }

  return (
    <section className="admin-card">
      <p className="eyebrow">
        {isEdit ? t('productFormEditEyebrow') : t('productFormCreateEyebrow')}
      </p>
      <h1 className="admin-h1">
        {isEdit ? t('productFormEditTitle') : t('productFormCreateTitle')}
      </h1>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormAlert type="error" message={alertMessage} />

        <div className="form-grid-2">
          <FormField
            id="prod-name"
            label={t('productNameLabel')}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((prev) => ({ ...prev, name: '' }));
            }}
            error={errors.name}
            placeholder={t('productNamePlaceholder')}
            disabled={submitting}
          />

          <FormField
            id="prod-category"
            label={t('productCategoryLabel')}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setErrors((prev) => ({ ...prev, category: '' }));
            }}
            error={errors.category}
            placeholder={t('productCategoryPlaceholder')}
            disabled={submitting}
          />

          <FormField
            id="prod-price"
            label={t('productPriceLabel')}
            type="number"
            value={price}
            onChange={(event) => {
              setPrice(event.target.value);
              setErrors((prev) => ({ ...prev, price: '' }));
            }}
            error={errors.price}
            placeholder={t('productPricePlaceholder')}
            disabled={submitting}
          />

          <FormField
            id="prod-discountPrice"
            label={t('productDiscountLabel')}
            type="number"
            value={discountPrice}
            onChange={(event) => {
              setDiscountPrice(event.target.value);
              setErrors((prev) => ({ ...prev, discountPrice: '' }));
            }}
            error={errors.discountPrice}
            placeholder={t('productDiscountPlaceholder')}
            disabled={submitting}
          />

          <FormField
            id="prod-stock"
            label={t('productStockLabel')}
            type="number"
            value={stock}
            onChange={(event) => {
              setStock(event.target.value);
              setErrors((prev) => ({ ...prev, stock: '' }));
            }}
            error={errors.stock}
            placeholder={t('productStockPlaceholder')}
            disabled={submitting}
          />
        </div>

        <div className="form-field">
          <label htmlFor="prod-description">{t('productDescLabel')}</label>
          <textarea
            id="prod-description"
            rows={4}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setErrors((prev) => ({ ...prev, description: '' }));
            }}
            placeholder={t('productDescPlaceholder')}
            disabled={submitting}
            className={errors.description ? 'input-invalid' : undefined}
            aria-invalid={errors.description ? 'true' : 'false'}
          />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            disabled={submitting}
          />
          <span>{t('productActiveLabel')}</span>
        </label>

        {isEdit && existingImages.length > 0 && (
          <div className="form-field">
            <label>{t('existingImagesLabel')}</label>
            <div className="image-grid">
              {existingImages.map((img) => {
                const markedForRemoval = removeImageIds.includes(img.publicId);
                return (
                  <div
                    key={img.publicId}
                    className={`image-tile ${markedForRemoval ? 'image-tile-removed' : ''}`}
                  >
                    <img src={img.url} alt="" />
                    <button
                      type="button"
                      className="image-tile-btn"
                      onClick={() => toggleExistingRemove(img.publicId)}
                      disabled={submitting}
                    >
                      {markedForRemoval ? t('restoreImageButton') : t('removeImageButton')}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="prod-images">{t('productImagesLabel')}</label>
          <input
            id="prod-images"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            disabled={submitting}
            className={errors.images ? 'input-invalid' : undefined}
            aria-invalid={errors.images ? 'true' : 'false'}
          />
          <span className="field-hint">{t('productImagesHint')}</span>
          {errors.images && <p className="field-error">{errors.images}</p>}
        </div>

        {newPreviews.length > 0 && (
          <div className="form-field">
            <label>{t('newImagesPreviewLabel')}</label>
            <div className="image-grid">
              {newPreviews.map((item) => (
                <div key={item.id} className="image-tile">
                  <img src={item.url} alt="" />
                  <button
                    type="button"
                    className="image-tile-btn"
                    onClick={() => removePreview(item.id)}
                    disabled={submitting}
                  >
                    {t('removeImageButton')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="dashboard-actions">
          <button className="btn" type="submit" disabled={submitting}>
            {submitting
              ? t('uploadingButton')
              : isEdit
                ? t('updateProductButton')
                : t('saveProductButton')}
          </button>
          <Link className="btn btn-ghost" to="/admin/products">
            {t('cancelButton')}
          </Link>
        </div>
      </form>
    </section>
  );
}
