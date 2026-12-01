import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Page, Switch } from '../../components/forms';
import { Button, Card, Eyebrow, Note, cx } from '../../components/ui';
import { updateSettings, useSettings } from '../../data/settings';
import { formatDayMonth } from '../../lib/dates';
import { addDays, daysBetween, todayIso, weekday } from '../../lib/days';
import { currentOrNextRamadan, hijriMonthName, hijriParts, RAMADAN } from '../../lib/hijri';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import styles from './calendar.module.css';

const LOCALES = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn' } as const;

export function CalendarPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const settings = useSettings();
  const offset = settings?.hijriOffset ?? 0;
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const today = todayIso();
  const [month, setMonth] = useState(today.slice(0, 7)); // YYYY-MM

  const cells = useMemo(() => {
    const first = `${month}-01`;
    const start = addDays(first, -((weekday(first) - weekStartsOn + 7) % 7));
    const [y, m] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
    const last = `${month}-${String(daysInMonth).padStart(2, '0')}`;
    const end = addDays(last, (6 - ((weekday(last) - weekStartsOn + 7) % 7)) % 7);
    const total = daysBetween(start, end) + 1;
    return Array.from({ length: total }, (_, i) => {
      const day = addDays(start, i);
      return { day, hijri: hijriParts(day, offset), inMonth: day.startsWith(month) };
    });
  }, [month, weekStartsOn, offset]);

  const weekdayNames = useMemo(() => {
    const format = new Intl.DateTimeFormat(LOCALES[language], { weekday: 'short', timeZone: 'UTC' });
    return cells.slice(0, 7).map((cell) => format.format(new Date(`${cell.day}T12:00:00Z`)));
  }, [cells, language]);

  const inMonth = cells.filter((cell) => cell.inMonth);
  const firstHijri = inMonth[0]!;
  const lastHijri = inMonth[inMonth.length - 1]!;
  const hijriRange =
    firstHijri.hijri.month === lastHijri.hijri.month
      ? `${hijriMonthName(firstHijri.day, language, offset)} ${firstHijri.hijri.year}`
      : `${hijriMonthName(firstHijri.day, language, offset)} – ${hijriMonthName(lastHijri.day, language, offset)} ${lastHijri.hijri.year}`;
  const monthName = new Intl.DateTimeFormat(LOCALES[language], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-15T12:00:00Z`));

  const shift = (delta: number) => {
    const [y, m] = month.split('-').map(Number);
    const date = new Date(Date.UTC(y!, m! - 1 + delta, 1));
    setMonth(date.toISOString().slice(0, 7));
  };

  const ramadan = currentOrNextRamadan(today, offset);
  const ramadanStart = ramadan.days[0];
  const ramadanEnd = ramadan.days[ramadan.days.length - 1];
  const inRamadan = ramadanStart !== undefined && today >= ramadanStart;

  return (
    <Page title={t('nav.calendar')} back={{ to: sections.rubriques.path, label: t('section.back') }} wide>
      <Card as="section" className={styles.section} labelledBy="calendar-month">
        <div className={styles.toolbar}>
          <div className={styles.monthTitle}>
            <h2 id="calendar-month" className={styles.monthName}>
              {monthName.charAt(0).toLocaleUpperCase() + monthName.slice(1)}
            </h2>
            <span className={styles.hijriRange}>{hijriRange}</span>
          </div>
          <div className={styles.nav}>
            <Button variant="secondary" onClick={() => shift(-1)}>
              {t('calendarPage.previous')}
            </Button>
            <Button variant="ghost" onClick={() => setMonth(today.slice(0, 7))}>
              {t('calendarPage.today')}
            </Button>
            <Button variant="secondary" onClick={() => shift(1)}>
              {t('calendarPage.next')}
            </Button>
          </div>
        </div>
        <div className={styles.grid} role="grid" aria-labelledby="calendar-month">
          <div role="row" style={{ display: 'contents' }}>
            {weekdayNames.map((name) => (
              <div key={name} role="columnheader" className={styles.weekday}>
                {name}
              </div>
            ))}
          </div>
          {Array.from({ length: cells.length / 7 }, (_, row) => (
            <div key={row} role="row" style={{ display: 'contents' }}>
              {cells.slice(row * 7, row * 7 + 7).map((cell) => (
                <div
                  key={cell.day}
                  role="gridcell"
                  aria-current={cell.day === today ? 'date' : undefined}
                  aria-label={`${formatDayMonth(cell.day, language)} · ${cell.hijri.day} ${hijriMonthName(cell.day, language, offset)} ${cell.hijri.year}`}
                  className={cx(styles.cell, !cell.inMonth && styles.outside, cell.day === today && styles.today, cell.hijri.month === RAMADAN && styles.ramadanCell)}
                >
                  <span className={styles.gregorian} aria-hidden="true">
                    {Number(cell.day.slice(8))}
                  </span>
                  <span className={cx(styles.hijri, cell.hijri.day === 1 && styles.newMonth)} aria-hidden="true">
                    {cell.hijri.day}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <Note>{t('calendarPage.legend')}</Note>
        <Note>{t('settings.hijriHelp')}</Note>
      </Card>

      <Card as="section" className={styles.section} labelledBy="calendar-events">
        <Eyebrow as="h2" id="calendar-events">
          {t('calendarPage.eventsTitle')}
        </Eyebrow>
        <Note>{t('calendarPage.eventsNote')}</Note>
      </Card>

      <Card as="section" className={styles.section} labelledBy="calendar-ramadan">
        <Eyebrow as="h2" id="calendar-ramadan">
          {t('calendarPage.ramadanTitle')}
        </Eyebrow>
        {settings ? <Switch label={t('calendarPage.ramadanSwitch')} hint={t('calendarPage.ramadanSwitchHint')} checked={settings.ramadanEnabled} onChange={(ramadanEnabled) => void updateSettings({ ramadanEnabled })} /> : null}
        {settings?.ramadanEnabled && ramadanStart && ramadanEnd ? (
          <Link to="/ramadan" className={styles.ramadanLink}>
            <span className={styles.big}>{t('calendarPage.ramadanYear', { year: ramadan.year })}</span>
            <span className={styles.meta}>
              {inRamadan
                ? t('calendarPage.ramadanNow', { day: daysBetween(ramadanStart, today) + 1 })
                : t('calendarPage.ramadanStarts', { date: formatDayMonth(ramadanStart, language), count: daysBetween(today, ramadanStart) })}
            </span>
            <span>{t('calendarPage.openRamadan')}</span>
          </Link>
        ) : null}
      </Card>
    </Page>
  );
}
