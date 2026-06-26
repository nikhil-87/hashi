import type { Reason } from '@hashi/shared-types';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Renders explainable score reasons. Hashi never shows a bare number. */
export function ReasonList({
  reasons,
  className,
}: {
  reasons: Reason[];
  className?: string;
}) {
  if (reasons.length === 0) return null;
  return (
    <ul className={cn('space-y-1.5', className)}>
      {reasons.map((r) => (
        <li key={r.code} className="flex items-start gap-2 text-sm">
          {r.kind === 'negative' ? (
            <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
          ) : (
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
          )}
          <span className="text-muted">
            {r.label}
            {r.detail && <span className="text-muted-2"> — {r.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
