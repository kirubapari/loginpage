export type VerdictCue = 'supported' | 'needs_context' | 'disputed' | 'unverified';

export type VoteChoice = 'supported' | 'mixed' | 'unsupported';

export type AppView = 'feed' | 'submit' | 'claim' | 'contributors' | 'guide';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordDigest: string;
  role: string;
  bio: string;
  joinedAt: string;
  avatarUrl?: string;
}

export interface ClaimAuthor {
  id: string;
  name: string;
  role: string;
}

export interface Claim {
  id: string;
  title: string;
  description: string;
  sourceUrl: string;
  sourceDomain: string;
  summary: string;
  tags: string[];
  verdictCue: VerdictCue;
  verdictReason: string;
  keyQuestions: string[];
  submittedBy: ClaimAuthor;
  submittedAt: string;
  aiAnalyzed: boolean;
  imageUrl?: string;
  imageCaption?: string;
}

export interface VoteRecord {
  claimId: string;
  userId: string;
  choice: VoteChoice;
  updatedAt: string;
}

export interface ReviewerNote {
  id: string;
  claimId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  evidenceUrl: string;
  createdAt: string;
}

export interface AiClaimAnalysis {
  summary: string;
  tags: string[];
  verdictCue: VerdictCue;
  verdictReason: string;
  keyQuestions: string[];
}

export interface PlatformData {
  users: UserAccount[];
  currentUserId: string | null;
  claims: Claim[];
  votes: VoteRecord[];
  notes: ReviewerNote[];
}

export interface VoteSummary {
  supported: number;
  mixed: number;
  unsupported: number;
  total: number;
  supportedPct: number;
  mixedPct: number;
  unsupportedPct: number;
  majority: VoteChoice | null;
  contestedScore: number;
}

export interface ContributorStats {
  user: UserAccount;
  claimsCount: number;
  votesCount: number;
  notesCount: number;
  evidenceNotesCount: number;
  alignedVotesCount: number;
  reputation: number;
}
