import { useTranslation } from 'react-i18next';
import type { Translation } from '../../content/quran';
import styles from './quran.module.css';

/** Always visible next to a translation: who translated, who publishes, which version. */
export function TranslationCredit({ translation }: { translation: Translation }) {
  const { t } = useTranslation();
  return (
    <p className={styles.credit}>
      {t('quran.credit', { credit: translation.credit, publisher: translation.publisher, version: translation.version })}{' '}
      <a href={translation.url} target="_blank" rel="noreferrer noopener">
        {t('quran.sourceLink')}
      </a>
    </p>
  );
}

export function TanzilCredit() {
  const { t } = useTranslation();
  return (
    <p className={styles.credit}>
      {t('quran.tanzilCredit')}{' '}
      <a href="https://tanzil.net" target="_blank" rel="noreferrer noopener">
        tanzil.net
      </a>
    </p>
  );
}
