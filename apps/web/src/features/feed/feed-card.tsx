import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  GraduationCap,
  ArrowUpRight,
  Bell,
  Award,
  type LucideIcon,
} from 'lucide-react';
import type { FeedItem, FeedItemType } from '@hashi/shared-types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const ICONS: Record<FeedItemType, LucideIcon> = {
  network_reach_increased: TrendingUp,
  new_alumni_opportunity: GraduationCap,
  referral_path_improvement: ArrowUpRight,
  network_opportunity_alert: Bell,
  top_referral_target: Award,
  ai_suggestion: TrendingUp,
  company_insight: TrendingUp,
};

export function FeedCard({ item, index }: { item: FeedItem; index: number }) {
  const navigate = useNavigate();
  const Icon = ICONS[item.type] ?? TrendingUp;

  function handleAction(action: string) {
    switch (action) {
      case 'view_paths':
      case 'compare_paths':
      case 'generate_message':
      case 'generate_strategy':
      case 'view_profile':
        navigate('/referrals');
        break;
      case 'explore_network':
        navigate('/network');
        break;
      case 'view_alumni':
      case 'explore_opportunities':
      case 'generate_outreach':
        navigate('/referrals');
        break;
      default:
        navigate('/referrals');
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
    >
      <Card className="hover:border-[var(--muted-2)] transition-colors">
        <CardHeader className="flex flex-row items-start gap-3 space-y-0">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-primary">
            <Icon className="h-[18px] w-[18px]" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold leading-snug">{item.title}</h3>
            <p className="text-sm text-muted mt-0.5">{item.insight}</p>
          </div>
          {item.subjectScore != null && (
            <Badge tone="primary">{item.subjectScore}</Badge>
          )}
        </CardHeader>

        {(item.reason ||
          (item.oldScore != null && item.newScore != null)) && (
          <CardContent>
            {item.oldScore != null && item.newScore != null && (
              <div className="flex items-center gap-2 text-sm mb-1">
                <span className="text-muted-2 line-through">
                  {item.oldScore}
                </span>
                <ArrowUpRight className="h-4 w-4 text-success" />
                <span className="font-semibold text-success">
                  {item.newScore}
                </span>
              </div>
            )}
            {item.reason && (
              <p className="text-sm text-muted-2">{item.reason}</p>
            )}
          </CardContent>
        )}

        {item.actions.length > 0 && (
          <CardFooter>
            {item.actions.map((a, i) => (
              <Button
                key={a.action + i}
                variant={i === 0 ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => handleAction(a.action)}
              >
                {a.label}
              </Button>
            ))}
          </CardFooter>
        )}
      </Card>
    </motion.div>
  );
}
