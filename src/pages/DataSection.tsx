import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button, Card, Eyebrow, Note } from '../components/ui';
import { Modal } from '../components/Modal';
import {
  BackupError,
  backupFileName,
  countActiveRecords,
  createBackup,
  deleteAllLocalData,
  getLastImportSnapshot,
  importBackup,
  parseBackup,
  undoLastImport,
  type Backup,
  type ImportMode
} from '../data/backup';
import { SYNCED_TABLES } from '../data/db';
import { getPersistenceStatus, requestPersistence, type PersistenceStatus } from '../lib/storage';
import { readPreference, writePreference } from '../lib/preferences';
import { formatDateTime } from '../lib/dates';
import { useLanguage } from '../lib/useLanguage';
import styles from './pages.module.css';

type Message = { kind: 'success' | 'error'; text: string } | null;

/** Reads a chosen file as text. FileReader is used as a fallback for older browsers. */
function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('read error'));
    reader.readAsText(file);
  });
}

function downloadText(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function DataSection() {
  const { t } = useTranslation();
  const language = useLanguage();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const [persistence, setPersistence] = useState<PersistenceStatus | null>(null);
  const [lastExport, setLastExport] = useState(() => readPreference('lastExportAt'));
  const [pending, setPending] = useState<Backup | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);

  const count = useLiveQuery(countActiveRecords) ?? 0;
  const snapshot = useLiveQuery(getLastImportSnapshot);

  useEffect(() => {
    void getPersistenceStatus().then(setPersistence);
  }, []);

  const fail = (error: unknown) => {
    const code = error instanceof BackupError ? error.code : 'unknown';
    setMessage({ kind: 'error', text: t(`data.errors.${code}`) });
  };

  const onExport = async () => {
    setBusy(true);
    try {
      const backup = await createBackup();
      const fileName = backupFileName();
      downloadText(fileName, JSON.stringify(backup, null, 2));
      writePreference('lastExportAt', backup.exportedAt);
      setLastExport(backup.exportedAt);
      setMessage({ kind: 'success', text: t('data.exported', { file: fileName }) });
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const onFileChosen = async (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = '';
    if (!file) return;
    setMessage(null);
    try {
      const backup = await parseBackup(await readFileText(file));
      setMode('merge');
      setPending(backup);
    } catch (error) {
      fail(error);
    }
  };

  const onConfirmImport = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const result = await importBackup(pending, mode);
      setPending(null);
      setMessage({ kind: 'success', text: t('data.imported', { ...result }) });
    } catch (error) {
      setPending(null);
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const onUndo = async () => {
    setBusy(true);
    try {
      if (await undoLastImport()) setMessage({ kind: 'success', text: t('data.undone') });
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    setBusy(true);
    try {
      await deleteAllLocalData();
      closeDelete();
      setMessage({ kind: 'success', text: t('data.deleted') });
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const closeImport = useCallback(() => setPending(null), []);
  const closeDelete = useCallback(() => {
    setDeleteOpen(false);
    setDeleteConfirmed(false);
  }, []);

  const nonEmptyTables = pending ? SYNCED_TABLES.filter((name) => pending.counts[name] > 0) : [];

  return (
    <Card as="section" className={styles.settingsCard} labelledBy="settings-data">
      <div className={styles.field}>
        <Eyebrow as="h2" id="settings-data">
          {t('data.title')}
        </Eyebrow>
        <p className={styles.intro}>{t('data.localOnly')}</p>
        <p className={styles.intro}>{t('data.count', { count })}</p>
        <Note>{lastExport ? t('data.lastExport', { date: formatDateTime(lastExport, language) }) : t('data.neverExported')}</Note>
      </div>

      <div className={styles.field}>
        <h3 className={styles.fieldLabel}>{t('data.persistence.title')}</h3>
        {persistence ? <Note>{t(`data.persistence.${persistence}`)}</Note> : null}
        {persistence === 'notGranted' ? (
          <div>
            <Button variant="secondary" onClick={() => void requestPersistence().then(setPersistence)}>
              {t('data.persistence.request')}
            </Button>
          </div>
        ) : null}
      </div>

      <div className={styles.field}>
        <div className={styles.buttonRow}>
          <Button onClick={() => void onExport()} disabled={busy}>
            {t('data.export')}
          </Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={busy}>
            {t('data.import')}
          </Button>
        </div>
        <Note>{t('data.exportHelp')}</Note>
        <Note>{t('data.importHelp')}</Note>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          tabIndex={-1}
          aria-label={t('data.import')}
          data-testid="backup-file-input"
          onChange={(event) => void onFileChosen(event.target.files?.[0])}
        />
      </div>

      {snapshot ? (
        <div className={styles.field}>
          <div>
            <Button variant="secondary" onClick={() => void onUndo()} disabled={busy}>
              {t('data.undo')}
            </Button>
          </div>
          <Note>{t('data.undoHelp', { date: formatDateTime(snapshot.takenAt, language) })}</Note>
        </div>
      ) : null}

      <div className={styles.field}>
        <div>
          <Button variant="ghost" tone="danger" onClick={() => setDeleteOpen(true)} disabled={busy}>
            {t('data.delete')}
          </Button>
        </div>
      </div>

      <div role="status" aria-live="polite" className={message ? (message.kind === 'error' ? styles.messageError : styles.messageSuccess) : undefined}>
        {message?.text}
      </div>

      <Modal
        open={pending !== null}
        title={t('data.importDialog.title')}
        onClose={closeImport}
        actions={
          <>
            <Button variant="secondary" onClick={closeImport}>
              {t('common.cancel')}
            </Button>
            <Button onClick={() => void onConfirmImport()} disabled={busy}>
              {t('data.importDialog.confirm')}
            </Button>
          </>
        }
      >
        {pending ? (
          <>
            <p className={styles.intro}>{t('data.importDialog.exportedAt', { date: formatDateTime(pending.exportedAt, language) })}</p>
            <div className={styles.field}>
              <h3 className={styles.fieldLabel}>{t('data.importDialog.contains')}</h3>
              {nonEmptyTables.length === 0 ? (
                <Note>{t('data.importDialog.empty')}</Note>
              ) : (
                <ul className={styles.summaryList}>
                  {nonEmptyTables.map((name) => (
                    <li key={name}>
                      <span>{t(`data.tables.${name}`)}</span>
                      <span>{pending.counts[name]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <fieldset className={styles.fieldset}>
              <legend className={styles.fieldLabel}>{t('data.importDialog.mode')}</legend>
              {(['merge', 'replace'] as const).map((option) => (
                <label key={option} className={styles.radioRow}>
                  <input type="radio" name="import-mode" value={option} checked={mode === option} onChange={() => setMode(option)} />
                  <span>
                    <span className={styles.radioTitle}>{t(`data.importDialog.${option}`)}</span>
                    <span className={styles.radioHelp}>{t(`data.importDialog.${option}Help`)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <Note>{t('data.importDialog.undoNote')}</Note>
          </>
        ) : null}
      </Modal>

      <Modal
        open={deleteOpen}
        title={t('data.deleteDialog.title')}
        onClose={closeDelete}
        actions={
          <>
            <Button variant="secondary" onClick={closeDelete}>
              {t('common.cancel')}
            </Button>
            <Button tone="danger" onClick={() => void onDelete()} disabled={!deleteConfirmed || busy}>
              {t('data.deleteDialog.confirm')}
            </Button>
          </>
        }
      >
        <p className={styles.intro}>{t('data.deleteDialog.text')}</p>
        <Note>{t('data.deleteDialog.advice')}</Note>
        <label className={styles.radioRow}>
          <input type="checkbox" checked={deleteConfirmed} onChange={(event) => setDeleteConfirmed(event.target.checked)} />
          <span>{t('data.deleteDialog.confirmCheck')}</span>
        </label>
      </Modal>
    </Card>
  );
}
