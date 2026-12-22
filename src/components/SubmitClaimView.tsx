import { FormEvent, useState } from 'react';
import { ArrowLeft, CheckCircle2, FileText, Loader2, Plus, Sparkles, X } from 'lucide-react';
import { AiClaimAnalysis, Claim, UserAccount, VerdictCue } from '../types';
import { VERDICT_META } from '../lib/reputation';
import { extractSourceDomain, isValidHttpUrl } from '../lib/storage';

interface SubmitClaimViewProps {
  currentUser: UserAccount;
  onPublishClaim: (claim: Claim) => void;
  onViewClaim: (claimId: string) => void;
  onBackToFeed: () => void;
}

const VERDICT_OPTIONS: VerdictCue[] = ['supported', 'needs_context', 'disputed', 'unverified'];

export function SubmitClaimView({
  currentUser,
  onPublishClaim,
  onViewClaim,
  onBackToFeed,
}: SubmitClaimViewProps) {
  const [title, setTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [description, setDescription] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [formError, setFormError] = useState('');
  const [hasAiResult, setHasAiResult] = useState(false);

  const [summary, setSummary] = useState('');
  const [verdictCue, setVerdictCue] = useState<VerdictCue>('unverified');
  const [verdictReason, setVerdictReason] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [keyQuestions, setKeyQuestions] = useState<string[]>([]);

  const [publishedClaim, setPublishedClaim] = useState<Claim | null>(null);
  const [bannerBroken, setBannerBroken] = useState(false);

  const handleAnalyze = async () => {
    setAnalysisError('');
    setFormError('');

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 8) {
      setAnalysisError('Enter a claim headline of at least 8 characters before running AI analysis.');
      return;
    }

    const trimmedUrl = sourceUrl.trim();
    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setAnalysisError('Source URL must be a valid link starting with http:// or https://.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim(),
          sourceUrl: trimmedUrl,
        }),
      });

      const payload = (await response.json()) as Partial<AiClaimAnalysis> & { error?: string };
      if (!response.ok) {
        setAnalysisError(payload.error || 'Unable to analyze this claim right now.');
        return;
      }

      setSummary(typeof payload.summary === 'string' ? payload.summary : '');
      setVerdictCue(
        payload.verdictCue && VERDICT_OPTIONS.includes(payload.verdictCue)
          ? payload.verdictCue
          : 'unverified'
      );
      setVerdictReason(typeof payload.verdictReason === 'string' ? payload.verdictReason : '');
      setTags(Array.isArray(payload.tags) ? payload.tags : []);
      setKeyQuestions(Array.isArray(payload.keyQuestions) ? payload.keyQuestions : []);
      setHasAiResult(true);
    } catch {
      setAnalysisError(
        'Could not reach the analysis service. Please verify your connection and try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddTag = () => {
    const cleaned = tagDraft.trim();
    if (!cleaned) return;
    if (tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTagDraft('');
      return;
    }
    if (tags.length >= 6) return;
    setTags((prev) => [...prev, cleaned]);
    setTagDraft('');
  };

  const handleRemoveTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handlePublish = (event: FormEvent) => {
    event.preventDefault();
    setFormError('');

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 8) {
      setFormError('Please enter a clear claim headline (at least 8 characters).');
      return;
    }

    const trimmedUrl = sourceUrl.trim();
    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setFormError('Source URL must begin with http:// or https://, or be left blank.');
      return;
    }

    const finalSummary =
      summary.trim() ||
      description.trim() ||
      `Submitted for community fact-checking review: "${trimmedTitle}"`;

    const newClaim: Claim = {
      id: `claim-${Date.now()}`,
      title: trimmedTitle,
      description: description.trim(),
      sourceUrl: trimmedUrl,
      sourceDomain: extractSourceDomain(trimmedUrl),
      summary: finalSummary,
      tags: tags.length > 0 ? tags : ['General Review'],
      verdictCue,
      verdictReason:
        verdictReason.trim() ||
        'Awaiting primary-source review and community voting consensus.',
      keyQuestions:
        keyQuestions.length > 0
          ? keyQuestions
          : [
              'What primary document, dataset, or official statement originates this claim?',
              'Are independent news outlets or domain experts corroborating the stated figures?',
            ],
      submittedBy: {
        id: currentUser.id,
        name: currentUser.name,
        role: currentUser.role,
      },
      submittedAt: new Date().toISOString(),
      aiAnalyzed: hasAiResult,
      imageUrl: '/src/assets/images/verification_desk_still_life_1797940385756.jpg',
      imageCaption: 'Verification desk brief prepared for community review.',
    };

    onPublishClaim(newClaim);
    setPublishedClaim(newClaim);
  };

  const handleResetForm = () => {
    setTitle('');
    setSourceUrl('');
    setDescription('');
    setSummary('');
    setVerdictCue('unverified');
    setVerdictReason('');
    setTags([]);
    setTagDraft('');
    setKeyQuestions([]);
    setHasAiResult(false);
    setAnalysisError('');
    setFormError('');
    setPublishedClaim(null);
  };

  if (publishedClaim) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12 animate-view-enter">
        <div className="bg-surface border border-hairline rounded-xl p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-forest">
            <CheckCircle2 className="w-6 h-6 shrink-0" />
            <span className="text-sm font-semibold">Claim published to verification feed</span>
          </div>

          <h1 className="font-display text-3xl font-semibold text-ink leading-snug">
            {publishedClaim.title}
          </h1>

          <p className="text-sm leading-relaxed text-stone-muted">
            {publishedClaim.summary}
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-hairline text-xs">
            <div>
              <dt className="text-stone-subtle mb-1">Preliminary Cue</dt>
              <dd className={`font-semibold ${VERDICT_META[publishedClaim.verdictCue].colorClass}`}>
                {VERDICT_META[publishedClaim.verdictCue].label}
              </dd>
            </div>
            <div>
              <dt className="text-stone-subtle mb-1">Assigned Tags</dt>
              <dd className="text-ink">{publishedClaim.tags.join(', ')}</dd>
            </div>
            <div>
              <dt className="text-stone-subtle mb-1">Reputation Earned</dt>
              <dd className="font-mono tabular-nums text-lapis font-semibold">+10 pts</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-hairline">
            <button
              type="button"
              onClick={() => onViewClaim(publishedClaim.id)}
              className="px-5 py-2.5 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors cursor-pointer"
            >
              Open Claim & Vote
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="px-5 py-2.5 text-xs font-semibold text-ink bg-limestone hover:bg-hairline rounded-md transition-colors cursor-pointer"
            >
              Submit Another Claim
            </button>
            <button
              type="button"
              onClick={onBackToFeed}
              className="px-4 py-2.5 text-xs font-medium text-stone-muted hover:text-ink cursor-pointer"
            >
              Back to Feed
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8 animate-view-enter">
      <div className="space-y-3 pb-6 border-b border-hairline">
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Verification Feed</span>
        </button>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Submit a Claim
        </h1>
        <p className="text-sm text-stone-muted max-w-[66ch]">
          Enter a news headline, optional source link, and background notes. Use AI analysis to
          draft a neutral summary, suggested topic tags, and a preliminary verdict cue before
          opening the record to community voting.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main Submission Form */}
        <form onSubmit={handlePublish} className="lg:col-span-8 space-y-7" noValidate>
          <div className="bg-surface border border-hairline rounded-xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="claim-title" className="block text-xs font-semibold text-ink">
                Claim Headline or Statement
              </label>
              <textarea
                id="claim-title"
                rows={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Municipal utility announced all residential water meters will be replaced free of charge before June 2027"
                className="w-full p-3.5 text-sm leading-relaxed bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="claim-url" className="block text-xs font-semibold text-ink">
                Source Link <span className="font-normal text-stone-subtle">(Optional)</span>
              </label>
              <input
                id="claim-url"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://example.org/news-article"
                className="w-full h-11 px-3.5 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="claim-description" className="block text-xs font-semibold text-ink">
                Background Context or Description{' '}
                <span className="font-normal text-stone-subtle">(Optional)</span>
              </label>
              <textarea
                id="claim-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add any relevant quote, context about where this claim is circulating, or details reviewers should examine."
                className="w-full p-3.5 text-sm leading-relaxed bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-hairline">
              <p className="text-xs text-stone-subtle">
                AI analysis drafts a neutral summary, tags, and preliminary cue.
              </p>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-lapis bg-lapis-soft hover:bg-lapis/15 border border-lapis/25 rounded-md transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Claim...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{hasAiResult ? 'Re-run AI Analysis' : 'Analyze with AI'}</span>
                  </>
                )}
              </button>
            </div>

            {analysisError && (
              <div
                role="alert"
                className="text-xs leading-relaxed text-crimson bg-crimson-soft border border-crimson/20 rounded-md px-3.5 py-2.5"
              >
                {analysisError}
              </div>
            )}
          </div>

          {/* Loading Skeleton while AI analyzes */}
          {isAnalyzing && (
            <div className="bg-surface border border-hairline rounded-xl p-6 sm:p-8 space-y-4 animate-pulse">
              <div className="h-4 w-44 bg-limestone rounded" />
              <div className="space-y-2">
                <div className="h-3.5 w-full bg-limestone rounded" />
                <div className="h-3.5 w-11/12 bg-limestone rounded" />
                <div className="h-3.5 w-3/4 bg-limestone rounded" />
              </div>
              <div className="flex gap-3 pt-2">
                <div className="h-6 w-20 bg-limestone rounded" />
                <div className="h-6 w-24 bg-limestone rounded" />
                <div className="h-6 w-16 bg-limestone rounded" />
              </div>
            </div>
          )}

          {/* Editable AI Research Brief & Metadata */}
          {!isAnalyzing && (hasAiResult || summary || tags.length > 0) && (
            <div className="bg-surface border border-hairline rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {hasAiResult ? 'AI Research Brief (Editable)' : 'Claim Summary & Tags'}
                </h2>
                <span className="text-xs text-stone-subtle">
                  Review before publishing to the feed
                </span>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="claim-summary" className="block text-xs font-semibold text-ink">
                  Neutral Summary
                </label>
                <textarea
                  id="claim-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full p-3.5 text-sm leading-relaxed bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="claim-verdict" className="block text-xs font-semibold text-ink">
                    Preliminary Verdict Cue
                  </label>
                  <select
                    id="claim-verdict"
                    value={verdictCue}
                    onChange={(e) => setVerdictCue(e.target.value as VerdictCue)}
                    className="w-full h-10 px-3 text-sm bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
                  >
                    {VERDICT_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {VERDICT_META[option].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="tag-input" className="block text-xs font-semibold text-ink">
                    Add Topic Tag
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="tag-input"
                      type="text"
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="e.g. Health"
                      className="flex-1 h-10 px-3 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="px-3 h-10 inline-flex items-center justify-center bg-limestone hover:bg-hairline text-ink rounded-md transition-colors cursor-pointer"
                      aria-label="Add tag"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {tags.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink">Assigned Tags</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-muted">
                    {tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center gap-1.5">
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          aria-label={`Remove ${tag}`}
                          className="text-stone-subtle hover:text-crimson cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {verdictReason && (
                <div className="space-y-1.5 pt-3 border-t border-hairline">
                  <label htmlFor="verdict-reason" className="block text-xs font-semibold text-ink">
                    Preliminary Cue Rationale
                  </label>
                  <textarea
                    id="verdict-reason"
                    rows={2}
                    value={verdictReason}
                    onChange={(e) => setVerdictReason(e.target.value)}
                    className="w-full p-3 text-xs leading-relaxed bg-paper border border-hairline rounded-md text-stone-muted focus:outline-none focus:ring-2 focus:ring-lapis"
                  />
                </div>
              )}

              {keyQuestions.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-hairline">
                  <p className="text-xs font-semibold text-ink">
                    Verification Questions for Reviewers
                  </p>
                  <ol className="space-y-1.5 text-xs leading-relaxed text-stone-muted">
                    {keyQuestions.map((question, idx) => (
                      <li key={idx} className="flex gap-2.5">
                        <span className="font-mono tabular-nums text-stone-subtle shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{question}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="text-xs text-crimson bg-crimson-soft border border-crimson/20 rounded-md px-3.5 py-2.5"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-6 py-3 text-sm font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-lapis"
            >
              Publish Claim for Voting
            </button>
            <button
              type="button"
              onClick={onBackToFeed}
              className="px-4 py-3 text-sm font-medium text-stone-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>

        {/* Right Editorial Guidelines Rail */}
        <aside className="lg:col-span-4 space-y-6">
          <figure className="space-y-2">
            <div className="overflow-hidden rounded-lg border border-hairline bg-limestone aspect-[16/10]">
              {!bannerBroken ? (
                <img
                  src="/src/assets/images/verification_desk_still_life_1797940385756.jpg"
                  alt="Research notebook, reference books, and reading glasses on alabaster linen"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerBroken(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                  <FileText className="w-8 h-8 text-stone-subtle mb-2" />
                  <p className="text-xs text-stone-muted">Editorial Intake Standards</p>
                </div>
              )}
            </div>
            <figcaption className="font-display italic text-xs text-stone-subtle">
              Fig. 2 — Every claim begins with a neutral summary and verifiable questions.
            </figcaption>
          </figure>

          <div className="space-y-4 pt-4 border-t border-hairline text-xs leading-relaxed text-stone-muted">
            <h2 className="text-sm font-semibold text-ink">Submission Standards</h2>
            <div className="space-y-3">
              <p>
                <span className="font-semibold text-ink">Be specific.</span> State the exact claim
                being circulated rather than an opinion or broad topic.
              </p>
              <p>
                <span className="font-semibold text-ink">Link primary sources.</span> When possible,
                include the original announcement, public filing, or article URL.
              </p>
              <p>
                <span className="font-semibold text-ink">Review AI drafts.</span> Preliminary cues
                highlight plausibility and missing context—they do not replace community research.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
