import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LinkButton, Page } from '../../components/forms';
import { Card, CardLink, Eyebrow, Note } from '../../components/ui';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { ALPHABET, POSITIONS, SPECIAL, formOf, type Letter, type Position } from './alphabet';
import { useArabicVoice } from './speech';
import { CONSONANTS, SIGNS, syllable, type Sign } from './vowels';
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
      <CardLink to="/arabe/voyelles">
        <Eyebrow>{t('arabic.vowels.eyebrow')}</Eyebrow>
        <span className={styles.signName}>{t('arabic.vowels.title')}</span>
        <span className={styles.text}>{t('arabic.vowels.teaser')}</span>
      </CardLink>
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

const EXAMPLE = CONSONANTS.find((l) => l.id === 'ba')!;
const TABLE: Sign['id'][] = ['fatha', 'kasra', 'damma', 'fathatan', 'kasratan', 'dammatan', 'longA', 'longI', 'longU', 'sukun', 'shadda'];
const signById = (id: string) => SIGNS.find((s) => s.id === id)!;

function randomPick() {
  const letter = CONSONANTS[Math.floor(Math.random() * CONSONANTS.length)]!;
  const sign = SIGNS[Math.floor(Math.random() * SIGNS.length)]!;
  return syllable(letter, sign);
}

export function VowelsPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const speak = useArabicVoice();
  const [letterId, setLetterId] = useState('ba');
  const [card, setCard] = useState(randomPick);
  const [shown, setShown] = useState(false);
  const letter = CONSONANTS.find((l) => l.id === letterId) ?? EXAMPLE;
  return (
    <Page title={t('arabic.vowels.title')} subtitle={t('arabic.vowels.intro')} back={{ to: '/arabe', label: t('nav.arabic') }}>
      <section aria-labelledby="signs">
        <Eyebrow as="h2" id="signs">{t('arabic.vowels.signs')}</Eyebrow>
        <ul className={styles.signs}>
          {SIGNS.map((sign) => {
            const example = syllable(EXAMPLE, sign);
            return (
              <li key={sign.id} className={styles.sign}>
                <span className={styles.signExample} lang="ar" dir="rtl">{example.text}</span>
                <span className={styles.signName}>
                  {sign.name} <span lang="ar" dir="rtl">({sign.nameAr})</span>
                </span>
                <span className={styles.text}>
                  «{'\u00a0'}{example.translit}{'\u00a0'}»{language !== 'ar' ? ` — ${t(`arabic.vowels.explain.${sign.id}`)}` : ''}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <Card>
        <Eyebrow as="h2">{t('arabic.vowels.table')}</Eyebrow>
        <label className={styles.text} htmlFor="syllable-letter">{t('arabic.vowels.chooseLetter')}</label>
        <select id="syllable-letter" className={styles.select} value={letterId} onChange={(e) => setLetterId(e.target.value)}>
          {CONSONANTS.map((l) => (
            <option key={l.id} value={l.id}>{`${l.char}  ${l.name}`}</option>
          ))}
        </select>
        <div className={styles.table} dir="rtl" aria-label={t('arabic.vowels.table')}>
          {TABLE.map((id) => {
            const s = syllable(letter, signById(id));
              const content = (
                <>
                  <span className={styles.formGlyph} lang="ar">{s.text}</span>
                  <span className={styles.formLabel} dir="ltr">{s.translit}</span>
                </>
              );
              return speak ? (
                <button key={id} type="button" className={styles.cell} onClick={() => speak(s.text)} aria-label={`${t('arabic.listen')} : ${s.translit}`}>
                  {content}
                </button>
              ) : (
                <div key={id} className={styles.cell}>
                  {content}
                </div>
              );
          })}
        </div>
      </Card>

      <Card>
        <Eyebrow as="h2">{t('arabic.vowels.practice')}</Eyebrow>
        <div className={styles.practice}>
          <span className={styles.practiceGlyph} lang="ar" dir="rtl" data-testid="practice">{card.text}</span>
          <span className={styles.answer} aria-live="polite">{shown ? card.translit : ''}</span>
          <div className={styles.row}>
            <button type="button" className={styles.listen} onClick={() => setShown(true)} disabled={shown}>
              {t('arabic.vowels.reveal')}
            </button>
            <button
              type="button"
              className={styles.listen}
              onClick={() => {
                setCard(randomPick());
                setShown(false);
              }}
            >
              {t('arabic.vowels.nextOne')}
            </button>
          </div>
        </div>
      </Card>
      <Note>{speak ? t('arabic.voiceNote') : t('arabic.noVoice')}</Note>
    </Page>
  );
}
