import { useEffect, useMemo, useState } from 'react';
import { AppView, Claim, PlatformData, ReviewerNote, UserAccount, VoteChoice } from './types';
import { loadPlatformData, savePlatformData } from './lib/storage';
import { computePasswordDigest, DEMO_ACCOUNT_EMAIL } from './lib/seedData';
import { computeContributorLeaderboard } from './lib/reputation';
import { LoginPortal } from './components/LoginPortal';
import { TopBar } from './components/TopBar';
import { ClaimsFeedView } from './components/ClaimsFeedView';
import { SubmitClaimView } from './components/SubmitClaimView';
import { ClaimDetailView } from './components/ClaimDetailView';
import { ContributorsView } from './components/ContributorsView';
import { ProjectGuideView } from './components/ProjectGuideView';

export default function App() {
  const [data, setData] = useState<PlatformData>(() => loadPlatformData());
  const [view, setView] = useState<AppView>('feed');
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [guestGuideOpen, setGuestGuideOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    savePlatformData(data);
  }, [data]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 3000);
  };

  const currentUser: UserAccount | null = useMemo(() => {
    if (!data.currentUserId) return null;
    return data.users.find((u) => u.id === data.currentUserId) ?? null;
  }, [data.users, data.currentUserId]);

  const leaderboard = useMemo(
    () => computeContributorLeaderboard(data.users, data.claims, data.votes, data.notes),
    [data.users, data.claims, data.votes, data.notes]
  );

  const userReputation = useMemo(() => {
    if (!currentUser) return 0;
    return leaderboard.find((entry) => entry.user.id === currentUser.id)?.reputation ?? 0;
  }, [leaderboard, currentUser]);

  const selectedClaim = useMemo(() => {
    if (!selectedClaimId) return null;
    return data.claims.find((c) => c.id === selectedClaimId) ?? null;
  }, [data.claims, selectedClaimId]);

  const handleLogin = (email: string, password: string): { ok: boolean; error?: string } => {
    const normalizedEmail = email.trim().toLowerCase();
    const account = data.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!account) {
      return {
        ok: false,
        error: 'No account found for that email address. Try creating a new reviewer account.',
      };
    }
    const digest = computePasswordDigest(password);
    if (account.passwordDigest !== digest) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    setData((prev) => ({ ...prev, currentUserId: account.id }));
    setGuestGuideOpen(false);
    setView('feed');
    showToast(`Signed in as ${account.name}`);
    return { ok: true };
  };

  const handleRegister = (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
  }): { ok: boolean; error?: string } => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const exists = data.users.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return {
        ok: false,
        error: 'An account with that email already exists. Please sign in instead.',
      };
    }
    const newUser: UserAccount = {
      id: `user-${Date.now()}`,
      name: payload.name.trim(),
      email: normalizedEmail,
      passwordDigest: computePasswordDigest(payload.password),
      role: payload.role.trim() || 'Community Reader',
      bio: '',
      joinedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.id,
    }));
    setGuestGuideOpen(false);
    setView('feed');
    showToast(`Welcome to VeriPress, ${newUser.name}`);
    return { ok: true };
  };

  const handleDemoLogin = () => {
    const demoUser =
      data.users.find((u) => u.email === DEMO_ACCOUNT_EMAIL) ?? data.users[0] ?? null;
    if (!demoUser) return;
    setData((prev) => ({ ...prev, currentUserId: demoUser.id }));
    setGuestGuideOpen(false);
    setView('feed');
    showToast(`Signed in as ${demoUser.name}`);
  };

  const handleSignOut = () => {
    setData((prev) => ({ ...prev, currentUserId: null }));
    setSelectedClaimId(null);
    setView('feed');
    setGuestGuideOpen(false);
  };

  const handleSelectClaim = (claimId: string) => {
    setSelectedClaimId(claimId);
    setView('claim');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (nextView: AppView) => {
    if (nextView !== 'claim') {
      setSelectedClaimId(null);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishClaim = (claim: Claim) => {
    setData((prev) => ({
      ...prev,
      claims: [claim, ...prev.claims],
    }));
    showToast('Claim published (+10 reputation points)');
  };

  const handleCastVote = (claimId: string, choice: VoteChoice) => {
    if (!currentUser) return;
    setData((prev) => {
      const existing = prev.votes.find(
        (v) => v.claimId === claimId && v.userId === currentUser.id
      );
      if (existing && existing.choice === choice) {
        return {
          ...prev,
          votes: prev.votes.filter(
            (v) => !(v.claimId === claimId && v.userId === currentUser.id)
          ),
        };
      }
      const nextVotes = prev.votes.filter(
        (v) => !(v.claimId === claimId && v.userId === currentUser.id)
      );
      nextVotes.push({
        claimId,
        userId: currentUser.id,
        choice,
        updatedAt: new Date().toISOString(),
      });
      return { ...prev, votes: nextVotes };
    });
    showToast('Authenticity vote updated');
  };

  const handleAddNote = (claimId: string, body: string, evidenceUrl: string) => {
    if (!currentUser) return;
    const newNote: ReviewerNote = {
      id: `note-${Date.now()}`,
      claimId,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      body,
      evidenceUrl,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
    }));
    showToast(evidenceUrl ? 'Reviewer note added (+5 rep)' : 'Reviewer note added (+2 rep)');
  };

  const handleDeleteClaim = (claimId: string) => {
    setData((prev) => ({
      ...prev,
      claims: prev.claims.filter((c) => c.id !== claimId),
      votes: prev.votes.filter((v) => v.claimId !== claimId),
      notes: prev.notes.filter((n) => n.claimId !== claimId),
    }));
    setSelectedClaimId(null);
    setView('feed');
    showToast('Claim removed from archive');
  };

  const handleUpdateProfile = (updates: { name: string; role: string; bio: string }) => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      users: prev.users.map((user) =>
        user.id === currentUser.id
          ? { ...user, name: updates.name, role: updates.role, bio: updates.bio }
          : user
      ),
      claims: prev.claims.map((claim) =>
        claim.submittedBy.id === currentUser.id
          ? {
              ...claim,
              submittedBy: {
                ...claim.submittedBy,
                name: updates.name,
                role: updates.role,
              },
            }
          : claim
      ),
      notes: prev.notes.map((note) =>
        note.authorId === currentUser.id
          ? { ...note, authorName: updates.name, authorRole: updates.role }
          : note
      ),
    }));
    showToast('Profile details saved');
  };

  // Unauthenticated view: Project Guide or Concept Login Portal
  if (!currentUser) {
    if (guestGuideOpen) {
      return (
        <div className="min-h-screen bg-paper text-ink">
          <header className="border-b border-hairline">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
              <button
                type="button"
                onClick={() => setGuestGuideOpen(false)}
                className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap cursor-pointer"
              >
                VeriPress
              </button>
              <button
                type="button"
                onClick={() => setGuestGuideOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </header>
          <ProjectGuideView
            onBack={() => setGuestGuideOpen(false)}
            backLabel="Back to Login Portal"
          />
        </div>
      );
    }

    return (
      <LoginPortal
        onLogin={handleLogin}
        onRegister={handleRegister}
        onDemoLogin={handleDemoLogin}
        onOpenGuide={() => {
          setGuestGuideOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        totalClaims={data.claims.length}
        totalVotes={data.votes.length}
        totalContributors={data.users.length}
      />
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <TopBar currentView={view} onNavigate={handleNavigate} onSignOut={handleSignOut} />

      <main className="flex-1">
        {view === 'feed' && (
          <ClaimsFeedView
            currentUser={currentUser}
            users={data.users}
            claims={data.claims}
            votes={data.votes}
            notes={data.notes}
            userReputation={userReputation}
            onSelectClaim={handleSelectClaim}
            onNavigateSubmit={() => handleNavigate('submit')}
          />
        )}

        {view === 'submit' && (
          <SubmitClaimView
            currentUser={currentUser}
            onPublishClaim={handlePublishClaim}
            onViewClaim={handleSelectClaim}
            onBackToFeed={() => handleNavigate('feed')}
          />
        )}

        {view === 'claim' && selectedClaim && (
          <ClaimDetailView
            claim={selectedClaim}
            currentUser={currentUser}
            users={data.users}
            votes={data.votes}
            notes={data.notes}
            onCastVote={handleCastVote}
            onAddNote={handleAddNote}
            onDeleteClaim={handleDeleteClaim}
            onBackToFeed={() => handleNavigate('feed')}
          />
        )}

        {view === 'claim' && !selectedClaim && (
          <ClaimsFeedView
            currentUser={currentUser}
            users={data.users}
            claims={data.claims}
            votes={data.votes}
            notes={data.notes}
            userReputation={userReputation}
            onSelectClaim={handleSelectClaim}
            onNavigateSubmit={() => handleNavigate('submit')}
          />
        )}

        {view === 'contributors' && (
          <ContributorsView
            currentUser={currentUser}
            leaderboard={leaderboard}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {view === 'guide' && (
          <ProjectGuideView
            onBack={() => handleNavigate('feed')}
            backLabel="Back to Verification Feed"
          />
        )}
      </main>

      <footer className="border-t border-hairline mt-12">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-subtle">
          <span>VeriPress · Crowdsourced Fact-Checking Platform</span>
          <span>Data stored locally in this browser</span>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 text-xs font-medium text-surface bg-ink rounded-md shadow-md animate-view-enter"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
