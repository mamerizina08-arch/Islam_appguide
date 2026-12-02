/**
 * Arabic reading signs (linguistic data). Syllables are built from the alphabet:
 * letter + sign, never typed by hand. Transliteration follows the letter's own
 * transliteration plus the vowel.
 */
import { ALPHABET, type Letter } from './alphabet';

export interface Sign {
  id: string;
  /** The combining mark (or the two-letter pattern for long vowels). */
  mark: string;
  nameAr: string;
  name: string;
  /** Vowel added in transliteration ('' = none). */
  vowel: string;
  kind: 'short' | 'none' | 'double' | 'tanwin' | 'long';
  /** Letter appended for long vowels (alif, yā’, wāw). */
  carrier?: string;
}

export const SIGNS: Sign[] = [
  { id: 'fatha', mark: 'َ', nameAr: 'فتحة', name: 'fatḥa', vowel: 'a', kind: 'short' },
  { id: 'kasra', mark: 'ِ', nameAr: 'كسرة', name: 'kasra', vowel: 'i', kind: 'short' },
  { id: 'damma', mark: 'ُ', nameAr: 'ضمة', name: 'ḍamma', vowel: 'u', kind: 'short' },
  { id: 'sukun', mark: 'ْ', nameAr: 'سكون', name: 'sukūn', vowel: '', kind: 'none' },
  { id: 'shadda', mark: 'َّ', nameAr: 'شدة', name: 'shadda', vowel: 'a', kind: 'double' },
  { id: 'fathatan', mark: 'ً', nameAr: 'تنوين الفتح', name: 'tanwīn al-fatḥ', vowel: 'an', kind: 'tanwin', carrier: 'ا' },
  { id: 'kasratan', mark: 'ٍ', nameAr: 'تنوين الكسر', name: 'tanwīn al-kasr', vowel: 'in', kind: 'tanwin' },
  { id: 'dammatan', mark: 'ٌ', nameAr: 'تنوين الضم', name: 'tanwīn aḍ-ḍamm', vowel: 'un', kind: 'tanwin' },
  { id: 'longA', mark: 'َ', nameAr: 'مد بالألف', name: 'madd (alif)', vowel: 'ā', kind: 'long', carrier: 'ا' },
  { id: 'longI', mark: 'ِ', nameAr: 'مد بالياء', name: 'madd (yā’)', vowel: 'ī', kind: 'long', carrier: 'ي' },
  { id: 'longU', mark: 'ُ', nameAr: 'مد بالواو', name: 'madd (wāw)', vowel: 'ū', kind: 'long', carrier: 'و' }
];

/** Letters that can carry a vowel as consonants (alif is a seat for hamza or a long vowel). */
export const CONSONANTS: Letter[] = ALPHABET.filter((l) => l.id !== 'alif');

function consonantOf(letter: Letter): string {
  return letter.translit.split(' / ')[0]!;
}

export interface Syllable {
  text: string;
  translit: string;
}

/** The written syllable and its transliteration, built from the data above. */
export function syllable(letter: Letter, sign: Sign): Syllable {
  const c = consonantOf(letter);
  switch (sign.kind) {
    case 'none':
      return { text: letter.char + sign.mark, translit: c };
    case 'double':
      return { text: letter.char + sign.mark, translit: `${c}${c}a` };
    case 'tanwin':
      // Tanwīn al-fatḥ is written with a supporting alif (except after tā’ marbūṭa and hamza).
      return { text: letter.char + sign.mark + (sign.carrier ?? ''), translit: `${c}${sign.vowel}` };
    case 'long':
      return { text: letter.char + sign.mark + sign.carrier!, translit: `${c}${sign.vowel}` };
    default:
      return { text: letter.char + sign.mark, translit: `${c}${sign.vowel}` };
  }
}
