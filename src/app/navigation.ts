import type { IconName } from '../components/Icon';

/**
 * Single source of truth for every section of the app.
 * All sections are freely reachable: there is no imposed learning path.
 */
export interface Section {
  id: string;
  path: string;
  icon: IconName;
  /** i18n key of the full label (Rubriques page, page titles). */
  label: string;
  /** i18n key of the short label (rail, quick access). */
  shortLabel?: string;
  /** i18n key of the label in the desktop sidebar. */
  sidebarLabel?: string;
  /** i18n key of the section introduction. */
  intro: string;
}

const section = (s: Section) => s;

export const sections = {
  home: section({ id: 'home', path: '/', icon: 'home', label: 'nav.home', intro: '' }),
  quran: section({ id: 'quran', path: '/coran', icon: 'quran', label: 'nav.quran', intro: 'section.intro.quran' }),
  dhikrDouas: section({ id: 'dhikrDouas', path: '/dhikr-douas', icon: 'dhikr', label: 'nav.dhikrDouas', intro: 'section.intro.dhikrDouas' }),
  invocations: section({ id: 'invocations', path: '/invocations', icon: 'invocations', label: 'nav.invocationsLong', shortLabel: 'nav.invocations', intro: 'section.intro.invocations' }),
  dhikr: section({ id: 'dhikr', path: '/dhikr', icon: 'dhikr', label: 'nav.dhikrLong', shortLabel: 'nav.dhikr', intro: 'section.intro.dhikr' }),
  names: section({ id: 'names', path: '/noms-d-allah', icon: 'names', label: 'nav.namesLong', shortLabel: 'nav.names', sidebarLabel: 'nav.namesSidebar', intro: 'section.intro.names' }),
  prophets: section({ id: 'prophets', path: '/prophetes', icon: 'prophets', label: 'nav.prophetsLong', shortLabel: 'nav.prophets', sidebarLabel: 'nav.prophets', intro: 'section.intro.prophets' }),
  learn: section({ id: 'learn', path: '/apprendre', icon: 'learn', label: 'nav.learnIslam', shortLabel: 'nav.learn', sidebarLabel: 'nav.learnIslamShort', intro: 'section.intro.learn' }),
  pray: section({ id: 'pray', path: '/prier', icon: 'pray', label: 'nav.pray', shortLabel: 'nav.prayQuick', sidebarLabel: 'nav.prayShort', intro: 'section.intro.pray' }),
  arabic: section({ id: 'arabic', path: '/arabe', icon: 'arabic', label: 'nav.arabic', sidebarLabel: 'nav.arabicShort', intro: 'section.intro.arabic' }),
  prayers: section({ id: 'prayers', path: '/prieres', icon: 'qibla', label: 'nav.prayers', intro: 'section.intro.prayers' }),
  challenges: section({ id: 'challenges', path: '/defis', icon: 'challenges', label: 'nav.challengesLong', shortLabel: 'nav.challenges', sidebarLabel: 'nav.challengesGoals', intro: 'section.intro.challenges' }),
  goals: section({ id: 'goals', path: '/objectifs', icon: 'goals', label: 'nav.goals', intro: 'section.intro.goals' }),
  calendar: section({ id: 'calendar', path: '/calendrier', icon: 'calendar', label: 'nav.calendar', shortLabel: 'nav.calendarShort', intro: 'section.intro.calendar' }),
  review: section({ id: 'review', path: '/bilan', icon: 'review', label: 'nav.review', intro: 'section.intro.review' }),
  mySpace: section({ id: 'mySpace', path: '/mon-espace', icon: 'user', label: 'nav.mySpace', intro: 'section.intro.mySpace' }),
  journal: section({ id: 'journal', path: '/mon-espace', icon: 'journal', label: 'nav.journal', intro: 'section.intro.mySpace' }),
  rubriques: section({ id: 'rubriques', path: '/rubriques', icon: 'grid', label: 'nav.rubriques', intro: '' }),
  settings: section({ id: 'settings', path: '/parametres', icon: 'settings', label: 'nav.settings', intro: '' }),
  reminders: section({ id: 'reminders', path: '/rappels', icon: 'bell', label: 'nav.reminders', intro: 'section.intro.reminders' })
} as const;

export type SectionId = keyof typeof sections;

/** iPhone: the 5 validated tabs. `matches` keeps a tab highlighted on its sub-pages. */
export const tabBar: Array<{ section: Section; matches: string[] }> = [
  { section: sections.home, matches: ['/'] },
  { section: sections.quran, matches: ['/coran'] },
  { section: sections.dhikrDouas, matches: ['/dhikr-douas', '/invocations', '/dhikr'] },
  {
    section: sections.rubriques,
    matches: ['/rubriques', '/noms-d-allah', '/prophetes', '/apprendre', '/prier', '/arabe', '/prieres', '/defis', '/objectifs', '/calendrier', '/bilan']
  },
  { section: sections.mySpace, matches: ['/mon-espace'] }
];

/** iPad: vertical rail (validated mock-up). */
export const rail: { main: Section[]; bottom: Section[] } = {
  main: [
    sections.home,
    sections.quran,
    sections.invocations,
    sections.dhikr,
    sections.names,
    sections.prophets,
    sections.learn,
    sections.challenges,
    sections.rubriques
  ],
  bottom: [sections.mySpace]
};

/** Desktop: grouped sidebar (validated mock-up). */
export const sidebar: Array<{ title?: string; items: Section[] }> = [
  { items: [sections.home, sections.prayers, sections.challenges] },
  { title: 'groups.readInvoke', items: [sections.quran, sections.invocations, sections.dhikr, sections.names] },
  { title: 'groups.learn', items: [sections.prophets, sections.learn, sections.pray, sections.arabic] },
  { title: 'groups.personal', items: [sections.mySpace, sections.calendar, sections.review, sections.settings] }
];

/** "Rubriques" page groups (validated mock-up). */
export const rubriqueGroups: Array<{ title: string; items: Section[] }> = [
  { title: 'groups.readInvoke', items: [sections.quran, sections.invocations, sections.dhikr, sections.names] },
  { title: 'groups.learn', items: [sections.prophets, sections.learn, sections.pray, sections.arabic] },
  { title: 'groups.daily', items: [sections.prayers, sections.challenges, sections.goals, sections.calendar, sections.review] }
];

/** iPhone dashboard quick access (customisable in step 3). */
export const quickAccess: Section[] = [
  sections.quran,
  sections.invocations,
  sections.dhikr,
  sections.names,
  sections.prophets,
  sections.pray,
  sections.journal,
  sections.calendar
];

export function isPathActive(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => (prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`)));
}
