import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Page } from '../../components/forms';
import { Button, Card, Eyebrow, Note } from '../../components/ui';
import { addDays } from '../../lib/days';
import { sections } from '../../app/navigation';
import { useCurrentWeek } from '../goals/store';
import { useWeekRange } from '../goals/GoalsPage';
import { useReview } from './review';
import styles from './review.module.css';

export function ReviewPage() {
  const { t } = useTranslation();
  const current = useCurrentWeek();
  const [weeksBack, setWeeksBack] = useState(0);
  const week = current ? addDays(current, -7 * weeksBack) : undefined;
  const review = useReview(week);
  const weekRange = useWeekRange();

  return (
    <Page title={t('nav.review')} subtitle={t('reviewPage.private')} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      <div className={styles.toolbar}>
        <Eyebrow as="h2">{week ? weekRange(week) : ''}</Eyebrow>
        <div className={styles.nav}>
          <Button variant="secondary" onClick={() => setWeeksBack((n) => n + 1)}>
            {t('reviewPage.previous')}
          </Button>
          <Button variant="secondary" onClick={() => setWeeksBack((n) => Math.max(0, n - 1))} disabled={weeksBack === 0}>
            {t('reviewPage.next')}
          </Button>
        </div>
      </div>

      {review ? (
        <>
          <Card>
            <p className={styles.message}>{t(review.hasActivity ? 'reviewPage.messageActive' : 'reviewPage.messageQuiet')}</p>
          </Card>
          <div className={styles.grid}>
            <Card className={styles.tile}>
              <span className={styles.value}>{review.prayers.total}</span>
              <span className={styles.label}>{t('reviewPage.prayers', { count: review.prayers.total })}</span>
              {review.prayers.days > 0 ? <span className={styles.detail}>{t('reviewPage.overDays', { count: review.prayers.days })}</span> : null}
            </Card>
            <Card className={styles.tile}>
              <span className={styles.value}>{review.dhikr.total}</span>
              <span className={styles.label}>{t('reviewPage.dhikr', { count: review.dhikr.total })}</span>
              {review.dhikr.days > 0 ? <span className={styles.detail}>{t('reviewPage.overDays', { count: review.dhikr.days })}</span> : null}
            </Card>
            <Card className={styles.tile}>
              <span className={styles.value}>{review.challenges.checkIns}</span>
              <span className={styles.label}>{t('reviewPage.challenges', { count: review.challenges.checkIns })}</span>
              {review.challenges.titles.length ? <span className={styles.detail}>{review.challenges.titles.join(' · ')}</span> : null}
            </Card>
            <Card className={styles.tile}>
              <span className={styles.value}>{review.goals.done}</span>
              <span className={styles.label}>{t('reviewPage.goals', { count: review.goals.done })}</span>
            </Card>
            <Card className={styles.tile}>
              <span className={styles.value}>{review.writings.total}</span>
              <span className={styles.label}>{t('reviewPage.writings', { count: review.writings.total })}</span>
              {review.writings.total ? (
                <span className={styles.detail}>
                  {Object.entries(review.writings.byKind)
                    .map(([kind, count]) => `${t(`mySpace.kinds.${kind}`)} · ${count}`)
                    .join(' — ')}
                </span>
              ) : null}
            </Card>
            {review.ramadan ? (
              <Card className={styles.tile}>
                <span className={styles.value}>{review.ramadan.fasted}</span>
                <span className={styles.label}>{t('ramadan.fastedDays', { count: review.ramadan.fasted })}</span>
                {review.ramadan.nights ? <span className={styles.detail}>{t('reviewPage.nights', { count: review.ramadan.nights })}</span> : null}
              </Card>
            ) : null}
          </div>
          <Card>
            <Eyebrow as="h2">{t('reviewPage.learningTitle')}</Eyebrow>
            <Note>{t('reviewPage.learningNote')}</Note>
          </Card>
          <Note>{t('reviewPage.kindNote')}</Note>
        </>
      ) : null}
    </Page>
  );
}
