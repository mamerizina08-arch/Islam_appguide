import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Field, Page, formStyles } from '../../components/forms';
import { Button, Card, SourceTag } from '../../components/ui';
import { todayIso } from '../../lib/days';
import { BODY_MAX, ENTRY_KINDS, TITLE_MAX, deleteEntry, getEntry, isEmptyDraft, saveEntry, type EntryDraft, type EntryKind } from './store';
import styles from './myspace.module.css';

const SAVE_DELAY = 600;

/**
 * Free writing, no template. Saved automatically a moment after each change,
 * and immediately when leaving the page or switching apps.
 */
export function EntryEditorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const [params] = useSearchParams();
  const initialKind = (ENTRY_KINDS as readonly string[]).includes(params.get('type') ?? '') ? (params.get('type') as EntryKind) : 'journal';

  const [draft, setDraft] = useState<EntryDraft | null>(routeId ? null : { kind: initialKind, title: '', body: '', entryDate: todayIso() });
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'notFound'>('idle');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const idRef = useRef<string | null>(routeId ?? null);
  const pending = useRef<EntryDraft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (!routeId) return;
    void getEntry(routeId).then((entry) => {
      if (!entry) setStatus('notFound');
      else setDraft({ kind: entry.kind, title: entry.title, body: entry.body, entryDate: entry.entryDate });
    });
  }, [routeId]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const toSave = pending.current;
    pending.current = null;
    if (!toSave || (isEmptyDraft(toSave) && !idRef.current)) return chain.current;
    // Saves run one after the other, so the newest text always wins.
    chain.current = chain.current.then(async () => {
      const id = await saveEntry(idRef.current, toSave);
      if (!idRef.current) {
        idRef.current = id;
        window.history.replaceState(window.history.state, '', `/mon-espace/${id}`);
      }
      setStatus('saved');
    });
    return chain.current;
  }, []);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      void flush();
    };
  }, [flush]);

  if (status === 'notFound') {
    return (
      <Page title={t('mySpace.notFound')} back={{ to: '/mon-espace', label: t('nav.mySpace') }}>
        {null}
      </Page>
    );
  }
  if (!draft) return null;

  const change = (changes: Partial<EntryDraft>) => {
    const next = { ...draft, ...changes };
    setDraft(next);
    pending.current = next;
    setStatus('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY);
  };

  const onDelete = async () => {
    if (timer.current) clearTimeout(timer.current);
    pending.current = null;
    await chain.current;
    if (idRef.current) await deleteEntry(idRef.current);
    void navigate('/mon-espace', { replace: true });
  };

  return (
    <Page
      title={draft.kind === 'dua' ? t('mySpace.duaTitle') : t(`mySpace.kinds.${draft.kind}`)}
      subtitle={draft.kind === 'dua' ? <SourceTag kind="personal">{t('mySpace.duaTag')}</SourceTag> : undefined}
      back={{ to: '/mon-espace', label: t('nav.mySpace') }}
    >
      <Card className={styles.editor}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarFields}>
            <Field label={t('mySpace.kindLabel')}>
              {(id) => (
                <select id={id} className={formStyles.select} value={draft.kind} onChange={(e) => change({ kind: e.target.value as EntryKind })}>
                  {ENTRY_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t(`mySpace.kinds.${kind}`)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={t('mySpace.dateLabel')}>
              {(id) => <input id={id} type="date" className={formStyles.input} value={draft.entryDate} onChange={(e) => e.target.value && change({ entryDate: e.target.value })} />}
            </Field>
          </div>
          <span className={formStyles.saved} role="status" aria-live="polite">
            {status === 'saving' ? t('mySpace.saving') : status === 'saved' ? t('common.saved') : ''}
          </span>
        </div>
        <label htmlFor="entry-title" className="visually-hidden">
          {t('mySpace.titleLabel')}
        </label>
        <input id="entry-title" className={styles.titleInput} value={draft.title} maxLength={TITLE_MAX} placeholder={t('mySpace.titlePlaceholder')} onChange={(e) => change({ title: e.target.value })} />
        <label htmlFor="entry-body" className="visually-hidden">
          {t('mySpace.bodyLabel')}
        </label>
        <textarea id="entry-body" className={styles.body} value={draft.body} maxLength={BODY_MAX} placeholder={t(`mySpace.placeholders.${draft.kind}`)} onChange={(e) => change({ body: e.target.value })} />
        {draft.kind === 'dua' ? <p className={formStyles.hint}>{t('mySpace.duaNote')}</p> : null}
        <div className={formStyles.actions}>
          {idRef.current ? (
            <Button variant="ghost" tone="danger" onClick={() => setConfirmDelete(true)}>
              {t('common.delete')}
            </Button>
          ) : null}
        </div>
      </Card>
      <ConfirmDialog open={confirmDelete} title={t('mySpace.deleteTitle')} confirmLabel={t('common.delete')} tone="danger" onClose={() => setConfirmDelete(false)} onConfirm={() => void onDelete()}>
        <p>{t('mySpace.deleteText')}</p>
      </ConfirmDialog>
    </Page>
  );
}
