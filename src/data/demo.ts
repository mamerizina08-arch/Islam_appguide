/**
 * DEMO DATA — layout samples for step 2 only.
 *
 * Nothing here is religious content. These are examples of the user's own data
 * (challenges, goals, prayer tracking) and sample prayer times, displayed with
 * a visible "sample data" notice. They are replaced by real, saved data and
 * calculated prayer times in step 3.
 */

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface DemoPrayer {
  id: PrayerId;
  hours: number;
  minutes: number;
}

/** Sample times, roughly plausible for Paris in early December. Not calculated. */
export const demoPrayers: DemoPrayer[] = [
  { id: 'fajr', hours: 6, minutes: 52 },
  { id: 'dhuhr', hours: 12, minutes: 0 },
  { id: 'asr', hours: 14, minutes: 10 },
  { id: 'maghrib', hours: 16, minutes: 55 },
  { id: 'isha', hours: 18, minutes: 35 }
];

export const demoNextPrayer: { id: PrayerId; minutesLeft: number } = { id: 'asr', minutesLeft: 72 };

export const demoPrayersDone: PrayerId[] = ['fajr', 'dhuhr'];

export interface DemoChallenge {
  id: string;
  title: string;
  done: number;
  total: number;
  /** Which date to show on the compact card. */
  show: { kind: 'end' | 'start'; date: string };
}

export const demoChallenges: DemoChallenge[] = [
  { id: 'lire-coran-30-jours', title: 'Lire le Coran chaque jour', done: 12, total: 30, show: { kind: 'end', date: '2026-12-30' } },
  { id: 'adhkar-matin-7-jours', title: 'Adhkar du matin', done: 4, total: 7, show: { kind: 'start', date: '2026-11-27' } },
  { id: 'histoires-prophetes', title: 'Découvrir les histoires des prophètes', done: 2, total: 25, show: { kind: 'start', date: '2026-11-15' } }
];

export interface DemoGoal {
  id: string;
  title: string;
  done: boolean;
}

export const demoGoals: DemoGoal[] = [
  { id: 'sourate', title: 'Lire une sourate', done: true },
  { id: 'invocation', title: 'Apprendre une invocation', done: false },
  { id: 'prophete', title: 'Étudier l’histoire d’un prophète', done: false }
];

export const demoNamesChallenge = { learned: 1, total: 3 };
