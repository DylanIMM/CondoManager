import type { ReactNode } from 'react';

interface SummaryCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  helper?: string;
}

export function SummaryCard({ label, value, icon, helper }: SummaryCardProps) {
  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            {label}
          </p>
          <p className="text-2xl font-bold text-on-surface mt-1.5">{value}</p>
          {helper && (
            <p className="text-xs text-on-surface-variant mt-1">{helper}</p>
          )}
        </div>
        {icon && (
          <div className="w-10 h-10 rounded-lg bg-surface-container-low text-primary flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
