import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LinkButton, Page } from '../../components/forms';
import { Card, Note } from '../../components/ui';
import { useLanguage } from '../../lib/useLanguage';
import { recordHistory } from '../library/store';
import { useQuran } from './useQuran';
import { TanzilCredit, TranslationCredit } from './TranslationCredit';
import styles from './quran.module.css';

export function SurahPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const sura = Number(useParams().sura);
  const { data, error } = useQuran();
  const valid = Number.isInteger(sura) && sura >= 1 && sura <= 114;

  useEffect(() => {
    if (valid) void recordHistory(`quran:${sura}:1`);
  }, [sura, valid]);

  if (!valid) {
    return (
      <Page title={t('quran.notFound')} back={{ to: '/coran', label: t('nav.quran') }}>
        <LinkButton to="/coran">{t('nav.quran')}</LinkButton>
      </Page>
    );
  }
  if (error) return <Page title={t('nav.quran')} back={{ to: '/coran', label: t('nav.quran') }}><Note>{t('quran.loadError')}</Note></Page>;
  if (!data) return null;

  const meta = data.surahs[sura - 1]!;
  const verses = data.text.suras[sura - 1]!;
  const translated = data.translation?.suras[sura - 1];

  return (
    <Page
      title={language === 'ar' ? meta.name.ar : `${meta.number}. ${meta.name[language]}`}
      subtitle={
        <>
          <span lang="ar" dir="rtl" className={styles.arabicName}>
            {meta.name.ar}
          </span>{' '}
          · {t('quran.ayahCount', { count: meta.ayahs })}
        </>
      }
      back={{ to: '/coran', label: t('nav.quran') }}
    >
      <Card>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {verses.map((verse, index) => {
            const aya = index + 1;
            const tr = translated?.[index];
            return (
              <li key={aya} id={`v${aya}`} className={styles.verse}>
                <div className={styles.verseHead}>
                  <span className={styles.ref}>{t('quran.refShort', { sura, aya })}</span>
                  <Link to={`/coran/${sura}/${aya}`} className={styles.verseLink} aria-label={t('quran.openVerseAria', { sura, aya })}>
                    {t('quran.openVerse')}
                  </Link>
                </div>
                <p className={styles.quran} lang="ar" dir="rtl">
                  {verse}
                </p>
                {tr ? <p className={styles.translation}>{tr[0]}</p> : null}
              </li>
            );
          })}
        </ol>
        {data.translation ? <TranslationCredit translation={data.translation} /> : null}
        <TanzilCredit />
      </Card>
      <div className={styles.pager}>
        {sura > 1 ? <LinkButton to={`/coran/${sura - 1}`} variant="secondary">{t('quran.previousSurah')}</LinkButton> : <span />}
        {sura < 114 ? <LinkButton to={`/coran/${sura + 1}`} variant="secondary">{t('quran.nextSurah')}</LinkButton> : <span />}
      </div>
    </Page>
  );
}
