/**
 * The Arabic alphabet (linguistic data, not religious content), in the usual
 * hijā'ī order. Positional forms are not stored: they are produced by the font,
 * by joining the letter to its neighbours with a zero-width joiner (U+200D).
 * The six letters marked `joinsLeft: false` never connect to the following letter.
 */
export interface Letter {
  id: string;
  char: string;
  /** Name of the letter written in Arabic (read aloud by the browser voice). */
  nameAr: string;
  /** Transliterated name. */
  name: string;
  /** Usual transliteration of the sound. */
  translit: string;
  joinsLeft: boolean;
  sound: { fr: string; en: string };
}

const L = (id: string, char: string, nameAr: string, name: string, translit: string, fr: string, en: string, joinsLeft = true): Letter => ({
  id, char, nameAr, name, translit, joinsLeft, sound: { fr, en }
});

export const ALPHABET: Letter[] = [
  L('alif', 'ا', 'ألف', 'alif', 'ā', 'a long (ā) ; sert aussi de support à la hamza', 'long a (ā); also carries the hamza', false),
  L('ba', 'ب', 'باء', 'bā’', 'b', 'b', 'b'),
  L('ta', 'ت', 'تاء', 'tā’', 't', 't', 't'),
  L('tha', 'ث', 'ثاء', 'thā’', 'th', 'th de l’anglais « think »', 'th as in “think”'),
  L('jim', 'ج', 'جيم', 'jīm', 'j', 'dj, comme dans « djinn »', 'j as in “jam”'),
  L('ha', 'ح', 'حاء', 'ḥā’', 'ḥ', 'h fort et soufflé, venant du milieu de la gorge', 'strong breathy h from the middle of the throat'),
  L('kha', 'خ', 'خاء', 'khā’', 'kh', 'son raclé, comme la jota espagnole', 'rasping sound, like the Scottish “loch”'),
  L('dal', 'د', 'دال', 'dāl', 'd', 'd', 'd', false),
  L('dhal', 'ذ', 'ذال', 'dhāl', 'dh', 'th de l’anglais « this »', 'th as in “this”', false),
  L('ra', 'ر', 'راء', 'rā’', 'r', 'r roulé', 'rolled r', false),
  L('zay', 'ز', 'زاي', 'zāy', 'z', 'z', 'z', false),
  L('sin', 'س', 'سين', 'sīn', 's', 's', 's'),
  L('shin', 'ش', 'شين', 'shīn', 'sh', 'ch', 'sh'),
  L('sad', 'ص', 'صاد', 'ṣād', 'ṣ', 's emphatique, au son plus grave', 'emphatic s, deeper sound'),
  L('dad', 'ض', 'ضاد', 'ḍād', 'ḍ', 'd emphatique, au son plus grave', 'emphatic d, deeper sound'),
  L('ta2', 'ط', 'طاء', 'ṭā’', 'ṭ', 't emphatique, au son plus grave', 'emphatic t, deeper sound'),
  L('za2', 'ظ', 'ظاء', 'ẓā’', 'ẓ', 'th de « this », emphatique', 'emphatic th as in “this”'),
  L('ayn', 'ع', 'عين', '‘ayn', '‘', 'son guttural produit au milieu de la gorge, sans équivalent en français', 'throat sound from the middle of the throat, with no English equivalent'),
  L('ghayn', 'غ', 'غين', 'ghayn', 'gh', 'r grasseyé, comme dans « Paris »', 'like the French r in “Paris”'),
  L('fa', 'ف', 'فاء', 'fā’', 'f', 'f', 'f'),
  L('qaf', 'ق', 'قاف', 'qāf', 'q', 'k prononcé tout au fond de la gorge', 'k pronounced deep in the throat'),
  L('kaf', 'ك', 'كاف', 'kāf', 'k', 'k', 'k'),
  L('lam', 'ل', 'لام', 'lām', 'l', 'l', 'l'),
  L('mim', 'م', 'ميم', 'mīm', 'm', 'm', 'm'),
  L('nun', 'ن', 'نون', 'nūn', 'n', 'n', 'n'),
  L('ha2', 'ه', 'هاء', 'hā’', 'h', 'h expiré et léger, comme dans l’anglais « house »', 'light h as in “house”'),
  L('waw', 'و', 'واو', 'wāw', 'w / ū', 'w, comme dans « ouate » ; aussi ou long (ū)', 'w as in “water”; also long u (ū)', false),
  L('ya', 'ي', 'ياء', 'yā’', 'y / ī', 'y, comme dans « yaourt » ; aussi i long (ī)', 'y as in “yes”; also long i (ī)')
];

/** Additional characters met in reading, outside the 28 letters. */
export const SPECIAL: Array<Letter & { forms: Array<'isolated' | 'initial' | 'medial' | 'final'> }> = [
  { ...L('hamza', 'ء', 'همزة', 'hamza', '’', 'coup de glotte : un bref arrêt de la voix', 'glottal stop: a short catch in the voice', false), forms: ['isolated'] },
  { ...L('taMarbuta', 'ة', 'تاء مربوطة', 'tā’ marbūṭa', 'a / at', 't de fin de mot ; à la pause, on prononce seulement la voyelle qui précède', 'word-final t; when pausing, only the preceding vowel is pronounced', false), forms: ['isolated', 'final'] },
  { ...L('alifMaqsura', 'ى', 'ألف مقصورة', 'alif maqṣūra', 'ā', 'a long (ā) en fin de mot, écrit comme un yā’ sans points', 'word-final long a (ā), written like a yā’ without dots', false), forms: ['isolated', 'final'] }
];

const ZWJ = '‍';
export type Position = 'isolated' | 'initial' | 'medial' | 'final';

/** The glyph of a letter in a position, using the font's own contextual forms. */
export function formOf(letter: Pick<Letter, 'char' | 'joinsLeft'>, position: Position): string {
  switch (position) {
    case 'isolated':
      return letter.char;
    case 'initial':
      return letter.joinsLeft ? letter.char + ZWJ : letter.char;
    case 'medial':
      return letter.joinsLeft ? ZWJ + letter.char + ZWJ : ZWJ + letter.char;
    case 'final':
      return ZWJ + letter.char;
  }
}

export const POSITIONS: Position[] = ['isolated', 'initial', 'medial', 'final'];
