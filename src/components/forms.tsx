import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from './Icon';
import { useOptimisticValue } from '../lib/useOptimistic';
import { cx } from './ui';
import uiStyles from './ui.module.css';
import styles from './forms.module.css';

export { styles as formStyles };

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}

/** Label + control + optional hint/error, correctly linked for screen readers. */
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {children(id, describedBy)}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface SwitchProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Switch({ label, hint, checked, onChange }: SwitchProps) {
  const [shown, setShown] = useOptimisticValue(checked);
  return (
    <label className={styles.switchRow}>
      <span className={styles.switchText}>
        <span>{label}</span>
        {hint ? <span className={styles.hint}>{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        className={styles.switch}
        checked={shown}
        onChange={(event) => {
          setShown(event.target.checked);
          onChange(event.target.checked);
        }}
      />
    </label>
  );
}

interface PageProps {
  title: string;
  subtitle?: ReactNode;
  back?: { to: string; label: string };
  actions?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}

/** Standard page frame: back link, title, optional actions, content. */
export function Page({ title, subtitle, back, actions, wide = false, children }: PageProps) {
  return (
    <div className={styles.page}>
      <div className={cx(styles.inner, wide && styles.wide)}>
        {back ? (
          <Link to={back.to} className={styles.back}>
            <Icon name="back" size={18} strokeWidth={1.6} mirrorInRtl />
            {back.label}
          </Link>
        ) : null}
        <div className={styles.header}>
          <div className={styles.titleBlock}>
            <h1 className={cx(uiStyles.display, styles.title)}>{title}</h1>
            {subtitle ? <div className={styles.subtitle}>{subtitle}</div> : null}
          </div>
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <p className={styles.emptyTitle}>{title}</p>
      {text ? <p className={styles.emptyText}>{text}</p> : null}
      {action}
    </div>
  );
}

export function LinkButton({ to, children, variant = 'primary', icon }: { to: string; children: ReactNode; variant?: 'primary' | 'secondary'; icon?: 'plus' }) {
  return (
    <Link to={to} className={cx(styles.linkButton, variant === 'secondary' && styles.linkButtonSecondary)}>
      {icon ? <Icon name={icon} size={18} strokeWidth={1.6} /> : null}
      {children}
    </Link>
  );
}
