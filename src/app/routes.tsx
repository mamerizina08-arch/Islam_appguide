import type { RouteObject } from 'react-router';
import { AppShell } from './AppShell';
import { sections } from './navigation';
import { Dashboard } from '../features/dashboard/Dashboard';
import { RubriquesPage } from '../pages/RubriquesPage';
import { SettingsPage } from '../pages/SettingsPage';
import { PrayersPage } from '../features/prayers/PrayersPage';
import { PrayerSettingsPage } from '../features/prayers/PrayerSettingsPage';
import { ChallengeDetailPage, DhikrDouasPage, NotFoundPage, SectionPage } from '../pages/SectionPage';

const placeholderSections = [
  sections.quran,
  sections.invocations,
  sections.dhikr,
  sections.names,
  sections.prophets,
  sections.learn,
  sections.pray,
  sections.arabic,
  sections.challenges,
  sections.goals,
  sections.calendar,
  sections.review,
  sections.mySpace,
  sections.reminders
];

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: sections.rubriques.path.slice(1), element: <RubriquesPage /> },
      { path: sections.dhikrDouas.path.slice(1), element: <DhikrDouasPage /> },
      { path: sections.settings.path.slice(1), element: <SettingsPage /> },
      { path: sections.prayers.path.slice(1), element: <PrayersPage /> },
      { path: `${sections.prayers.path.slice(1)}/reglages`, element: <PrayerSettingsPage /> },
      { path: `${sections.challenges.path.slice(1)}/:id`, element: <ChallengeDetailPage /> },
      ...placeholderSections.map((section) => ({ path: section.path.slice(1), element: <SectionPage section={section} /> })),
      { path: '*', element: <NotFoundPage /> }
    ]
  }
];
