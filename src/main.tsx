import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { registerSW } from 'virtual:pwa-register';

// Fonts are bundled with the app (no request to Google): private and available offline.
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
// Quran text only (Tanzil Uthmani). SIL Open Font License.
import '@fontsource/amiri-quran/400.css';

import './styles/global.css';
import './i18n';
import { routes } from './app/routes';
import { migrateLegacyPreferences } from './data/settings';

void migrateLegacyPreferences().catch(() => {
  // Not blocking: the old first name simply stays where it was and the next launch retries.
});

const router = createBrowserRouter(routes);

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing');

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

// Offline support: the service worker caches the app shell and updates itself.
registerSW({ immediate: true });
