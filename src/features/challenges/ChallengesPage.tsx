import { useTranslation } from 'react-i18next';
import { EmptyState, LinkButton, Page } from '../../components/forms';
import { Card, Eyebrow } from '../../components/ui';
import { sections } from '../../app/navigation';
import { STATUS_ORDER } from './model';
import { useChallengeViews } from './store';
import { ChallengeCard } from './ChallengeCard';
import styles from './challenges.module.css';

export function ChallengesPage() {
  const { t } = useTranslation();
  const views = useChallengeViews();

  return (
    <Page
      title={t('challenges.titleShort')}
      subtitle={t('section.intro.challenges')}
      back={{ to: sections.rubriques.path, label: t('section.back') }}
      actions={
        <LinkButton to="/defis/nouveau" icon="plus">
          {t('challengesPage.new')}
        </LinkButton>
      }
    >
      {views && views.length === 0 ? (
        <Card>
          <EmptyState title={t('challengesPage.emptyTitle')} text={t('challengesPage.emptyText')} />
        </Card>
      ) : null}
      {STATUS_ORDER.map((status) => {
        const group = (views ?? []).filter((view) => view.status === status);
        if (group.length === 0) return null;
        return (
          <section key={status} className={styles.group} aria-labelledby={`group-${status}`}>
            <Eyebrow as="h2" id={`group-${status}`}>
              {t(`challengesPage.groups.${status}`)} · {group.length}
            </Eyebrow>
            <div className={styles.list}>
              {group.map((view) => (
                <ChallengeCard key={view.challenge.id} view={view} />
              ))}
            </div>
          </section>
        );
      })}
    </Page>
  );
}
