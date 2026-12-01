import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../lib/useLanguage';
import { locationName } from './prayerTimes';
import type { PrayerLocation, PrayerSettings } from './prayerSettings';

export function usePlaceLabel() {
  const { t } = useTranslation();
  const language = useLanguage();
  return (location: PrayerLocation) => {
    const name = locationName(location, language);
    return location.source === 'gps' ? t('prayer.settings.gpsPlace', { city: name }) : name;
  };
}

/** "Paris · Muslim World League" */
export function PrayerSummary({ settings }: { settings: PrayerSettings & { location: PrayerLocation } }) {
  const { t } = useTranslation();
  const placeLabel = usePlaceLabel();
  return <>{t('prayer.summary', { city: placeLabel(settings.location), method: t(`prayer.methods.${settings.method}`) })}</>;
}
