import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './SessionNotice.module.css';

/**
 * On the password-protected personal deployment, an expired session does not stop
 * Zina (it opens from its offline copy), but updates can no longer be downloaded.
 * This asks the server, when online, and offers to sign in again. Anywhere else
 * (development, tests, other hosting) the endpoint does not answer JSON: nothing shows.
 */
export async function checkDeploymentSession(): Promise<'signedIn' | 'expired' | 'none'> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'none';
  try {
    const response = await fetch('/__zina/status', { cache: 'no-store', credentials: 'same-origin' });
    if (!(response.headers.get('Content-Type') || '').includes('application/json')) return 'none';
    const body = (await response.json()) as { signedIn?: unknown };
    if (typeof body.signedIn !== 'boolean') return 'none';
    return body.signedIn ? 'signedIn' : 'expired';
  } catch {
    return 'none';
  }
}

export function SessionNotice() {
  const { t } = useTranslation();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    let alive = true;
    void checkDeploymentSession().then((state) => alive && setExpired(state === 'expired'));
    return () => {
      alive = false;
    };
  }, []);
  if (!expired) return null;
  return (
    <div className={styles.notice} role="status">
      <span>{t('deploy.expired')}</span>
      <a href="/__zina/login?next=/" className={styles.link}>
        {t('deploy.signIn')}
      </a>
    </div>
  );
}
