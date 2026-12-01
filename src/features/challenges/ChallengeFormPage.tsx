import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Field, Page, Switch, formStyles } from '../../components/forms';
import { Button, Card, Chip } from '../../components/ui';
import { todayIso } from '../../lib/days';
import { DURATION_PRESETS, LIMITS, durationDays, effectiveTarget, endDateForDuration, validateChallenge, type ChallengeErrors, type ChallengeInput, type Frequency } from './model';
import { createChallenge, updateChallenge, useChallengeView } from './store';
import styles from './challenges.module.css';

const emptyInput = (): ChallengeInput => ({
  title: '',
  description: '',
  startDate: todayIso(),
  endDate: null,
  frequency: 'daily',
  timesPerWeek: 3,
  target: null,
  reminder: { enabled: false, time: '08:00' }
});

export function ChallengeFormPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = useChallengeView(id);
  const [input, setInput] = useState<ChallengeInput | null>(id ? null : emptyInput());
  const [errors, setErrors] = useState<ChallengeErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id && editing && input === null) {
      const { title, description, startDate, endDate, frequency, timesPerWeek, target, reminder } = editing.challenge;
      setInput({ title, description, startDate, endDate, frequency, timesPerWeek, target, reminder });
    }
  }, [id, editing, input]);

  if (id && editing === null) {
    return (
      <Page title={t('challengesPage.notFound')} back={{ to: '/defis', label: t('challenges.titleShort') }}>
        {null}
      </Page>
    );
  }
  if (!input) return null;

  const set = <K extends keyof ChallengeInput>(key: K, value: ChallengeInput[K]) => setInput({ ...input, [key]: value });
  const days = durationDays(input);
  const derived = effectiveTarget({ ...input, target: null });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const clean = { ...input, title: input.title.trim(), description: input.description.trim() };
    const found = validateChallenge(clean);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      if (id) {
        await updateChallenge(id, clean);
        void navigate(`/defis/${id}`, { replace: true });
      } else {
        const created = await createChallenge(clean);
        void navigate(`/defis/${created.id}`, { replace: true });
      }
    } finally {
      setBusy(false);
    }
  };

  const err = (key: keyof ChallengeErrors) => (errors[key] ? t(errors[key]) : undefined);

  return (
    <Page title={id ? t('challengesPage.editTitle') : t('challengesPage.new')} back={{ to: id ? `/defis/${id}` : '/defis', label: id ? t('common.back') : t('challenges.titleShort') }}>
      <Card>
        <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
          <Field label={t('challengesPage.fields.title')} error={err('title')}>
            {(fieldId, describedBy) => (
              <input id={fieldId} className={formStyles.input} value={input.title} maxLength={LIMITS.title} aria-describedby={describedBy} aria-invalid={Boolean(errors.title)} onChange={(e) => set('title', e.target.value)} />
            )}
          </Field>
          <Field label={`${t('challengesPage.fields.description')} (${t('common.optional')})`}>
            {(fieldId) => <textarea id={fieldId} className={formStyles.textarea} value={input.description} maxLength={LIMITS.description} onChange={(e) => set('description', e.target.value)} />}
          </Field>
          <div className={formStyles.row}>
            <Field label={t('challengesPage.fields.startDate')} error={err('startDate')}>
              {(fieldId, describedBy) => <input id={fieldId} type="date" className={formStyles.input} value={input.startDate} aria-describedby={describedBy} onChange={(e) => set('startDate', e.target.value)} />}
            </Field>
            <Field label={`${t('challengesPage.fields.endDate')} (${t('common.optional')})`} error={err('endDate')} hint={days ? t('challengesPage.duration', { count: days }) : t('challengesPage.noEnd')}>
              {(fieldId, describedBy) => <input id={fieldId} type="date" className={formStyles.input} value={input.endDate ?? ''} min={input.startDate} aria-describedby={describedBy} onChange={(e) => set('endDate', e.target.value || null)} />}
            </Field>
          </div>
          <div className={styles.presets} role="group" aria-label={t('challengesPage.fields.duration')}>
            {DURATION_PRESETS.map((preset) => (
              <Chip key={preset} selected={days === preset} onClick={() => set('endDate', endDateForDuration(input.startDate, preset))}>
                {t('challengesPage.duration', { count: preset })}
              </Chip>
            ))}
            <Chip selected={input.endDate === null} onClick={() => set('endDate', null)}>
              {t('challengesPage.noEndShort')}
            </Chip>
          </div>
          <div className={formStyles.row}>
            <Field label={t('challengesPage.fields.frequency')}>
              {(fieldId) => (
                <select id={fieldId} className={formStyles.select} value={input.frequency} onChange={(e) => set('frequency', e.target.value as Frequency)}>
                  <option value="daily">{t('challengesPage.frequency.daily')}</option>
                  <option value="weekly">{t('challengesPage.frequency.weekly')}</option>
                  <option value="free">{t('challengesPage.frequency.free')}</option>
                </select>
              )}
            </Field>
            {input.frequency === 'weekly' ? (
              <Field label={t('challengesPage.fields.timesPerWeek')} error={err('timesPerWeek')}>
                {(fieldId, describedBy) => (
                  <input id={fieldId} type="number" inputMode="numeric" min={1} max={7} className={formStyles.input} value={input.timesPerWeek} aria-describedby={describedBy} onChange={(e) => set('timesPerWeek', Number(e.target.value))} />
                )}
              </Field>
            ) : null}
          </div>
          <Field
            label={`${t('challengesPage.fields.target')} (${t('common.optional')})`}
            error={err('target')}
            hint={derived !== null ? t('challengesPage.targetDerived', { count: derived }) : t('challengesPage.targetHint')}
          >
            {(fieldId, describedBy) => (
              <input
                id={fieldId}
                type="number"
                inputMode="numeric"
                min={1}
                max={LIMITS.target}
                className={formStyles.input}
                value={input.target ?? ''}
                placeholder={derived !== null ? String(derived) : ''}
                aria-describedby={describedBy}
                onChange={(e) => set('target', e.target.value ? Number(e.target.value) : null)}
              />
            )}
          </Field>
          <Switch label={t('challengesPage.fields.reminder')} hint={t('challengesPage.reminderHint')} checked={input.reminder.enabled} onChange={(enabled) => set('reminder', { ...input.reminder, enabled })} />
          {input.reminder.enabled ? (
            <Field label={t('challengesPage.fields.reminderTime')} error={err('reminder')}>
              {(fieldId, describedBy) => <input id={fieldId} type="time" className={formStyles.input} value={input.reminder.time} aria-describedby={describedBy} onChange={(e) => set('reminder', { ...input.reminder, time: e.target.value })} />}
            </Field>
          ) : null}
          <div className={formStyles.actions}>
            <Button type="submit" disabled={busy}>
              {id ? t('common.save') : t('challengesPage.create')}
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
