import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Card, Eyebrow, Note, SkeletonLines, SourceTag, TagRow, cx } from '../../components/ui';
import { completeSentenceVerses, dailyIndex, loadTranslation } from '../../content/quran';
import { loadHadiths } from '../../content/hadith';
import { todayIso } from '../../lib/days';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import { useQuran } from '../quran/useQuran';
import quranStyles from '../quran/quran.module.css';
import styles from './Dashboard.module.css';

type SlideId = 'verse' | 'reminder';
const SLIDES: SlideId[] = ['verse', 'reminder'];

/**
 * "Inspiration du jour": a verse (Tanzil + chosen QuranEnc translation) and a
 * reminder (a hadith from HadeethEnc, with its grade and source). Both chosen
 * by date, displayed exactly as published, with their references.
 */
export function InspirationCard() {
  const { t } = useTranslation();
  const language = useLanguage();
  const [active, setActive] = useState<SlideId>('verse');
  const trackRef = useRef<HTMLDivElement>(null);
  const today = todayIso();
  const quran = useQuran().data;
  const reminder = useAsync(async () => {
    const file = await loadHadiths(language);
    const ids = Object.keys(file.hadiths).sort((a, b) => Number(a) - Number(b));
    const id = ids[dailyIndex(today, ids.length, 7)]!;
    return { hadith: file.hadiths[id]!, file };
  }, [language, today]).data;

  // The reference translation for "complete sentence" is always the same, whatever is displayed.
  const candidates = useAsync(() => loadTranslation('french_rashid').then(completeSentenceVerses), []).data;
  const verse = quran && candidates?.length ? candidates[dailyIndex(today, candidates.length)]! : null;

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;
    const progress = Math.abs(track.scrollLeft) / (track.scrollWidth - track.clientWidth);
    setActive(progress > 0.5 ? 'reminder' : 'verse');
  };
  const activeIndex = SLIDES.indexOf(active);

  const tabs = (
    <div className={styles.tabs} role="group" aria-label={t('inspiration.choose')}>
      {SLIDES.map((option) => (
        <button key={option} type="button" className={cx(styles.tabButton, option === active && styles.tabButtonActive)} aria-pressed={option === active} onClick={() => setActive(option)}>
          {t(option === 'verse' ? 'inspiration.verse' : 'inspiration.reminder')}
        </button>
      ))}
    </div>
  );

  return (
    <section className={styles.inspirationSection} aria-labelledby="inspiration-title">
      <div className={styles.inspirationHeader}>
        <Eyebrow as="h2" id="inspiration-title">
          {t('inspiration.title')}
        </Eyebrow>
        <span className={styles.counter} aria-hidden="true">
          {t('inspiration.slideOf', { current: activeIndex + 1, total: SLIDES.length })}
        </span>
      </div>

      <div ref={trackRef} className={styles.track} onScroll={onScroll}>
        <Card as="article" className={cx(styles.slide, active !== 'verse' && styles.slideHidden)} labelledBy="slide-verse">
          <div className={styles.slideHeader}>
            <h3 id="slide-verse" className={styles.slideTitle}>
              {t('inspiration.verseOfDay')}
            </h3>
            {tabs}
          </div>
          {quran && verse ? (
            <>
              <p className={cx(quranStyles.quran, styles.dailyQuran)} lang="ar" dir="rtl">
                {quran.text.suras[verse.sura - 1]![verse.aya - 1]}
              </p>
              {quran.translation ? <p className={styles.dailyText}>{quran.translation.suras[verse.sura - 1]![verse.aya - 1]![0]}</p> : null}
              <TagRow>
                <SourceTag kind="quran">{t('quran.refLong', { surah: quran.surahs[verse.sura - 1]!.name[language], sura: verse.sura, aya: verse.aya })}</SourceTag>
              </TagRow>
              <Note>
                {quran.translation ? `${t('quran.credit', { credit: quran.translation.credit, publisher: quran.translation.publisher, version: quran.translation.version })} ` : ''}
                {t('quran.tanzilCredit')}
              </Note>
              <Link to={`/coran/${verse.sura}/${verse.aya}`} className={styles.openLinkAlways}>
                {t('inspiration.openVerse')}
              </Link>
            </>
          ) : (
            <SkeletonLines widths={[94, 66, 100, 80]} height={12} soft />
          )}
        </Card>

        <Card as="article" className={cx(styles.slide, active !== 'reminder' && styles.slideHidden)} labelledBy="slide-reminder">
          <div className={styles.slideHeader}>
            <h3 id="slide-reminder" className={styles.slideTitle}>
              {t('inspiration.reminderOfDay')}
            </h3>
            {tabs}
          </div>
          {reminder ? (
            <>
              <p className={styles.dailyText} dir={reminder.file.language === 'ar' ? 'rtl' : undefined}>
                {reminder.hadith.hadith_text}
              </p>
              <TagRow>
                <SourceTag kind="hadith">{t('invocations.tag')}</SourceTag>
              </TagRow>
              <Note>{t('inspiration.hadithSource', { grade: reminder.hadith.grade, takhrij: reminder.hadith.takhrij })}</Note>
              <Link to={`/invocations/hadith/${reminder.hadith.id}`} className={styles.openLinkAlways}>
                {t('inspiration.openHadith')}
              </Link>
            </>
          ) : (
            <SkeletonLines widths={[100, 92, 78, 40]} height={10} soft />
          )}
        </Card>
      </div>

      <div className={styles.dots} aria-hidden="true">
        {SLIDES.map((slide) => (
          <span key={slide} className={cx(styles.dot, slide === active && styles.dotActive)} />
        ))}
      </div>
    </section>
  );
}
