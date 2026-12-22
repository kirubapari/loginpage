import { FormEvent, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { DEMO_ACCOUNT_EMAIL, DEMO_ACCOUNT_PASS } from '../lib/seedData';
import { Avatar } from './Avatar';

interface LoginPortalProps {
  onLogin: (email: string, password: string) => { ok: boolean; error?: string };
  onRegister: (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
  }) => { ok: boolean; error?: string };
  onDemoLogin: () => void;
  onOpenGuide: () => void;
  totalClaims: number;
  totalVotes: number;
  totalContributors: number;
}

const TEAM_ROLES = [
  { index: '01', role: 'Frontend Lead', scope: 'Claim feed, dynamic submission forms, and voting UI' },
  { index: '02', role: 'Backend Lead', scope: 'API endpoints, auth flow, and moderation logic' },
  { index: '03', role: 'Database Lead', scope: 'Schemas for claims, users, votes, and reputation' },
  { index: '04', role: 'AI Integration', scope: 'Claim summarization, auto-tagging, and verdict cues' },
  { index: '05', role: 'DevOps & QA', scope: 'Deployment, security checks, and automated tests' },
];

const ROLE_OPTIONS = [
  'Community Reader',
  'Student Journalist',
  'Policy Researcher',
  'Science Reviewer',
  'Fact-Checking Editor',
];

export function LoginPortal({
  onLogin,
  onRegister,
  onDemoLogin,
  onOpenGuide,
  totalClaims,
  totalVotes,
  totalContributors,
}: LoginPortalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState(ROLE_OPTIONS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState(false);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('Please enter your password.');
        return;
      }
      const result = onLogin(trimmedEmail, password);
      if (!result.ok) {
        setError(result.error || 'Could not sign in with those credentials.');
      }
      return;
    }

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }

    const result = onRegister({
      name: trimmedName,
      email: trimmedEmail,
      password,
      role,
    });
    if (!result.ok) {
      setError(result.error || 'Could not create your account.');
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Editorial Top Header */}
      <header className="border-b border-hairline">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0">
            VeriPress
          </span>
          <nav aria-label="Introduction" className="hidden sm:flex items-center gap-7 text-sm font-medium text-stone-muted">
            <a href="#workflow" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#roles" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
              Team Roles
            </a>
          </nav>
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-2 text-sm font-medium text-lapis hover:text-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis rounded-sm"
          >
            <BookOpen className="w-4 h-4" />
            <span>Project Guide</span>
          </button>
        </div>
      </header>

      {/* Main Split Concept & Login Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Concept Editorial Briefing */}
          <section className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs font-medium text-stone-muted">
                Crowdsourced Fact-Checking Platform
                <span aria-hidden="true" className="mx-2 text-hairline-strong">·</span>
                AI-Assisted Verification Desk
              </p>

              <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.45rem)] font-semibold leading-[1.1] tracking-tight text-ink max-w-xl">
                Verify the claims shaping public trust.
              </h1>

              <p className="text-base leading-relaxed text-stone-muted max-w-[62ch]">
                VeriPress brings readers, researchers, and AI analysis into one calm newsroom desk.
                Submit questionable news claims or source links, generate objective summaries with
                preliminary verdict cues, and weigh authenticity through transparent community voting.
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-mono tabular-nums text-stone-muted border-t border-hairline">
                <span className="pt-3">{totalClaims} archived claims</span>
                <span className="pt-3 text-hairline-strong" aria-hidden="true">·</span>
                <span className="pt-3">{totalVotes} community votes</span>
                <span className="pt-3 text-hairline-strong" aria-hidden="true">·</span>
                <span className="pt-3">{totalContributors} active reviewers</span>
              </div>
            </div>

            {/* Editorial Newsroom Visual */}
            <figure className="space-y-2">
              <div className="relative overflow-hidden rounded-lg border border-hairline bg-limestone aspect-[16/10]">
                {!imageError ? (
                  <img
                    src="/src/assets/images/login_newsroom_hero_1797940383608.jpg"
                    alt="Sunlit investigative newsroom desk with printed broadsheets, archival folders, and magnifying glass"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-limestone to-paper">
                    <BookOpen className="w-10 h-10 text-stone-subtle mb-3" />
                    <p className="font-display text-lg text-ink">Independent Verification Archive</p>
                    <p className="text-xs text-stone-muted mt-1">
                      Collaborative review desk for public claims and evidence
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="font-display italic text-xs text-stone-subtle">
                Fig. 1 — Collaborative verification desk uniting primary records with AI-assisted claim briefs.
              </figcaption>
            </figure>

            {/* 3-Step Verification Loop */}
            <div id="workflow" className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-hairline">
              <div className="space-y-2.5">
                <div className="overflow-hidden rounded-md border border-hairline bg-limestone aspect-[16/10]">
                  <img
                    src="/src/assets/images/verification_desk_still_life_1797940385756.jpg"
                    alt="Open research notebook and reference books"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-mono tabular-nums text-lapis">01. Submit</p>
                  <h2 className="text-sm font-semibold text-ink">Share a claim or link</h2>
                  <p className="text-xs leading-relaxed text-stone-muted">
                    Post a headline, source URL, and optional context to open a review record.
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                <div className="overflow-hidden rounded-md border border-hairline bg-limestone aspect-[16/10]">
                  <img
                    src="/src/assets/images/solar_glass_facade_1797940610755.jpg"
                    alt="Architectural facade illustrating real-world claim verification"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-mono tabular-nums text-lapis">02. AI Brief</p>
                  <h2 className="text-sm font-semibold text-ink">Summarize & auto-tag</h2>
                  <p className="text-xs leading-relaxed text-stone-muted">
                    Generate a neutral summary, suggested tags, verdict cue, and key checkable questions.
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                <div className="overflow-hidden rounded-md border border-hairline bg-limestone aspect-[16/10]">
                  <img
                    src="/src/assets/images/commuter_rail_station_1797940615462.jpg"
                    alt="Commuter rail platform illustrating civic reporting consensus"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-mono tabular-nums text-lapis">03. Consensus</p>
                  <h2 className="text-sm font-semibold text-ink">Vote & earn reputation</h2>
                  <p className="text-xs leading-relaxed text-stone-muted">
                    Cast authenticity votes, attach evidence notes, and track contributor accuracy.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Sign In / Create Account Card */}
          <section className="lg:col-span-5 flex flex-col">
            <div className="bg-surface border border-hairline rounded-xl p-6 sm:p-8 flex flex-col h-full justify-between">
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    {mode === 'login' ? 'Newsroom Sign In' : 'Create Reviewer Account'}
                  </h2>
                  <p className="text-sm text-stone-muted">
                    {mode === 'login'
                      ? 'Access submitted claims, run AI briefs, and cast community votes.'
                      : 'Join the verification desk to submit claims and build contributor reputation.'}
                  </p>
                </div>

                {/* Segmented Mode Control */}
                <div
                  className="grid grid-cols-2 gap-1 p-1 bg-limestone rounded-lg"
                  role="tablist"
                  aria-label="Authentication mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => switchMode('login')}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'login'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-stone-muted hover:text-ink'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => switchMode('register')}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'register'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-stone-muted hover:text-ink'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {mode === 'register' && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-name" className="block text-xs font-semibold text-ink">
                        Full Name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jordan Rivera"
                        className="w-full h-11 px-3.5 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-email" className="block text-xs font-semibold text-ink">
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.org"
                      className="w-full h-11 px-3.5 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis"
                    />
                  </div>

                  {mode === 'register' && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-role" className="block text-xs font-semibold text-ink">
                        Reviewer Role
                      </label>
                      <select
                        id="auth-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full h-11 px-3.5 text-sm bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis"
                      >
                        {ROLE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-ink">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'login' ? 'Enter password' : 'At least 6 characters'}
                        className="w-full h-11 pl-3.5 pr-11 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-stone-subtle focus:outline-none focus:ring-2 focus:ring-lapis focus:border-lapis"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-subtle hover:text-ink cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="text-xs leading-relaxed text-crimson bg-crimson-soft border border-crimson/20 rounded-md px-3.5 py-2.5"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-lapis"
                  >
                    <span>
                      {mode === 'login' ? 'Sign In to Workspace' : 'Create Reviewer Account'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Demo Quick Access & Local Storage Note */}
              <div className="mt-8 pt-6 border-t border-hairline space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">Quick Demo Access</span>
                    <span className="text-xs text-stone-subtle">Pre-seeded editor</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-paper border border-hairline">
                    <Avatar
                      name="Elena Rostova"
                      src="/src/assets/images/portrait_elena_editor_1797940615691.jpg"
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        Elena Rostova · Managing Editor
                      </p>
                      <p className="text-[11px] text-stone-muted font-mono truncate">
                        {DEMO_ACCOUNT_EMAIL} · {DEMO_ACCOUNT_PASS}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onDemoLogin}
                    className="w-full h-10 inline-flex items-center justify-center gap-2 text-xs font-semibold text-ink bg-limestone hover:bg-hairline/70 border border-hairline rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lapis"
                  >
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    <span>Continue as Demo Reviewer</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-stone-subtle">
                  Local browser demo: accounts, submitted claims, reviewer notes, and votes are
                  stored privately in this browser with no external sign-in required.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* 5-Role Project Concept Strip */}
        <section id="roles" className="mt-14 pt-8 border-t border-hairline">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div className="space-y-1">
              <p className="text-xs text-stone-subtle">Project Blueprint</p>
              <h2 className="font-display text-2xl font-semibold text-ink">
                Five-Role Newsroom Foundation
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenGuide}
              className="text-xs font-semibold text-lapis hover:text-lapis-hover underline underline-offset-4 cursor-pointer self-start sm:self-auto"
            >
              Read full architecture guide
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {TEAM_ROLES.map((item) => (
              <div key={item.index} className="space-y-1.5 pt-3 border-t border-hairline-strong/60">
                <p className="text-xs font-mono tabular-nums text-stone-subtle">{item.index}</p>
                <h3 className="text-sm font-semibold text-ink">{item.role}</h3>
                <p className="text-xs leading-relaxed text-stone-muted">{item.scope}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline mt-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-subtle">
          <span>VeriPress · Crowdsourced Fact-Checking Platform</span>
          <span>Local Browser Edition</span>
        </div>
      </footer>
    </div>
  );
}
