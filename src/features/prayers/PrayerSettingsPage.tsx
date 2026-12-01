import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../components/Icon';
import { Button, Card, Note, cx } from '../../components/ui';
import { PRAYER_IDS, type PrayerId } from '../../data/db';
import { updatePrayerSettings, useSettings } from '../../data/settings';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { CITIES_VERSION, cityLabel, cityToLocation, countryName, loadCities, nearestCity, searchCities, type City } from './cities';
import { methodParameters } from './prayerTimes';
import { HIGH_LATITUDE_RULES, MADHABS, MAX_ADJUSTMENT, METHOD_IDS, type HighLatitudeRuleId, type MethodId, type PrayerSettings } from './prayerSettings';
import { usePlaceLabel } from './PrayerSummary';
import uiStyles from '../../components/ui.module.css';
import styles from './prayers.module.css';

type ListState = { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; cities: City[] };
type GpsState = 'idle' | 'locating' | 'denied' | 'unavailable' | 'unsupported';

function useCityList() {
  const [state, setState] = useState<ListState>({ status: 'idle' });
  const load = () => {
    if (state.status === 'loading' || state.status === 'ready') return;
    setState({ status: 'loading' });
    loadCities()
      .then(({ cities }) => setState({ status: 'ready', cities }))
      .catch(() => setState({ status: 'error' }));
  };
  return { state, load };
}

function LocationSection({ settings }: { settings: PrayerSettings }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const placeLabel = usePlaceLabel();
  const { state, load } = useCityList();
  const [query, setQuery] = useState('');
  const [gps, setGps] = useState<GpsState>('idle');

  const results = useMemo(() => (state.status === 'ready' ? searchCities(state.cities, query, 12) : []), [state, query]);

  const choose = (city: City) => {
    void updatePrayerSettings({ location: cityToLocation(city) });
    setQuery('');
  };

  // Only when the user presses the button. Coordinates stay on the device, rounded to ~1 km.
  const useGps = () => {
    if (!('geolocation' in navigator)) {
      setGps('unsupported');
      return;
    }
    setGps('locating');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = Math.round(position.coords.latitude * 100) / 100;
          const lon = Math.round(position.coords.longitude * 100) / 100;
          const { cities } = await loadCities();
          const near = nearestCity(cities, { lat, lon });
          // The device's own time zone is the right one for where it currently is.
          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || near?.timezone || 'UTC';
          await updatePrayerSettings({
            location: {
              name: near?.name ?? `${lat}, ${lon}`,
              nameFr: near?.fr ?? '',
              nameAr: near?.ar ?? '',
              country: near?.country ?? 'ZZ',
              region: near?.region ?? '',
              lat,
              lon,
              timezone,
              source: 'gps'
            }
          });
          setGps('idle');
        } catch {
          setGps('unavailable');
        }
      },
      (error) => setGps(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 }
    );
  };

  return (
    <Card as="section" className={styles.sectionCard} labelledBy="prayer-location">
      <h2 id="prayer-location" className={styles.legend}>
        {t('prayer.settings.location')}
      </h2>
      <p className={styles.current}>{settings.location ? t('prayer.settings.current', { place: placeLabel(settings.location) }) : t('prayer.settings.none')}</p>

      <div className={styles.searchBox} role="search">
        <Icon name="search" size={19} />
        <label htmlFor="city-search" className="visually-hidden">
          {t('prayer.settings.searchLabel')}
        </label>
        <input
          id="city-search"
          type="search"
          autoComplete="off"
          value={query}
          placeholder={t('prayer.settings.searchPlaceholder')}
          onFocus={load}
          onChange={(event) => {
            load();
            setQuery(event.target.value);
          }}
        />
      </div>

      {state.status === 'loading' ? <Note>{t('prayer.settings.loadingCities')}</Note> : null}
      {state.status === 'error' ? (
        <div className={styles.empty}>
          <p className={cx(styles.status, styles.statusError)}>{t('prayer.settings.citiesError')}</p>
          <Button variant="secondary" onClick={load}>
            {t('prayer.settings.retry')}
          </Button>
        </div>
      ) : null}
      {state.status === 'ready' && query.trim().length >= 2 && results.length === 0 ? <Note>{t('prayer.settings.noCity')}</Note> : null}
      {results.length > 0 ? (
        <ul className={styles.results} aria-label={t('prayer.settings.results')}>
          {results.map((city) => (
            <li key={city.id}>
              <button type="button" className={styles.result} onClick={() => choose(city)}>
                <span className={styles.resultName}>{cityLabel(city, language)}</span>
                <span className={styles.resultMeta}>{[city.region, countryName(city.country, language)].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div>
        <Button variant="secondary" onClick={useGps} disabled={gps === 'locating'}>
          {t('prayer.settings.useGps')}
        </Button>
      </div>
      <p className={cx(styles.status, gps !== 'idle' && gps !== 'locating' && styles.statusError)} role="status" aria-live="polite">
        {gps === 'locating' && t('prayer.settings.gpsLocating')}
        {gps === 'denied' && t('prayer.settings.gpsDenied')}
        {gps === 'unavailable' && t('prayer.settings.gpsUnavailable')}
        {gps === 'unsupported' && t('prayer.settings.gpsUnsupported')}
      </p>
      <Note>{t('prayer.settings.gpsHelp')}</Note>
      <Note>{t('prayer.settings.attribution', { date: CITIES_VERSION })}</Note>
    </Card>
  );
}

function NumberField({ label, value, min, max, step, onCommit }: { label: string; value: number; min: number; max: number; step: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const parsed = Number(draft.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(max, Math.max(min, Math.round(parsed / step) * step));
      onCommit(clamped);
      setDraft(String(clamped));
    } else setDraft(String(value));
  };
  return (
    <label className={styles.label}>
      {label}
      <input
        className={styles.number}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
      />
    </label>
  );
}

function CalculationSection({ settings }: { settings: PrayerSettings }) {
  const { t } = useTranslation();
  const describe = (method: MethodId) => {
    if (method === 'Other') return t('prayer.settings.angles', { fajr: settings.customAngles.fajr, isha: settings.customAngles.isha });
    const p = methodParameters(method);
    return p.ishaInterval > 0
      ? t('prayer.settings.anglesInterval', { fajr: p.fajrAngle, interval: p.ishaInterval })
      : t('prayer.settings.angles', { fajr: p.fajrAngle, isha: p.ishaAngle });
  };

  return (
    <Card as="section" className={styles.sectionCard} labelledBy="prayer-calculation">
      <h2 id="prayer-calculation" className="visually-hidden">
        {t('prayer.settings.method')}
      </h2>
      <label className={styles.label}>
        <span className={styles.legend}>{t('prayer.settings.method')}</span>
        <select className={styles.select} value={settings.method} onChange={(event) => void updatePrayerSettings({ method: event.target.value as MethodId })}>
          {METHOD_IDS.map((method) => (
            <option key={method} value={method}>
              {t(`prayer.methods.${method}`)}
            </option>
          ))}
        </select>
      </label>
      <Note>{describe(settings.method)}</Note>
      <Note>{t('prayer.settings.methodHelp')}</Note>
      {settings.method === 'Other' ? (
        <div className={styles.grid2}>
          <NumberField label={t('prayer.settings.customFajr')} value={settings.customAngles.fajr} min={10} max={25} step={0.5} onCommit={(fajr) => void updatePrayerSettings({ customAngles: { ...settings.customAngles, fajr } })} />
          <NumberField label={t('prayer.settings.customIsha')} value={settings.customAngles.isha} min={10} max={25} step={0.5} onCommit={(isha) => void updatePrayerSettings({ customAngles: { ...settings.customAngles, isha } })} />
        </div>
      ) : null}

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t('prayer.settings.asr')}</legend>
        <Note>{t('prayer.settings.asrHelp')}</Note>
        {MADHABS.map((madhab) => (
          <label key={madhab} className={styles.radio}>
            <input type="radio" name="madhab" checked={settings.madhab === madhab} onChange={() => void updatePrayerSettings({ madhab })} />
            <span>{t(`prayer.settings.madhab.${madhab}`)}</span>
          </label>
        ))}
      </fieldset>

      <label className={styles.label}>
        <span className={styles.legend}>{t('prayer.settings.highLatitude')}</span>
        <select className={styles.select} value={settings.highLatitudeRule} onChange={(event) => void updatePrayerSettings({ highLatitudeRule: event.target.value as HighLatitudeRuleId })}>
          {HIGH_LATITUDE_RULES.map((rule) => (
            <option key={rule} value={rule}>
              {t(`prayer.settings.hlr.${rule}`)}
            </option>
          ))}
        </select>
      </label>
      <Note>{t('prayer.settings.highLatitudeHelp')}</Note>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t('prayer.settings.adjustments')}</legend>
        <Note>{t('prayer.settings.adjustmentsHelp')}</Note>
        <div className={styles.adjustments}>
          {PRAYER_IDS.map((id: PrayerId) => (
            <NumberField
              key={id}
              label={t(`prayers.${id}`)}
              value={settings.adjustments[id]}
              min={-MAX_ADJUSTMENT}
              max={MAX_ADJUSTMENT}
              step={1}
              onCommit={(minutes) => void updatePrayerSettings({ adjustments: { ...settings.adjustments, [id]: minutes } })}
            />
          ))}
        </div>
      </fieldset>
    </Card>
  );
}

export function PrayerSettingsPage() {
  const { t } = useTranslation();
  const settings = useSettings();
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to={sections.prayers.path} className={styles.settingsLink}>
          <Icon name="back" size={18} strokeWidth={1.6} mirrorInRtl />
          {t('nav.prayers')}
        </Link>
        <h1 className={cx(uiStyles.display, styles.title)}>{t('prayer.settings.title')}</h1>
        {settings ? (
          <>
            <LocationSection settings={settings.prayer} />
            <CalculationSection settings={settings.prayer} />
          </>
        ) : null}
      </div>
    </div>
  );
}
