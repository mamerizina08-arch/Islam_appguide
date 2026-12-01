import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { IconButton, LatticePattern, Note, cx } from '../../components/ui';
import { formatGregorianDate, formatHijriDate } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { useFirstName } from '../../lib/useFirstName';
import { useSettings } from '../../data/settings';
import { sections } from '../../app/navigation';
import { PrayerCard } from './PrayerCard';
import { InspirationCard } from './InspirationCard';
import { ChallengesSection, NamesChallengeCard, QuickAccess, ResumeCard, WeekGoalsCard } from './SmallCards';
import uiStyles from '../../components/ui.module.css';
import styles from './Dashboard.module.css';

function Header() {
  const { t } = useTranslation();
  const language = useLanguage();
  const firstName = useFirstName();
  const hijriOffset = useSettings()?.hijriOffset ?? 0;
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const today = new Date();

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    void navigate(q ? `${sections.rubriques.path}?q=${encodeURIComponent(q)}` : sections.rubriques.path);
  };

  return (
    <header className={styles.header}>
      <div className={styles.titleBlock}>
        <p className={styles.dates}>
          <time dateTime={today.toISOString().slice(0, 10)}>{formatGregorianDate(today, language)}</time>
          <span className={styles.dateSep} aria-hidden="true">
            ·
          </span>
          <span>{formatHijriDate(today, language, hijriOffset)}</span>
        </p>
        <h1 className={cx(uiStyles.display, styles.greeting)}>
          {firstName ? (
            <>
              {t('dashboard.greeting')}{t('dashboard.greetingComma')}<br className={styles.greetingBreak} /> <span className={styles.greetingName}>{firstName}</span>
            </>
          ) : (
            t('dashboard.greeting')
          )}
        </h1>
      </div>
      <div className={styles.headerActions}>
        <IconButton icon="bell" label={t('nav.reminders')} to={sections.reminders.path} />
        <IconButton icon="settings" label={t('nav.settings')} to={sections.settings.path} />
      </div>
      <form className={styles.search} role="search" onSubmit={onSearch}>
        <Icon name="search" size={18} />
        <label htmlFor="dashboard-search" className="visually-hidden">
          {t('rubriques.searchLabel')}
        </label>
        <input id="dashboard-search" type="search" value={query} placeholder={t('rubriques.searchPlaceholder')} onChange={(event) => setQuery(event.target.value)} />
      </form>
    </header>
  );
}

export function Dashboard() {
  const { t } = useTranslation();
  return (
    <div className={styles.page}>
      <LatticePattern />
      <div className={styles.inner}>
        <Header />
        <div className={styles.layout}>
          <div className={styles.colA}>
            <div className={styles.prayer}>
              <PrayerCard />
            </div>
            <div className={styles.inspiration}>
              <InspirationCard />
            </div>
          </div>
          <div className={styles.colB}>
            <div className={styles.names}>
              <NamesChallengeCard />
            </div>
            <div className={styles.challenges}>
              <ChallengesSection />
            </div>
            <div className={styles.goals}>
              <WeekGoalsCard />
            </div>
            <div className={styles.resume}>
              <ResumeCard />
            </div>
          </div>
          <div className={styles.quick}>
            <QuickAccess />
          </div>
        </div>
        <div className={styles.demoNote}>
          <Note>{t('demo.explanation')}</Note>
        </div>
      </div>
    </div>
  );
}
