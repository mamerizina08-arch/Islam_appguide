import type { ReactElement } from 'react';

/**
 * Fine-line icon set (1.4px stroke) drawn for Zina.
 * No crescents or decorative stars, as required by the design brief.
 */
const paths = {
  home: <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  quran: (
    <>
      <path d="M12 6.5C10 5 7.5 4.5 4 4.5v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-14c-3.5 0-6 .5-8 2z" />
      <path d="M12 6.5v14" />
    </>
  ),
  dhikr: (
    <>
      <circle cx="12" cy="4.5" r="1.5" />
      <circle cx="16.8" cy="6.8" r="1.5" />
      <circle cx="18" cy="11.8" r="1.5" />
      <circle cx="7.2" cy="6.8" r="1.5" />
      <circle cx="6" cy="11.8" r="1.5" />
      <circle cx="12" cy="15.5" r="1.5" />
      <path d="M12 17v4.5" />
    </>
  ),
  invocations: (
    <>
      <path d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1z" />
      <path d="M7 16V4M10 10h4M10 13h4" />
    </>
  ),
  names: (
    <>
      <path d="M12 3l9 9-9 9-9-9z" />
      <path d="M12 8l4 4-4 4-4-4z" />
    </>
  ),
  prophets: <path d="M4 19.5V6a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13" />,
  learn: (
    <>
      <path d="M3 9l9-5 9 5-9 5z" />
      <path d="M7 11.5V16c1.5 1.5 3 2 5 2s3.5-.5 5-2v-4.5" />
    </>
  ),
  pray: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M8.5 10a3.5 3.5 0 0 1 7 0v8h-7z" />
    </>
  ),
  arabic: <path d="M4 7V5h16v2M12 5v14M9 19h6" />,
  challenges: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r=".8" />
    </>
  ),
  goals: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  journal: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  qibla: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
  review: <path d="M5 20V11M12 20V5M19 20v-6" />,
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1.2-3.5 4-5 7.5-5s6.3 1.5 7.5 5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.2-4.2" />
    </>
  ),
  chevron: <path d="M9 6l6 6-6 6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />
} satisfies Record<string, ReactElement>;

export type IconName = keyof typeof paths;

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Flip horizontally in right-to-left layouts (directional icons only). */
  mirrorInRtl?: boolean;
}

export function Icon({ name, size = 22, strokeWidth = 1.4, className, mirrorInRtl = false }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={[className, mirrorInRtl ? 'icon-mirror-rtl' : ''].filter(Boolean).join(' ') || undefined}
      style={{ flex: 'none' }}
    >
      {paths[name]}
    </svg>
  );
}
