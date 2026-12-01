import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Field, Page, formStyles } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Button, Card, CardLink, Eyebrow, Note, ProgressRing } from '../../components/ui';
import { LABEL_MAX, TARGET_MAX, createCounter, useCounters } from './store';
import styles from './dhikr.module.css';

export function DhikrPage() {
  const { t } = useTranslation();
  const counters = useCounters();
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('');

  const onCreate = (event: FormEvent) => {
    event.preventDefault();
    if (!label.trim()) return;
    void createCounter(label, target ? Number(target) : null).then(() => {
      setLabel('');
      setTarget('');
    });
  };

  return (
    <Page title={t('nav.dhikrLong')} subtitle={t('section.intro.dhikr')} back={{ to: '/dhikr-douas', label: t('nav.dhikrDouas') }}>
      <Card as="section" className={styles.section} labelledBy="dhikr-formulas">
        <Eyebrow as="h2" id="dhikr-formulas">
          {t('dhikrPage.formulasTitle')}
        </Eyebrow>
        <Note>{t('dhikrPage.formulasNote')}</Note>
      </Card>

      <section className={styles.section} aria-labelledby="dhikr-mine">
        <Eyebrow as="h2" id="dhikr-mine">
          {t('dhikrPage.mine')}
        </Eyebrow>
        {counters && counters.length === 0 ? (
          <Card>
            <EmptyState title={t('dhikrPage.emptyTitle')} text={t('dhikrPage.emptyText')} />
          </Card>
        ) : null}
        <div className={styles.list}>
          {(counters ?? []).map(({ counter, today }) => (
            <CardLink key={counter.id} to={`/dhikr/${counter.id}`} className={styles.card}>
              {counter.target ? <ProgressRing value={Math.min(today, counter.target)} max={counter.target} label={t('dhikrPage.ringLabel', { count: today, target: counter.target })} size={48} /> : null}
              <span className={styles.cardText}>
                <span className={styles.label}>{counter.label}</span>
                <span className={styles.meta}>{counter.target ? t('dhikrPage.todayOf', { count: today, target: counter.target }) : t('dhikrPage.today', { count: today })}</span>
              </span>
              <span className={styles.count} aria-hidden="true">
                {today}
              </span>
            </CardLink>
          ))}
        </div>
      </section>

      <Card as="section" labelledBy="dhikr-new">
        <form className={styles.form} onSubmit={onCreate}>
          <Eyebrow as="h2" id="dhikr-new">
            {t('dhikrPage.newTitle')}
          </Eyebrow>
          <Field label={t('dhikrPage.labelField')} hint={t('dhikrPage.labelHint')}>
            {(id, describedBy) => <input id={id} className={formStyles.input} value={label} maxLength={LABEL_MAX} aria-describedby={describedBy} onChange={(e) => setLabel(e.target.value)} />}
          </Field>
          <Field label={`${t('dhikrPage.targetField')} (${t('common.optional')})`}>
            {(id) => <input id={id} type="number" inputMode="numeric" min={1} max={TARGET_MAX} className={formStyles.input} value={target} onChange={(e) => setTarget(e.target.value)} />}
          </Field>
          <div>
            <Button type="submit" icon="plus" disabled={!label.trim()}>
              {t('dhikrPage.create')}
            </Button>
          </div>
        </form>
      </Card>
      <Link to="/bilan" className={formStyles.back}>
        <Icon name="review" size={18} />
        {t('nav.review')}
      </Link>
    </Page>
  );
}
