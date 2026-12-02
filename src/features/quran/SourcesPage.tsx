import { useTranslation } from 'react-i18next';
import { Page } from '../../components/forms';
import { Card, Eyebrow, Note } from '../../components/ui';
import { loadManifest, loadQuranText, loadTranslation, TRANSLATION_KEYS } from '../../content/quran';
import { loadHadiths } from '../../content/hadith';
import { useAsync } from '../../lib/useAsync';
import styles from './quran.module.css';

/** Where every religious text comes from: version, licence, verbatim notices, checksums. */
export function SourcesPage() {
  const { t } = useTranslation();
  const { data } = useAsync(
    () => Promise.all([loadManifest(), loadQuranText(), Promise.all(TRANSLATION_KEYS.map(loadTranslation)), Promise.all((['fr', 'en', 'ar'] as const).map(loadHadiths))]),
    []
  );
  return (
    <Page title={t('sources.title')} subtitle={t('sources.intro')} back={{ to: '/coran', label: t('nav.quran') }}>
      {data ? (
        <>
          <Card as="section" className={styles.section} labelledBy="src-tanzil">
            <Eyebrow as="h2" id="src-tanzil">
              Tanzil Project — {data[1].edition} {data[1].version}
            </Eyebrow>
            <a href="https://tanzil.net" target="_blank" rel="noreferrer noopener">
              https://tanzil.net
            </a>
            <pre className={styles.notice}>{data[1].notice}</pre>
          </Card>
          {data[2].map((tr) => (
            <Card key={tr.key} as="section" className={styles.section} labelledBy={`src-${tr.key}`}>
              <Eyebrow as="h2" id={`src-${tr.key}`}>
                QuranEnc.com — {tr.title} v{tr.version}
              </Eyebrow>
              <p className={styles.credit}>{tr.credit}</p>
              <a href={tr.url} target="_blank" rel="noreferrer noopener">
                {tr.url}
              </a>
              <pre className={styles.notice}>{tr.info}</pre>
              <pre className={styles.notice}>{tr.terms.map((term, i) => `${i + 1}. ${term}`).join('\n')}</pre>
            </Card>
          ))}
          {data[3].map((file) => (
            <Card key={file.language} as="section" className={styles.section} labelledBy={`src-h-${file.language}`}>
              <Eyebrow as="h2" id={`src-h-${file.language}`}>
                HadeethEnc.com — {file.language} v{file.version}
              </Eyebrow>
              <pre className={styles.notice}>{file.info}</pre>
              <pre className={styles.notice}>{file.terms.map((term, i) => `${i + 1}. ${term}`).join('\n')}</pre>
            </Card>
          ))}
          <Card as="section" className={styles.section} labelledBy="src-checks">
            <Eyebrow as="h2" id="src-checks">
              {t('sources.checks')}
            </Eyebrow>
            <Note>{t('sources.retrieved', { date: data[0].retrievedAt })}</Note>
            <pre className={styles.notice}>{data[0].sources.map((s) => `${s.name} v${s.version}\nsha256 ${s.sha256}`).join('\n\n')}</pre>
          </Card>
        </>
      ) : null}
    </Page>
  );
}
