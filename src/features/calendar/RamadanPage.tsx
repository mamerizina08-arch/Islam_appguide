import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, Field, LinkButton, Page, formStyles } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Button, Card, Eyebrow, Note, ProgressBar, cx } from '../../components/ui';
import { useSettings } from '../../data/settings';
import { formatDayMonth } from '../../lib/dates';
import { daysBetween, todayIso } from '../../lib/days';
import { currentOrNextRamadan } from '../../lib/hijri';
import { useLanguage } from '../../lib/useLanguage';
import { useOptimisticValue } from '../../lib/useOptimistic';
import { GOAL_MAX, READING_MAX, addRamadanGoal, deleteRamadanGoal, setReadingPlan, toggleRamadanGoal, updateRamadanDay, useRamadan, type RamadanDay, type RamadanGoal } from './ramadanStore';
import styles from './calendar.module.css';

function TickButton({ on, disabled, label, onToggle }: { on: boolean; disabled: boolean; label: string; onToggle: (next: boolean) => void }) {
  const [shown, setShown] = useOptimisticValue(on);
  return (
    <button
      type="button"
      className={cx(styles.tick, shown && styles.tickOn)}
      disabled={disabled}
      aria-pressed={shown}
      aria-label={label}
      onClick={() => {
        setShown(!shown);
        onToggle(!shown);
      }}
    >
      {shown ? <Icon name="check" size={15} strokeWidth={2} /> : null}
    </button>
  );
}

function GoalRow({ goal }: { goal: RamadanGoal }) {
  const { t } = useTranslation();
  const [done, setDone] = useOptimisticValue(goal.done);
  return (
    <div className={styles.goalRow}>
      <label>
        <input
          type="checkbox"
          checked={done}
          onChange={(e) => {
            setDone(e.target.checked);
            void toggleRamadanGoal(goal, e.target.checked);
          }}
        />
        <span style={done ? { textDecoration: 'line-through', color: 'var(--color-text-muted)' } : undefined}>{goal.title}</span>
      </label>
      <button type="button" className={styles.remove} aria-label={t('ramadan.removeGoal', { title: goal.title })} onClick={() => void deleteRamadanGoal(goal.id)}>
        ×
      </button>
    </div>
  );
}

function DayRows({ year, days, byDay, today }: { year: number; days: Array<{ index: number; date: string }>; byDay: Map<number, RamadanDay>; today: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <ul className={styles.dayList}>
      <li className={cx(styles.dayRow, styles.dayHead)} aria-hidden="true">
        <span>{t('ramadan.day')}</span>
        <span style={{ textAlign: 'center' }}>{t('ramadan.fast')}</span>
        <span style={{ textAlign: 'center' }}>{t('ramadan.night')}</span>
        <span style={{ textAlign: 'center' }}>{t('ramadan.reading')}</span>
      </li>
      {days.map(({ index, date }) => {
        const record = byDay.get(index);
        const future = date > today;
        const label = t('ramadan.dayLabel', { day: index });
        return (
          <li key={index} className={styles.dayRow}>
            <span className={styles.dayLabel}>
              {label}
              <span className={styles.dayDate}>{formatDayMonth(date, language)}</span>
            </span>
            {(['fasted', 'nightPrayer'] as const).map((field) => (
              <TickButton
                key={field}
                on={record?.[field] ?? false}
                disabled={future}
                label={t(field === 'fasted' ? 'ramadan.fastAria' : 'ramadan.nightAria', { day: index })}
                onToggle={(next) => void updateRamadanDay(year, index, date, { [field]: next })}
              />
            ))}
            <input
              className={styles.reading}
              type="number"
              inputMode="numeric"
              min={0}
              max={READING_MAX}
              disabled={future}
              aria-label={t('ramadan.readingAria', { day: index })}
              value={record?.reading ? String(record.reading) : ''}
              onChange={(e) => void updateRamadanDay(year, index, date, { reading: Number(e.target.value || 0) })}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function RamadanPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const settings = useSettings();
  const today = todayIso();
  const ramadan = currentOrNextRamadan(today, settings?.hijriOffset ?? 0);
  const data = useRamadan(ramadan.year);
  const [goal, setGoal] = useState('');

  if (!settings || !data) return null;
  if (!settings.ramadanEnabled) {
    return (
      <Page title={t('calendarPage.ramadanTitle')} back={{ to: '/calendrier', label: t('nav.calendar') }}>
        <Card>
          <EmptyState title={t('ramadan.disabledTitle')} text={t('ramadan.disabledText')} action={<LinkButton to="/calendrier">{t('nav.calendar')}</LinkButton>} />
        </Card>
      </Page>
    );
  }

  const start = ramadan.days[0]!;
  const end = ramadan.days[ramadan.days.length - 1]!;
  const indexed = ramadan.days.map((date, i) => ({ index: i + 1, date }));
  const records = [...data.byDay.values()];
  const fasted = records.filter((r) => r.fasted).length;
  const nights = records.filter((r) => r.nightPrayer).length;
  const reading = records.reduce((sum, r) => sum + r.reading, 0);
  const unit = data.plan?.unit ?? 'pages';
  const before = today < start;

  const onAddGoal = (event: FormEvent) => {
    event.preventDefault();
    void addRamadanGoal(ramadan.year, goal).then(() => setGoal(''));
  };

  return (
    <Page
      title={t('calendarPage.ramadanYear', { year: ramadan.year })}
      subtitle={t('ramadan.period', { from: formatDayMonth(start, language), to: formatDayMonth(end, language) })}
      back={{ to: '/calendrier', label: t('nav.calendar') }}
    >
      <Note>{t('ramadan.calculated')}</Note>
      {before ? (
        <Card>
          <p className={styles.big}>{t('ramadan.countdown', { count: daysBetween(today, start) })}</p>
          <Note>{t('ramadan.prepare')}</Note>
        </Card>
      ) : null}

      <Card as="section" className={styles.section} labelledBy="ramadan-summary">
        <Eyebrow as="h2" id="ramadan-summary">
          {t('ramadan.summary')}
        </Eyebrow>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{fasted}</span>
            <span className={styles.meta}>{t('ramadan.fastedDays', { count: fasted })}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{nights}</span>
            <span className={styles.meta}>{t('ramadan.nightsCount', { count: nights })}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{reading}</span>
            <span className={styles.meta}>{t(`ramadan.units.${unit}`)}</span>
          </div>
        </div>
      </Card>

      <Card as="section" className={styles.section} labelledBy="ramadan-reading">
        <Eyebrow as="h2" id="ramadan-reading">
          {t('ramadan.readingPlan')}
        </Eyebrow>
        <div className={formStyles.row}>
          <Field label={`${t('ramadan.readingTarget')} (${t('common.optional')})`}>
            {(id) => (
              <input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                className={formStyles.input}
                value={data.plan?.readingTarget ?? ''}
                onChange={(e) => void setReadingPlan(ramadan.year, e.target.value ? Number(e.target.value) : null, unit)}
              />
            )}
          </Field>
          <Field label={t('ramadan.unit')}>
            {(id) => (
              <select id={id} className={formStyles.select} value={unit} onChange={(e) => void setReadingPlan(ramadan.year, data.plan?.readingTarget ?? null, e.target.value as 'pages' | 'juz')}>
                <option value="pages">{t('ramadan.units.pages')}</option>
                <option value="juz">{t('ramadan.units.juz')}</option>
              </select>
            )}
          </Field>
        </div>
        {data.plan?.readingTarget ? (
          <>
            <ProgressBar value={Math.min(reading, data.plan.readingTarget)} max={data.plan.readingTarget} label={t('ramadan.readingProgress', { done: reading, total: data.plan.readingTarget })} />
            <Note>{t('ramadan.readingProgress', { done: reading, total: data.plan.readingTarget })}</Note>
          </>
        ) : null}
      </Card>

      <Card as="section" className={styles.section} labelledBy="ramadan-goals">
        <Eyebrow as="h2" id="ramadan-goals">
          {t('ramadan.goals')}
        </Eyebrow>
        {data.goals.map((item) => (
          <GoalRow key={item.id} goal={item} />
        ))}
        <form className={styles.addRow} onSubmit={onAddGoal}>
          <Field label={t('ramadan.newGoal')}>
            {(id) => <input id={id} className={formStyles.input} value={goal} maxLength={GOAL_MAX} onChange={(e) => setGoal(e.target.value)} />}
          </Field>
          <Button type="submit" icon="plus" disabled={!goal.trim()}>
            {t('common.add')}
          </Button>
        </form>
      </Card>

      <Card as="section" className={styles.section} labelledBy="ramadan-days">
        <Eyebrow as="h2" id="ramadan-days">
          {t('ramadan.days')}
        </Eyebrow>
        <DayRows year={ramadan.year} days={indexed.filter((d) => d.index <= 20)} byDay={data.byDay} today={today} />
        <div className={styles.lastTen}>
          <Eyebrow as="h2">{t('ramadan.lastTen')}</Eyebrow>
          <Note>{t('ramadan.lastTenNote')}</Note>
          <DayRows year={ramadan.year} days={indexed.filter((d) => d.index > 20)} byDay={data.byDay} today={today} />
        </div>
        <Note>{t('ramadan.kindNote')}</Note>
      </Card>

      <Card as="section" className={styles.section} labelledBy="ramadan-content">
        <Eyebrow as="h2" id="ramadan-content">
          {t('ramadan.contentTitle')}
        </Eyebrow>
        <Note>{t('ramadan.contentNote')}</Note>
      </Card>
    </Page>
  );
}
