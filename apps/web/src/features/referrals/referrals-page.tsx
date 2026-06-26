import { useState } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Sparkles, Copy, Check } from 'lucide-react';
import type { OutreachPackage, ReferralRecommendation } from '@hashi/shared-types';
import { useDiscovery, useGeneratePackage } from '@/lib/queries';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScoreRing } from '@/components/ui/score-ring';
import { ReasonList } from '@/components/ui/reason-list';
import { Skeleton } from '@/components/ui/skeleton';
import { PathView } from './path-view';

export function ReferralsPage() {
  const { data: discovery, isLoading } = useDiscovery();
  const [pkg, setPkg] = useState<OutreachPackage | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Referral Opportunities</h1>
        <p className="text-sm text-muted">
          Strongest referral paths into your target companies, fully explained.
        </p>
      </div>

      {isLoading ? (
        <RecSkeleton />
      ) : discovery && discovery.length > 0 ? (
        <div className="space-y-3">
          {discovery.map((rec) => (
            <RecommendationCard
              key={rec.id}
              rec={rec}
              onPackage={setPkg}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-muted">
            No targets yet. Use the demo seed or add a referral target.
          </CardContent>
        </Card>
      )}

      {pkg && <PackageModal pkg={pkg} onClose={() => setPkg(null)} />}
    </div>
  );
}

function RecommendationCard({
  rec,
  onPackage,
}: {
  rec: ReferralRecommendation;
  onPackage: (p: OutreachPackage) => void;
}) {
  const generate = useGeneratePackage();
  const referrer = rec.bestPath?.nodes[rec.bestPath.nodes.length - 1];

  async function handleGenerate() {
    if (!referrer) return;
    const result = await generate.mutateAsync({
      targetId: rec.id,
      personId: referrer.id,
    });
    onPackage(result);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card>
        <CardHeader className="flex flex-row items-start gap-3 space-y-0">
          <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-primary">
            <Briefcase className="h-[18px] w-[18px]" />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle>{rec.company.name}</CardTitle>
            {rec.role && (
              <p className="text-sm text-muted">{rec.role}</p>
            )}
          </div>
          <ScoreRing score={rec.referralScore.score} label="Referral" />
        </CardHeader>

        <CardContent className="space-y-3">
          {rec.bestPath && (
            <div>
              <p className="text-xs font-medium text-muted-2 mb-1.5">
                Best Path
              </p>
              <PathView path={rec.bestPath} />
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-muted-2 mb-1.5">Why</p>
            <ReasonList reasons={rec.referralScore.reasons} />
          </div>
        </CardContent>

        <CardFooter>
          <Button
            size="sm"
            onClick={handleGenerate}
            disabled={!referrer || generate.isPending}
          >
            <Sparkles className="h-4 w-4" />
            {generate.isPending ? 'Generating…' : 'Generate Package'}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

function PackageModal({
  pkg,
  onClose,
}: {
  pkg: OutreachPackage;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(pkg.introMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Referral Package</CardTitle>
            {pkg.isFallback && <Badge tone="warning">Offline draft</Badge>}
          </CardHeader>
          <CardContent className="space-y-4">
            <Section title="Personalized Intro">
              <p className="text-sm text-muted whitespace-pre-wrap">
                {pkg.introMessage}
              </p>
            </Section>
            <Section title="Candidate Summary">
              <p className="text-sm text-muted">{pkg.candidateSummary}</p>
            </Section>
            <Section title="Key Skills">
              <div className="flex flex-wrap gap-1.5">
                {pkg.keySkills.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </div>
            </Section>
            <Section title="Role Match">
              <p className="text-sm text-muted">{pkg.roleMatchAnalysis}</p>
            </Section>
            <Section title="For the Referrer">
              <p className="text-sm text-muted">{pkg.employeeSummary}</p>
            </Section>
          </CardContent>
          <CardFooter>
            <Button size="sm" onClick={copy}>
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? 'Copied' : 'Copy Intro'}
            </Button>
            <Button size="sm" variant="secondary" onClick={onClose}>
              Close
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-2 mb-1.5">{title}</p>
      {children}
    </div>
  );
}

function RecSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1].map((i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row gap-3 space-y-0">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-14 w-14 rounded-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
