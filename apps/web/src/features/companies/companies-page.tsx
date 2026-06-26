import { useState } from 'react';
import { Briefcase, FileText } from 'lucide-react';
import { useJobMatch } from '@/lib/queries';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScoreRing } from '@/components/ui/score-ring';

/** Companies + Job Match: paste a JD, get an explainable match score. */
export function CompaniesPage() {
  const [jd, setJd] = useState('');
  const match = useJobMatch();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Companies & Job Match</h1>
        <p className="text-sm text-muted">
          Paste a job description to see how well you match — with reasons.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Job Description
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            rows={6}
            placeholder="Paste a job description (required skills, experience, stack)…"
            className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
          />
          <Button
            onClick={() => match.mutate(jd)}
            disabled={jd.trim().length < 20 || match.isPending}
          >
            <Briefcase className="h-4 w-4" />
            {match.isPending ? 'Analyzing…' : 'Analyze Match'}
          </Button>
        </CardContent>
      </Card>

      {match.data && (
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0">
            <ScoreRing score={match.data.match.score} label="Match" />
            <CardTitle>Job Match Score</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-muted-2 mb-2">Strengths</p>
              <div className="space-y-1.5">
                {match.data.strengths.map((s) => (
                  <Badge key={s} tone="success" className="mr-1.5">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-2 mb-2">Gaps</p>
              <div className="space-y-1.5">
                {match.data.gaps.map((g) => (
                  <Badge key={g} tone="danger" className="mr-1.5">
                    {g}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
