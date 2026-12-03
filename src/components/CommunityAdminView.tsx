import React, { useEffect, useState } from 'react';
import { Lock, Plus, Shield, ThumbsUp, Users } from 'lucide-react';
import { api } from '../lib/api';
import type { CareerTrack, StudentWorkspace } from '../types/careeros';

const TRACKS: CareerTrack[] = [
  'AI/ML Engineering',
  'Software Development',
  'Data Science',
  'Cybersecurity',
  'UI/UX Design',
  'Product Management',
  'Business Analytics',
];

export function CommunityView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [track, setTrack] = useState<CareerTrack>(workspace.profile.targetRole);
  const [trackFilter, setTrackFilter] = useState<'All' | CareerTrack>('All');
  const [posting, setPosting] = useState(false);

  const posts = workspace.communityPosts.filter((p) =>
    trackFilter === 'All' ? true : p.track === trackFilter
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    try {
      const res = await api.createCommunityPost({ title, body, track });
      onWorkspaceUpdate(res.workspace);
      setTitle('');
      setBody('');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (id: string) => {
    const res = await api.likeCommunityPost(id);
    onWorkspaceUpdate(res.workspace);
  };

  return (
    <div className="space-y-6">
      <section className="glass-surface rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-cyan-300">
            Student Community · Peer Accountability
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-1">
            Share project teardowns, study threads, and interview prep notes.
          </h1>
        </div>
        <select
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value as 'All' | CareerTrack)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
        >
          <option value="All">All Career Tracks</option>
          {TRACKS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 glass-surface rounded-2xl p-6 space-y-3 h-fit"
        >
          <h2 className="font-display text-base font-semibold text-white">
            Start a Discussion
          </h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Discussion headline"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
          <select
            value={track}
            onChange={(e) => setTrack(e.target.value as CareerTrack)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            {TRACKS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <textarea
            rows={4}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share a milestone update, question, or study resource..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={posting}
            className="w-full accent-gradient-bg rounded-lg py-2 text-xs font-semibold text-white"
          >
            {posting ? 'Posting...' : 'Publish Discussion'}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {posts.map((post) => (
            <article key={post.id} className="glass-surface rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  <strong className="text-slate-200">{post.authorName}</strong> ·{' '}
                  {post.authorRole}
                </span>
                <span className="font-mono">{post.createdAt}</span>
              </div>
              <h3 className="font-display text-base font-semibold text-white">
                {post.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{post.body}</p>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-cyan-300">{post.track}</span>
                <button
                  type="button"
                  onClick={() => handleLike(post.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1 text-slate-300 hover:text-white hover:border-blue-500/40"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-blue-400" />
                  <span className="font-mono tabular-nums">{post.likes}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminView({
  isAdmin,
  onOpenAdminAuth,
  onWorkspaceRefresh,
}: {
  isAdmin: boolean;
  onOpenAdminAuth: () => void;
  onWorkspaceRefresh: () => Promise<void>;
}) {
  const [overview, setOverview] = useState<{
    totalStudents: number;
    avgReadiness: number;
    trackCounts: Record<string, number>;
    students: Array<{
      id: string;
      name: string;
      email: string;
      university: string;
      major: string;
      targetRole: CareerTrack;
      readinessScore: number;
      roadmapProgress: number;
      completedProjects: number;
      streakDays: number;
    }>;
    communityPostsCount: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Publish opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppOrganizer, setOppOrganizer] = useState('');
  const [oppDeadline, setOppDeadline] = useState('2027-02-28');
  const [oppTrack, setOppTrack] = useState<CareerTrack>('AI/ML Engineering');
  const [oppMessage, setOppMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    api
      .adminOverview()
      .then((data) => setOverview(data))
      .catch((err: unknown) =>
        setError(
          err instanceof Error ? err.message : 'Unable to load admin metrics.'
        )
      );
  }, [isAdmin]);

  const handlePublishOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim() || !oppOrganizer.trim()) return;
    try {
      await api.createOpportunity({
        title: oppTitle.trim(),
        organizer: oppOrganizer.trim(),
        deadline: oppDeadline,
        track: oppTrack,
        category: 'Hackathon',
      });
      setOppTitle('');
      setOppOrganizer('');
      setOppMessage('Opportunity published to all student workspaces.');
      await onWorkspaceRefresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to publish opportunity.'
      );
    }
  };

  if (!isAdmin) {
    return (
      <div className="glass-surface rounded-2xl p-10 text-center space-y-4 max-w-lg mx-auto">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold text-white">
          Admin Console Protected
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Sign in with your administrator passcode (or claim first-run admin
          access) to view cohort readiness analytics and publish student
          opportunities.
        </p>
        <button
          type="button"
          onClick={onOpenAdminAuth}
          className="accent-gradient-bg inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold text-white"
        >
          <Shield className="w-4 h-4" />
          Unlock Admin Console
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="glass-surface rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-indigo-300">
            Admin Console · Cohort Operations
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-1">
            Student Readiness & Ecosystem Oversight
          </h1>
        </div>
        {overview && (
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-slate-400">Registered Students</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">
                {overview.totalStudents}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Avg Readiness</div>
              <div className="font-display text-xl font-bold text-cyan-300 tabular-nums">
                {overview.avgReadiness}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Community Threads</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">
                {overview.communityPostsCount}
              </div>
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 glass-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Student Cohort Roster
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Student</th>
                    <th className="py-2.5 pr-4 font-medium">Target Role</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Readiness</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Roadmap</th>
                    <th className="py-2.5 font-medium text-right">Streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {overview.students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-900/40">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-white">{s.name}</div>
                        <div className="text-[11px] text-slate-400">{s.email}</div>
                      </td>
                      <td className="py-3 pr-4 text-slate-300">{s.targetRole}</td>
                      <td className="py-3 pr-4 text-right font-mono text-cyan-300 tabular-nums">
                        {s.readinessScore}%
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-slate-200 tabular-nums">
                        {s.roadmapProgress}%
                      </td>
                      <td className="py-3 text-right font-mono text-amber-300 tabular-nums">
                        {s.streakDays}d
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handlePublishOpp}
            className="lg:col-span-4 glass-surface rounded-2xl p-6 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Publish Opportunity
              </h2>
            </div>
            <input
              type="text"
              required
              value={oppTitle}
              onChange={(e) => setOppTitle(e.target.value)}
              placeholder="Event / Hackathon title"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              value={oppOrganizer}
              onChange={(e) => setOppOrganizer(e.target.value)}
              placeholder="Organizer"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={oppDeadline}
                onChange={(e) => setOppDeadline(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
              />
              <select
                value={oppTrack}
                onChange={(e) => setOppTrack(e.target.value as CareerTrack)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
              >
                {TRACKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            {oppMessage && (
              <div className="text-xs text-emerald-300">{oppMessage}</div>
            )}
            <button
              type="submit"
              className="w-full accent-gradient-bg rounded-lg py-2 text-xs font-semibold text-white"
            >
              Broadcast to Students
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
