import { useTranslation } from 'react-i18next';
import { CardLink, ProgressBar, cx } from '../../components/ui';
import { formatDayMonth } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { effectiveTarget } from './model';
import type { ChallengeView } from './store';
import styles from './challenges.module.css';

export function useProgressLabel() {
  const { t } = useTranslation();
  return ({ challenge, progress }: Pick<ChallengeView, 'challenge' | 'progress'>) => {
    const target = effectiveTarget(challenge);
    if (target === null) return t('challengesPage.progressFree', { count: progress });
    return challenge.frequency === 'daily' ? t('challenges.days', { done: progress, total: target }) : t('challengesPage.progressOf', { done: progress, total: target });
  };
}

export function useDateLine() {
  const { t } = useTranslation();
  const language = useLanguage();
  return ({ challenge, status }: Pick<ChallengeView, 'challenge' | 'status'>) => {
    if (status === 'upcoming') return t('challengesPage.startsOn', { date: formatDayMonth(challenge.startDate, language) });
    if (challenge.endDate) return t('challenges.endsOn', { date: formatDayMonth(challenge.endDate, language) });
    return t('challenges.startedOn', { date: formatDayMonth(challenge.startDate, language) });
  };
}

export function StatusChip({ status }: { status: ChallengeView['status'] }) {
  const { t } = useTranslation();
  return <span className={cx(styles.status, styles[`status_${status}`])}>{t(`challengesPage.status.${status}`)}</span>;
}

export function ChallengeCard({ view, showStatus = false }: { view: ChallengeView; showStatus?: boolean }) {
  const { t } = useTranslation();
  const progressLabel = useProgressLabel();
  const dateLine = useDateLine();
  const target = effectiveTarget(view.challenge);
  return (
    <CardLink to={`/defis/${view.challenge.id}`} className={styles.card}>
      <span className={styles.top}>
        <span className={styles.title}>{view.challenge.title}</span>
        <span className={styles.meta}>{progressLabel(view)}</span>
      </span>
      {target !== null ? <ProgressBar value={Math.min(view.progress, target)} max={target} label={t('challengesPage.progressAria', { label: progressLabel(view) })} /> : null}
      <span className={styles.metaRow}>
        <span className={styles.meta}>{dateLine(view)}</span>
        {showStatus ? <StatusChip status={view.status} /> : null}
      </span>
    </CardLink>
  );
}
