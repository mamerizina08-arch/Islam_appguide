import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState, Field, Page, formStyles } from '../../components/forms';
import { Button, Card, Eyebrow, Note, cx } from '../../components/ui';
import { formatDayMonth } from '../../lib/dates';
import { addDays } from '../../lib/days';
import { useLanguage } from '../../lib/useLanguage';
import { useOptimisticValue } from '../../lib/useOptimistic';
import { sections } from '../../app/navigation';
import { GOAL_TITLE_MAX, addGoal, carryOver, deleteGoal, updateGoal, useCurrentWeek, useGoals, usePastWeeks, type Goal } from './store';
import styles from './goals.module.css';

export function useWeekRange() {
  const { t } = useTranslation();
  const language = useLanguage();
  return (week: string) => t('goalsPage.weekRange', { from: formatDayMonth(week, language), to: formatDayMonth(addDays(week, 6), language) });
}

function GoalItem({ goal }: { goal: Goal }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal.title);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useOptimisticValue(goal.done);

  const save = () => {
    if (draft.trim()) void updateGoal(goal.id, { title: draft });
    else setDraft(goal.title);
    setEditing(false);
  };

  return (
    <li className={styles.item}>
      {editing ? (
        <input
          className={styles.editInput}
          value={draft}
          maxLength={GOAL_TITLE_MAX}
          aria-label={t('goalsPage.editLabel')}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') {
              setDraft(goal.title);
              setEditing(false);
            }
          }}
        />
      ) : (
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => {
              setDone(e.target.checked);
              void updateGoal(goal.id, { done: e.target.checked });
            }}
          />
          <span className={cx(styles.title, done && styles.done)}>
            {goal.title}
            {goal.carriedFrom ? <span className={styles.carried}>{t('goalsPage.carried')}</span> : null}
          </span>
        </label>
      )}
      {!editing ? (
        <>
          <button type="button" className={styles.iconButton} aria-label={t('goalsPage.editGoal', { title: goal.title })} onClick={() => setEditing(true)}>
            ✎
          </button>
          <button type="button" className={styles.iconButton} aria-label={t('goalsPage.deleteGoal', { title: goal.title })} onClick={() => setConfirm(true)}>
            ×
          </button>
        </>
      ) : null}
      <ConfirmDialog open={confirm} title={t('goalsPage.deleteTitle')} confirmLabel={t('common.delete')} tone="danger" onClose={() => setConfirm(false)} onConfirm={() => void deleteGoal(goal.id).then(() => setConfirm(false))}>
        <p>{goal.title}</p>
      </ConfirmDialog>
    </li>
  );
}

export function GoalsPage() {
  const { t } = useTranslation();
  const week = useCurrentWeek();
  const goals = useGoals(week);
  const past = usePastWeeks(week);
  const weekRange = useWeekRange();
  const [title, setTitle] = useState('');

  const onAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!week || !title.trim()) return;
    void addGoal(week, title).then(() => setTitle(''));
  };

  const done = (goals ?? []).filter((goal) => goal.done).length;
  const carriedIds = new Set((goals ?? []).map((goal) => goal.carriedFrom).filter(Boolean));

  return (
    <Page title={t('nav.goals')} subtitle={week ? weekRange(week) : undefined} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      <Card as="section" className={styles.section} labelledBy="goals-current">
        <div className={styles.weekHeader}>
          <Eyebrow as="h2" id="goals-current">
            {t('goalsPage.thisWeek')}
          </Eyebrow>
          {goals && goals.length > 0 ? <span className={styles.meta}>{t('goals.done', { done, total: goals.length })}</span> : null}
        </div>
        {goals && goals.length === 0 ? <EmptyState title={t('goalsPage.emptyTitle')} text={t('goalsPage.emptyText')} /> : null}
        {goals && goals.length > 0 ? (
          <ul className={styles.list}>
            {goals.map((goal) => (
              <GoalItem key={goal.id} goal={goal} />
            ))}
          </ul>
        ) : null}
        <form className={styles.addForm} onSubmit={onAdd}>
          <Field label={t('goalsPage.newLabel')}>
            {(id) => <input id={id} className={formStyles.input} value={title} maxLength={GOAL_TITLE_MAX} placeholder={t('goalsPage.placeholder')} onChange={(e) => setTitle(e.target.value)} />}
          </Field>
          <Button type="submit" icon="plus" disabled={!title.trim()}>
            {t('common.add')}
          </Button>
        </form>
        <Note>{t('goalsPage.renewNote')}</Note>
      </Card>

      {past && past.length > 0 ? (
        <section className={styles.section} aria-labelledby="goals-history">
          <Eyebrow as="h2" id="goals-history">
            {t('goalsPage.history')}
          </Eyebrow>
          {past.map((history) => {
            const accomplished = history.goals.filter((goal) => goal.done).length;
            return (
              <Card key={history.weekStart} as="article" className={styles.section}>
                <div className={styles.weekHeader}>
                  <h3 className={styles.weekTitle}>{weekRange(history.weekStart)}</h3>
                  <span className={styles.meta}>{t('goalsPage.accomplished', { done: accomplished, total: history.goals.length })}</span>
                </div>
                <ul className={styles.list}>
                  {history.goals.map((goal) => (
                    <li key={goal.id} className={styles.item}>
                      <span className={cx(styles.check, styles.title, goal.done && styles.done)}>{goal.title}</span>
                      {!goal.done && week ? (
                        <button type="button" className={styles.carry} disabled={carriedIds.has(goal.id)} onClick={() => void carryOver(goal, week)}>
                          {carriedIds.has(goal.id) ? t('goalsPage.carriedDone') : t('goalsPage.carry')}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </section>
      ) : null}
    </Page>
  );
}
