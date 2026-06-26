import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Briefcase,
  Building2,
  Copy,
  Check,
  ChevronRight,
  Link2,
  Clock,
  Pencil,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  CompanySuggestion,
  JobAnalysis,
  OutreachStatus,
  RankedReferrer,
} from '@hashi/shared-types';
import { degreeLabel } from '@hashi/shared-types';
import {
  useCommunityStats,
  useCompanySearch,
  useCreateAnalysis,
  useJobAnalyses,
  useJobAnalysis,
  useRevealMore,
  useUpdateOutreachStatus,
  useUpdateReferrerMessage,
} from '@/lib/queries';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { ScoreRing } from '@/components/ui/score-ring';
import { ReasonList } from '@/components/ui/reason-list';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

export function FindReferralsPage() {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Find Referrals</h1>
        <p className="text-sm text-muted">
          Pick a company and role. Hashi ranks the people most likely to refer
          you — with reasons and a message crafted for each.
        </p>
      </div>

      {activeId ? (
        <AnalysisDetail id={activeId} onBack={() => setActiveId(null)} />
      ) : (
        <>
          <AnalysisWizard onAnalyzed={setActiveId} />
          <PreviousAnalyses onOpen={setActiveId} />
        </>
      )}
    </div>
  );
}

function AnalysisWizard({
  onAnalyzed,
}: {
  onAnalyzed: (id: string) => void;
}) {
  const [company, setCompany] = useState('');
  const [companyQuery, setCompanyQuery] = useState('');
  const [role, setRole] = useState('');
  const [applyLink, setApplyLink] = useState('');
  const { data: suggestions } = useCompanySearch(companyQuery);
  const create = useCreateAnalysis();

  async function analyze() {
    const result = await create.mutateAsync({
      companyName: company,
      role,
      applyLink: applyLink.trim() || undefined,
    });
    onAnalyzed(result.id);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-4 w-4 text-primary" />
          New Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-2">Company</label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
            <input
              value={company}
              onChange={(e) => {
                setCompany(e.target.value);
                setCompanyQuery(e.target.value);
              }}
              placeholder="Search companies in your network…"
              className="w-full h-10 rounded-lg border border-default bg-surface-2 pl-9 pr-3 text-sm outline-none focus:ring-focus"
            />
          </div>
          {companyQuery && suggestions && suggestions.length > 0 && (
            <div className="rounded-lg border border-default bg-surface overflow-hidden">
              {suggestions.map((s: CompanySuggestion) => (
                <button
                  key={s.name}
                  onClick={() => {
                    setCompany(s.name);
                    setCompanyQuery('');
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-surface-hover"
                >
                  <span>{s.name}</span>
                  <span className="flex items-center gap-2 text-xs text-muted-2">
                    {s.connectionCount} connection
                    {s.connectionCount === 1 ? '' : 's'}
                    {s.closestDegree && (
                      <Badge tone="primary">{degreeLabel(s.closestDegree)}</Badge>
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-2">Role</label>
          <div className="relative">
            <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Backend Engineer"
              className="w-full h-10 rounded-lg border border-default bg-surface-2 pl-9 pr-3 text-sm outline-none focus:ring-focus"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-2">
            Job apply link (optional)
          </label>
          <div className="relative">
            <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
            <input
              value={applyLink}
              onChange={(e) => setApplyLink(e.target.value)}
              placeholder="https://careers.company.com/job/123"
              className="w-full h-10 rounded-lg border border-default bg-surface-2 pl-9 pr-3 text-sm outline-none focus:ring-focus"
            />
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button
          onClick={analyze}
          disabled={!company || !role || create.isPending}
        >
          <Sparkles className="h-4 w-4" />
          {create.isPending ? 'Analyzing…' : 'Find Best Referrers'}
        </Button>
      </CardFooter>
    </Card>
  );
}

function AnalysisDetail({
  id,
  onBack,
}: {
  id: string;
  onBack: () => void;
}) {
  const { data: analysis, isLoading } = useJobAnalysis(id);
  const reveal = useRevealMore();

  if (isLoading || !analysis) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AnalysisHeader analysis={analysis} onBack={onBack} />

      <CommunityStatsBanner analysisId={analysis.id} />

      <div className="space-y-3">
        {analysis.referrers.map((r, i) => (
          <ReferrerCard
            key={r.personId}
            analysisId={analysis.id}
            referrer={r}
            index={i}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-2">
          Showing {analysis.referrers.length} of {analysis.totalAvailable}
        </p>
        {analysis.hasMore && (
          <Button
            variant="secondary"
            onClick={() => reveal.mutate(analysis.id)}
            disabled={reveal.isPending}
          >
            {reveal.isPending ? 'Finding…' : 'Show 10 more'}
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

function CommunityStatsBanner({ analysisId }: { analysisId: string }) {
  const { data } = useCommunityStats(analysisId);
  if (!data || !data.hasEnoughData) return null;
  return (
    <div className="rounded-lg border border-default bg-surface-2 px-4 py-3 text-sm">
      <span className="font-medium text-foreground">
        {data.successRate}% community success
      </span>
      <span className="text-muted">
        {' '}
        — of {data.sent} people who reported reaching out at {data.companyName},{' '}
        {data.gotReferral} got a referral. Self-reported; for context only, not
        used in ranking.
      </span>
    </div>
  );
}

function AnalysisHeader({
  analysis,
  onBack,
}: {
  analysis: JobAnalysis;
  onBack: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <button
          onClick={onBack}
          className="text-sm text-muted hover:text-foreground mb-1"
        >
          ← All analyses
        </button>
        <h2 className="text-lg font-semibold">
          {analysis.role} at {analysis.companyName}
        </h2>
        {analysis.applyLink && (
          <a
            href={analysis.applyLink}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-primary inline-flex items-center gap-1"
          >
            <Link2 className="h-3.5 w-3.5" /> View job posting
          </a>
        )}
      </div>
    </div>
  );
}

function ReferrerCard({
  analysisId,
  referrer,
  index,
}: {
  analysisId: string;
  referrer: RankedReferrer;
  index: number;
}) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(index < 3);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(referrer.message);
  const updateMessage = useUpdateReferrerMessage();
  const updateStatus = useUpdateOutreachStatus();
  const { toast } = useToast();

  function copy() {
    navigator.clipboard.writeText(referrer.message);
    setCopied(true);
    toast('Message copied to clipboard');
    setTimeout(() => setCopied(false), 1500);
  }

  async function saveMessage() {
    await updateMessage.mutateAsync({
      id: analysisId,
      personId: referrer.personId,
      message: draft,
    });
    setEditing(false);
    toast('Message saved');
  }

  function setStatus(status: OutreachStatus) {
    updateStatus.mutate({ id: analysisId, personId: referrer.personId, status });
    toast(
      status === 'sent'
        ? 'Marked as sent'
        : status === 'got_referral'
          ? 'Nice — marked as referral received'
          : 'Marked as no response',
    );
  }

  const sent =
    referrer.outreachStatus === 'sent' ||
    referrer.outreachStatus === 'got_referral' ||
    referrer.outreachStatus === 'no_response';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index, 9) * 0.03 }}
    >
      <Card>
        <CardHeader className="flex flex-row items-start gap-3 space-y-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-muted-2 w-6 text-center">
              {referrer.rank}
            </span>
            <Avatar name={referrer.fullName} size={40} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold truncate">{referrer.fullName}</h3>
              <Badge tone="primary">{degreeLabel(referrer.degree)}</Badge>
              {referrer.outreachStatus === 'got_referral' && (
                <Badge tone="success">Got referral</Badge>
              )}
              {referrer.outreachStatus === 'sent' && (
                <Badge tone="default">Sent</Badge>
              )}
              {referrer.outreachStatus === 'no_response' && (
                <Badge tone="warning">No response</Badge>
              )}
            </div>
            <p className="text-sm text-muted truncate">
              {referrer.title}
              {referrer.company ? ` · ${referrer.company}` : ''}
            </p>
          </div>
          <ScoreRing score={referrer.score.score} label="Referral" />
        </CardHeader>

        <CardContent className="space-y-3">
          <ReasonList reasons={referrer.score.reasons.slice(0, 4)} />

          <button
            onClick={() => setOpen((o) => !o)}
            className="text-xs font-medium text-primary"
          >
            {open ? 'Hide message' : 'Show crafted message'}
          </button>

          {open &&
            (editing ? (
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={5}
                className="w-full rounded-lg border border-default bg-surface-2 p-3 text-sm outline-none focus:ring-focus resize-y"
              />
            ) : (
              <div className="rounded-lg border border-default bg-surface-2 p-3 text-sm text-muted whitespace-pre-wrap">
                {referrer.message || 'Generating…'}
              </div>
            ))}
        </CardContent>

        {open && (
          <CardFooter className="flex-col items-stretch gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {editing ? (
                <>
                  <Button
                    size="sm"
                    onClick={saveMessage}
                    disabled={updateMessage.isPending}
                  >
                    <Check className="h-4 w-4" />
                    Save message
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDraft(referrer.message);
                      setEditing(false);
                    }}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" onClick={copy}>
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDraft(referrer.message);
                      setEditing(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                  {referrer.messageFallback && (
                    <Badge tone="warning">Offline draft</Badge>
                  )}
                </>
              )}
            </div>

            {/* Outreach outcome tracking */}
            <div className="flex items-center gap-2 flex-wrap border-t border-default pt-3">
              {!sent ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStatus('sent')}
                >
                  <Send className="h-4 w-4" />
                  Mark as sent
                </Button>
              ) : (
                <>
                  <span className="text-xs text-muted-2">Did they refer you?</span>
                  <Button
                    size="sm"
                    variant={
                      referrer.outreachStatus === 'got_referral'
                        ? 'primary'
                        : 'outline'
                    }
                    onClick={() => setStatus('got_referral')}
                  >
                    Got referral
                  </Button>
                  <Button
                    size="sm"
                    variant={
                      referrer.outreachStatus === 'no_response'
                        ? 'primary'
                        : 'outline'
                    }
                    onClick={() => setStatus('no_response')}
                  >
                    No response
                  </Button>
                </>
              )}
            </div>
          </CardFooter>
        )}
      </Card>
    </motion.div>
  );
}

function PreviousAnalyses({ onOpen }: { onOpen: (id: string) => void }) {
  const { data: analyses } = useJobAnalyses();
  if (!analyses || analyses.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          Previously Analyzed
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {analyses.map((a) => (
          <button
            key={a.id}
            onClick={() => onOpen(a.id)}
            className="flex w-full items-center justify-between rounded-lg border border-default px-3 py-2.5 text-left hover:bg-surface-hover transition-colors"
          >
            <div>
              <p className="text-sm font-medium">
                {a.role} at {a.companyName}
              </p>
              <p className="text-xs text-muted-2">
                {a.referrerCount} of {a.totalAvailable} referrers · top score{' '}
                {a.topScore}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-2" />
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
