import {
  Claim,
  ContributorStats,
  ReviewerNote,
  UserAccount,
  VerdictCue,
  VoteChoice,
  VoteRecord,
  VoteSummary,
} from '../types';

export const VERDICT_META: Record<
  VerdictCue,
  { label: string; shortLabel: string; colorClass: string; bgClass: string; borderClass: string }
> = {
  supported: {
    label: 'Likely Supported',
    shortLabel: 'Supported',
    colorClass: 'text-forest',
    bgClass: 'bg-forest-soft',
    borderClass: 'border-forest/20',
  },
  needs_context: {
    label: 'Needs Context',
    shortLabel: 'Needs Context',
    colorClass: 'text-ochre',
    bgClass: 'bg-ochre-soft',
    borderClass: 'border-ochre/20',
  },
  disputed: {
    label: 'Disputed',
    shortLabel: 'Disputed',
    colorClass: 'text-crimson',
    bgClass: 'bg-crimson-soft',
    borderClass: 'border-crimson/20',
  },
  unverified: {
    label: 'Unverified',
    shortLabel: 'Unverified',
    colorClass: 'text-stone-muted',
    bgClass: 'bg-limestone',
    borderClass: 'border-hairline-strong',
  },
};

export const VOTE_META: Record<VoteChoice, { label: string; barClass: string; textClass: string }> = {
  supported: {
    label: 'Supported',
    barClass: 'bg-forest',
    textClass: 'text-forest',
  },
  mixed: {
    label: 'Mixed Context',
    barClass: 'bg-ochre',
    textClass: 'text-ochre',
  },
  unsupported: {
    label: 'Unsupported',
    barClass: 'bg-crimson',
    textClass: 'text-crimson',
  },
};

export function summarizeVotesForClaim(claimId: string, votes: VoteRecord[]): VoteSummary {
  let supported = 0;
  let mixed = 0;
  let unsupported = 0;

  for (const vote of votes) {
    if (vote.claimId !== claimId) continue;
    if (vote.choice === 'supported') supported += 1;
    else if (vote.choice === 'mixed') mixed += 1;
    else if (vote.choice === 'unsupported') unsupported += 1;
  }

  const total = supported + mixed + unsupported;
  if (total === 0) {
    return {
      supported: 0,
      mixed: 0,
      unsupported: 0,
      total: 0,
      supportedPct: 0,
      mixedPct: 0,
      unsupportedPct: 0,
      majority: null,
      contestedScore: 0,
    };
  }

  const supportedPct = Math.round((supported / total) * 100);
  const mixedPct = Math.round((mixed / total) * 100);
  const unsupportedPct = Math.max(0, 100 - supportedPct - mixedPct);

  const unsortedCounts: Array<{ choice: VoteChoice; count: number }> = [
    { choice: 'supported', count: supported },
    { choice: 'mixed', count: mixed },
    { choice: 'unsupported', count: unsupported },
  ];
  const counts = [...unsortedCounts].sort((a, b) => b.count - a.count);

  const majority = counts[0].count > counts[1].count ? counts[0].choice : null;
  const maxShare = counts[0].count / total;
  const contestedScore = total > 1 ? Math.round((1 - maxShare) * total * 100) : 0;

  return {
    supported,
    mixed,
    unsupported,
    total,
    supportedPct,
    mixedPct,
    unsupportedPct,
    majority,
    contestedScore,
  };
}

export function computeContributorLeaderboard(
  users: UserAccount[],
  claims: Claim[],
  votes: VoteRecord[],
  notes: ReviewerNote[]
): ContributorStats[] {
  const claimVoteSummaries = new Map<string, VoteSummary>();
  for (const claim of claims) {
    claimVoteSummaries.set(claim.id, summarizeVotesForClaim(claim.id, votes));
  }

  return users
    .map((user) => {
      const claimsCount = claims.filter((c) => c.submittedBy.id === user.id).length;
      const userVotes = votes.filter((v) => v.userId === user.id);
      const votesCount = userVotes.length;
      const userNotes = notes.filter((n) => n.authorId === user.id);
      const notesCount = userNotes.length;
      const evidenceNotesCount = userNotes.filter((n) => n.evidenceUrl.trim().length > 0).length;

      let alignedVotesCount = 0;
      for (const vote of userVotes) {
        const summary = claimVoteSummaries.get(vote.claimId);
        if (summary && summary.total >= 3 && summary.majority === vote.choice) {
          alignedVotesCount += 1;
        }
      }

      const plainNotesCount = notesCount - evidenceNotesCount;
      const reputation =
        claimsCount * 10 +
        votesCount * 3 +
        evidenceNotesCount * 5 +
        plainNotesCount * 2 +
        alignedVotesCount * 4;

      return {
        user,
        claimsCount,
        votesCount,
        notesCount,
        evidenceNotesCount,
        alignedVotesCount,
        reputation,
      };
    })
    .sort((a, b) => b.reputation - a.reputation || b.claimsCount - a.claimsCount);
}
