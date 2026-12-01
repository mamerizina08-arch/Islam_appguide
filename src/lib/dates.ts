import type { Language } from '../i18n';

/** Latin digits everywhere, so times and dates read the same in every language. */
const LOCALES: Record<Language, string> = {
  fr: 'fr-FR',
  en: 'en-GB',
  ar: 'ar-u-nu-latn'
};

const capitalize = (text: string) => (text ? text.charAt(0).toLocaleUpperCase() + text.slice(1) : text);

export function formatGregorianDate(date: Date, language: Language): string {
  return capitalize(
    new Intl.DateTimeFormat(LOCALES[language], {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date)
  );
}

/**
 * Hijri date from the Umm al-Qura calendar built into the browser.
 * Local moon sighting can differ by a day or two, hence the adjustable offset
 * (setting planned for step 3).
 */
export function formatHijriDate(date: Date, language: Language, offsetDays = 0): string {
  const shifted = new Date(date.getTime() + offsetDays * 86_400_000);
  const locale = `${LOCALES[language].split('-u-')[0]}-u-ca-islamic-umalqura-nu-latn`;
  const formatted = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(shifted);
  // Some engines append an era marker (AH / هـ); it is redundant next to the Gregorian date.
  return formatted.replace(/\s?(AH|هـ)$/u, '').trim();
}

export function formatDayMonth(isoDate: string, language: Language): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return new Intl.DateTimeFormat(LOCALES[language], { day: 'numeric', month: 'long' }).format(date);
}

export function formatTime(hours: number, minutes: number, language: Language): string {
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  return language === 'fr' ? `${hh} h ${mm}` : `${hh}:${mm}`;
}

export function formatDuration(totalMinutes: number, language: Language): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const mm = String(minutes).padStart(2, '0');
  if (language === 'fr') return hours > 0 ? `${hours} h ${mm}` : `${minutes} min`;
  if (language === 'ar') return hours > 0 ? `${hours} س ${mm} د` : `${minutes} د`;
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
}

export function formatDateTime(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso));
}

/** Long date for a calendar day given as YYYY-MM-DD (e.g. the day in the prayer city's time zone). */
export function formatCalendarDay(isoDate: string, language: Language): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const noonUtc = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12));
  return capitalize(
    new Intl.DateTimeFormat(LOCALES[language], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(noonUtc)
  );
}
