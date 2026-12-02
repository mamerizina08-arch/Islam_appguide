import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LinkButton, Page } from '../../components/forms';
import { Card, Eyebrow, Note } from '../../components/ui';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { ALPHABET, POSITIONS, SPECIAL, formOf, type Letter, type Position } from './alphabet';
import { useArabicVoice } from './speech';
import styles from './arabic.module.css';

const ALL = [...ALPHABET, ...SPECIAL];

function Tile({ letter }: { letter: Letter }) {
  return (
    <li>
      <Link to={`/arabe/lettre/${letter.id}`} className={styles.tile} aria-label={letter.name}>
        <span className={styles.glyph} lang="ar" aria-hidden="true">{letter.char}</span>
        <span className={styles.tileName} dir="ltr">{letter.name}</span>
      </Link>
    </li>
  );
}

export function ArabicPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('nav.arabic')} subtitle={t('arabic.intro')} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      <section aria-labelledby="alphabet">
        <Eyebrow as="h2" id="alphabet">{t('arabic.alphabet')}</Eyebrow>
        <ul className={styles.grid} dir="rtl">
          {ALPHABET.map((letter) => <Tile key={letter.id} letter={letter} />)}
        </ul>
      </section>
      <section aria-labelledby="special">
        <Eyebrow as="h2" id="special">{t('arabic.special')}</Eyebrow>
        <ul className={styles.grid} dir="rtl">
          {SPECIAL.map((letter) => <Tile key={letter.id} letter={letter} />)}
        </ul>
      </section>
      <Note>{t('arabic.next')}</Note>
    </Page>
  );
}

export function LetterPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const speak = useArabicVoice();
  const { id } = useParams();
  const index = ALL.findIndex((l) => l.id === id);
  const letter = ALL[index];
  if (!letter) {
    return (
      <Page title={t('arabic.notFound')} back={{ to: '/arabe', label: t('nav.arabic') }}>
        <LinkButton to="/arabe">{t('nav.arabic')}</LinkButton>
      </Page>
    );
  }
  const positions: Position[] = 'forms' in letter ? (letter as (typeof SPECIAL)[number]).forms : POSITIONS;
  const prev = ALL[index - 1];
  const next = ALL[index + 1];
  return (
    <Page title={`${letter.name}`} back={{ to: '/arabe', label: t('nav.arabic') }}>
      <Card>
        <div className={styles.hero}>
          <span className={styles.big} lang="ar">{letter.char}</span>
          <div className={styles.facts}>
            <span>
              {t('arabic.nameAr')} <span lang="ar" dir="rtl">{letter.nameAr}</span>
            </span>
            <span>
              {t('arabic.translit')} <strong>{letter.translit}</strong>
            </span>
            {language !== 'ar' ? (
              <span>
                {t('arabic.sound')} {letter.sound[language === 'en' ? 'en' : 'fr']}
              </span>
            ) : null}
          </div>
        </div>
        {speak ? (
          <button type="button" className={styles.listen} onClick={() => speak(letter.nameAr)}>
            {t('arabic.listen')}
          </button>
        ) : null}
      </Card>
      <Card>
        <Eyebrow as="h2">{t('arabic.forms')}</Eyebrow>
        <div className={styles.forms} dir="rtl">
          {positions.map((position) => (
            <div key={position} className={styles.form}>
              <span className={styles.formGlyph} lang="ar">{formOf(letter, position)}</span>
              <span className={styles.formLabel} dir="auto">{t(`arabic.position.${position}`)}</span>
            </div>
          ))}
        </div>
        <p className={styles.text}>{letter.joinsLeft ? t('arabic.joins') : t('arabic.noJoin')}</p>
      </Card>
      <nav className={styles.pager} aria-label={t('arabic.pager')}>
        {prev ? <LinkButton to={`/arabe/lettre/${prev.id}`} variant="secondary">{`← ${prev.name}`}</LinkButton> : <span />}
        {next ? <LinkButton to={`/arabe/lettre/${next.id}`} variant="secondary">{`${next.name} →`}</LinkButton> : <span />}
      </nav>
      {speak ? <Note>{t('arabic.voiceNote')}</Note> : <Note>{t('arabic.noVoice')}</Note>}
    </Page>
  );
}
