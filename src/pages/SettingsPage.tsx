import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Card, Chip, Eyebrow, Note, cx } from '../components/ui';
import { SUPPORTED_LANGUAGES, setLanguage } from '../i18n';
import { useLanguage } from '../lib/useLanguage';
import { WEEK_START_OPTIONS, updateSettings, useSettings } from '../data/settings';
import { DataSection } from './DataSection';
import { THEME_OPTIONS, setThemePreference, useThemePreference } from '../lib/theme';
import uiStyles from '../components/ui.module.css';
import styles from './pages.module.css';

export function SettingsPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const settings = useSettings();
  const theme = useThemePreference();
  // Local draft keeps typing smooth; each change is saved to the device database.
  const [draft, setDraft] = useState<string | null>(null);
  const firstName = draft ?? settings?.firstName ?? '';
  // While typing, the field shows exactly what is typed (never a late database value, which could
  // drop letters). When leaving the field, it follows the database again, so an import or a
  // deletion made afterwards shows up immediately.

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <h1 className={cx(uiStyles.display, styles.title)}>{t('settings.title')}</h1>

        <Card as="section" className={styles.settingsCard} labelledBy="settings-language">
          <div className={styles.field}>
            <Eyebrow as="h2" id="settings-language">
              {t('settings.language')}
            </Eyebrow>
            <div className={styles.languageOptions} role="group" aria-labelledby="settings-language">
              {SUPPORTED_LANGUAGES.map((code) => (
                <Chip key={code} selected={code === language} onClick={() => setLanguage(code)}>
                  <span lang={code} dir={code === 'ar' ? 'rtl' : 'ltr'}>
                    {t(`languages.${code}`)}
                  </span>
                </Chip>
              ))}
            </div>
            <Note>{t('settings.languageHelp')}</Note>
          </div>

          <div className={styles.field}>
            <h3 id="settings-appearance" className={styles.fieldLabel}>
              {t('settings.appearance')}
            </h3>
            <div className={styles.languageOptions} role="group" aria-labelledby="settings-appearance">
              {THEME_OPTIONS.map((option) => (
                <Chip key={option} selected={option === theme} onClick={() => setThemePreference(option)}>
                  {t(`settings.theme.${option}`)}
                </Chip>
              ))}
            </div>
            <Note>{t('settings.appearanceHelp')}</Note>
          </div>

          <div className={styles.field}>
            <label htmlFor="settings-week-start" className={styles.fieldLabel}>
              {t('settings.weekStart')}
            </label>
            <select id="settings-week-start" className={styles.input} value={settings?.weekStartsOn ?? 1} onChange={(event) => void updateSettings({ weekStartsOn: Number(event.target.value) })}>
              {WEEK_START_OPTIONS.map((day) => (
                <option key={day} value={day}>
                  {t(`settings.weekdays.${day}`)}
                </option>
              ))}
            </select>
            <Note>{t('settings.weekStartHelp')}</Note>
          </div>

          <div className={styles.field}>
            <label htmlFor="settings-first-name" className={styles.fieldLabel}>
              {t('settings.firstName')}
            </label>
            <input
              id="settings-first-name"
              className={styles.input}
              type="text"
              autoComplete="given-name"
              maxLength={40}
              value={firstName}
              onBlur={() => setDraft(null)}
              onChange={(event) => {
                setDraft(event.target.value);
                void updateSettings({ firstName: event.target.value.slice(0, 40) });
              }}
            />
            <Note>{t('settings.firstNameHelp')}</Note>
          </div>
        </Card>

        <Card as="section" className={styles.settingsCard} labelledBy="settings-prayers">
          <Eyebrow as="h2" id="settings-prayers">
            {t('settings.prayerSettings')}
          </Eyebrow>
          <Note>{t('settings.prayerSettingsNote')}</Note>
          <Link to="/prieres/reglages" className={styles.back}>
            {t('settings.prayerSettingsOpen')}
          </Link>
        </Card>

        <DataSection />
      </div>
    </div>
  );
}
