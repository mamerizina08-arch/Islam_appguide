import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/Icon';
import { Eyebrow, cx } from '../components/ui';
import { isPathActive, rail, sidebar, tabBar, type Section } from './navigation';
import { readConfig } from '../features/account/config';
import { SessionNotice } from '../features/deploy/SessionNotice';
import styles from './AppShell.module.css';

function navClass(base: string | undefined, active: string | undefined) {
  return ({ isActive }: { isActive: boolean }) => cx(base, isActive && active);
}

function TabBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <nav className={styles.tabBar} aria-label={t('nav.mainLabel')}>
      {tabBar.map(({ section, matches }) => {
        const active = isPathActive(pathname, matches);
        return (
          <Link
            key={section.id}
            to={section.path}
            className={cx(styles.tab, active && styles.tabActive)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={section.icon} />
            {t(section.label)}
          </Link>
        );
      })}
    </nav>
  );
}

function RailItem({ section }: { section: Section }) {
  const { t } = useTranslation();
  return (
    <NavLink to={section.path} end={section.path === '/'} className={navClass(styles.railItem, styles.railActive)}>
      <Icon name={section.icon} />
      {t(section.shortLabel ?? section.label)}
    </NavLink>
  );
}

function Rail() {
  const { t } = useTranslation();
  return (
    <nav className={styles.rail} aria-label={t('nav.mainLabel')}>
      {rail.main.map((section) => (
        <RailItem key={section.id} section={section} />
      ))}
      <div className={styles.railSpacer} />
      {rail.bottom.map((section) => (
        <RailItem key={section.id} section={section} />
      ))}
    </nav>
  );
}

function Sidebar() {
  const { t } = useTranslation();
  return (
    <nav className={styles.sidebar} aria-label={t('nav.mainLabel')}>
      <Link to="/" className={styles.brand}>
        {t('app.name')}
      </Link>
      {sidebar.map((group, index) => (
        <div key={group.title ?? index} className={styles.group}>
          {group.title ? (
            <div className={styles.groupTitle}>
              <Eyebrow>{t(group.title)}</Eyebrow>
            </div>
          ) : null}
          {group.items.map((section) => (
            <NavLink key={section.id} to={section.path} end={section.path === '/'} className={navClass(styles.sideItem, styles.sideActive)}>
              <Icon name={section.icon} size={20} />
              {t(section.sidebarLabel ?? section.label)}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function AppShell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Synchronisation runs only if a project is configured (and, inside, only once enabled after the safety checks).
  useEffect(() => {
    if (!readConfig()) return;
    void import('../features/account/syncManager').then(({ startSyncManager }) => startSyncManager());
  }, []);

  // On navigation: back to the top, and move focus to the new page for screen readers.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={styles.shell}>
      <a href="#contenu" className="skip-link">
        {t('a11y.skip')}
      </a>
      <Sidebar />
      <Rail />
      <main id="contenu" ref={mainRef} tabIndex={-1} className={styles.main} style={{ outline: 'none' }}>
        <SessionNotice />
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <TabBar />
    </div>
  );
}
