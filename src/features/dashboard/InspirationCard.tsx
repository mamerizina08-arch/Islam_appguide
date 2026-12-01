import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Card, Eyebrow, Note, SkeletonLines, SourceTag, TagRow, cx } from '../../components/ui';
import { sections } from '../../app/navigation';
import styles from './Dashboard.module.css';

type SlideId = 'verse' | 'reminder';
const SLIDES: SlideId[] = ['verse', 'reminder'];

/**
 * "Inspiration du jour": verse and reminder share one card.
 * iPhone: swipe between the two. iPad / computer: tabs.
 *
 * Step 2 shows reserved, empty placeholders on purpose. Real content will only
 * come from verified sources in step 4 (Tanzil + identified translation for the
 * verse; a sourced reminder with its reference). No text is invented here.
 */
export function InspirationCard() {
  const { t } = useTranslation();
  const [active, setActive] = useState<SlideId>('verse');
  const trackRef = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;
    const progress = Math.abs(track.scrollLeft) / (track.scrollWidth - track.clientWidth);
    setActive(progress > 0.5 ? 'reminder' : 'verse');
  };

  const activeIndex = SLIDES.indexOf(active);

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
        {SLIDES.map((slide) => (
          <Card as="article" key={slide} className={cx(styles.slide, slide !== active && styles.slideHidden)} labelledBy={`slide-${slide}`}>
            <div className={styles.slideHeader}>
              <h3 id={`slide-${slide}`} className={styles.slideTitle}>
                {t(`inspiration.${slide}`)}
              </h3>
              <div className={styles.tabs} role="group" aria-label={t('inspiration.choose')}>
                {SLIDES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={cx(styles.tabButton, option === active && styles.tabButtonActive)}
                    aria-pressed={option === active}
                    onClick={() => setActive(option)}
                  >
                    {t(option === 'verse' ? 'inspiration.verse' : 'inspiration.reminder')}
                  </button>
                ))}
              </div>
            </div>

            {slide === 'verse' ? (
              <div dir="rtl">
                <SkeletonLines widths={[94, 66]} height={16} />
              </div>
            ) : null}
            <SkeletonLines widths={slide === 'verse' ? [100, 86, 52] : [100, 92, 78, 40]} height={10} soft />

            <div className={styles.slideFooter}>
              <TagRow>
                {slide === 'verse' ? (
                  <>
                    <SourceTag kind="neutral">{t('inspiration.reference')}</SourceTag>
                    <SourceTag kind="neutral">{t('inspiration.translator')}</SourceTag>
                  </>
                ) : (
                  <>
                    <SourceTag kind="neutral">{t('inspiration.source')}</SourceTag>
                    <SourceTag kind="neutral">{t('inspiration.reference')}</SourceTag>
                  </>
                )}
              </TagRow>
              <span className={styles.footerSpacer} />
              {slide === 'verse' ? (
                <Link to={sections.quran.path} className={styles.openLink}>
                  {t('inspiration.openVerse')}
                </Link>
              ) : null}
            </div>
            <Note>{t(slide === 'verse' ? 'inspiration.reservedVerse' : 'inspiration.reservedReminder')}</Note>
          </Card>
        ))}
      </div>

      <div className={styles.dots} aria-hidden="true">
        {SLIDES.map((slide) => (
          <span key={slide} className={cx(styles.dot, slide === active && styles.dotActive)} />
        ))}
      </div>
    </section>
  );
}
