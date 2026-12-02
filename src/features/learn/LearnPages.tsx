import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, LinkButton, Page } from '../../components/forms';
import { Card, CardLink, Eyebrow, Note } from '../../components/ui';
import { loadCategories, loadHadiths } from '../../content/hadith';
import { useAsync } from '../../lib/useAsync';
import { useLanguage } from '../../lib/useLanguage';
import { sections } from '../../app/navigation';
import { categoryTitle } from '../invocations/InvocationsPage';
import { LEARN_TOPICS, PRAYER_TOPICS, PROPHETS_TOPIC, type Topic } from './topics';
import styles from '../invocations/invocations.module.css';

function useTopicData(topic: Topic | undefined) {
  const language = useLanguage();
  return useAsync(async () => {
    const [categories, local, ar] = await Promise.all([loadCategories(), loadHadiths(language), loadHadiths('ar')]);
    const groups = (topic?.categories ?? [])
      .map((id) => categories.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    return { groups, local, ar };
  }, [topic?.id, language]);
}

/** Hadiths of a topic, grouped by HadeethEnc category, each listed once. */
function TopicHadiths({ topic, from }: { topic: Topic; from: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { data, error } = useTopicData(topic);
  if (error) return <Note>{t('quran.loadError')}</Note>;
  if (!data) return null;
  const seen = new Set<string>();
  return (
    <>
      {data.groups.map((group) => {
        const ids = group.hadiths.filter((id) => !seen.has(id) && seen.add(id));
        if (ids.length === 0) return null;
        return (
          <section key={group.id} className={styles.section} aria-labelledby={`grp-${group.id}`}>
            <Eyebrow as="h2" id={`grp-${group.id}`}>
              {categoryTitle(group, language)} · {ids.length}
            </Eyebrow>
            <ul className={styles.list}>
              {ids.map((id) => {
                const local = data.local.hadiths[id];
                const h = local ?? data.ar.hadiths[id];
                if (!h) return null;
                return (
                  <li key={id}>
                    <Link to={`/invocations/hadith/${id}?from=${encodeURIComponent(from)}`} className={styles.row}>
                      <span className={styles.rowTitle} dir={!local && language !== 'ar' ? 'rtl' : undefined}>
                        {h.title}
                      </span>
                      <span className={styles.grade}>{h.grade}</span>
                      {!local && language !== 'ar' ? <span className={styles.meta}>{t('invocations.arabicOnly')}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <Note>{t('learn.sourceNote')}</Note>
    </>
  );
}

function TopicList({ topics, base }: { topics: Topic[]; base: string }) {
  const { t } = useTranslation();
  return (
    <section className={styles.grid} aria-label={t('learn.topics')}>
      {topics.map((topic) => (
        <CardLink key={topic.id} to={`${base}/${topic.id}`} className={styles.category}>
          <span className={styles.categoryTitle}>{t(`learn.topic.${topic.id}`)}</span>
          {topic.categories.length === 0 ? <span className={styles.meta}>{t('learn.notAvailableShort')}</span> : null}
        </CardLink>
      ))}
    </section>
  );
}

export function LearnPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('nav.learnIslam')} subtitle={t('learn.intro')} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      <Card className={styles.notice}>
        <p>{t('learn.honest')}</p>
      </Card>
      <TopicList topics={LEARN_TOPICS} base="/apprendre" />
      <Card>
        <Eyebrow as="h2">{t('learn.alsoTitle')}</Eyebrow>
        <p className={styles.text}>
          <Link to="/invocations">{t('nav.invocationsLong')}</Link> · <Link to="/prier">{t('nav.pray')}</Link> · <Link to="/prophetes">{t('nav.prophetsLong')}</Link> · <Link to="/noms-d-allah">{t('nav.namesLong')}</Link>
        </p>
      </Card>
    </Page>
  );
}

export function TopicPage({ topics, base, backKey }: { topics: Topic[]; base: string; backKey: string }) {
  const { t } = useTranslation();
  const backLabel = t(backKey);
  const { topic: id } = useParams();
  const topic = topics.find((item) => item.id === id);
  if (!topic) {
    return (
      <Page title={t('invocations.notFound')} back={{ to: base, label: backLabel }}>
        <LinkButton to={base}>{backLabel}</LinkButton>
      </Page>
    );
  }
  return (
    <Page title={t(`learn.topic.${topic.id}`)} back={{ to: base, label: backLabel }}>
      {topic.categories.length === 0 ? (
        <Card>
          <EmptyState title={t('learn.notAvailableTitle')} text={t('learn.notAvailableText')} />
        </Card>
      ) : (
        <TopicHadiths topic={topic} from={`${base}/${topic.id}`} />
      )}
    </Page>
  );
}

export function PrayPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('nav.pray')} subtitle={t('learn.prayIntro')} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      <Card className={styles.notice}>
        <p>{t('learn.prayHonest')}</p>
        <Link to="/prieres">{t('nav.prayers')}</Link>
      </Card>
      <TopicList topics={PRAYER_TOPICS} base="/prier" />
    </Page>
  );
}

export function ProphetsPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('nav.prophetsLong')} subtitle={t('learn.prophetsIntro')} back={{ to: sections.rubriques.path, label: t('section.back') }}>
      <Card className={styles.notice}>
        <p>{t('learn.prophetsHonest')}</p>
      </Card>
      <TopicHadiths topic={PROPHETS_TOPIC} from="/prophetes" />
    </Page>
  );
}
