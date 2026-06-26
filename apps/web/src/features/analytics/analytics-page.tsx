import { Lightbulb, Target } from 'lucide-react';
import { useReadiness, useCoach } from '@/lib/queries';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ScoreRing } from '@/components/ui/score-ring';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const ROLE = 'Backend Engineer';

/** Analytics: readiness + the AI networking coach. */
export function AnalyticsPage() {
  const { data: readiness, isLoading } = useReadiness(ROLE);
  const { data: coach } = useCoach(ROLE);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Analytics</h1>
        <p className="text-sm text-muted">
          Referral readiness and coaching for {ROLE}.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-3 space-y-0">
          {isLoading || !readiness ? (
            <Skeleton className="h-14 w-14 rounded-full" />
          ) : (
            <ScoreRing score={readiness.readiness.score} label="Ready" />
          )}
          <CardTitle>Referral Readiness</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-muted-2 mb-2">Strengths</p>
            <div className="flex flex-wrap gap-1.5">
              {readiness?.strengths.map((s) => (
                <Badge key={s} tone="success">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-2 mb-2">Weaknesses</p>
            <div className="flex flex-wrap gap-1.5">
              {readiness?.weaknesses.map((w) => (
                <Badge key={w} tone="warning">
                  {w}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-primary" />
            AI Networking Coach
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(coach ?? []).map((c) => (
            <div key={c.id} className="flex items-start gap-3">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="flex-1">
                <p className="text-sm font-medium">{c.title}</p>
                <p className="text-sm text-muted">{c.detail}</p>
              </div>
              <Badge tone="primary">+{c.impact}</Badge>
            </div>
          ))}
          {!coach && <Skeleton className="h-20 w-full" />}
        </CardContent>
      </Card>
    </div>
  );
}
