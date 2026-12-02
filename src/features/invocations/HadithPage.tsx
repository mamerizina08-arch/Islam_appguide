import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LinkButton, Page } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Card, Eyebrow, Note, SourceTag, TagRow, cx } from '../../components/ui';
import { arabicText, hadithFor } from '../../content/hadith';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import { useOptimisticValue } from '../../lib/useOptimistic';
import { recordHistory, toggleMark, useMark } from '../library/store';
import quranStyles from '../quran/quran.module.css';
import styles from './invocations.module.css';

function FavoriteToggle({ id }: { id: string }) {
  const { t } = useTranslation();
  const stored = useMark('hadith', id);
  const [on, setOn] = useOptimisticValue(Boolean(stored));
  return (
    <button
      type="button"
      className={cx(quranStyles.toggle, on && quranStyles.toggleOn)}
      aria-pressed={on}
      onClick={() => {
        setOn(!on);
        void toggleMark('hadith', id, !on);
      }}
    >
      <Icon name="names" size={18} />
      {on ? t('quran.favorite') : t('quran.addFavorite')}
    </button>
  );
}

export function HadithPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const fromParam = params.get('from');
  // Only internal paths are accepted as a return target.
  const back = fromParam && /^\/[a-z0-9/_-]*$/i.test(fromParam) ? { to: fromParam, label: t('common.back') } : { to: '/invocations', label: t('nav.invocationsLong') };
  const { data, error } = useAsync(() => hadithFor(id, language), [id, language]);

  useEffect(() => {
    if (data) void recordHistory(`hadith:${id}`);
  }, [data, id]);

  if (error) return <Page title={t('nav.invocationsLong')} back={back}><Note>{t('quran.loadError')}</Note></Page>;
  if (data === undefined) return null;
  if (data === null) {
    return (
      <Page title={t('invocations.notFound')} back={back}>
        <LinkButton to="/invocations">{t('nav.invocationsLong')}</LinkButton>
      </Page>
    );
  }

  const { hadith, file, translated } = data;
  const isArabicFile = file.language === 'ar';
  const arabic = arabicText(hadith, file);

  return (
    <Page title={hadith.title} back={back}>
      <TagRow>
        <SourceTag kind="hadith">{t('invocations.tag')}</SourceTag>
      </TagRow>
      {!translated ? <Note>{t('invocations.noTranslation')}</Note> : null}

      {arabic ? (
        <Card as="section" className={styles.section} labelledBy="h-ar">
          <Eyebrow as="h2" id="h-ar">
            {t('invocations.arabic')}
          </Eyebrow>
          <p className={styles.arabic} lang="ar" dir="rtl">
            {arabic}
          </p>
        </Card>
      ) : null}

      {!isArabicFile ? (
        <Card as="section" className={styles.section} labelledBy="h-tr">
          <Eyebrow as="h2" id="h-tr">
            {t('invocations.translation')}
          </Eyebrow>
          <p className={styles.text}>{hadith.hadith_text}</p>
        </Card>
      ) : null}

      <Card as="section" className={styles.section} labelledBy="h-auth">
        <Eyebrow as="h2" id="h-auth">
          {t('invocations.authTitle')}
        </Eyebrow>
        <p className={styles.text}>
          <strong>{t('invocations.grade')}</strong> {hadith.grade}
        </p>
        <p className={styles.text}>
          <strong>{t('invocations.takhrij')}</strong> {hadith.takhrij}
        </p>
        <Note>{t('invocations.gradeNotice')}</Note>
      </Card>

      {hadith.explanation ? (
        <Card as="section" className={styles.section} labelledBy="h-exp">
          <Eyebrow as="h2" id="h-exp">
            {t('invocations.explanation')}
          </Eyebrow>
          <p className={styles.text} dir={isArabicFile ? 'rtl' : undefined}>
            {hadith.explanation}
          </p>
          {hadith.benefits ? (
            <>
              <h3 className={quranStyles.surahName}>{t('invocations.benefits')}</h3>
              <p className={styles.text} dir={isArabicFile ? 'rtl' : undefined}>
                {hadith.benefits}
              </p>
            </>
          ) : null}
          <Note>{t('invocations.explanationNotice')}</Note>
        </Card>
      ) : null}

      <Card as="section" className={styles.section} labelledBy="h-more">
        <Eyebrow as="h2" id="h-more">
          {t('invocations.pronunciation')}
        </Eyebrow>
        <p className={quranStyles.unavailable}>{t('invocations.transliterationNA')}</p>
        <p className={quranStyles.unavailable}>{t('invocations.audioNA')}</p>
      </Card>

      <div className={quranStyles.actions}>
        <FavoriteToggle id={id} />
      </div>
      <p className={quranStyles.credit}>
        {t('invocations.credit', { version: file.version, language: file.language })}{' '}
        <a href={hadith.link} target="_blank" rel="noreferrer noopener">
          {t('invocations.viewSource')}
        </a>
      </p>
    </Page>
  );
}
