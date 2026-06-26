import { TrendingUp, Award, Users, Sparkles } from 'lucide-react';
import { useMetrics, useDiscovery, useCoach } from '@/lib/queries';
import { Card } from '@/components/ui/card';
import { ScoreRing } from '@/components/ui/score-ring';
import { Skeleton } from '@/components/ui/skeleton';

/** Sticky right panel: scores, reachability, trending companies, AI tips. */
export function RightPanel() {
  const { data: metrics, isLoading } = useMetrics();
  const { data: discovery } = useDiscovery();
  const { data: coach } = useCoach('Backend Engineer');

  return (
    <aside className="hidden xl:block w-80 shrink-0 border-l border-default bg-surface overflow-y-auto">
      <div className="sticky top-0 p-4 space-y-4">
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3">Your Scores</h3>
          {isLoading || !metrics ? (
            <div className="flex justify-around">
              <Skeleton className="h-14 w-14 rounded-full" />
              <Skeleton className="h-14 w-14 rounded-full" />
            </div>
          ) : (
            <div className="flex justify-around">
              <ScoreRing score={metrics.networkScore} label="Network" />
              <ScoreRing score={metrics.referralScore} label="Referral" />
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Reachability
          </h3>
          {metrics ? (
            <div className="space-y-2 text-sm">
              <Row label="Direct connections" value={metrics.firstDegree} />
              <Row label="Second-degree" value={metrics.secondDegree} />
              <Row
                label="Reachable companies"
                value={metrics.reachableCompanies}
              />
            </div>
          ) : (
            <Skeleton className="h-16 w-full" />
          )}
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Trending Companies
          </h3>
          <div className="space-y-2">
            {(discovery ?? []).slice(0, 4).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-2">
                  <Award className="h-3.5 w-3.5 text-muted-2" />
                  {d.company.name}
                </span>
                <span className="font-semibold text-primary">
                  {d.referralScore.score}
                </span>
              </div>
            ))}
            {discovery && discovery.length === 0 && (
              <p className="text-xs text-muted-2">
                Add a referral target to see trends.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Recommendations
          </h3>
          <div className="space-y-2">
            {(coach ?? []).slice(0, 3).map((c) => (
              <div key={c.id} className="text-sm">
                <p className="font-medium leading-snug">{c.title}</p>
                <p className="text-xs text-muted-2">+{c.impact} pts potential</p>
              </div>
            ))}
            {!coach && <Skeleton className="h-12 w-full" />}
          </div>
        </Card>
      </div>
    </aside>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
