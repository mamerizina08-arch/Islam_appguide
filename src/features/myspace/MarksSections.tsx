import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Card, Eyebrow, Note } from '../../components/ui';
import { loadSurahs } from '../../content/quran';
import { loadHadiths } from '../../content/hadith';
import { formatDateTime } from '../../lib/dates';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import { useMarks, type Mark } from '../library/store';
import styles from './myspace.module.css';

function useLabels() {
  const language = useLanguage();
  return useAsync(async () => {
    const [surahs, local, ar] = await Promise.all([loadSurahs(), loadHadiths(language), loadHadiths('ar')]);
    return { surahs, local, ar };
  }, [language]).data;
}

function MarkLink({ mark, labels }: { mark: Mark; labels: ReturnType<typeof useLabels> }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const ref = mark.kind === 'history' ? mark.ref.replace(/^(quran|hadith):/, '') : mark.ref;
  const isHadith = mark.kind === 'hadith' || mark.ref.startsWith('hadith:');
  if (isHadith) {
    const title = labels?.local.hadiths[ref]?.title ?? labels?.ar.hadiths[ref]?.title ?? '';
    return (
      <Link to={`/invocations/hadith/${ref}`} className={styles.markRow}>
        <span className={styles.markLabel}>{t('mySpace.hadithRef')}</span>
        <span>{title}</span>
      </Link>
    );
  }
  const [sura, aya] = ref.split(':').map(Number);
  const surah = labels?.surahs[(sura ?? 1) - 1];
  return (
    <Link to={`/coran/${sura}/${aya}`} className={styles.markRow}>
      <span className={styles.markLabel}>{t('mySpace.verseRef', { ref })}</span>
      <span>{surah ? t('quran.refLong', { surah: surah.name[language], sura, aya }) : ref}</span>
      {mark.kind === 'verseNote' && mark.text ? <span className={styles.excerpt}>{mark.text}</span> : null}
    </Link>
  );
}

function MarkList({ title, marks, empty, labels, id }: { title: string; marks: Mark[] | undefined; empty: string; labels: ReturnType<typeof useLabels>; id: string }) {
  return (
    <Card as="section" className={styles.section} labelledBy={id}>
      <Eyebrow as="h2" id={id}>
        {title}
      </Eyebrow>
      {marks && marks.length === 0 ? <Note>{empty}</Note> : null}
      {(marks ?? []).map((mark) => (
        <MarkLink key={mark.id} mark={mark} labels={labels} />
      ))}
    </Card>
  );
}

export function MarksSections() {
  const { t } = useTranslation();
  const language = useLanguage();
  const labels = useLabels();
  const verses = useMarks('verse');
  const hadiths = useMarks('hadith');
  const bookmarks = useMarks('bookmark');
  const notes = useMarks('verseNote');
  const history = useMarks('history');
  const favorites = verses && hadiths ? [...verses, ...hadiths].sort((a, b) => b.at.localeCompare(a.at)) : undefined;
  return (
    <>
      <MarkList id="ms-fav" title={t('mySpace.favoritesTitle')} marks={favorites} empty={t('mySpace.favoritesEmpty')} labels={labels} />
      {bookmarks && bookmarks.length > 0 ? <MarkList id="ms-bm" title={t('mySpace.bookmarksTitle')} marks={bookmarks} empty="" labels={labels} /> : null}
      {notes && notes.length > 0 ? <MarkList id="ms-notes" title={t('mySpace.notesTitle')} marks={notes} empty="" labels={labels} /> : null}
      <Card as="section" className={styles.section} labelledBy="ms-history">
        <Eyebrow as="h2" id="ms-history">
          {t('mySpace.historyTitle2')}
        </Eyebrow>
        {history && history.length === 0 ? <Note>{t('mySpace.historyEmpty')}</Note> : null}
        {(history ?? []).slice(0, 15).map((mark) => (
          <div key={mark.id}>
            <MarkLink mark={mark} labels={labels} />
            <span className={styles.date}>{formatDateTime(mark.at, language)}</span>
          </div>
        ))}
      </Card>
    </>
  );
}
