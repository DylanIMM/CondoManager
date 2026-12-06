type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-tertiary-fixed/40 text-on-tertiary-fixed-variant border-tertiary-fixed',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  error: 'bg-error-container text-on-error-container border-error/20',
  info: 'bg-secondary-fixed text-on-secondary-fixed border-primary/20',
  neutral: 'bg-surface-container text-on-surface-variant border-outline-variant',
};

export function StatusBadge({ label, variant = 'neutral' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${variantClasses[variant]}`}
    >
      {label}
    </span>
  );
}
