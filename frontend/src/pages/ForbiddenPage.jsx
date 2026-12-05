import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export function ForbiddenPage() {
  const { t } = useLanguage();

  return (
    <section className="welcome-card">
      <p className="eyebrow">{t('forbiddenEyebrow')}</p>
      <h1>{t('forbiddenTitle')}</h1>
      <p className="intro">{t('forbiddenIntro')}</p>
      <Link className="home-link" to="/">
        {t('backToHome')}
      </Link>
    </section>
  );
}
