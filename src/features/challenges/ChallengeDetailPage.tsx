import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Field, LinkButton, Page, formStyles } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Button, Card, Eyebrow, Note, ProgressBar, cx } from '../../components/ui';
import { formatCalendarDay, formatDayMonth } from '../../lib/dates';
import { todayIso } from '../../lib/days';
import { useLanguage } from '../../lib/useLanguage';
import { useOptimisticValue } from '../../lib/useOptimistic';
import { canLog, durationDays, effectiveTarget, type ManualState } from './model';
import { deleteChallenge, setChallengeCount, updateChallenge, useChallengeView } from './store';
import { StatusChip, useDateLine, useProgressLabel } from './ChallengeCard';
import styles from './challenges.module.css';

type Pending = 'abandon' | 'delete' | null;

export function ChallengeDetailPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams();
  const view = useChallengeView(id);
  const progressLabel = useProgressLabel();
  const dateLine = useDateLine();
  const [pending, setPending] = useState<Pending>(null);
  const [otherDay, setOtherDay] = useState('');
  const today = todayIso();
  const storedToday = view?.logs.find((log) => log.date === today)?.count ?? 0;
  const [todayCount, setTodayCount] = useOptimisticValue(storedToday);

  if (view === undefined) return null;
  if (view === null) {
    return (
      <Page title={t('challengesPage.notFound')} back={{ to: '/defis', label: t('challenges.titleShort') }}>
        <LinkButton to="/defis">{t('challengesPage.backToList')}</LinkButton>
      </Page>
    );
  }

  const { challenge, progress, status, logs } = view;
  const target = effectiveTarget(challenge);
  const days = durationDays(challenge);
  const logToday = (count: number) => {
    setTodayCount(Math.max(0, count));
    void setChallengeCount(challenge.id, today, count);
  };
  const loggable = canLog(challenge, status, today, today);
  const setState = (state: ManualState) => void updateChallenge(challenge.id, { state });

  const frequencyText =
    challenge.frequency === 'weekly' ? t('challengesPage.frequency.weeklyCount', { count: challenge.timesPerWeek }) : t(`challengesPage.frequency.${challenge.frequency}`);

  const logOtherDay = () => {
    if (!otherDay || !canLog(challenge, status, otherDay, today)) return;
    const existing = logs.find((log) => log.date === otherDay)?.count ?? 0;
    void setChallengeCount(challenge.id, otherDay, challenge.frequency === 'free' ? existing + 1 : 1);
    setOtherDay('');
  };

  return (
    <Page title={challenge.title} subtitle={<StatusChip status={status} />} back={{ to: '/defis', label: t('challenges.titleShort') }}>
      <Card as="section" className={styles.detail} labelledBy="challenge-progress">
        <Eyebrow as="h2" id="challenge-progress">
          {t('challengesPage.progress')}
        </Eyebrow>
        <p className={styles.big}>{progressLabel(view)}</p>
        {target !== null ? <ProgressBar value={Math.min(progress, target)} max={target} label={t('challengesPage.progressAria', { label: progressLabel(view) })} /> : null}
        <Note>{dateLine(view)}</Note>

        {loggable ? (
          challenge.frequency === 'free' ? (
            <div className={styles.stepper}>
              <button type="button" className={styles.stepButton} aria-label={t('challengesPage.minusToday')} disabled={todayCount === 0} onClick={() => logToday(todayCount - 1)}>
                −
              </button>
              <span>{t('challengesPage.todayCount', { count: todayCount })}</span>
              <button type="button" className={styles.stepButton} aria-label={t('challengesPage.plusToday')} onClick={() => logToday(todayCount + 1)}>
                +
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                className={cx(styles.logButton, todayCount > 0 && styles.logButtonDone)}
                aria-pressed={todayCount > 0}
                onClick={() => logToday(todayCount > 0 ? 0 : 1)}
              >
                {todayCount > 0 ? <Icon name="check" size={18} strokeWidth={2} /> : null}
                {t(todayCount > 0 ? 'challengesPage.doneToday' : 'challengesPage.markToday')}
              </button>
            </div>
          )
        ) : (
          <Note>{t(`challengesPage.notLoggable.${status}`)}</Note>
        )}

        {status === 'ongoing' ? (
          <div className={styles.otherDay}>
            <Field label={t('challengesPage.otherDay')}>
              {(fieldId) => <input id={fieldId} type="date" className={formStyles.input} value={otherDay} min={challenge.startDate} max={challenge.endDate && challenge.endDate < today ? challenge.endDate : today} onChange={(e) => setOtherDay(e.target.value)} />}
            </Field>
            <Button variant="secondary" onClick={logOtherDay} disabled={!otherDay || !canLog(challenge, status, otherDay, today)}>
              {t('challengesPage.markThatDay')}
            </Button>
          </div>
        ) : null}
      </Card>

      <Card as="section" className={styles.detail} labelledBy="challenge-details">
        <Eyebrow as="h2" id="challenge-details">
          {t('challengesPage.details')}
        </Eyebrow>
        {challenge.description ? <p className={styles.description}>{challenge.description}</p> : null}
        <dl className={styles.facts}>
          <div>
            <dt>{t('challengesPage.fields.startDate')}</dt>
            <dd>{formatDayMonth(challenge.startDate, language)}</dd>
          </div>
          <div>
            <dt>{t('challengesPage.fields.endDate')}</dt>
            <dd>{challenge.endDate ? formatDayMonth(challenge.endDate, language) : t('challengesPage.noEndShort')}</dd>
          </div>
          <div>
            <dt>{t('challengesPage.fields.duration')}</dt>
            <dd>{days ? t('challengesPage.duration', { count: days }) : '—'}</dd>
          </div>
          <div>
            <dt>{t('challengesPage.fields.frequency')}</dt>
            <dd>{frequencyText}</dd>
          </div>
          <div>
            <dt>{t('challengesPage.fields.target')}</dt>
            <dd>{target !== null ? target : '—'}</dd>
          </div>
          <div>
            <dt>{t('challengesPage.fields.reminder')}</dt>
            <dd>{challenge.reminder.enabled ? challenge.reminder.time : t('challengesPage.reminderOff')}</dd>
          </div>
        </dl>
        {challenge.reminder.enabled ? <Note>{t('challengesPage.reminderHint')}</Note> : null}
      </Card>

      {logs.length > 0 ? (
        <Card as="section" className={styles.detail} labelledBy="challenge-history">
          <Eyebrow as="h2" id="challenge-history">
            {t('challengesPage.history')}
          </Eyebrow>
          <ul className={styles.history}>
            {logs.map((log) => (
              <li key={log.id}>
                <span>
                  {formatCalendarDay(log.date, language)}
                  {challenge.frequency === 'free' && log.count > 1 ? ` · ×${log.count}` : ''}
                </span>
                <button type="button" className={styles.remove} aria-label={t('challengesPage.removeDay', { date: formatCalendarDay(log.date, language) })} onClick={() => void setChallengeCount(challenge.id, log.date, 0)}>
                  {t('common.delete')}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card as="section" className={styles.detail} labelledBy="challenge-actions">
        <Eyebrow as="h2" id="challenge-actions">
          {t('challengesPage.actions')}
        </Eyebrow>
        <div className={formStyles.actions}>
          <LinkButton to={`/defis/${challenge.id}/modifier`} variant="secondary">
            {t('common.edit')}
          </LinkButton>
          {status === 'ongoing' || status === 'upcoming' ? (
            <Button variant="secondary" onClick={() => setState('paused')}>
              {t('challengesPage.pause')}
            </Button>
          ) : null}
          {status === 'paused' || status === 'abandoned' || (status === 'completed' && challenge.state === 'completed') ? (
            <Button variant="secondary" onClick={() => setState('active')}>
              {t('challengesPage.resume')}
            </Button>
          ) : null}
          {status === 'ongoing' ? (
            <Button variant="secondary" onClick={() => setState('completed')}>
              {t('challengesPage.markCompleted')}
            </Button>
          ) : null}
          {status !== 'abandoned' && status !== 'completed' ? (
            <Button variant="ghost" onClick={() => setPending('abandon')}>
              {t('challengesPage.abandon')}
            </Button>
          ) : null}
          <Button variant="ghost" tone="danger" onClick={() => setPending('delete')}>
            {t('common.delete')}
          </Button>
        </div>
        <Note>{t('challengesPage.kindNote')}</Note>
      </Card>

      <ConfirmDialog
        open={pending === 'abandon'}
        title={t('challengesPage.abandonTitle')}
        confirmLabel={t('challengesPage.abandon')}
        onClose={() => setPending(null)}
        onConfirm={() => {
          setState('abandoned');
          setPending(null);
        }}
      >
        <p>{t('challengesPage.abandonText')}</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={pending === 'delete'}
        title={t('challengesPage.deleteTitle')}
        confirmLabel={t('common.delete')}
        tone="danger"
        onClose={() => setPending(null)}
        onConfirm={() => {
          void deleteChallenge(challenge.id).then(() => navigate('/defis', { replace: true }));
        }}
      >
        <p>{t('challengesPage.deleteText')}</p>
      </ConfirmDialog>
    </Page>
  );
}
