import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/ui';
import { PRAYER_IDS, type PrayerId } from '../../data/db';
import { setPrayerDone, usePrayersDone } from '../../data/prayerLogs';
import { useLanguage } from '../../lib/useLanguage';
import { formatPrayerTime, type DayTimes, type NextPrayer } from './prayerTimes';
import styles from './prayers.module.css';

interface Props {
  day: DayTimes;
  timeZone: string;
  next: NextPrayer;
}

/** The five prayers of the day, each one tickable. Saved per day on the device. */
export function PrayerTracker({ day, timeZone, next }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const done = usePrayersDone(day.date) ?? [];

  const toggle = (id: PrayerId) => void setPrayerDone(day.date, id, !done.includes(id));

  return (
    <ul className={styles.list} aria-label={t('dashboard.prayerTracking')}>
      {PRAYER_IDS.map((id) => {
        const isDone = done.includes(id);
        const isNext = !next.tomorrow && next.id === id;
        const time = formatPrayerTime(day.prayers[id], timeZone, language);
        return (
          <li key={id}>
            <button
              type="button"
              className={styles.button}
              aria-pressed={isDone}
              aria-label={t('dashboard.markPrayer', { prayer: t(`prayers.${id}`), time })}
              onClick={() => toggle(id)}
            >
              <span className={cx(styles.name, isNext && styles.nameNext)}>{t(`prayers.${id}`)}</span>
              <span className={styles.time}>{time}</span>
              <span className={cx(styles.mark, isNext && !isDone && styles.markNext, isDone && styles.markDone)}>
                {isDone ? <Icon name="check" size={15} strokeWidth={2} /> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
