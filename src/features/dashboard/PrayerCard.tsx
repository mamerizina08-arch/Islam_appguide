import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { Card, Eyebrow, Note, cx } from '../../components/ui';
import { formatDuration, formatTime } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { demoNextPrayer, demoPrayers, demoPrayersDone, type PrayerId } from '../../data/demo';
import { sections } from '../../app/navigation';
import uiStyles from '../../components/ui.module.css';
import styles from './Dashboard.module.css';

export function PrayerCard() {
  const { t } = useTranslation();
  const language = useLanguage();
  // Step 2: tracking is kept in memory only. Saving arrives in step 3.
  const [done, setDone] = useState<Set<PrayerId>>(() => new Set(demoPrayersDone));
  const next = demoPrayers.find((prayer) => prayer.id === demoNextPrayer.id);

  const toggle = (id: PrayerId) =>
    setDone((current) => {
      const updated = new Set(current);
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      return updated;
    });

  return (
    <Card as="section" className={styles.prayerCard} labelledBy="next-prayer-title">
      <div className={styles.prayerTop}>
        <div className={styles.nextBlock}>
          <Eyebrow as="h2" id="next-prayer-title">
            {t('dashboard.nextPrayer')}
          </Eyebrow>
          {next ? (
            <>
              <span className={cx(uiStyles.display, styles.nextName)}>
                {t(`prayers.${next.id}`)}{' '}
                <span className={styles.nextTime}>· {formatTime(next.hours, next.minutes, language)}</span>
              </span>
              <span className={styles.countdown}>{t('dashboard.inTime', { time: formatDuration(demoNextPrayer.minutesLeft, language) })}</span>
            </>
          ) : null}
        </div>
        <Link to={sections.prayers.path} className={styles.qibla} aria-label={t('dashboard.qibla')}>
          <Icon name="qibla" size={20} />
          <span className={styles.qiblaLabel} aria-hidden="true">
            {t('dashboard.qibla')}
          </span>
        </Link>
      </div>

      <ul className={styles.prayerList} aria-label={t('dashboard.prayerTracking')}>
        {demoPrayers.map((prayer) => {
          const isDone = done.has(prayer.id);
          const isNext = prayer.id === demoNextPrayer.id;
          const time = formatTime(prayer.hours, prayer.minutes, language);
          return (
            <li key={prayer.id}>
              <button
                type="button"
                className={styles.prayerButton}
                aria-pressed={isDone}
                aria-label={t('dashboard.markPrayer', { prayer: t(`prayers.${prayer.id}`), time })}
                onClick={() => toggle(prayer.id)}
              >
                <span className={cx(styles.prayerName, isNext && styles.prayerNameNext)}>{t(`prayers.${prayer.id}`)}</span>
                <span className={styles.prayerTime}>{time}</span>
                <span className={cx(styles.prayerMark, isNext && !isDone && styles.prayerMarkNext, isDone && styles.prayerMarkDone)}>
                  {isDone ? <Icon name="check" size={15} strokeWidth={2} /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Note>{t('dashboard.demoTimes')}</Note>
    </Card>
  );
}
