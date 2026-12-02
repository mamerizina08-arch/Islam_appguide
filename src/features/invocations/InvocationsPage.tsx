import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LinkButton, Page } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Card, CardLink, Note } from '../../components/ui';
import { loadCategories, loadHadiths, type HadithCategory, type HadithFile } from '../../content/hadith';
import { normalizeArabic, normalizeLatin } from '../../content/quran';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import pageStyles from '../../pages/pages.module.css';
import styles from './invocations.module.css';

/** Order of the main groups shown on the library home. */
const MAIN = ['301', '302', '313', '308', '307', '303', '305', '465', '321', '278', '279', '300', '299', '311', '312', '309', '310'];

function useLibrary() {
  const language = useLanguage();
  return useAsync(async () => {
    const [categories, local, ar] = await Promise.all([loadCategories(), loadHadiths(language), loadHadiths('ar')]);
    return { categories, local, ar };
  }, [language]);
}

export function categoryTitle(category: HadithCategory, language: 'fr' | 'en' | 'ar') {
  return category.title[language] ?? category.title.ar ?? '';
}

function titleOf(id: string, local: HadithFile, ar: HadithFile) {
  return local.hadiths[id]?.title ?? ar.hadiths[id]?.title ?? '';
}

export function InvocationsPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { data, error } = useLibrary();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!data || query.trim().length < 3) return [];
    const arabic = /[؀-ۿ]/.test(query);
    const needle = arabic ? normalizeArabic(query.trim()) : normalizeLatin(query.trim());
    const pool = arabic ? data.ar : data.local;
    return Object.values(pool.hadiths)
      .filter((h) => (arabic ? normalizeArabic(`${h.title} ${h.hadith_text}`) : normalizeLatin(`${h.title} ${h.hadith_text}`)).includes(needle))
      .slice(0, 40);
  }, [data, query]);

  return (
    <Page title={t('nav.invocationsLong')} subtitle={t('invocations.intro')} back={{ to: '/dhikr-douas', label: t('nav.dhikrDouas') }}>
      {error ? <Note>{t('quran.loadError')}</Note> : null}
      <Card className={styles.notice}>
        <p>{t('invocations.sourceNotice')}</p>
        <Note>{t('invocations.coverage', { local: data ? Object.keys(data.local.hadiths).length : 0, total: data ? Object.keys(data.ar.hadiths).length : 0 })}</Note>
      </Card>
      <div className={pageStyles.search} role="search">
        <Icon name="search" size={19} />
        <label htmlFor="invocations-search" className="visually-hidden">
          {t('invocations.search')}
        </label>
        <input id="invocations-search" type="search" value={query} placeholder={t('invocations.search')} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {results.length > 0 && data ? (
        <ul className={styles.list} aria-label={t('invocations.results')}>
          {results.map((h) => (
            <li key={h.id}>
              <Link to={`/invocations/hadith/${h.id}`} className={styles.row}>
                <span className={styles.rowTitle}>{h.title}</span>
                <span className={styles.grade}>{h.grade}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {query.trim().length >= 3 && data && results.length === 0 ? <Note>{t('invocations.noResult')}</Note> : null}
      {data ? (
        <section className={styles.grid} aria-label={t('invocations.categories')}>
          {MAIN.map((id) => data.categories.find((c) => c.id === id))
            .filter((c): c is HadithCategory => Boolean(c) && c!.hadiths.length > 0)
            .map((category) => (
              <CardLink key={category.id} to={`/invocations/categorie/${category.id}`} className={styles.category}>
                <span className={styles.categoryTitle}>{categoryTitle(category, language)}</span>
                <span className={styles.meta}>{t('invocations.count', { count: category.hadiths.length })}</span>
              </CardLink>
            ))}
        </section>
      ) : null}
    </Page>
  );
}

export function CategoryPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { id } = useParams();
  const { data } = useLibrary();
  if (!data) return null;
  const category = data.categories.find((c) => c.id === id);
  if (!category) {
    return (
      <Page title={t('invocations.notFound')} back={{ to: '/invocations', label: t('nav.invocationsLong') }}>
        <LinkButton to="/invocations">{t('nav.invocationsLong')}</LinkButton>
      </Page>
    );
  }
  return (
    <Page title={categoryTitle(category, language)} back={{ to: '/invocations', label: t('nav.invocationsLong') }}>
      <ul className={styles.list}>
        {category.hadiths.map((hid) => (
          <li key={hid}>
            <Link to={`/invocations/hadith/${hid}`} className={styles.row}>
              <span className={styles.rowTitle} lang={data.local.hadiths[hid] ? language : 'ar'} dir={data.local.hadiths[hid] || language === 'ar' ? undefined : 'rtl'}>
                {titleOf(hid, data.local, data.ar)}
              </span>
              <span className={styles.grade}>{(data.local.hadiths[hid] ?? data.ar.hadiths[hid])?.grade}</span>
              {!data.local.hadiths[hid] && language !== 'ar' ? <span className={styles.meta}>{t('invocations.arabicOnly')}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
      <Note>{t('invocations.categorySource')}</Note>
    </Page>
  );
}
