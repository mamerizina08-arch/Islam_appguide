/**
 * Learning topics, each mapped to HadeethEnc categories (a verified, authorised
 * source). A topic without a matching category is shown as "not available":
 * hadiths are never sorted by keyword or by our own judgement.
 */
export interface Topic {
  id: string;
  /** HadeethEnc category ids whose hadiths are shown, in this order. */
  categories: string[];
}

export const LEARN_TOPICS: Topic[] = [
  { id: 'islam', categories: ['88', '338'] },
  { id: 'faithAllah', categories: ['59'] },
  { id: 'angels', categories: ['60'] },
  { id: 'books', categories: ['61'] },
  { id: 'messengers', categories: ['62'] },
  { id: 'lastDay', categories: ['63', '324'] },
  { id: 'destiny', categories: ['64'] },
  { id: 'prophet', categories: ['367', '81'] },
  { id: 'companions', categories: ['66', '276'] },
  { id: 'manners', categories: ['267', '282'] },
  { id: 'repentance', categories: ['321'] },
  { id: 'quran', categories: ['1'] },
  { id: 'patience', categories: [] },
  { id: 'gratitude', categories: [] }
];

export const PRAYER_TOPICS: Topic[] = [
  { id: 'purification', categories: ['133'] },
  { id: 'ablutions', categories: ['437'] },
  { id: 'ghusl', categories: ['438'] },
  { id: 'tayammum', categories: ['439'] },
  { id: 'obligation', categories: ['456', '457'] },
  { id: 'adhan', categories: ['458'] },
  { id: 'conditions', categories: ['460'] },
  { id: 'description', categories: ['464'] },
  { id: 'recommended', categories: ['463'] },
  { id: 'remembrances', categories: ['465'] },
  { id: 'invalidators', categories: ['466', '467'] }
];

export const PROPHETS_TOPIC: Topic = { id: 'prophets', categories: ['80', '62'] };
