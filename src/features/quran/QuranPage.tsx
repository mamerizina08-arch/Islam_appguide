import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Page } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Card, CardLink, Eyebrow, Note } from '../../components/ui';
import { loadSearchText, normalizeArabic, normalizeLatin } from '../../content/quran';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { useLastQuranRead } from '../library/store';
import { useQuran } from './useQuran';
import pageStyles from '../../pages/pages.module.css';
import styles from './quran.module.css';

const MAX_RESULTS = 40;

export function QuranPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { data, error } = useQuran();
  const last = useLastQuranRead();
  const [query, setQuery] = useState('');
  const q = query.trim();
  const search = useAsync(() => (q.length >= 3 ? loadSearchText() : Promise.resolve(null)), [q.length >= 3]);

  const surahMatches = useMemo(() => {
    if (!data) return [];
    const needle = normalizeLatin(q);
    if (!needle) return data.surahs;
    return data.surahs.filter(
      (s) => String(s.number) === needle || normalizeLatin(`${s.name.fr} ${s.name.en}`).includes(needle) || normalizeArabic(s.name.ar).includes(normalizeArabic(q))
    );
  }, [data, q]);

  const verseMatches = useMemo(() => {
    if (!data || !search.data || q.length < 3) return [];
    const arabic = /[؀-ۿ]/.test(q);
    const needle = arabic ? normalizeArabic(q) : normalizeLatin(q);
    const results: Array<{ sura: number; aya: number }> = [];
    for (let s = 0; s < 114 && results.length < MAX_RESULTS; s += 1) {
      const verses = arabic ? search.data.suras[s]! : (data.translation?.suras[s] ?? []).map((v) => v[0]);
      for (let a = 0; a < verses.length && results.length < MAX_RESULTS; a += 1) {
        const hay = arabic ? normalizeArabic(verses[a]!) : normalizeLatin(verses[a]!);
        if (hay.includes(needle)) results.push({ sura: s + 1, aya: a + 1 });
      }
    }
    return results;
  }, [data, search.data, q]);

  return (
    <Page title={t('nav.quran')} subtitle={t('quran.intro')} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      {error ? <Note>{t('quran.loadError')}</Note> : null}
      {last && data ? (
        <CardLink to={`/coran/${last.ref.split(':')[1]}/${last.ref.split(':')[2]}`} tone="rose" className={styles.resume}>
          <Icon name="quran" />
          <span className={styles.surahText}>
            <span className={styles.surahName}>{t('quran.resume')}</span>
            <span className={styles.meta}>
              {t('quran.refLong', { surah: data.surahs[Number(last.ref.split(':')[1]) - 1]?.name[language] ?? '', sura: last.ref.split(':')[1], aya: last.ref.split(':')[2] })}
            </span>
          </span>
        </CardLink>
      ) : null}

      <div className={pageStyles.search} role="search">
        <Icon name="search" size={19} />
        <label htmlFor="quran-search" className="visually-hidden">
          {t('quran.search')}
        </label>
        <input id="quran-search" type="search" value={query} placeholder={t('quran.searchPlaceholder')} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {verseMatches.length > 0 ? (
        <Card as="section" className={styles.section} labelledBy="quran-results">
          <Eyebrow as="h2" id="quran-results">
            {t('quran.verseResults', { count: verseMatches.length })}
          </Eyebrow>
          <div className={styles.results}>
            {verseMatches.map(({ sura, aya }) => (
              <Link key={`${sura}:${aya}`} to={`/coran/${sura}/${aya}`} className={styles.result}>
                <span className={styles.ref}>{t('quran.refLong', { surah: data!.surahs[sura - 1]!.name[language], sura, aya })}</span>
                <span className={styles.resultQuran} dir="rtl" lang="ar">
                  {data!.text.suras[sura - 1]![aya - 1]}
                </span>
                {data!.translation ? <span className={styles.translation}>{data!.translation.suras[sura - 1]![aya - 1]![0]}</span> : null}
              </Link>
            ))}
          </div>
          {verseMatches.length === MAX_RESULTS ? <Note>{t('quran.moreResults')}</Note> : null}
        </Card>
      ) : null}

      {data ? (
        <section aria-labelledby="quran-surahs">
          <h2 id="quran-surahs" className="visually-hidden">
            {t('quran.surahs')}
          </h2>
          <ul className={styles.list}>
            {surahMatches.map((s) => (
              <li key={s.number}>
                <Link to={`/coran/${s.number}`} className={styles.surahRow}>
                  <span className={styles.number}>
                    <span>{s.number}</span>
                  </span>
                  <span className={styles.surahText}>
                    <span className={styles.surahName}>{language === 'ar' ? s.name.ar : s.name[language]}</span>
                    <span className={styles.meta}>{t('quran.ayahCount', { count: s.ayahs })}</span>
                  </span>
                  {language !== 'ar' ? (
                    <span className={styles.arabicName} lang="ar" dir="rtl">
                      {s.name.ar}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Link to="/sources" className={styles.verseLink}>
        {t('sources.link')}
      </Link>
    </Page>
  );
}
