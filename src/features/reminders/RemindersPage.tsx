import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, Page, Switch, formStyles } from '../../components/forms';
import { Button, Card, Chip, Eyebrow, Note } from '../../components/ui';
import { PRAYER_IDS } from '../../data/db';
import { useChallengeViews } from '../challenges/store';
import { useCurrentWeek, useGoals } from '../goals/store';
import { LABEL_MAX, MINUTES_BEFORE, addPersonalReminder, updatePrefs, usePrefs, type Prefs, type TimedPref, type WeeklyPref } from './store';
import styles from './reminders.module.css';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

function permissionState(): 'unsupported' | NotificationPermission {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (time: string) => void }) {
  return <Field label={label}>{(id) => <input id={id} type="time" className={formStyles.input} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />}</Field>;
}

export function RemindersPage() {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const challenges = useChallengeViews();
  const goals = useGoals(useCurrentWeek());
  const [label, setLabel] = useState('');
  const [time, setTime] = useState('08:00');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const weekdayName = (day: number) => t(`reminders.weekdays.${day}`);

  if (!prefs) return null;

  const set = (change: (current: Prefs) => Prefs) => void updatePrefs(change);
  const timed = (key: 'adhkarMorning' | 'adhkarEvening' | 'quran', changes: Partial<TimedPref>) => set((c) => ({ ...c, [key]: { ...c[key], ...changes } }));
  const weekly = (key: 'weeklyGoals' | 'namesChallenge', changes: Partial<WeeklyPref>) => set((c) => ({ ...c, [key]: { ...c[key], ...changes } }));

  const challengesWithReminder = (challenges ?? []).filter((v) => v.challenge.reminder.enabled && (v.status === 'ongoing' || v.status === 'upcoming')).length;
  const suggestions = [
    challengesWithReminder > 0 && !prefs.challenges.enabled ? { key: 'challenges', apply: () => set((c) => ({ ...c, challenges: { enabled: true } })) } : null,
    (goals ?? []).length > 0 && !prefs.weeklyGoals.enabled ? { key: 'weeklyGoals', apply: () => weekly('weeklyGoals', { enabled: true }) } : null
  ].filter(Boolean) as Array<{ key: string; apply: () => void }>;

  const onAddPersonal = (event: FormEvent) => {
    event.preventDefault();
    void addPersonalReminder(label, time, days).then(() => setLabel(''));
  };

  return (
    <Page title={t('nav.reminders')} back={{ to: '/parametres', label: t('nav.settings') }}>
      <Card className={styles.notice}>
        <Eyebrow as="h2">{t('reminders.statusTitle')}</Eyebrow>
        <p>{t('reminders.statusText')}</p>
        <Note>{t(`reminders.permission.${permissionState()}`)}</Note>
        <Note>{t('reminders.iosNote')}</Note>
      </Card>

      {suggestions.length > 0 ? (
        <Card className={styles.section}>
          <Eyebrow as="h2">{t('reminders.suggestionsTitle')}</Eyebrow>
          {suggestions.map((s) => (
            <div key={s.key} className={styles.suggestion}>
              <p>{t(`reminders.suggestions.${s.key}`, { count: challengesWithReminder })}</p>
              <Button variant="secondary" onClick={s.apply}>
                {t('reminders.enable')}
              </Button>
            </div>
          ))}
          <Note>{t('reminders.suggestionsNote')}</Note>
        </Card>
      ) : null}

      <Card as="section" className={styles.section} labelledBy="rem-prayers">
        <Eyebrow as="h2" id="rem-prayers">
          {t('reminders.prayersTitle')}
        </Eyebrow>
        <Switch label={t('reminders.prayers')} checked={prefs.prayers.enabled} onChange={(enabled) => set((c) => ({ ...c, prayers: { ...c.prayers, enabled } }))} />
        {prefs.prayers.enabled ? (
          <>
            <Field label={t('reminders.minutesBefore')}>
              {(id) => (
                <select id={id} className={formStyles.select} value={prefs.prayers.minutesBefore} onChange={(e) => {
                    // Read the value now: a controlled select returns to its old value once the handler ends.
                    const minutesBefore = Number(e.target.value);
                    set((c) => ({ ...c, prayers: { ...c.prayers, minutesBefore } }));
                  }}>
                  {MINUTES_BEFORE.map((m) => (
                    <option key={m} value={m}>
                      {m === 0 ? t('reminders.atTime') : t('reminders.before', { count: m })}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <div className={styles.chips} role="group" aria-label={t('reminders.whichPrayers')}>
              {PRAYER_IDS.map((id) => (
                <Chip key={id} selected={prefs.prayers.perPrayer[id]} onClick={() => set((c) => ({ ...c, prayers: { ...c.prayers, perPrayer: { ...c.prayers.perPrayer, [id]: !c.prayers.perPrayer[id] } } }))}>
                  {t(`prayers.${id}`)}
                </Chip>
              ))}
            </div>
          </>
        ) : null}
      </Card>

      <Card as="section" className={styles.section} labelledBy="rem-daily">
        <Eyebrow as="h2" id="rem-daily">
          {t('reminders.dailyTitle')}
        </Eyebrow>
        {(['adhkarMorning', 'adhkarEvening', 'quran'] as const).map((key) => (
          <div key={key} className={styles.group}>
            <Switch label={t(`reminders.${key}`)} checked={prefs[key].enabled} onChange={(enabled) => timed(key, { enabled })} />
            {prefs[key].enabled ? <TimeField label={t('reminders.time')} value={prefs[key].time} onChange={(value) => timed(key, { time: value })} /> : null}
          </div>
        ))}
      </Card>

      <Card as="section" className={styles.section} labelledBy="rem-progress">
        <Eyebrow as="h2" id="rem-progress">
          {t('reminders.progressTitle')}
        </Eyebrow>
        <Switch label={t('reminders.challenges')} hint={t('reminders.challengesHint')} checked={prefs.challenges.enabled} onChange={(enabled) => set((c) => ({ ...c, challenges: { enabled } }))} />
        {(['weeklyGoals', 'namesChallenge'] as const).map((key) => (
          <div key={key} className={styles.group}>
            <Switch label={t(`reminders.${key}`)} checked={prefs[key].enabled} onChange={(enabled) => weekly(key, { enabled })} />
            {prefs[key].enabled ? (
              <div className={formStyles.row}>
                <Field label={t('reminders.weekday')}>
                  {(id) => (
                    <select id={id} className={formStyles.select} value={prefs[key].weekday} onChange={(e) => weekly(key, { weekday: Number(e.target.value) })}>
                      {WEEKDAYS.map((d) => (
                        <option key={d} value={d}>
                          {weekdayName(d)}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <TimeField label={t('reminders.time')} value={prefs[key].time} onChange={(value) => weekly(key, { time: value })} />
              </div>
            ) : null}
          </div>
        ))}
      </Card>

      <Card as="section" className={styles.section} labelledBy="rem-personal">
        <Eyebrow as="h2" id="rem-personal">
          {t('reminders.personalTitle')}
        </Eyebrow>
        {prefs.personal.map((reminder) => (
          <div key={reminder.id} className={styles.personal}>
            <Switch
              label={reminder.label}
              hint={`${reminder.time} · ${reminder.days.length === 7 ? t('reminders.everyDay') : WEEKDAYS.filter((d) => reminder.days.includes(d)).map(weekdayName).join(', ')}`}
              checked={reminder.enabled}
              onChange={(enabled) => set((c) => ({ ...c, personal: c.personal.map((r) => (r.id === reminder.id ? { ...r, enabled } : r)) }))}
            />
            <Button variant="ghost" tone="danger" onClick={() => set((c) => ({ ...c, personal: c.personal.filter((r) => r.id !== reminder.id) }))}>
              {t('common.delete')}
            </Button>
          </div>
        ))}
        <form className={styles.form} onSubmit={onAddPersonal}>
          <Field label={t('reminders.personalLabel')}>
            {(id) => <input id={id} className={formStyles.input} value={label} maxLength={LABEL_MAX} onChange={(e) => setLabel(e.target.value)} />}
          </Field>
          <TimeField label={t('reminders.time')} value={time} onChange={setTime} />
          <div className={styles.chips} role="group" aria-label={t('reminders.days')}>
            {WEEKDAYS.map((d) => (
              <Chip key={d} selected={days.includes(d)} onClick={() => setDays((current) => (current.includes(d) ? current.filter((x) => x !== d) : [...current, d]))}>
                {weekdayName(d)}
              </Chip>
            ))}
          </div>
          <div>
            <Button type="submit" icon="plus" disabled={!label.trim() || days.length === 0}>
              {t('reminders.addPersonal')}
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
