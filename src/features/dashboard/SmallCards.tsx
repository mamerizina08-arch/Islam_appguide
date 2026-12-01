import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { Card, CardLink, CheckRow, Eyebrow, ProgressBar, ProgressRing, SectionHeader, cx } from '../../components/ui';
import { formatDayMonth } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { demoChallenges, demoGoals, demoNamesChallenge } from '../../data/demo';
import { quickAccess, sections } from '../../app/navigation';
import styles from './Dashboard.module.css';

const VISIBLE_CHALLENGES = 2;

export function NamesChallengeCard() {
  const { t } = useTranslation();
  const { learned, total } = demoNamesChallenge;
  return (
    <CardLink to={sections.names.path} tone="rose" className={styles.namesCard}>
      <ProgressRing value={learned} max={total} label={t('names.ringLabel', { learned, total })} />
      <span className={styles.namesText}>
        <span className={styles.namesTitle}>{t('names.title')}</span>
        <span className={styles.namesSub}>{t('names.progress', { count: learned })}</span>
      </span>
      <span className={styles.chevronAccent}>
        <Icon name="chevron" mirrorInRtl />
      </span>
    </CardLink>
  );
}

export function ChallengesSection() {
  const { t } = useTranslation();
  const language = useLanguage();
  const visible = demoChallenges.slice(0, VISIBLE_CHALLENGES);
  return (
    <section className={styles.stack} aria-labelledby="challenges-title">
      <SectionHeader
        id="challenges-title"
        title={t('challenges.title')}
        action={demoChallenges.length > VISIBLE_CHALLENGES ? { label: t('challenges.seeAll', { count: demoChallenges.length }), to: sections.challenges.path } : undefined}
      />
      {visible.map((challenge) => (
        <CardLink key={challenge.id} to={`${sections.challenges.path}/${challenge.id}`} className={styles.challengeCard}>
          <span className={styles.challengeTop}>
            <span className={styles.challengeTitle}>{challenge.title}</span>
            <span className={styles.meta}>{t('challenges.days', { done: challenge.done, total: challenge.total })}</span>
          </span>
          <ProgressBar value={challenge.done} max={challenge.total} label={t('challenges.progressLabel', { done: challenge.done, total: challenge.total })} />
          <span className={styles.meta}>
            {t(challenge.show.kind === 'end' ? 'challenges.endsOn' : 'challenges.startedOn', { date: formatDayMonth(challenge.show.date, language) })}
          </span>
        </CardLink>
      ))}
    </section>
  );
}

export function WeekGoalsCard() {
  const { t } = useTranslation();
  // Step 2: in-memory only. Saving and weekly renewal with history arrive in step 3.
  const [goals, setGoals] = useState(demoGoals);
  const doneCount = goals.filter((goal) => goal.done).length;
  return (
    <Card as="section" className={styles.goalsCard} labelledBy="goals-title">
      <SectionHeader
        id="goals-title"
        title={t('goals.title')}
        aside={<span className={styles.meta}>{t('goals.done', { done: doneCount, total: goals.length })}</span>}
      />
      {goals.map((goal) => (
        <CheckRow
          key={goal.id}
          label={goal.title}
          checked={goal.done}
          onChange={(checked) => setGoals((current) => current.map((item) => (item.id === goal.id ? { ...item, done: checked } : item)))}
        />
      ))}
      <Link to={sections.goals.path} className={styles.addGoal}>
        <Icon name="plus" size={18} strokeWidth={1.6} />
        {t('goals.add')}
      </Link>
    </Card>
  );
}

export function QuickAccess() {
  const { t } = useTranslation();
  return (
    <section className={styles.stack} aria-labelledby="quick-title">
      <Eyebrow as="h2" id="quick-title">
        {t('quick.title')}
      </Eyebrow>
      <ul className={styles.quickGrid}>
        {quickAccess.map((section) => (
          <li key={section.id}>
            <Link to={section.path} className={styles.quickItem}>
              <span className={styles.quickIcon}>
                <Icon name={section.icon} />
              </span>
              {t(section.shortLabel ?? section.label)}
            </Link>
          </li>
        ))}
      </ul>
      <p className={cx(styles.meta)} style={{ whiteSpace: 'normal' }}>
        {t('quick.note')}
      </p>
    </section>
  );
}

export function ResumeCard() {
  const { t } = useTranslation();
  const links = [
    { to: sections.quran.path, icon: 'quran' as const, label: t('resume.quran') },
    { to: sections.prophets.path, icon: 'prophets' as const, label: t('resume.story') }
  ];
  return (
    <Card as="section" tone="beige" className={styles.resumeCard} labelledBy="resume-title">
      <Eyebrow as="h2" id="resume-title">
        {t('resume.title')}
      </Eyebrow>
      {links.map((link) => (
        <Link key={link.to} to={link.to} className={styles.resumeLink}>
          <Icon name={link.icon} size={20} />
          <span className={styles.resumeLabel}>{link.label}</span>
          <span className={styles.chevronSoft}>
            <Icon name="chevron" size={18} mirrorInRtl />
          </span>
        </Link>
      ))}
    </Card>
  );
}
