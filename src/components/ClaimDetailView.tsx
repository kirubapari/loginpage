import { FormEvent, useState } from 'react';
import { ArrowLeft, ExternalLink, Trash2 } from 'lucide-react';
import { Claim, ReviewerNote, UserAccount, VoteChoice, VoteRecord } from '../types';
import { summarizeVotesForClaim, VERDICT_META, VOTE_META } from '../lib/reputation';
import { formatEditorialDate, isValidHttpUrl } from '../lib/storage';
import { ConsensusBar } from './ConsensusBar';
import { Avatar } from './Avatar';

interface ClaimDetailViewProps {
  claim: Claim;
  currentUser: UserAccount;
  users: UserAccount[];
  votes: VoteRecord[];
  notes: ReviewerNote[];
  onCastVote: (claimId: string, choice: VoteChoice) => void;
  onAddNote: (claimId: string, body: string, evidenceUrl: string) => void;
  onDeleteClaim: (claimId: string) => void;
  onBackToFeed: () => void;
}

const VOTE_OPTIONS: Array<{ choice: VoteChoice; label: string; hint: string; activeClass: string }> = [
  {
    choice: 'supported',
    label: 'Supported',
    hint: 'Primary evidence backs this claim',
    activeClass: 'bg-forest-soft border-forest text-forest',
  },
  {
    choice: 'mixed',
    label: 'Mixed Context',
    hint: 'Partially true or missing key details',
    activeClass: 'bg-ochre-soft border-ochre text-ochre',
  },
  {
    choice: 'unsupported',
    label: 'Unsupported',
    hint: 'Lacks evidence or contradicted by facts',
    activeClass: 'bg-crimson-soft border-crimson text-crimson',
  },
];

export function ClaimDetailView({
  claim,
  currentUser,
  users,
  votes,
  notes,
  onCastVote,
  onAddNote,
  onDeleteClaim,
  onBackToFeed,
}: ClaimDetailViewProps) {
  const userAvatars = new Map(
    users.filter((u) => u.avatarUrl).map((u) => [u.id, u.avatarUrl!])
  );
  const [noteBody, setNoteBody] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [noteError, setNoteError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  const summary = summarizeVotesForClaim(claim.id, votes);
  const currentVote = votes.find(
    (v) => v.claimId === claim.id && v.userId === currentUser.id
  )?.choice;

  const claimNotes = notes
    .filter((n) => n.claimId === claim.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const verdictMeta = VERDICT_META[claim.verdictCue];
  const isAuthor = claim.submittedBy.id === currentUser.id;

  const handleNoteSubmit = (event: FormEvent) => {
    event.preventDefault();
    setNoteError('');

    const trimmedBody = noteBody.trim();
    if (trimmedBody.length < 10) {
      setNoteError('Please write at least 10 characters for your reviewer note.');
      return;
    }

    const trimmedUrl = evidenceUrl.trim();
    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setNoteError('Evidence link must begin with http:// or https://, or be left blank.');
      return;
    }

    onAddNote(claim.id, trimmedBody, trimmedUrl);
    setNoteBody('');
    setEvidenceUrl('');
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8 animate-view-enter">
      <div className="pb-4 border-b border-hairline">
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Verification Feed</span>
        </button>
      </div>

      {/* Asymmetric 70/30 Editorial Reading Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main Reading Column */}
        <article className="lg:col-span-8 space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className={`font-semibold ${verdictMeta.colorClass}`}>
                {verdictMeta.label}
              </span>
              <span aria-hidden="true" className="text-hairline-strong">·</span>
              <span className="text-stone-muted">
                {claim.aiAnalyzed ? 'AI-assisted brief' : 'Manual submission'}
              </span>
              <span aria-hidden="true" className="text-hairline-strong">·</span>
              <span className="text-stone-subtle tabular-nums">
                {formatEditorialDate(claim.submittedAt)}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-[1.15] text-ink">
              {claim.title}
            </h1>

            {claim.tags.length > 0 && (
              <p className="text-xs text-stone-subtle">
                Topics: {claim.tags.join(' · ')}
              </p>
            )}
          </header>

          {claim.imageUrl && !imageBroken && (
            <figure className="space-y-2">
              <div className="overflow-hidden rounded-lg border border-hairline bg-limestone aspect-[16/9]">
                <img
                  src={claim.imageUrl}
                  alt={claim.imageCaption || claim.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImageBroken(true)}
                  className="w-full h-full object-cover"
                />
              </div>
              {claim.imageCaption && (
                <figcaption className="font-display italic text-xs text-stone-subtle">
                  {claim.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          {/* Neutral Summary Section */}
          <section className="space-y-3 pt-2">
            <h2 className="font-display text-xl font-semibold text-ink">
              Summary Brief
            </h2>
            <p className="text-base leading-relaxed text-ink max-w-[68ch]">
              {claim.summary}
            </p>
            <div className="pt-3 border-t border-hairline">
              <p className="text-xs text-stone-subtle mb-1">Preliminary Cue Rationale</p>
              <p className="text-sm leading-relaxed text-stone-muted max-w-[68ch]">
                {claim.verdictReason}
              </p>
            </div>
          </section>

          {claim.description && (
            <section className="space-y-2 pt-6 border-t border-hairline">
              <h2 className="text-sm font-semibold text-ink">Submitted Context</h2>
              <p className="text-sm leading-relaxed text-stone-muted max-w-[68ch]">
                {claim.description}
              </p>
            </section>
          )}

          {/* Checkable Verification Questions */}
          {claim.keyQuestions.length > 0 && (
            <section className="space-y-3 pt-6 border-t border-hairline">
              <h2 className="font-display text-xl font-semibold text-ink">
                Key Verification Questions
              </h2>
              <ol className="divide-y divide-hairline">
                {claim.keyQuestions.map((question, idx) => (
                  <li key={idx} className="py-3 flex items-start gap-3 text-sm leading-relaxed text-stone-muted">
                    <span className="font-mono tabular-nums text-xs text-stone-subtle pt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{question}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Peer Reviewer Notes & Evidence */}
          <section className="space-y-6 pt-6 border-t border-hairline">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-ink">
                Reviewer Notes & Evidence
              </h2>
              <span className="text-xs font-mono tabular-nums text-stone-subtle">
                {claimNotes.length} {claimNotes.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            <form
              onSubmit={handleNoteSubmit}
              className="bg-surface border border-hairline rounded-xl p-5 space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <label htmlFor="note-body" className="block text-xs font-semibold text-ink">
                  Add a Verification Note
                </label>
                <textarea
                  id="note-body"
                  rows={3}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Share primary records, calculations, or context that helps other voters evaluate this claim."
                  className="w-full p-3 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <label htmlFor="note-url" className="block text-xs font-semibold text-ink">
                    Evidence URL <span className="font-normal text-stone-subtle">(Optional, +5 rep)</span>
                  </label>
                  <input
                    id="note-url"
                    type="url"
                    value={evidenceUrl}
                    onChange={(e) => setEvidenceUrl(e.target.value)}
                    placeholder="https://official-source.org/document"
                    className="w-full h-10 px-3 text-xs bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-5 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Post Note
                </button>
              </div>

              {noteError && (
                <p role="alert" className="text-xs text-crimson">
                  {noteError}
                </p>
              )}
            </form>

            {claimNotes.length === 0 ? (
              <p className="text-sm text-stone-subtle py-4">
                No reviewer notes posted yet. Add the first source check above.
              </p>
            ) : (
              <div className="divide-y divide-hairline">
                {claimNotes.map((note) => (
                  <div key={note.id} className="py-5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <Avatar
                        name={note.authorName}
                        src={userAvatars.get(note.authorId)}
                        size="sm"
                      />
                      <span className="font-semibold text-ink">{note.authorName}</span>
                      <span aria-hidden="true" className="text-hairline-strong">·</span>
                      <span className="text-stone-muted">{note.authorRole}</span>
                      <span aria-hidden="true" className="text-hairline-strong">·</span>
                      <span className="text-stone-subtle tabular-nums">
                        {formatEditorialDate(note.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-ink max-w-[68ch]">{note.body}</p>
                    {note.evidenceUrl && (
                      <a
                        href={note.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-lapis hover:text-lapis-hover underline underline-offset-4 break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{note.evidenceUrl}</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </article>

        {/* Right Margin Rail: Voting & Provenance */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="bg-surface border border-hairline rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-ink">
                Cast Your Vote
              </h2>
              <p className="text-xs text-stone-muted">
                Weigh the authenticity of this claim based on available evidence.
              </p>
            </div>

            <div className="space-y-2.5">
              {VOTE_OPTIONS.map((option) => {
                const isSelected = currentVote === option.choice;
                return (
                  <button
                    key={option.choice}
                    type="button"
                    onClick={() => onCastVote(claim.id, option.choice)}
                    aria-pressed={isSelected}
                    className={`w-full text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis ${
                      isSelected
                        ? option.activeClass
                        : 'bg-paper border-hairline text-ink hover:border-hairline-strong hover:bg-limestone/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{option.label}</span>
                      {isSelected && (
                        <span className="text-xs font-mono">Selected</span>
                      )}
                    </div>
                    <p
                      className={`text-xs mt-0.5 ${
                        isSelected ? 'opacity-90' : 'text-stone-subtle'
                      }`}
                    >
                      {option.hint}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-hairline space-y-3">
              <h3 className="text-xs font-semibold text-ink">Community Consensus</h3>
              <ConsensusBar summary={summary} />

              <dl className="grid grid-cols-3 gap-2 pt-2 text-center">
                <div className="py-2 bg-paper rounded-md">
                  <dt className="text-xs text-stone-subtle">Supported</dt>
                  <dd className="text-base font-mono tabular-nums font-semibold text-forest mt-0.5">
                    {summary.supported}
                  </dd>
                </div>
                <div className="py-2 bg-paper rounded-md">
                  <dt className="text-xs text-stone-subtle">Mixed</dt>
                  <dd className="text-base font-mono tabular-nums font-semibold text-ochre mt-0.5">
                    {summary.mixed}
                  </dd>
                </div>
                <div className="py-2 bg-paper rounded-md">
                  <dt className="text-xs text-stone-subtle">Unsupported</dt>
                  <dd className="text-base font-mono tabular-nums font-semibold text-crimson mt-0.5">
                    {summary.unsupported}
                  </dd>
                </div>
              </dl>

              {summary.majority && (
                <p className="text-xs text-stone-muted pt-1">
                  Current majority:{' '}
                  <span className={`font-semibold ${VOTE_META[summary.majority].textClass}`}>
                    {VOTE_META[summary.majority].label}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Provenance Metadata Grid */}
          <div className="px-1 space-y-4">
            <h3 className="text-xs font-semibold text-stone-muted">Record Provenance</h3>
            <dl className="divide-y divide-hairline text-xs">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-stone-subtle">Submitted By</dt>
                <dd className="inline-flex items-center gap-2 font-medium text-ink text-right">
                  <Avatar
                    name={claim.submittedBy.name}
                    src={userAvatars.get(claim.submittedBy.id)}
                    size="sm"
                  />
                  <span>{claim.submittedBy.name}</span>
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-stone-subtle">Role</dt>
                <dd className="text-stone-muted text-right">{claim.submittedBy.role}</dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-stone-subtle">Date Filed</dt>
                <dd className="font-mono tabular-nums text-stone-muted text-right">
                  {formatEditorialDate(claim.submittedAt)}
                </dd>
              </div>
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-stone-subtle shrink-0">Primary Source</dt>
                <dd className="text-right truncate max-w-[200px]">
                  {claim.sourceUrl ? (
                    <a
                      href={claim.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-lapis hover:text-lapis-hover underline underline-offset-4"
                    >
                      <span className="truncate">{claim.sourceDomain}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-stone-subtle">None provided</span>
                  )}
                </dd>
              </div>
            </dl>

            {isAuthor && (
              <div className="pt-3 border-t border-hairline">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-crimson hover:opacity-80 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete my submission</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 bg-crimson-soft border border-crimson/20 rounded-md px-3 py-2.5">
                    <span className="text-xs text-crimson font-medium">Remove this claim?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteClaim(claim.id)}
                        className="px-2.5 py-1 text-xs font-semibold text-surface bg-crimson rounded cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 text-xs font-medium text-ink hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
