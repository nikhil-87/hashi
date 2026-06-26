import type { ReferralPath } from '@hashi/shared-types';
import { ChevronRight } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';

/** Visualizes a referral path: You -> Rahul -> Amit, with target highlighted. */
export function PathView({ path }: { path: ReferralPath }) {
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {path.nodes.map((node, i) => (
        <div key={node.id} className="flex items-center gap-1">
          <div className="flex items-center gap-2 rounded-full bg-surface-2 pl-1 pr-3 py-1">
            <Avatar name={node.fullName} size={24} />
            <div className="leading-tight">
              <p className="text-xs font-medium">{node.fullName}</p>
              {node.title && (
                <p className="text-[10px] text-muted-2">{node.title}</p>
              )}
            </div>
          </div>
          {i < path.nodes.length - 1 && (
            <ChevronRight className="h-4 w-4 text-muted-2" />
          )}
        </div>
      ))}
    </div>
  );
}
