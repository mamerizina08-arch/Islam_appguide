import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/Icon';
import { Card, CardLink, Note, cx } from '../components/ui';
import { sections, type Section } from '../app/navigation';
import { demoChallenges } from '../data/demo';
import uiStyles from '../components/ui.module.css';
import styles from './pages.module.css';

function BackLink() {
  const { t } = useTranslation();
  return (
    <Link to={sections.rubriques.path} className={styles.back}>
      <Icon name="back" size={18} strokeWidth={1.6} mirrorInRtl />
      {t('section.back')}
    </Link>
  );
}

/**
 * Placeholder for sections that are not built yet (step 3 and 4).
 * Honest by design: it says what the section will contain and when.
 */
export function SectionPage({ section, title }: { section: Section; title?: string }) {
  const { t } = useTranslation();
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <BackLink />
        <div className={styles.sectionHero}>
          <span className={styles.heroIcon}>
            <Icon name={section.icon} size={26} />
          </span>
          <h1 className={cx(uiStyles.display, styles.title)}>{title ?? t(section.label)}</h1>
          {section.intro ? <p className={styles.intro}>{t(section.intro)}</p> : null}
        </div>
        <Card className={styles.comingCard}>
          <Note>{t('section.stepNote')}</Note>
        </Card>
      </div>
    </div>
  );
}

export function ChallengeDetailPage() {
  const { id } = useParams();
  const challenge = demoChallenges.find((item) => item.id === id);
  return <SectionPage section={{ ...sections.challenges, intro: 'section.intro.challengeDetail' }} title={challenge?.title} />;
}

export function DhikrDouasPage() {
  const { t } = useTranslation();
  const items = [sections.invocations, sections.dhikr];
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.titleBlock}>
          <h1 className={cx(uiStyles.display, styles.title)}>{t('nav.dhikrDouas')}</h1>
          <p className={styles.intro}>{t('section.intro.dhikrDouas')}</p>
        </div>
        <div className={styles.hubGrid}>
          {items.map((item) => (
            <CardLink key={item.id} to={item.path} className={styles.hubCard}>
              <span className={styles.heroIcon}>
                <Icon name={item.icon} size={24} />
              </span>
              <span className={styles.hubTitle}>{t(item.label)}</span>
              <span className={styles.intro}>{t(item.intro)}</span>
            </CardLink>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <h1 className={cx(uiStyles.display, styles.title)}>{t('notFound.title')}</h1>
        <Link to="/" className={styles.back}>
          <Icon name="back" size={18} strokeWidth={1.6} mirrorInRtl />
          {t('notFound.back')}
        </Link>
      </div>
    </div>
  );
}
