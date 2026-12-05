import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <section className="welcome-card">
      <p className="eyebrow">{t('notFoundEyebrow')}</p>
      <h1>{t('notFoundTitle')}</h1>
      <p className="intro">{t('notFoundIntro')}</p>
      <Link className="home-link" to="/">
        {t('backToHome')}
      </Link>
    </section>
  );
}
