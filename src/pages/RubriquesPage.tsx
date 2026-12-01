import { useSearchParams, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/Icon';
import { Eyebrow, cx } from '../components/ui';
import { rubriqueGroups } from '../app/navigation';
import uiStyles from '../components/ui.module.css';
import styles from './pages.module.css';

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();

export function RubriquesPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const needle = normalize(query.trim());

  const groups = rubriqueGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !needle || normalize(`${t(item.label)} ${t(item.intro)}`).includes(needle))
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.titleBlock}>
          <h1 className={cx(uiStyles.display, styles.title)}>{t('rubriques.title')}</h1>
          <p className={styles.intro}>{t('rubriques.intro')}</p>
        </div>

        <div className={styles.search} role="search">
          <Icon name="search" size={19} />
          <label htmlFor="rubriques-search" className="visually-hidden">
            {t('rubriques.searchLabel')}
          </label>
          <input
            id="rubriques-search"
            type="search"
            value={query}
            placeholder={t('rubriques.searchPlaceholder')}
            onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })}
          />
        </div>

        {groups.length === 0 ? <p className={styles.empty}>{t('rubriques.noResult')}</p> : null}

        {groups.map((group) => (
          <section key={group.title} className={styles.group} aria-labelledby={`group-${group.title}`}>
            <Eyebrow as="h2" id={`group-${group.title}`}>
              {t(group.title)}
            </Eyebrow>
            <ul className={styles.list}>
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link to={item.path} className={styles.row}>
                    <span className={styles.rowIcon}>
                      <Icon name={item.icon} />
                    </span>
                    <span className={styles.rowLabel}>{t(item.label)}</span>
                    <span className={styles.chevron}>
                      <Icon name="chevron" size={18} strokeWidth={1.6} mirrorInRtl />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
