import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Note, cx } from '../../components/ui';
import { qiblaBearing } from './prayerTimes';
import type { PrayerLocation } from './prayerSettings';
import styles from './prayers.module.css';

type CompassState = 'off' | 'waiting' | 'active' | 'denied' | 'unsupported';

interface OrientationEventWithCompass extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

type PermissionRequester = { requestPermission?: () => Promise<'granted' | 'denied'> };

/**
 * Qibla direction. The bearing is always shown. The compass is optional, only
 * started when the user asks, and presented as a guide (sensor accuracy varies).
 */
export function QiblaCompass({ location, placeLabel }: { location: PrayerLocation; placeLabel: string }) {
  const { t } = useTranslation();
  const bearing = Math.round(qiblaBearing(location));
  const [state, setState] = useState<CompassState>('off');
  const [heading, setHeading] = useState<number | null>(null);
  const cleanup = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    cleanup.current();
    cleanup.current = () => {};
    setHeading(null);
    setState('off');
  }, []);

  useEffect(() => () => cleanup.current(), []);

  const start = async () => {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      setState('unsupported');
      return;
    }
    const requester = DeviceOrientationEvent as unknown as PermissionRequester;
    if (typeof requester.requestPermission === 'function') {
      try {
        if ((await requester.requestPermission()) !== 'granted') {
          setState('denied');
          return;
        }
      } catch {
        setState('denied');
        return;
      }
    }
    const eventName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    const onOrientation = (event: Event) => {
      const e = event as OrientationEventWithCompass;
      let value: number | null = null;
      if (typeof e.webkitCompassHeading === 'number') value = e.webkitCompassHeading; // iOS
      else if (e.alpha !== null && (e.absolute || eventName === 'deviceorientationabsolute')) value = 360 - e.alpha;
      if (value === null) return;
      const screenAngle = window.screen?.orientation?.angle ?? 0;
      setHeading((value + screenAngle + 360) % 360);
      setState('active');
    };
    window.addEventListener(eventName, onOrientation);
    setState('waiting');
    const timer = window.setTimeout(() => setState((current) => (current === 'waiting' ? 'unsupported' : current)), 4000);
    cleanup.current = () => {
      window.removeEventListener(eventName, onOrientation);
      window.clearTimeout(timer);
    };
  };

  const rotation = heading === null ? bearing : bearing - heading;
  const diff = heading === null ? null : Math.abs(((bearing - heading + 540) % 360) - 180);
  const aligned = diff !== null && diff <= 5;

  return (
    <div className={styles.qiblaBody}>
      <svg className={styles.dial} viewBox="0 0 220 220" direction="ltr" role="img" aria-label={t('prayer.qibla.dialLabel', { deg: bearing })}>
        <circle cx="110" cy="110" r="100" fill="var(--color-surface)" stroke="var(--color-line-strong)" />
        <circle cx="110" cy="110" r="84" fill="none" stroke="var(--color-beige)" />
        <g transform={heading === null ? undefined : `rotate(${-heading} 110 110)`} style={{ transition: 'transform var(--duration-slow) var(--ease-out)' }}>
          <text x="110" y="34" textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--color-text-muted)">
            {t('prayer.qibla.north')}
          </text>
          {[0, 90, 180, 270].map((deg) => (
            <line key={deg} x1="110" y1="14" x2="110" y2="22" stroke="var(--color-line-strong)" strokeWidth="2" transform={`rotate(${deg} 110 110)`} />
          ))}
        </g>
        <g className={styles.dialArrow} style={{ transform: `rotate(${rotation}deg)` }}>
          <line x1="110" y1="110" x2="110" y2="40" stroke={aligned ? 'var(--color-success)' : 'var(--color-rose-deep)'} strokeWidth="3" strokeLinecap="round" />
          <path d="M110 30 L102 46 L118 46 Z" fill={aligned ? 'var(--color-success)' : 'var(--color-rose-deep)'} />
        </g>
        <circle cx="110" cy="110" r="5" fill="var(--color-gold)" />
      </svg>
      <p className={styles.bearing}>{t('prayer.qibla.bearing', { deg: bearing })}</p>
      <Note>{t('prayer.qibla.explanation', { place: placeLabel })}</Note>
      <div>
        {state === 'off' || state === 'denied' || state === 'unsupported' ? (
          <Button variant="secondary" onClick={() => void start()}>
            {t('prayer.qibla.enableCompass')}
          </Button>
        ) : (
          <Button variant="secondary" onClick={stop}>
            {t('prayer.qibla.stopCompass')}
          </Button>
        )}
      </div>
      <p className={cx(styles.status, (state === 'denied' || state === 'unsupported') && styles.statusError, aligned && styles.aligned)} role="status" aria-live="polite">
        {state === 'waiting' && t('prayer.qibla.compassWaiting')}
        {state === 'active' && (aligned ? t('prayer.qibla.aligned') : t('prayer.qibla.compassActive'))}
        {state === 'denied' && t('prayer.qibla.compassDenied')}
        {state === 'unsupported' && t('prayer.qibla.compassUnsupported')}
      </p>
      <Note>{t('prayer.qibla.compassHelp')}</Note>
    </div>
  );
}
