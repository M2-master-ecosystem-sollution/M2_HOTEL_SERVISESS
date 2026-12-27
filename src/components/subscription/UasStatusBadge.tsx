import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { UasBadgeTone } from '../../uas/types';

interface UasStatusBadgeProps {
  tone: UasBadgeTone;
  label: string;
  size?: 'sm' | 'md';
}

export const UasStatusBadge: React.FC<UasStatusBadgeProps> = ({
  tone,
  label,
  size = 'sm',
}) => {
  const styles =
    tone === 'green'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
      : tone === 'amber'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
        : 'bg-red-500/15 text-red-300 border-red-500/40';

  const Icon = tone === 'green' ? CheckCircle2 : tone === 'amber' ? Clock : XCircle;
  const padding = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold tracking-wide uppercase whitespace-nowrap ${styles} ${padding}`}
    >
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      <span>{label}</span>
    </span>
  );
};
