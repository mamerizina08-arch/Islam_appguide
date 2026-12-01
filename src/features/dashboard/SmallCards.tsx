import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { Card, CardLink, CheckRow, Eyebrow, ProgressRing, SectionHeader, cx } from '../../components/ui';
import { demoNamesChallenge } from '../../data/demo';
import { updateGoal, useCurrentWeek, useGoals } from '../goals/store';
import { useChallengeViews } from '../challenges/store';
import { ChallengeCard } from '../challenges/ChallengeCard';
import { sections, type SectionId } from '../../app/navigation';
import { DEFAULT_QUICK_ACCESS, useSettings } from '../../data/settings';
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
  const views = useChallengeViews();
  const ongoing = (views ?? []).filter((view) => view.status === 'ongoing');
  const visible = ongoing.slice(0, VISIBLE_CHALLENGES);
  return (
    <section className={styles.stack} aria-labelledby="challenges-title">
      <SectionHeader
        id="challenges-title"
        title={t('challenges.title')}
        action={
          views && views.length > 0
            ? { label: ongoing.length > VISIBLE_CHALLENGES ? t('challenges.seeAll', { count: ongoing.length }) : t('challenges.seeAllMine'), to: sections.challenges.path }
            : undefined
        }
      />
      {views && ongoing.length === 0 ? (
        <Card className={styles.challengeCard}>
          <p className={styles.meta} style={{ whiteSpace: 'normal' }}>
            {t('challenges.empty')}
          </p>
          <Link to="/defis/nouveau" className={styles.addGoal}>
            <Icon name="plus" size={18} strokeWidth={1.6} />
            {t('challenges.create')}
          </Link>
        </Card>
      ) : null}
      {visible.map((view) => (
        <ChallengeCard key={view.challenge.id} view={view} />
      ))}
    </section>
  );
}

export function WeekGoalsCard() {
  const { t } = useTranslation();
  const week = useCurrentWeek();
  const goals = useGoals(week);
  const doneCount = (goals ?? []).filter((goal) => goal.done).length;
  return (
    <Card as="section" className={styles.goalsCard} labelledBy="goals-title">
      <SectionHeader
        id="goals-title"
        title={t('goals.title')}
        aside={goals && goals.length > 0 ? <span className={styles.meta}>{t('goals.done', { done: doneCount, total: goals.length })}</span> : undefined}
      />
      {goals && goals.length === 0 ? (
        <p className={styles.meta} style={{ whiteSpace: 'normal' }}>
          {t('goalsPage.dashboardEmpty')}
        </p>
      ) : null}
      {(goals ?? []).map((goal) => (
        <CheckRow key={goal.id} label={goal.title} checked={goal.done} onChange={(checked) => void updateGoal(goal.id, { done: checked })} />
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
  const chosen = useSettings()?.quickAccess ?? DEFAULT_QUICK_ACCESS;
  const items = chosen.map((id) => sections[id as SectionId]).filter(Boolean);
  return (
    <section className={styles.stack} aria-labelledby="quick-title">
      <Eyebrow as="h2" id="quick-title">
        {t('quick.title')}
      </Eyebrow>
      <ul className={styles.quickGrid}>
        {items.map((section) => (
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
        <Link to="/parametres#acces-rapides">{t('quick.note')}</Link>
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
