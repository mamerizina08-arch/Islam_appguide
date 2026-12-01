import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { Card, Eyebrow, Note, cx } from '../../components/ui';
import { formatDuration } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { usePrayerDay } from '../prayers/usePrayers';
import { formatPrayerTime } from '../prayers/prayerTimes';
import { PrayerTracker } from '../prayers/PrayerTracker';
import { PrayerSummary } from '../prayers/PrayerSummary';
import uiStyles from '../../components/ui.module.css';
import styles from '../prayers/prayers.module.css';

export const PRAYER_SETTINGS_PATH = `${sections.prayers.path}/reglages`;

export function PrayerCard() {
  const { t } = useTranslation();
  const language = useLanguage();
  const day = usePrayerDay();

  if (day.status === 'loading') {
    return <Card as="section" className={styles.card} labelledBy="next-prayer-title"><Eyebrow as="h2" id="next-prayer-title">{t('dashboard.nextPrayer')}</Eyebrow></Card>;
  }

  if (day.status !== 'ready') {
    return (
      <Card as="section" className={cx(styles.card, styles.empty)} labelledBy="next-prayer-title">
        <Eyebrow as="h2" id="next-prayer-title">
          {t('dashboard.nextPrayer')}
        </Eyebrow>
        <p className={cx(uiStyles.display, styles.emptyTitle)}>{t('prayer.noLocationTitle')}</p>
        <p className={styles.emptyText}>{t(day.status === 'error' ? 'prayer.errorText' : 'prayer.noLocationText')}</p>
        <Link to={PRAYER_SETTINGS_PATH} className={styles.primaryLink}>
          {t('prayer.chooseCity')}
        </Link>
      </Card>
    );
  }

  const { settings, today, next } = day;
  const tz = settings.location.timezone;

  return (
    <Card as="section" className={styles.card} labelledBy="next-prayer-title">
      <div className={styles.top}>
        <div className={styles.nextBlock}>
          <Eyebrow as="h2" id="next-prayer-title">
            {t('dashboard.nextPrayer')}
          </Eyebrow>
          <span className={cx(uiStyles.display, styles.nextName)}>
            {t(`prayers.${next.id}`)}{' '}
            <span className={styles.nextTime}>
              · {formatPrayerTime(next.time, tz, language)}
              {next.tomorrow ? ` · ${t('prayer.tomorrow')}` : ''}
            </span>
          </span>
          <span className={styles.countdown}>{t('dashboard.inTime', { time: formatDuration(next.minutesLeft, language) })}</span>
        </div>
        <Link to={sections.prayers.path} className={styles.qibla} aria-label={t('dashboard.qibla')}>
          <Icon name="qibla" size={20} />
          <span className={styles.qiblaLabel} aria-hidden="true">
            {t('dashboard.qibla')}
          </span>
        </Link>
      </div>
      <PrayerTracker day={today} timeZone={tz} next={next} />
      <div className={styles.footer}>
        <Note>
          <PrayerSummary settings={settings} />
        </Note>
        <Link to={PRAYER_SETTINGS_PATH} className={styles.settingsLink}>
          {t('prayer.settingsLink')}
        </Link>
      </div>
    </Card>
  );
}
