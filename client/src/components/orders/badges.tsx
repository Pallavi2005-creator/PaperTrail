import { CircleAlert, CircleCheck, Clock, PackageCheck, Pause } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { STAGE_LABELS } from '@/lib/labels';
import type { Stage, Urgency } from '@/lib/types';

// Colour never carries the meaning alone: every badge has an icon and words too.
const URGENCY = {
  LATE: { label: 'Late', icon: CircleAlert, className: 'border-red-200 bg-red-50 text-red-800' },
  AT_RISK: { label: 'At risk', icon: Clock, className: 'border-amber-300 bg-amber-50 text-amber-900' },
  ON_TRACK: { label: 'On track', icon: CircleCheck, className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  DELIVERED: { label: 'Delivered', icon: PackageCheck, className: 'border-slate-200 bg-slate-100 text-slate-700' },
} as const;

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const { label, icon: Icon, className } = URGENCY[urgency];
  return (
    <Badge variant="outline" className={className}>
      <Icon aria-hidden /> {label}
    </Badge>
  );
}

/** On hold stands out, because the order is not moving. The other stages are plain text. */
export function StageLabel({ stage }: { stage: Stage }) {
  if (stage !== 'ON_HOLD') return <span>{STAGE_LABELS[stage]}</span>;
  return (
    <Badge variant="outline" className="border-violet-200 bg-violet-50 text-violet-800">
      <Pause aria-hidden /> {STAGE_LABELS[stage]}
    </Badge>
  );
}
