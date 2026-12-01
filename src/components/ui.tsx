import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, type IconName } from './Icon';
import { useOptimisticValue } from '../lib/useOptimistic';
import styles from './ui.module.css';

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(' ');

type CardTone = 'default' | 'rose' | 'beige';

const toneClass: Record<CardTone, string | undefined> = {
  default: undefined,
  rose: styles.cardRose,
  beige: styles.cardBeige
};

interface CardProps {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
  as?: 'section' | 'div' | 'article';
  labelledBy?: string;
}

export function Card({ children, tone = 'default', className, as: Tag = 'div', labelledBy }: CardProps) {
  return (
    <Tag className={cx(styles.card, toneClass[tone], className)} aria-labelledby={labelledBy}>
      {children}
    </Tag>
  );
}

interface CardLinkProps {
  to: string;
  children: ReactNode;
  tone?: CardTone;
  className?: string;
  ariaLabel?: string;
}

export function CardLink({ to, children, tone = 'default', className, ariaLabel }: CardLinkProps) {
  return (
    <Link to={to} className={cx(styles.card, styles.cardLink, toneClass[tone], className)} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

export function Eyebrow({ children, as: Tag = 'span', id }: { children: ReactNode; as?: 'span' | 'h2'; id?: string }) {
  return (
    <Tag className={styles.eyebrow} id={id}>
      {children}
    </Tag>
  );
}

interface SectionHeaderProps {
  title: string;
  id?: string;
  action?: { label: string; to: string };
  aside?: ReactNode;
}

export function SectionHeader({ title, id, action, aside }: SectionHeaderProps) {
  return (
    <div className={styles.sectionHeader}>
      <h2 id={id} className={cx(styles.display, styles.sectionTitle)}>
        {title}
      </h2>
      {action ? (
        <Link to={action.to} className={styles.textLink}>
          {action.label}
        </Link>
      ) : null}
      {aside}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps {
  children: ReactNode;
  variant?: ButtonVariant;
  icon?: IconName;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  tone?: 'default' | 'danger';
}

export function Button({ children, variant = 'primary', icon, onClick, type = 'button', disabled = false, tone = 'default' }: ButtonProps) {
  return (
    <button type={type} className={cx(styles.button, styles[variant], tone === 'danger' && styles.danger)} onClick={onClick} disabled={disabled}>
      {icon ? <Icon name={icon} size={18} strokeWidth={1.6} /> : null}
      {children}
    </button>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  to?: string;
  onClick?: () => void;
}

export function IconButton({ icon, label, to, onClick }: IconButtonProps) {
  if (to) {
    return (
      <Link to={to} className={styles.iconButton} aria-label={label} title={label}>
        <Icon name={icon} />
      </Link>
    );
  }
  return (
    <button type="button" className={styles.iconButton} aria-label={label} title={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={styles.progressTrack}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
    >
      <div className={styles.progressFill} style={{ width: `${percent}%` }} />
    </div>
  );
}

interface ProgressRingProps {
  value: number;
  max: number;
  label: string;
  size?: number;
  background?: string;
}

export function ProgressRing({ value, max, label, size = 52, background = 'var(--color-rose)' }: ProgressRingProps) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div
      className={styles.ring}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      style={{
        width: size,
        height: size,
        background: `conic-gradient(var(--color-rose-deep) 0 ${percent}%, var(--color-surface) ${percent}% 100%)`
      }}
    >
      <div className={styles.ringInner} style={{ width: size - 10, height: size - 10, background }} aria-hidden="true">
        {value}/{max}
      </div>
    </div>
  );
}

export function Chip({ children, selected = false, onClick }: { children: ReactNode; selected?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={cx(styles.chip, selected && styles.chipSelected)} aria-pressed={selected} onClick={onClick}>
      {children}
    </button>
  );
}

/**
 * Source tags: every religious content shows one, so a quotation is never
 * confused with a pedagogical explanation or with personal content.
 */
export type SourceKind = 'quran' | 'hadith' | 'pedagogical' | 'toValidate' | 'personal' | 'neutral';

export function SourceTag({ kind, children }: { kind: SourceKind; children: ReactNode }) {
  return <span className={cx(styles.tag, styles[`tag_${kind}`])}>{children}</span>;
}

export function TagRow({ children }: { children: ReactNode }) {
  return <div className={styles.tagRow}>{children}</div>;
}

interface CheckRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckRow({ label, checked, onChange }: CheckRowProps) {
  const [shown, setShown] = useOptimisticValue(checked);
  return (
    <label className={styles.checkRow}>
      <input
        type="checkbox"
        checked={shown}
        onChange={(event) => {
          setShown(event.target.checked);
          onChange(event.target.checked);
        }}
      />
      <span className={shown ? styles.checkDone : undefined}>{label}</span>
    </label>
  );
}

/** Neutral placeholder lines for content that is not available yet. Never fake text. */
export function SkeletonLines({ widths, height, soft = false, alignEnd = false }: { widths: number[]; height: number; soft?: boolean; alignEnd?: boolean }) {
  return (
    <div className={styles.skeletonStack} style={{ alignItems: alignEnd ? 'flex-end' : 'stretch' }} aria-hidden="true">
      {widths.map((width, index) => (
        <div key={index} className={cx(styles.skeleton, soft && styles.skeletonSoft)} style={{ width: `${width}%`, height }} />
      ))}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

/** The single, very pale geometric motif (interlaced circles), header background only. */
export function LatticePattern({ height = 300, id = 'zina-lattice' }: { height?: number; id?: string }) {
  return (
    <svg className={styles.lattice} height={height} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse">
          {[
            [0, 0],
            [40, 0],
            [0, 40],
            [40, 40],
            [20, 20]
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="20" fill="none" stroke="var(--color-gold)" strokeWidth="0.6" />
          ))}
        </pattern>
        <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask`}>
          <rect width="100%" height="100%" fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} style={{ opacity: 'var(--lattice-opacity)' }} mask={`url(#${id}-mask)`} />
    </svg>
  );
}

export { cx };
