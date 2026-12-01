import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, LinkButton, Page } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Card, CardLink, Chip, Eyebrow, Note, SourceTag } from '../../components/ui';
import { formatCalendarDay } from '../../lib/dates';
import { useLanguage } from '../../lib/useLanguage';
import { ENTRY_KINDS, useEntries, type EntryKind } from './store';
import pageStyles from '../../pages/pages.module.css';
import styles from './myspace.module.css';

const isKind = (value: string | null): value is EntryKind => (ENTRY_KINDS as readonly string[]).includes(value ?? '');

export function MySpacePage() {
  const { t } = useTranslation();
  const language = useLanguage();
  const [params, setParams] = useSearchParams();
  const kindParam = params.get('type');
  const kind: EntryKind | 'all' = isKind(kindParam) ? kindParam : 'all';
  const query = params.get('q') ?? '';
  const entries = useEntries(kind, query);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  return (
    <Page
      title={t('nav.mySpace')}
      subtitle={t('section.intro.mySpace')}
      actions={
        <LinkButton to={`/mon-espace/nouveau?type=${kind === 'all' ? 'journal' : kind}`} icon="plus">
          {t('mySpace.new')}
        </LinkButton>
      }
    >
      <p className={styles.privacy}>
        <Icon name="user" size={18} />
        {t('mySpace.privacy')}
      </p>

      <div className={styles.filters} role="group" aria-label={t('mySpace.filter')}>
        <Chip selected={kind === 'all'} onClick={() => update({ type: '' })}>
          {t('mySpace.kinds.all')}
        </Chip>
        {ENTRY_KINDS.map((option) => (
          <Chip key={option} selected={kind === option} onClick={() => update({ type: option })}>
            {t(`mySpace.kinds.${option}`)}
          </Chip>
        ))}
      </div>

      <div className={pageStyles.search} role="search">
        <Icon name="search" size={19} />
        <label htmlFor="myspace-search" className="visually-hidden">
          {t('mySpace.search')}
        </label>
        <input id="myspace-search" type="search" value={query} placeholder={t('mySpace.search')} onChange={(e) => update({ q: e.target.value })} />
      </div>

      {entries && entries.length === 0 ? (
        <Card>
          <EmptyState title={query ? t('mySpace.noResult') : t('mySpace.emptyTitle')} text={query ? undefined : t('mySpace.emptyText')} />
        </Card>
      ) : null}

      <div className={styles.list}>
        {(entries ?? []).map((entry) => {
          const firstLine = entry.body.trim().split('\n')[0] ?? '';
          return (
            <CardLink key={entry.id} to={`/mon-espace/${entry.id}`} className={styles.entry}>
              <span className={styles.entryTop}>
                <SourceTag kind="personal">{t(`mySpace.kinds.${entry.kind}`)}</SourceTag>
                <span className={styles.date}>{formatCalendarDay(entry.entryDate, language)}</span>
              </span>
              <span className={styles.entryTitle}>{entry.title.trim() || firstLine || t('mySpace.untitled')}</span>
              {entry.title.trim() && entry.body.trim() ? <span className={styles.excerpt}>{entry.body.trim()}</span> : null}
            </CardLink>
          );
        })}
      </div>

      <Card as="section" className={styles.section} labelledBy="myspace-saved">
        <Eyebrow as="h2" id="myspace-saved">
          {t('mySpace.savedTitle')}
        </Eyebrow>
        <Note>{t('mySpace.savedNote')}</Note>
      </Card>
      <Card as="section" className={styles.section} labelledBy="myspace-history">
        <Eyebrow as="h2" id="myspace-history">
          {t('mySpace.historyTitle')}
        </Eyebrow>
        <Note>{t('mySpace.historyNote')}</Note>
      </Card>
    </Page>
  );
}
