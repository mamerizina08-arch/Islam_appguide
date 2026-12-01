import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Field, LinkButton, Page, formStyles } from '../../components/forms';
import { Modal } from '../../components/Modal';
import { Button, Card, Eyebrow, Note, cx } from '../../components/ui';
import { todayIso } from '../../lib/days';
import { useLanguage } from '../../lib/useLanguage';
import { LABEL_MAX, TARGET_MAX, deleteCounter, getDhikrCount, setDhikrCount, updateCounter, useCounter } from './store';
import styles from './dhikr.module.css';

const LOCALES = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn' } as const;

export function CounterPage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams();
  const data = useCounter(id);
  const [count, setCount] = useState<number | null>(null);
  const [dialog, setDialog] = useState<'reset' | 'delete' | 'edit' | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const day = useRef(todayIso());

  // The count shown is owned by this screen (instant on every tap) and saved after each change.
  useEffect(() => {
    if (!id) return;
    void getDhikrCount(id, day.current).then((value) => setCount((current) => current ?? value));
  }, [id]);

  if (data === undefined) return null;
  if (data === null) {
    return (
      <Page title={t('dhikrPage.notFound')} back={{ to: '/dhikr', label: t('nav.dhikrLong') }}>
        <LinkButton to="/dhikr">{t('dhikrPage.backToList')}</LinkButton>
      </Page>
    );
  }

  const { counter, history } = data;
  const value = count ?? 0;
  const change = (next: number) => {
    const safe = Math.max(0, next);
    setCount(safe);
    void setDhikrCount(counter.id, day.current, safe);
  };
  const tap = () => {
    change(value + 1);
    try {
      navigator.vibrate?.(8);
    } catch {
      // Haptics are optional.
    }
  };

  const shownHistory = history.map((entry) => (entry.date === day.current ? { ...entry, count: value } : entry));
  const max = Math.max(1, ...shownHistory.map((entry) => entry.count));
  const weekTotal = shownHistory.reduce((sum, entry) => sum + entry.count, 0);
  const activeDays = shownHistory.filter((entry) => entry.count > 0).length;
  const weekdayFormat = new Intl.DateTimeFormat(LOCALES[language], { weekday: 'short', timeZone: 'UTC' });
  const reached = counter.target !== null && value >= counter.target;

  return (
    <Page title={counter.label} back={{ to: '/dhikr', label: t('nav.dhikrLong') }}>
      <Card className={styles.counterScreen}>
        <button type="button" className={styles.tap} onClick={tap} aria-label={t('dhikrPage.tapLabel', { count: value })}>
          <span className={styles.tapCount} aria-hidden="true">
            {value}
          </span>
          <span className={styles.tapHint} aria-hidden="true">
            {counter.target ? t('dhikrPage.ofTarget', { target: counter.target }) : t('dhikrPage.tapHint')}
          </span>
        </button>
        <p className={reached ? styles.reached : styles.meta} role="status" aria-live="polite">
          {reached ? t('dhikrPage.reached') : t('dhikrPage.today', { count: value })}
        </p>
        <div className={styles.controls}>
          <Button variant="secondary" onClick={() => change(value - 1)} disabled={value === 0}>
            {t('dhikrPage.minusOne')}
          </Button>
          <Button variant="secondary" onClick={() => setDialog('reset')} disabled={value === 0}>
            {t('dhikrPage.reset')}
          </Button>
        </div>
      </Card>

      <Card as="section" className={styles.section} labelledBy="dhikr-week">
        <Eyebrow as="h2" id="dhikr-week">
          {t('dhikrPage.week')}
        </Eyebrow>
        <div className={styles.chart} role="img" aria-label={t('dhikrPage.chartLabel', { total: weekTotal, count: activeDays })}>
          {shownHistory.map((entry) => (
            <div key={entry.date} className={styles.barCol}>
              <span className={styles.barValue}>{entry.count || ''}</span>
              <div className={cx(styles.bar, entry.count === 0 && styles.barEmpty)} style={{ height: `${Math.round((entry.count / max) * 100)}%` }} />
              <span className={styles.barLabel}>{weekdayFormat.format(new Date(`${entry.date}T12:00:00Z`))}</span>
            </div>
          ))}
        </div>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{weekTotal}</span>
            <span className={styles.meta}>{t('dhikrPage.weekTotal')}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{activeDays}</span>
            <span className={styles.meta}>{t('dhikrPage.activeDays')}</span>
          </div>
        </div>
      </Card>

      <Card className={styles.section}>
        <div className={formStyles.actions}>
          <Button
            variant="secondary"
            onClick={() => {
              setEditLabel(counter.label);
              setEditTarget(counter.target ? String(counter.target) : '');
              setDialog('edit');
            }}
          >
            {t('common.edit')}
          </Button>
          <Button variant="ghost" tone="danger" onClick={() => setDialog('delete')}>
            {t('common.delete')}
          </Button>
        </div>
        <Note>{t('dhikrPage.privateNote')}</Note>
      </Card>

      <ConfirmDialog open={dialog === 'reset'} title={t('dhikrPage.resetTitle')} confirmLabel={t('dhikrPage.reset')} onClose={() => setDialog(null)} onConfirm={() => { change(0); setDialog(null); }}>
        <p>{t('dhikrPage.resetText')}</p>
      </ConfirmDialog>
      <ConfirmDialog open={dialog === 'delete'} title={t('dhikrPage.deleteTitle')} confirmLabel={t('common.delete')} tone="danger" onClose={() => setDialog(null)} onConfirm={() => void deleteCounter(counter.id).then(() => navigate('/dhikr', { replace: true }))}>
        <p>{t('dhikrPage.deleteText')}</p>
      </ConfirmDialog>
      <Modal
        open={dialog === 'edit'}
        title={t('dhikrPage.editTitle')}
        onClose={() => setDialog(null)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={!editLabel.trim()}
              onClick={() => void updateCounter(counter.id, { label: editLabel, target: editTarget ? Number(editTarget) : null }).then(() => setDialog(null))}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <Field label={t('dhikrPage.labelField')}>
          {(fieldId) => <input id={fieldId} className={formStyles.input} value={editLabel} maxLength={LABEL_MAX} onChange={(e) => setEditLabel(e.target.value)} />}
        </Field>
        <Field label={`${t('dhikrPage.targetField')} (${t('common.optional')})`}>
          {(fieldId) => <input id={fieldId} type="number" inputMode="numeric" min={1} max={TARGET_MAX} className={formStyles.input} value={editTarget} onChange={(e) => setEditTarget(e.target.value)} />}
        </Field>
      </Modal>
    </Page>
  );
}
