import { useMemo, useState } from 'react';
import { ArrowRight, MessageSquare, Plus, Search } from 'lucide-react';
import { Claim, UserAccount, VerdictCue, VoteChoice, VoteRecord, ReviewerNote } from '../types';
import { summarizeVotesForClaim, VERDICT_META, VOTE_META } from '../lib/reputation';
import { formatEditorialDate } from '../lib/storage';
import { ConsensusBar } from './ConsensusBar';
import { Avatar } from './Avatar';

interface ClaimsFeedViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  claims: Claim[];
  votes: VoteRecord[];
  notes: ReviewerNote[];
  userReputation: number;
  onSelectClaim: (claimId: string) => void;
  onNavigateSubmit: () => void;
}

type FilterOption = 'all' | VerdictCue;
type SortOption = 'recent' | 'most_voted' | 'contested';

const VERDICT_FILTERS: Array<{ value: FilterOption; label: string }> = [
  { value: 'all', label: 'All Claims' },
  { value: 'supported', label: 'Supported' },
  { value: 'needs_context', label: 'Needs Context' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'unverified', label: 'Unverified' },
];

export function ClaimsFeedView({
  currentUser,
  users,
  claims,
  votes,
  notes,
  userReputation,
  onSelectClaim,
  onNavigateSubmit,
}: ClaimsFeedViewProps) {
  const userAvatars = useMemo(() => {
    const map = new Map<string, string>();
    for (const user of users) {
      if (user.avatarUrl) map.set(user.id, user.avatarUrl);
    }
    return map;
  }, [users]);
  const [searchQuery, setSearchQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<FilterOption>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const claim of claims) {
      for (const tag of claim.tags) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [claims]);

  const voteSummaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof summarizeVotesForClaim>>();
    for (const claim of claims) {
      map.set(claim.id, summarizeVotesForClaim(claim.id, votes));
    }
    return map;
  }, [claims, votes]);

  const noteCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const note of notes) {
      map.set(note.claimId, (map.get(note.claimId) ?? 0) + 1);
    }
    return map;
  }, [notes]);

  const userVotesByClaim = useMemo(() => {
    const map = new Map<string, VoteChoice>();
    for (const vote of votes) {
      if (vote.userId === currentUser.id) {
        map.set(vote.claimId, vote.choice);
      }
    }
    return map;
  }, [votes, currentUser.id]);

  const filteredClaims = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = claims.filter((claim) => {
      if (verdictFilter !== 'all' && claim.verdictCue !== verdictFilter) return false;
      if (tagFilter !== 'all' && !claim.tags.includes(tagFilter)) return false;
      if (!query) return true;
      return (
        claim.title.toLowerCase().includes(query) ||
        claim.summary.toLowerCase().includes(query) ||
        claim.description.toLowerCase().includes(query) ||
        claim.tags.some((t) => t.toLowerCase().includes(query)) ||
        claim.submittedBy.name.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'most_voted') {
        const va = voteSummaries.get(a.id)?.total ?? 0;
        const vb = voteSummaries.get(b.id)?.total ?? 0;
        return vb - va || new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      }
      if (sortBy === 'contested') {
        const ca = voteSummaries.get(a.id)?.contestedScore ?? 0;
        const cb = voteSummaries.get(b.id)?.contestedScore ?? 0;
        return cb - ca || new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      }
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
  }, [claims, searchQuery, verdictFilter, tagFilter, sortBy, voteSummaries]);

  const needsReviewCount = claims.filter(
    (c) => c.verdictCue === 'needs_context' || c.verdictCue === 'unverified'
  ).length;

  const hasFilters =
    searchQuery.trim().length > 0 || verdictFilter !== 'all' || tagFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setVerdictFilter('all');
    setTagFilter('all');
    setSortBy('recent');
  };

  const leadClaim = filteredClaims[0] ?? null;
  const secondaryClaims = filteredClaims.slice(1);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8 animate-view-enter">
      {/* Editorial Masthead Header & Quiet Metrics */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-hairline">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-xs text-stone-muted">
            <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" />
            <p>
              Signed in as <span className="font-semibold text-ink">{currentUser.name}</span>
              <span aria-hidden="true" className="mx-2 text-hairline-strong">·</span>
              <span>{currentUser.role}</span>
              <span aria-hidden="true" className="mx-2 text-hairline-strong">·</span>
              <span className="font-mono tabular-nums text-lapis">{userReputation} rep pts</span>
            </p>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Verification Feed
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-5 text-xs font-mono tabular-nums text-stone-muted">
            <span>{claims.length} claims</span>
            <span aria-hidden="true" className="text-hairline-strong">·</span>
            <span>{votes.length} votes</span>
            <span aria-hidden="true" className="text-hairline-strong">·</span>
            <span>{needsReviewCount} open review</span>
          </div>
          <button
            type="button"
            onClick={onNavigateSubmit}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-lapis"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Claim</span>
          </button>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Interactive Verdict Filter Segmented Control */}
          <div
            className="flex items-center gap-1 p-1 bg-limestone rounded-lg overflow-x-auto"
            role="group"
            aria-label="Filter claims by verdict cue"
          >
            {VERDICT_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setVerdictFilter(option.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  verdictFilter === option.value
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-stone-muted hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search claims or tags"
                aria-label="Search claims"
                className="w-full sm:w-56 h-9 pl-9 pr-3 text-xs bg-surface border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis"
              />
            </div>

            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              aria-label="Filter by topic tag"
              className="h-9 px-3 text-xs bg-surface border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
            >
              <option value="all">All Topics</option>
              {availableTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort claims"
              className="h-9 px-3 text-xs bg-surface border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
            >
              <option value="recent">Sort: Most Recent</option>
              <option value="most_voted">Sort: Most Voted</option>
              <option value="contested">Sort: Most Contested</option>
            </select>
          </div>
        </div>
      </section>

      {/* Feed Content */}
      {filteredClaims.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-xl p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink">
            No matching claims found
          </h2>
          <p className="text-sm text-stone-muted max-w-md mx-auto">
            Try adjusting your search keywords, verdict filter, or topic selection, or submit a new
            claim for review.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 text-xs font-semibold text-ink bg-limestone hover:bg-hairline rounded-md transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateSubmit}
              className="px-4 py-2 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors cursor-pointer"
            >
              Submit New Claim
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Tier 1: Featured Lead Claim */}
          {leadClaim && (
            <article className="bg-surface border border-hairline rounded-xl overflow-hidden transition-colors hover:border-hairline-strong">
              <div
                className={`grid grid-cols-1 ${
                  leadClaim.imageUrl && !brokenImages[leadClaim.id] ? 'lg:grid-cols-12' : ''
                }`}
              >
                {leadClaim.imageUrl && !brokenImages[leadClaim.id] && (
                  <div className="lg:col-span-5 bg-limestone relative min-h-[240px]">
                    <img
                      src={leadClaim.imageUrl}
                      alt={leadClaim.imageCaption || leadClaim.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [leadClaim.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div
                  className={`p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                    leadClaim.imageUrl && !brokenImages[leadClaim.id] ? 'lg:col-span-7' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className={`font-semibold ${VERDICT_META[leadClaim.verdictCue].colorClass}`}>
                        {VERDICT_META[leadClaim.verdictCue].label}
                      </span>
                      <span aria-hidden="true" className="text-hairline-strong">·</span>
                      <span className="text-stone-muted">{leadClaim.sourceDomain}</span>
                      <span aria-hidden="true" className="text-hairline-strong">·</span>
                      <span className="text-stone-subtle tabular-nums">
                        {formatEditorialDate(leadClaim.submittedAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectClaim(leadClaim.id)}
                      className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis rounded-sm"
                    >
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-snug text-ink group-hover:text-lapis transition-colors">
                        {leadClaim.title}
                      </h2>
                    </button>

                    <p className="text-sm leading-relaxed text-stone-muted max-w-[68ch]">
                      {leadClaim.summary}
                    </p>

                    {leadClaim.tags.length > 0 && (
                      <p className="text-xs text-stone-subtle">
                        {leadClaim.tags.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4 pt-4 border-t border-hairline">
                    <ConsensusBar summary={voteSummaries.get(leadClaim.id)!} />

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-subtle">
                        <span className="inline-flex items-center gap-2">
                          <Avatar
                            name={leadClaim.submittedBy.name}
                            src={userAvatars.get(leadClaim.submittedBy.id)}
                            size="sm"
                          />
                          <span>Submitted by {leadClaim.submittedBy.name}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {noteCounts.get(leadClaim.id) ?? 0}{' '}
                          {(noteCounts.get(leadClaim.id) ?? 0) === 1 ? 'note' : 'notes'}
                        </span>
                        {userVotesByClaim.has(leadClaim.id) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-ink">
                              Your vote: {VOTE_META[userVotesByClaim.get(leadClaim.id)!].label}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectClaim(leadClaim.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-lapis hover:text-lapis-hover cursor-pointer whitespace-nowrap"
                      >
                        <span>Review & Vote</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Tier 2: Secondary Claims Archive List */}
          {secondaryClaims.length > 0 && (
            <section className="space-y-1">
              <div className="flex items-center justify-between pb-3 border-b border-hairline">
                <h2 className="text-xs font-semibold text-stone-muted">
                  Recent Submissions
                </h2>
                <span className="text-xs font-mono tabular-nums text-stone-subtle">
                  {secondaryClaims.length} {secondaryClaims.length === 1 ? 'record' : 'records'}
                </span>
              </div>

              <div className="divide-y divide-hairline">
                {secondaryClaims.map((claim) => {
                  const summary = voteSummaries.get(claim.id)!;
                  const meta = VERDICT_META[claim.verdictCue];
                  const userChoice = userVotesByClaim.get(claim.id);
                  const noteCount = noteCounts.get(claim.id) ?? 0;

                  return (
                    <article
                      key={claim.id}
                      className="py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectClaim(claim.id)}
                        className="md:col-span-3 overflow-hidden rounded-lg border border-hairline bg-limestone aspect-[16/10] w-full block cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis"
                        aria-label={`Open ${claim.title}`}
                      >
                        {claim.imageUrl && !brokenImages[claim.id] ? (
                          <img
                            src={claim.imageUrl}
                            alt={claim.imageCaption || claim.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [claim.id]: true }))
                            }
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <img
                            src="/src/assets/images/verification_desk_still_life_1797940385756.jpg"
                            alt="Verification desk archive"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </button>

                      <div className="md:col-span-6 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className={`font-semibold ${meta.colorClass}`}>
                            {meta.label}
                          </span>
                          <span aria-hidden="true" className="text-hairline-strong">·</span>
                          <span className="text-stone-muted">{claim.sourceDomain}</span>
                          <span aria-hidden="true" className="text-hairline-strong">·</span>
                          <span className="text-stone-subtle tabular-nums">
                            {formatEditorialDate(claim.submittedAt)}
                          </span>
                          {!claim.aiAnalyzed && (
                            <>
                              <span aria-hidden="true" className="text-hairline-strong">·</span>
                              <span className="text-stone-subtle">Manual entry</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectClaim(claim.id)}
                          className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis rounded-sm"
                        >
                          <h3 className="font-display text-xl font-semibold leading-snug text-ink group-hover:text-lapis transition-colors">
                            {claim.title}
                          </h3>
                        </button>

                        <p className="text-sm leading-relaxed text-stone-muted max-w-[65ch] line-clamp-2">
                          {claim.summary}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-subtle pt-0.5">
                          <span className="inline-flex items-center gap-1.5">
                            <Avatar
                              name={claim.submittedBy.name}
                              src={userAvatars.get(claim.submittedBy.id)}
                              size="sm"
                            />
                            <span>{claim.submittedBy.name}</span>
                          </span>
                          {claim.tags.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{claim.tags.join(', ')}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                          </span>
                        </div>
                      </div>

                      <div className="md:col-span-3 space-y-3 md:pt-1">
                        <ConsensusBar summary={summary} compact />
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-stone-subtle">
                            {userChoice ? (
                              <>
                                Voted{' '}
                                <span className="font-semibold text-ink">
                                  {VOTE_META[userChoice].label}
                                </span>
                              </>
                            ) : (
                              'Not yet voted'
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectClaim(claim.id)}
                            className="inline-flex items-center gap-1 font-semibold text-lapis hover:text-lapis-hover cursor-pointer whitespace-nowrap"
                          >
                            <span>Open Brief</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
