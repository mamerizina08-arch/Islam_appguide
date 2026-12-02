import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Field, LinkButton, Page, formStyles } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Card, Eyebrow, Note, SourceTag, TagRow, cx } from '../../components/ui';
import { TRANSLATION_KEYS, loadTranslation, type Translation } from '../../content/quran';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import { useOptimisticValue } from '../../lib/useOptimistic';
import { NOTE_MAX, recordHistory, setVerseNote, toggleMark, useMark } from '../library/store';
import { useQuran } from './useQuran';
import { TanzilCredit, TranslationCredit } from './TranslationCredit';
import styles from './quran.module.css';

function MarkToggle({ kind, refId, label, labelOn }: { kind: 'verse' | 'bookmark'; refId: string; label: string; labelOn: string }) {
  const stored = useMark(kind, refId);
  const [on, setOn] = useOptimisticValue(Boolean(stored));
  return (
    <button
      type="button"
      className={cx(styles.toggle, on && styles.toggleOn)}
      aria-pressed={on}
      onClick={() => {
        setOn(!on);
        void toggleMark(kind, refId, !on);
      }}
    >
      <Icon name={kind === 'verse' ? 'names' : 'quran'} size={18} />
      {on ? labelOn : label}
    </button>
  );
}

function NoteEditor({ refId }: { refId: string }) {
  const { t } = useTranslation();
  const stored = useMark('verseNote', refId);
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? stored?.text ?? '';
  useEffect(() => setDraft(null), [refId]);
  return (
    <Field label={t('quran.note')} hint={t('quran.noteHint')}>
      {(id, describedBy) => (
        <textarea
          id={id}
          className={formStyles.textarea}
          value={value}
          maxLength={NOTE_MAX}
          aria-describedby={describedBy}
          onChange={(e) => {
            setDraft(e.target.value);
            void setVerseNote(refId, e.target.value);
          }}
          onBlur={() => setDraft(null)}
        />
      )}
    </Field>
  );
}

function OtherTranslations({ sura, aya, current }: { sura: number; aya: number; current: string }) {
  const { t } = useTranslation();
  const others = TRANSLATION_KEYS.filter((key) => key !== current);
  const { data } = useAsync(() => Promise.all(others.map(loadTranslation)), [current]);
  if (!data) return null;
  return (
    <details className={styles.footnotes}>
      <summary>{t('quran.otherTranslations')}</summary>
      {data.map((tr: Translation) => (
        <div key={tr.key} className={styles.section} style={{ marginTop: 12 }}>
          <p className={styles.translation} lang={tr.language}>
            {tr.suras[sura - 1]![aya - 1]![0]}
          </p>
          <TranslationCredit translation={tr} />
        </div>
      ))}
    </details>
  );
}

export function VersePage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const params = useParams();
  const sura = Number(params.sura);
  const aya = Number(params.aya);
  const { data, error } = useQuran();
  const meta = data?.surahs[sura - 1];
  const valid = Boolean(meta) && Number.isInteger(aya) && aya >= 1 && aya <= (meta?.ayahs ?? 0);
  const refId = `${sura}:${aya}`;

  useEffect(() => {
    if (valid) void recordHistory(`quran:${refId}`);
  }, [refId, valid]);

  if (error) return <Page title={t('nav.quran')} back={{ to: '/coran', label: t('nav.quran') }}><Note>{t('quran.loadError')}</Note></Page>;
  if (!data) return null;
  if (!valid || !meta) {
    return (
      <Page title={t('quran.notFound')} back={{ to: '/coran', label: t('nav.quran') }}>
        <LinkButton to="/coran">{t('nav.quran')}</LinkButton>
      </Page>
    );
  }

  const tr = data.translation?.suras[sura - 1]![aya - 1];
  const name = language === 'ar' ? meta.name.ar : meta.name[language];
  const unavailable = ['simple', 'deep', 'tafsir', 'context', 'audio'] as const;

  return (
    <Page title={t('quran.verseTitle', { sura, aya })} subtitle={t('quran.refLong', { surah: name, sura, aya })} back={{ to: `/coran/${sura}#v${aya}`, label: name }}>
      <Card as="section" className={styles.section} labelledBy="verse-text">
        <h2 id="verse-text" className="visually-hidden">
          {t('quran.arabicText')}
        </h2>
        <TagRow>
          <SourceTag kind="quran">{t('quran.tagQuran', { sura, aya })}</SourceTag>
        </TagRow>
        <p className={styles.quran} lang="ar" dir="rtl">
          {data.text.suras[sura - 1]![aya - 1]}
        </p>
        <TanzilCredit />
      </Card>

      {tr && data.translation ? (
        <Card as="section" className={styles.section} labelledBy="verse-translation">
          <Eyebrow as="h2" id="verse-translation">
            {t('quran.translationOf', { title: data.translation.title })}
          </Eyebrow>
          <p className={styles.translation} lang={data.translation.language}>
            {tr[0]}
          </p>
          {tr[1] ? (
            <details className={styles.footnotes}>
              <summary>{t('quran.footnotes')}</summary>
              <p>{tr[1]}</p>
            </details>
          ) : null}
          <TranslationCredit translation={data.translation} />
          <Note>{t('quran.translationNotice')}</Note>
          <OtherTranslations sura={sura} aya={aya} current={data.choice} />
        </Card>
      ) : null}

      <Card as="section" className={styles.section} labelledBy="verse-explanations">
        <Eyebrow as="h2" id="verse-explanations">
          {t('quran.explanations')}
        </Eyebrow>
        {unavailable.map((item) => (
          <div key={item}>
            <h3 className={styles.surahName}>{t(`quran.sections.${item}`)}</h3>
            <p className={styles.unavailable}>{t('quran.notAvailable')}</p>
          </div>
        ))}
      </Card>

      <Card as="section" className={styles.section} labelledBy="verse-mine">
        <Eyebrow as="h2" id="verse-mine">
          {t('quran.mine')}
        </Eyebrow>
        <div className={styles.actions}>
          <MarkToggle kind="verse" refId={refId} label={t('quran.addFavorite')} labelOn={t('quran.favorite')} />
          <MarkToggle kind="bookmark" refId={refId} label={t('quran.addBookmark')} labelOn={t('quran.bookmarked')} />
        </div>
        <NoteEditor refId={refId} />
        <SourceTag kind="personal">{t('quran.noteTag')}</SourceTag>
      </Card>

      <div className={styles.pager}>
        {aya > 1 ? <LinkButton to={`/coran/${sura}/${aya - 1}`} variant="secondary">{t('quran.previousVerse')}</LinkButton> : <span />}
        {aya < meta.ayahs ? <LinkButton to={`/coran/${sura}/${aya + 1}`} variant="secondary">{t('quran.nextVerse')}</LinkButton> : sura < 114 ? <LinkButton to={`/coran/${sura + 1}/1`} variant="secondary">{t('quran.nextSurah')}</LinkButton> : <span />}
      </div>
    </Page>
  );
}
