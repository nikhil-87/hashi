import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CoachSuggestion,
  CommunityStats,
  CompanySuggestion,
  ConnectIdentityResult,
  Connection,
  FeedItem,
  JobAnalysis,
  JobAnalysisSummary,
  JobMatch,
  NetworkGraph,
  NetworkMetrics,
  OutreachPackage,
  OutreachStatus,
  Profile,
  Readiness,
  ReferralPath,
  ReferralRecommendation,
  StructuredResume,
} from '@hashi/shared-types';
import { api } from '@/lib/api';

export const queryKeys = {
  profile: ['profile'] as const,
  metrics: ['metrics'] as const,
  feed: ['feed'] as const,
  connections: ['connections'] as const,
  discovery: ['discovery'] as const,
  paths: (id: string) => ['paths', id] as const,
  readiness: (role?: string) => ['readiness', role] as const,
  graph: ['graph'] as const,
  coach: (role?: string) => ['coach', role] as const,
  analyses: ['analyses'] as const,
  analysis: (id: string) => ['analysis', id] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => api.get<Profile>('/profile'),
  });
}

export function useMetrics() {
  return useQuery({
    queryKey: queryKeys.metrics,
    queryFn: () => api.get<NetworkMetrics>('/profile/metrics'),
  });
}

export function useFeed() {
  return useQuery({
    queryKey: queryKeys.feed,
    queryFn: () => api.get<FeedItem[]>('/feed'),
  });
}

export function useConnections() {
  return useQuery({
    queryKey: queryKeys.connections,
    queryFn: () => api.get<Connection[]>('/connections'),
  });
}

export function useDiscovery() {
  return useQuery({
    queryKey: queryKeys.discovery,
    queryFn: () => api.get<ReferralRecommendation[]>('/referrals/discovery'),
  });
}

export function usePaths(targetId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.paths(targetId ?? ''),
    queryFn: () => api.get<ReferralPath[]>(`/referrals/targets/${targetId}/paths`),
    enabled: !!targetId,
  });
}

export function useReadiness(role?: string) {
  return useQuery({
    queryKey: queryKeys.readiness(role),
    queryFn: () =>
      api.get<Readiness>(
        `/scoring/readiness${role ? `?role=${encodeURIComponent(role)}` : ''}`,
      ),
  });
}

export function useNetworkGraph() {
  return useQuery({
    queryKey: queryKeys.graph,
    queryFn: () => api.get<NetworkGraph>('/graph/network?depth=2'),
  });
}

export function useCoach(role?: string) {
  return useQuery({
    queryKey: queryKeys.coach(role),
    queryFn: () =>
      api.get<CoachSuggestion[]>(
        `/coach/suggestions${role ? `?role=${encodeURIComponent(role)}` : ''}`,
      ),
  });
}

export function useImportConnections() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { source: string; payload: unknown }) =>
      api.post('/connections/import', payload),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useGeneratePackage() {
  return useMutation({
    mutationFn: (body: { targetId: string; personId: string; tone?: string }) =>
      api.post<OutreachPackage>('/outreach/package', body),
  });
}

export function useJobMatch() {
  return useMutation({
    mutationFn: async (description: string) => {
      const job = await api.post<{ id: string }>('/jobs', { description });
      return api.get<JobMatch>(`/jobs/${job.id}/match`);
    },
  });
}

// --- Identity (re-sync LinkedIn) ---

/** Whether REAL LinkedIn OAuth is configured on this deployment. */
export function useLinkedInStatus() {
  return useQuery({
    queryKey: ['linkedin-status'],
    queryFn: () =>
      api.get<{ oauthEnabled: boolean }>('/identity/linkedin/status'),
    staleTime: Infinity,
  });
}

/** Re-sync the signed-in user's profile + network from LinkedIn (simulated). */
export function useResyncLinkedIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post<ConnectIdentityResult>('/identity/linkedin/resync'),
    onSuccess: () => qc.invalidateQueries(),
  });
}

// --- Structured profile ---

export function useStructuredProfile() {
  return useQuery({
    queryKey: ['structured-profile'],
    queryFn: () => api.get<StructuredResume>('/profile/structured'),
  });
}

export function useUpdateStructuredProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: StructuredResume) =>
      api.put<StructuredResume>('/profile/structured', data),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useUploadResume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { fileName: string; text?: string; contentBase64?: string }) =>
      api.post('/resume', body),
    onSuccess: () => qc.invalidateQueries(),
  });
}

// --- Job analyses (find referrals) ---

export function useCompanySearch(query: string) {
  return useQuery({
    queryKey: ['company-search', query],
    queryFn: () =>
      api.get<CompanySuggestion[]>(
        `/job-analyses/companies?search=${encodeURIComponent(query)}`,
      ),
  });
}

export function useJobAnalyses() {
  return useQuery({
    queryKey: queryKeys.analyses,
    queryFn: () => api.get<JobAnalysisSummary[]>('/job-analyses'),
  });
}

export function useJobAnalysis(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.analysis(id ?? ''),
    queryFn: () => api.get<JobAnalysis>(`/job-analyses/${id}`),
    enabled: !!id,
  });
}

export function useCreateAnalysis() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      companyName: string;
      role: string;
      applyLink?: string;
    }) => api.post<JobAnalysis>('/job-analyses', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.analyses }),
  });
}

export function useRevealMore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<JobAnalysis>(`/job-analyses/${id}/more`),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.analysis(data.id), data);
      qc.invalidateQueries({ queryKey: queryKeys.analyses });
    },
  });
}

export function useUpdateReferrerMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; personId: string; message: string }) =>
      api.patch<JobAnalysis>(`/job-analyses/${vars.id}/message`, {
        personId: vars.personId,
        message: vars.message,
      }),
    onSuccess: (data) => qc.setQueryData(queryKeys.analysis(data.id), data),
  });
}

export function useUpdateOutreachStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      personId: string;
      status: OutreachStatus;
    }) =>
      api.patch<JobAnalysis>(`/job-analyses/${vars.id}/outreach-status`, {
        personId: vars.personId,
        status: vars.status,
      }),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.analysis(data.id), data);
      qc.invalidateQueries({ queryKey: ['community-stats', data.id] });
    },
  });
}

export function useCommunityStats(analysisId: string | undefined) {
  return useQuery({
    queryKey: ['community-stats', analysisId],
    queryFn: () =>
      api.get<CommunityStats>(`/job-analyses/${analysisId}/community-stats`),
    enabled: !!analysisId,
  });
}
