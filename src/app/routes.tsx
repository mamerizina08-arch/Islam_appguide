import type { RouteObject } from 'react-router';
import { AppShell } from './AppShell';
import { sections } from './navigation';
import { Dashboard } from '../features/dashboard/Dashboard';
import { RubriquesPage } from '../pages/RubriquesPage';
import { SettingsPage } from '../pages/SettingsPage';
import { PrayersPage } from '../features/prayers/PrayersPage';
import { PrayerSettingsPage } from '../features/prayers/PrayerSettingsPage';
import { ChallengesPage } from '../features/challenges/ChallengesPage';
import { ChallengeFormPage } from '../features/challenges/ChallengeFormPage';
import { ChallengeDetailPage } from '../features/challenges/ChallengeDetailPage';
import { GoalsPage } from '../features/goals/GoalsPage';
import { DhikrPage } from '../features/dhikr/DhikrPage';
import { CounterPage } from '../features/dhikr/CounterPage';
import { MySpacePage } from '../features/myspace/MySpacePage';
import { EntryEditorPage } from '../features/myspace/EntryEditorPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { RamadanPage } from '../features/calendar/RamadanPage';
import { ReviewPage } from '../features/review/ReviewPage';
import { RemindersPage } from '../features/reminders/RemindersPage';
import { QuranPage } from '../features/quran/QuranPage';
import { SurahPage } from '../features/quran/SurahPage';
import { VersePage } from '../features/quran/VersePage';
import { SourcesPage } from '../features/quran/SourcesPage';
import { CategoryPage, InvocationsPage } from '../features/invocations/InvocationsPage';
import { HadithPage } from '../features/invocations/HadithPage';
import { ArabicPage, LetterPage, VowelsPage } from '../features/arabic/ArabicPages';
import { LearnPage, PrayPage, ProphetsPage, TopicPage } from '../features/learn/LearnPages';
import { LEARN_TOPICS, PRAYER_TOPICS } from '../features/learn/topics';
import { DhikrDouasPage, NotFoundPage, SectionPage } from '../pages/SectionPage';

const placeholderSections = [
  sections.names,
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
      { path: 'objectifs', element: <GoalsPage /> },
      { path: 'apprendre', element: <LearnPage /> },
      { path: 'apprendre/:topic', element: <TopicPage topics={LEARN_TOPICS} base="/apprendre" backKey="nav.learnIslam" /> },
      { path: 'prier', element: <PrayPage /> },
      { path: 'prier/:topic', element: <TopicPage topics={PRAYER_TOPICS} base="/prier" backKey="nav.pray" /> },
      { path: 'prophetes', element: <ProphetsPage /> },
      { path: 'arabe', element: <ArabicPage /> },
      { path: 'arabe/lettre/:id', element: <LetterPage /> },
      { path: 'arabe/voyelles', element: <VowelsPage /> },
      { path: 'coran', element: <QuranPage /> },
      { path: 'coran/:sura', element: <SurahPage /> },
      { path: 'coran/:sura/:aya', element: <VersePage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'invocations', element: <InvocationsPage /> },
      { path: 'invocations/categorie/:id', element: <CategoryPage /> },
      { path: 'invocations/hadith/:id', element: <HadithPage /> },
      // Loaded on demand: the Supabase library is only downloaded when this screen is opened.
      { path: 'compte', lazy: () => import('../features/account/AccountPage').then((m) => ({ Component: m.AccountPage })) },
      { path: 'rappels', element: <RemindersPage /> },
      { path: 'bilan', element: <ReviewPage /> },
      { path: 'calendrier', element: <CalendarPage /> },
      { path: 'ramadan', element: <RamadanPage /> },
      { path: 'mon-espace', element: <MySpacePage /> },
      { path: 'mon-espace/nouveau', element: <EntryEditorPage /> },
      { path: 'mon-espace/:id', element: <EntryEditorPage /> },
      { path: 'dhikr', element: <DhikrPage /> },
      { path: 'dhikr/:id', element: <CounterPage /> },
      { path: 'defis', element: <ChallengesPage /> },
      { path: 'defis/nouveau', element: <ChallengeFormPage /> },
      { path: 'defis/:id', element: <ChallengeDetailPage /> },
      { path: 'defis/:id/modifier', element: <ChallengeFormPage /> },
      ...placeholderSections.map((section) => ({ path: section.path.slice(1), element: <SectionPage section={section} /> })),
      { path: '*', element: <NotFoundPage /> }
    ]
  }
];
