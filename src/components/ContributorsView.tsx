import { FormEvent, useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { ContributorStats, UserAccount } from '../types';
import { formatEditorialDate } from '../lib/storage';
import { Avatar } from './Avatar';

interface ContributorsViewProps {
  currentUser: UserAccount;
  leaderboard: ContributorStats[];
  onUpdateProfile: (updates: { name: string; role: string; bio: string }) => void;
}

const ROLE_OPTIONS = [
  'Community Reader',
  'Student Journalist',
  'Policy Researcher',
  'Science Reviewer',
  'Fact-Checking Editor',
  'Managing Editor',
];

export function ContributorsView({
  currentUser,
  leaderboard,
  onUpdateProfile,
}: ContributorsViewProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(currentUser.name);
  const [role, setRole] = useState(currentUser.role);
  const [bio, setBio] = useState(currentUser.bio);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const currentStats = leaderboard.find((entry) => entry.user.id === currentUser.id);

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    onUpdateProfile({
      name: trimmedName,
      role: role.trim() || 'Community Reader',
      bio: bio.trim(),
    });
    setEditing(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleStartEdit = () => {
    setName(currentUser.name);
    setRole(currentUser.role);
    setBio(currentUser.bio);
    setError('');
    setEditing(true);
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-10 animate-view-enter">
      <header className="space-y-2 pb-6 border-b border-hairline">
        <p className="text-xs text-stone-subtle">Community Verification Ledger</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Contributors & Reputation
        </h1>
        <p className="text-sm text-stone-muted max-w-[66ch]">
          Reputation points recognize thorough claims, steady voting participation, primary-source
          notes, and alignment with peer consensus.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Leaderboard Table */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-ink">
              Reviewer Standings
            </h2>
            <span className="text-xs font-mono tabular-nums text-stone-subtle">
              {leaderboard.length} {leaderboard.length === 1 ? 'member' : 'members'}
            </span>
          </div>

          <div className="bg-surface border border-hairline rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[560px]">
              <thead>
                <tr className="border-b border-hairline text-xs font-semibold text-stone-muted bg-paper">
                  <th className="py-3 px-4 w-12">Rank</th>
                  <th className="py-3 px-4">Reviewer</th>
                  <th className="py-3 px-4 text-right">Claims</th>
                  <th className="py-3 px-4 text-right">Votes</th>
                  <th className="py-3 px-4 text-right">Notes</th>
                  <th className="py-3 px-4 text-right">Aligned</th>
                  <th className="py-3 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {leaderboard.map((entry, idx) => {
                  const isYou = entry.user.id === currentUser.id;
                  return (
                    <tr
                      key={entry.user.id}
                      className={`transition-colors ${
                        isYou ? 'bg-lapis-soft/45' : 'hover:bg-paper/70'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-stone-subtle">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={entry.user.name} src={entry.user.avatarUrl} size="md" />
                          <div>
                            <div className="font-semibold text-ink">
                              {entry.user.name}
                              {isYou && (
                                <span className="ml-2 text-xs font-normal text-lapis">(You)</span>
                              )}
                            </div>
                            <div className="text-xs text-stone-muted">{entry.user.role}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-stone-muted">
                        {entry.claimsCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-stone-muted">
                        {entry.votesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-stone-muted">
                        {entry.notesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-stone-muted">
                        {entry.alignedVotesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-lapis">
                        {entry.reputation}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Transparent Scoring Formula */}
          <div className="pt-4 border-t border-hairline">
            <h3 className="text-xs font-semibold text-ink mb-2">How Reputation Is Calculated</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-stone-muted">
              <div>
                <p className="font-mono tabular-nums text-ink font-semibold">+10 pts</p>
                <p>Claim submitted</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-ink font-semibold">+5 pts</p>
                <p>Note with source URL</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-ink font-semibold">+4 pts</p>
                <p>Consensus alignment</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-ink font-semibold">+3 pts</p>
                <p>Authenticity vote cast</p>
              </div>
            </div>
          </div>
        </section>

        {/* Signed-In Profile Column */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-surface border border-hairline rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="lg" />
                <div>
                  <p className="text-xs text-stone-subtle">Your Profile</p>
                  <h2 className="font-display text-2xl font-semibold text-ink mt-0.5 leading-tight">
                    {currentUser.name}
                  </h2>
                  <p className="text-xs text-stone-muted mt-0.5">{currentUser.role}</p>
                </div>
              </div>
              {!editing && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-lapis hover:text-lapis-hover cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {savedNotice && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-forest bg-forest-soft border border-forest/20 rounded-md px-3 py-2">
                <Check className="w-3.5 h-3.5" />
                <span>Profile updated</span>
              </div>
            )}

            {editing ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="profile-name" className="block text-xs font-semibold text-ink">
                    Display Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="profile-role" className="block text-xs font-semibold text-ink">
                    Reviewer Role
                  </label>
                  <select
                    id="profile-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
                  >
                    {!ROLE_OPTIONS.includes(role) && <option value={role}>{role}</option>}
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="profile-bio" className="block text-xs font-semibold text-ink">
                    Short Bio
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Describe your research focus or areas of interest."
                    className="w-full p-3 text-xs leading-relaxed bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-lapis"
                  />
                </div>
                {error && <p className="text-xs text-crimson">{error}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-surface bg-lapis hover:bg-lapis-hover rounded-md cursor-pointer"
                  >
                    Save Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-3 py-2 text-xs font-medium text-stone-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-stone-muted">
                  {currentUser.bio || 'No bio added yet. Share your fact-checking focus or specialty.'}
                </p>
                <dl className="divide-y divide-hairline text-xs pt-2 border-t border-hairline">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-stone-subtle">Email</dt>
                    <dd className="text-ink truncate">{currentUser.email}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-stone-subtle">Joined</dt>
                    <dd className="font-mono tabular-nums text-stone-muted">
                      {formatEditorialDate(currentUser.joinedAt)}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-stone-subtle">Total Reputation</dt>
                    <dd className="font-mono tabular-nums font-semibold text-lapis">
                      {currentStats?.reputation ?? 0} pts
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
