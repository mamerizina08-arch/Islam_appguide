import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { Session } from '@supabase/supabase-js';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Field, Page, Switch, formStyles } from '../../components/forms';
import { Button, Card, Eyebrow, Note, cx } from '../../components/ui';
import { formatDateTime } from '../../lib/dates';
import { readPreference, writePreference } from '../../lib/preferences';
import { useLanguage } from '../../lib/useLanguage';
import { readConfig, saveConfig, validateConfig, type SupabaseConfig } from './config';
import { checkAnonymousAccess, supabaseFor, supabaseRemote, type AnonCheck } from './remote';
import { forgetSyncState, resetPushCursor } from './sync';
import { isSyncEnabled, setSyncEnabled, syncNow, useSyncStatus } from './syncManager';
import styles from './account.module.css';

function useSession(config: SupabaseConfig | null) {
  const [session, setSession] = useState<Session | null | undefined>(config ? undefined : null);
  useEffect(() => {
    if (!config) {
      setSession(null);
      return;
    }
    const client = supabaseFor(config);
    void client.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [config]);
  return session;
}

function ProjectSection({ config, onChange }: { config: SupabaseConfig | null; onChange: (config: SupabaseConfig | null) => void }) {
  const { t } = useTranslation();
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [error, setError] = useState<{ field: 'url' | 'key'; code: string } | null>(null);
  const [editing, setEditing] = useState(!config);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const onSave = (event: FormEvent) => {
    event.preventDefault();
    const result = validateConfig(url, key);
    if (!result.ok) {
      setError({ field: result.field, code: result.error });
      return;
    }
    setError(null);
    saveConfig(result.config);
    setKey('');
    setEditing(false);
    onChange(result.config);
  };

  return (
    <Card as="section" className={styles.section} labelledBy="account-project">
      <Eyebrow as="h2" id="account-project">
        {t('account.step1')}
      </Eyebrow>
      {config && !editing ? (
        <>
          <p className={styles.ok}>{t('account.projectSaved', { ref: `${config.projectRef.slice(0, 4)}…${config.projectRef.slice(-4)}` })}</p>
          <div className={formStyles.actions}>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              {t('common.edit')}
            </Button>
            <Button variant="ghost" tone="danger" onClick={() => setConfirmRemove(true)}>
              {t('account.removeProject')}
            </Button>
          </div>
        </>
      ) : (
        <form className={styles.form} onSubmit={onSave} noValidate>
          <Note>{t('account.projectHelp')}</Note>
          <Field label={t('account.url')} hint={t('account.urlHint')} error={error?.field === 'url' ? t(`account.errors.${error.code}`) : undefined}>
            {(id, describedBy) => (
              <input id={id} className={formStyles.input} type="url" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://xxxxxxxx.supabase.co" value={url} aria-describedby={describedBy} onChange={(e) => setUrl(e.target.value)} />
            )}
          </Field>
          <Field label={t('account.key')} hint={t('account.keyHint')} error={error?.field === 'key' ? t(`account.errors.${error.code}`) : undefined}>
            {(id, describedBy) => (
              <input id={id} className={formStyles.input} type="text" autoComplete="off" spellCheck={false} placeholder="sb_publishable_…" value={key} aria-describedby={describedBy} onChange={(e) => setKey(e.target.value)} />
            )}
          </Field>
          <p className={styles.warning}>{t('account.neverSecret')}</p>
          <div className={formStyles.actions}>
            <Button type="submit">{t('common.save')}</Button>
            {config ? (
              <Button variant="ghost" onClick={() => setEditing(false)}>
                {t('common.cancel')}
              </Button>
            ) : null}
          </div>
        </form>
      )}
      <ConfirmDialog
        open={confirmRemove}
        title={t('account.removeTitle')}
        confirmLabel={t('account.removeProject')}
        tone="danger"
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => {
          if (config) void supabaseFor(config).auth.signOut();
          setSyncEnabled(false);
          forgetSyncState();
          saveConfig(null);
          setConfirmRemove(false);
          setEditing(true);
          onChange(null);
        }}
      >
        <p>{t('account.removeText')}</p>
      </ConfirmDialog>
    </Card>
  );
}

function SignInSection({ config, session }: { config: SupabaseConfig; session: Session | null | undefined }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: authError } = await supabaseFor(config).auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    setPassword('');
    if (authError) setError(/fetch|network/i.test(authError.message) ? t('account.errors.network') : t('account.errors.signIn'));
  };

  return (
    <Card as="section" className={styles.section} labelledBy="account-signin">
      <Eyebrow as="h2" id="account-signin">
        {t('account.step2')}
      </Eyebrow>
      {session === undefined ? null : session ? (
        <>
          <p className={styles.ok}>{t('account.signedIn', { email: session.user.email ?? '' })}</p>
          <div>
            <Button
              variant="secondary"
              onClick={() => {
                setSyncEnabled(false);
                void supabaseFor(config).auth.signOut();
              }}
            >
              {t('account.signOut')}
            </Button>
          </div>
        </>
      ) : (
        <form className={styles.form} onSubmit={(e) => void onSignIn(e)}>
          <Note>{t('account.signInHelp')}</Note>
          <Field label={t('account.email')}>
            {(id) => <input id={id} className={formStyles.input} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Field label={t('account.password')}>
            {(id) => <input id={id} className={formStyles.input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {error ? (
            <p className={styles.error} role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <Button type="submit" disabled={busy || !email.trim() || !password}>
              {t('account.signIn')}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

type CheckState = { anon: AnonCheck; foreign: number | 'error' } | null;

function SafetySection({ config, onVerified }: { config: SupabaseConfig; onVerified: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [sqlConfirmed, setSqlConfirmed] = useState(false);
  const [checks, setChecks] = useState<CheckState>(null);
  const [busy, setBusy] = useState(false);
  const verifiedAt = readPreference('sync.verifiedAt');

  const run = async () => {
    setBusy(true);
    const anon = await checkAnonymousAccess(config).catch(() => 'unreachable' as const);
    const foreign = await supabaseRemote(supabaseFor(config))
      .foreignRowCount()
      .catch(() => 'error' as const);
    setChecks({ anon, foreign });
    setBusy(false);
    if (sqlConfirmed && anon === 'blocked' && foreign === 0) {
      writePreference('sync.verifiedAt', new Date().toISOString());
      onVerified();
    }
  };

  const anonOk = checks?.anon === 'blocked';
  const foreignOk = checks?.foreign === 0;

  return (
    <Card as="section" className={styles.section} labelledBy="account-safety">
      <Eyebrow as="h2" id="account-safety">
        {t('account.step3')}
      </Eyebrow>
      {verifiedAt ? <p className={styles.ok}>{t('account.verifiedOn', { date: formatDateTime(verifiedAt, language) })}</p> : null}
      <Note>{t('account.safetyHelp')}</Note>
      <label className={styles.check}>
        <input type="checkbox" checked={sqlConfirmed} onChange={(e) => setSqlConfirmed(e.target.checked)} />
        <span>{t('account.sqlConfirm')}</span>
      </label>
      <div>
        <Button variant="secondary" onClick={() => void run()} disabled={!sqlConfirmed || busy}>
          {busy ? t('account.checking') : t('account.runChecks')}
        </Button>
      </div>
      {checks ? (
        <ul className={styles.checks}>
          <li className={cx(anonOk ? styles.ok : styles.error)}>{t(`account.anon.${checks.anon}`)}</li>
          <li className={cx(foreignOk ? styles.ok : styles.error)}>
            {checks.foreign === 'error' ? t('account.foreign.error') : checks.foreign === 0 ? t('account.foreign.none') : t('account.foreign.some', { count: checks.foreign })}
          </li>
          {!(anonOk && foreignOk) ? <li className={styles.error}>{t('account.checksFailed')}</li> : null}
        </ul>
      ) : null}
    </Card>
  );
}

function SyncSection({ config, userId }: { config: SupabaseConfig; userId: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const status = useSyncStatus();
  const [enabled, setEnabled] = useState(isSyncEnabled());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  return (
    <Card as="section" className={styles.section} labelledBy="account-sync">
      <Eyebrow as="h2" id="account-sync">
        {t('account.step4')}
      </Eyebrow>
      <Switch
        label={t('account.syncSwitch')}
        hint={t('account.syncHint')}
        checked={enabled}
        onChange={(next) => {
          setEnabled(next);
          setSyncEnabled(next);
        }}
      />
      <p className={cx(status.state === 'error' ? styles.error : styles.meta)} role="status" aria-live="polite">
        {status.state === 'syncing'
          ? t('account.status.syncing')
          : status.state === 'offline'
            ? t('account.status.offline')
            : status.state === 'error'
              ? t(`account.syncErrors.${status.error ?? 'network'}`)
              : status.lastSyncAt
                ? t('account.status.last', { date: formatDateTime(status.lastSyncAt, language) })
                : t(status.state === 'off' ? 'account.status.off' : 'account.status.never')}
      </p>
      {enabled ? (
        <div>
          <Button variant="secondary" onClick={() => void syncNow()} disabled={status.state === 'syncing'}>
            {t('account.syncNow')}
          </Button>
        </div>
      ) : null}
      <Note>{t('account.localFirst')}</Note>
      <div>
        <Button variant="ghost" tone="danger" onClick={() => setConfirmDelete(true)}>
          {t('account.deleteServer')}
        </Button>
      </div>
      {deleted ? <p className={styles.ok}>{t('account.deletedServer')}</p> : null}
      <ConfirmDialog
        open={confirmDelete}
        title={t('account.deleteServerTitle')}
        confirmLabel={t('account.deleteServer')}
        tone="danger"
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setEnabled(false);
          setSyncEnabled(false);
          void supabaseFor(config)
            .from('user_records')
            .delete()
            .eq('user_id', userId)
            .then(({ error }) => {
              setConfirmDelete(false);
              if (!error) {
                resetPushCursor();
                writePreference('sync.pulledUntil', '');
                setDeleted(true);
              }
            });
        }}
      >
        <p>{t('account.deleteServerText')}</p>
      </ConfirmDialog>
    </Card>
  );
}

export function AccountPage() {
  const { t } = useTranslation();
  const [config, setConfig] = useState<SupabaseConfig | null>(() => readConfig());
  const session = useSession(config);
  const [verified, setVerified] = useState(() => Boolean(readPreference('sync.verifiedAt')));

  return (
    <Page title={t('account.title')} subtitle={t('account.intro')} back={{ to: '/parametres', label: t('nav.settings') }}>
      <ProjectSection config={config} onChange={setConfig} />
      {config ? <SignInSection config={config} session={session} /> : null}
      {config && session ? <SafetySection config={config} onVerified={() => setVerified(true)} /> : null}
      {config && session && verified ? <SyncSection config={config} userId={session.user.id} /> : null}
    </Page>
  );
}
