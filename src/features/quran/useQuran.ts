import { useSettings, type QuranTranslationChoice } from '../../data/settings';
import { loadQuranText, loadSurahs, loadTranslation, type QuranText, type SurahMeta, type Translation } from '../../content/quran';
import { useAsync } from '../../lib/useAsync';

export interface QuranData {
  surahs: SurahMeta[];
  text: QuranText;
  translation: Translation | null;
  choice: QuranTranslationChoice;
}

/** Surah list, Tanzil text and the translation chosen in the settings. */
export function useQuran(): { data: QuranData | undefined; error: boolean } {
  const settings = useSettings();
  const choice = settings?.quranTranslation;
  return useAsync(async () => {
    if (!choice) throw new Error('settings');
    const [surahs, text, translation] = await Promise.all([loadSurahs(), loadQuranText(), choice === 'none' ? Promise.resolve(null) : loadTranslation(choice)]);
    return { surahs, text, translation, choice };
  }, [choice]);
}

export function surahName(surah: SurahMeta, language: 'fr' | 'en' | 'ar') {
  return surah.name[language];
}
