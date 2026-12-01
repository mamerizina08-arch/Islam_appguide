import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { Card, Eyebrow, Note, cx } from '../../components/ui';
import { PRAYER_IDS, type PrayerId } from '../../data/db';
import { useOptimisticValue } from '../../lib/useOptimistic';
import { setPrayerDone, usePrayersDone } from '../../data/prayerLogs';
import { formatCalendarDay } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { PRAYER_SETTINGS_PATH } from '../dashboard/PrayerCard';
import { usePrayerDay } from './usePrayers';
import { formatPrayerTime } from './prayerTimes';
import { PrayerSummary, usePlaceLabel } from './PrayerSummary';
import { QiblaCompass } from './QiblaCompass';
import uiStyles from '../../components/ui.module.css';
import styles from './prayers.module.css';

const EMPTY: PrayerId[] = [];

export function PrayersPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const day = usePrayerDay();
  const placeLabel = usePlaceLabel();
  const stored = usePrayersDone(day.status === 'ready' ? day.today.date : undefined);
  const [done, setDone] = useOptimisticValue<PrayerId[]>(stored ?? EMPTY);

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div>
          <h1 className={cx(uiStyles.display, styles.title)}>{t('nav.prayers')}</h1>
          {day.status === 'ready' ? (
            <p className={styles.subtitle}>
              <PrayerSummary settings={day.settings} />
            </p>
          ) : null}
        </div>

        {day.status === 'loading' ? null : day.status !== 'ready' ? (
          <Card className={styles.empty}>
            <p className={cx(uiStyles.display, styles.emptyTitle)}>{t('prayer.noLocationTitle')}</p>
            <p className={styles.emptyText}>{t(day.status === 'error' ? 'prayer.errorText' : 'prayer.noLocationText')}</p>
            <Link to={PRAYER_SETTINGS_PATH} className={styles.primaryLink}>
              {t('prayer.chooseCity')}
            </Link>
          </Card>
        ) : (
          <>
            <Card as="section" className={styles.sectionCard} labelledBy="prayers-today">
              <div>
                <Eyebrow as="h2" id="prayers-today">
                  {t('prayer.today')}
                </Eyebrow>
                <p className={styles.subtitle}>{formatCalendarDay(day.today.date, language)}</p>
              </div>
              <ul className={styles.rows}>
                {PRAYER_IDS.map((id, index) => {
                  const isDone = done.includes(id);
                  const isNext = !day.next.tomorrow && day.next.id === id;
                  const time = formatPrayerTime(day.today.prayers[id], day.settings.location.timezone, language);
                  return [
                    index === 1 ? (
                      <li key="sunrise" className={styles.row}>
                        <span className={cx(styles.rowName, styles.rowInfo)}>{t('prayer.sunrise')}</span>
                        <span className={cx(styles.rowTime, styles.rowInfo)}>{formatPrayerTime(day.today.sunrise, day.settings.location.timezone, language)}</span>
                        <span className={styles.rowSpacer} />
                      </li>
                    ) : null,
                    <li key={id} className={styles.row}>
                      <span className={cx(styles.rowName, isNext && styles.rowNext)}>{t(`prayers.${id}`)}</span>
                      <span className={cx(styles.rowTime, isNext && styles.rowNext)}>{time}</span>
                      <button
                        type="button"
                        className={styles.rowToggle}
                        aria-pressed={isDone}
                        aria-label={t('dashboard.markPrayer', { prayer: t(`prayers.${id}`), time })}
                        onClick={() => {
                          setDone(isDone ? done.filter((p) => p !== id) : [...done, id]);
                          void setPrayerDone(day.today.date, id, !isDone);
                        }}
                      >
                        <span className={cx(styles.mark, isNext && !isDone && styles.markNext, isDone && styles.markDone)}>
                          {isDone ? <Icon name="check" size={15} strokeWidth={2} /> : null}
                        </span>
                      </button>
                    </li>
                  ];
                })}
              </ul>
              <Note>{t('prayer.trackingHelp')}</Note>
              <Link to={PRAYER_SETTINGS_PATH} className={styles.settingsLink}>
                {t('prayer.settingsLink')}
              </Link>
            </Card>

            <Card as="section" className={styles.sectionCard} labelledBy="qibla-title">
              <Eyebrow as="h2" id="qibla-title">
                {t('prayer.qibla.title')}
              </Eyebrow>
              <QiblaCompass location={day.settings.location} placeLabel={placeLabel(day.settings.location)} />
            </Card>
          </>
        )}

        <Link to={sections.rubriques.path} className={styles.settingsLink}>
          {t('section.back')}
        </Link>
      </div>
    </div>
  );
}
