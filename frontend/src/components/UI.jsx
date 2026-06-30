import React from 'react';
import { AlertTriangle, FolderOpen, ArrowRight, X } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════════════════
   Button
   DESIGN.md: 14px / 500 / 1.20 / 0 tracking — 8px 14px padding — rounded-md
   ═══════════════════════════════════════════════════════════════════════════ */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  ...props
}) => {
  const base = [
    'inline-flex items-center justify-center',
    'font-medium font-linear-text rounded-md',
    'transition-all duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-1 focus-visible:ring-offset-surface-1',
    'disabled:opacity-40 disabled:pointer-events-none',
    'cursor-pointer',
  ].join(' ');

  const variants = {
    primary:   'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-focus',
    secondary: 'bg-surface-1 text-ink border border-hairline hover:bg-surface-2 hover:border-hairline-strong',
    tertiary:  'bg-transparent text-ink-muted border border-hairline hover:bg-surface-1 hover:text-ink',
    ghost:     'bg-transparent text-ink-muted hover:bg-surface-2 hover:text-ink',
    danger:    'bg-red-500/8 text-red-400 border border-red-500/20 hover:bg-red-500/15 hover:text-red-300',
  };

  const sizes = {
    xs: 'px-2 py-1 text-[12px] gap-1',
    sm: 'px-3 py-1.5 text-[13px] gap-1.5',
    md: 'px-3.5 py-2 text-[13px] gap-1.5',
    lg: 'px-5 py-2.5 text-[14px] gap-2',
  };

  return (
    <button
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && (
        <span className="w-3.5 h-3.5 border-[1.5px] border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   Card
   DESIGN.md: surface-1 bg, hairline border, rounded-lg, 24px pad
   ═══════════════════════════════════════════════════════════════════════════ */
export const Card = ({ children, className = '', hover = false, elevated = false, ...props }) => {
  const bg = elevated ? 'bg-surface-2' : 'bg-surface-1';
  const border = elevated ? 'border-hairline-strong' : 'border-hairline';
  const hoverClass = hover ? 'hover:border-hairline-strong transition-colors duration-150' : '';

  return (
    <div
      className={`${bg} border ${border} rounded-lg p-5 ${hoverClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   Input
   DESIGN.md: surface-1 bg, body type, rounded-md, 8px 12px pad
   ═══════════════════════════════════════════════════════════════════════════ */
export const Input = ({ label, className = '', error, ...props }) => {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label className="text-[13px] font-medium text-ink-subtle">
          {label}
        </label>
      )}
      <input
        className={[
          'h-9 bg-surface-1 border border-hairline rounded-md',
          'text-ink text-sm px-3',
          'placeholder:text-ink-tertiary',
          'focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/30',
          'transition-colors duration-150',
          error ? 'border-red-500/60 focus:border-red-500/60 focus:ring-red-500/30' : '',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          className,
        ].join(' ')}
        {...props}
      />
      {error && (
        <span className="text-[12px] text-red-400 font-medium flex items-center gap-1">
          <AlertTriangle size={11} className="shrink-0" />
          {error}
        </span>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   Badge
   DESIGN.md: surface-2 bg, pill, caption type, 2px 8px pad
   ═══════════════════════════════════════════════════════════════════════════ */
export const Badge = ({ children, variant = 'info', className = '' }) => {
  const styles = {
    info:    'bg-primary/10 text-primary border-primary/15',
    success: 'bg-semantic-success/10 text-semantic-success border-semantic-success/15',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/15',
    danger:  'bg-red-500/10 text-red-400 border-red-500/15',
    muted:   'bg-surface-3 text-ink-subtle border-hairline',
    primary: 'bg-primary/10 text-primary border-primary/15',
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border capitalize ${styles[variant] || styles.muted} ${className}`}>
      {children}
    </span>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   Skeleton
   ═══════════════════════════════════════════════════════════════════════════ */
export const Skeleton = ({ variant = 'line', className = '' }) => {
  const base = 'animate-pulse [animation-duration:1.5s]';
  const styles = {
    line:   `${base} h-3.5 bg-surface-2 rounded w-full`,
    title:  `${base} h-5 bg-surface-2 rounded w-2/3`,
    avatar: `${base} w-9 h-9 bg-surface-2 rounded-full`,
    card:   `${base} bg-surface-1 border border-hairline rounded-lg w-full p-5 space-y-3`,
  };

  if (variant === 'card') {
    return (
      <div className={`${styles.card} ${className}`}>
        <div className="h-3 bg-surface-2 rounded w-1/3 animate-pulse [animation-duration:1.5s]" />
        <div className="h-3 bg-surface-2 rounded w-full animate-pulse [animation-duration:1.5s]" />
        <div className="h-3 bg-surface-2 rounded w-2/3 animate-pulse [animation-duration:1.5s]" />
      </div>
    );
  }

  return <div className={`${styles[variant] || styles.line} ${className}`} />;
};

/* ═══════════════════════════════════════════════════════════════════════════
   EmptyState
   ═══════════════════════════════════════════════════════════════════════════ */
export const EmptyState = ({
  title = 'Nothing here yet',
  description = 'There are no items to display.',
  icon: Icon = FolderOpen,
  actionText,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-6 text-center border border-dashed border-hairline rounded-lg">
      <div className="w-10 h-10 rounded-full border border-hairline bg-surface-2 flex items-center justify-center text-ink-tertiary mb-3">
        <Icon size={16} />
      </div>
      <h3 className="text-[14px] font-medium font-linear-display text-ink mb-1">{title}</h3>
      <p className="text-[13px] text-ink-subtle max-w-xs leading-relaxed">{description}</p>
      {actionText && onAction && (
        <Button onClick={onAction} variant="secondary" size="sm" className="mt-4">
          {actionText}
          <ArrowRight size={13} />
        </Button>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   ErrorState
   ═══════════════════════════════════════════════════════════════════════════ */
export const ErrorState = ({
  message = 'An unexpected error occurred.',
  onRetry,
}) => {
  return (
    <div className="border border-red-500/15 bg-red-500/5 rounded-lg p-4 flex flex-col items-center gap-3 text-center">
      <div className="w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
        <AlertTriangle size={16} />
      </div>
      <div className="flex flex-col gap-0.5">
        <h4 className="text-[13px] font-semibold text-red-400">Something went wrong</h4>
        <p className="text-[13px] text-ink-muted max-w-md">{message}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="secondary" size="sm">
          Try again
        </Button>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   Modal
   ═══════════════════════════════════════════════════════════════════════════ */
export const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
      />
      {/* Container */}
      <div className="relative bg-surface-1 border border-hairline rounded-lg w-full max-w-md shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-hairline shrink-0">
          <h3 className="text-[15px] font-semibold font-linear-display text-ink tracking-tight">{title}</h3>
          <button
            onClick={onClose}
            className="text-ink-tertiary hover:text-ink p-1 hover:bg-surface-2 rounded-md transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        {/* Body */}
        <div className="px-5 py-4 overflow-y-auto text-ink-muted">
          {children}
        </div>
      </div>
    </div>
  );
};
