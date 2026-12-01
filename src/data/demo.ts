/**
 * DEMO DATA — layout samples for step 2 only.
 *
 * Nothing here is religious content. These are examples of the user's own data
 * (challenges, goals, prayer tracking) and sample prayer times, displayed with
 * a visible "sample data" notice. They are replaced by real, saved data in step 3.
 * (Prayer times are now calculated for real: see features/prayers.)
 */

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
