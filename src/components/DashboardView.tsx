import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Compass,
  Flame,
  FolderGit2,
  Map,
  Send,
  Sparkles,
} from 'lucide-react';
import type { ModuleId, StudentWorkspace } from '../types/careeros';
import {
  ReadinessRingChart,
  SkillRadarChart,
  WeeklyMomentumChart,
} from './Charts';

export function DashboardView({
  workspace,
  onNavigate,
  onAskAgent,
  agentBusy,
}: {
  workspace: StudentWorkspace;
  onNavigate: (module: ModuleId) => void;
  onAskAgent: (prompt: string) => Promise<void>;
  agentBusy: boolean;
}) {
  const [quickPrompt, setQuickPrompt] = useState('');
  const { profile, metrics, nextBestMoves, opportunities, agentMessages, milestones } =
    workspace;

  const bookmarkedOpps = opportunities.filter((o) => o.bookmarked);
  const upcomingOpps =
    bookmarkedOpps.length > 0 ? bookmarkedOpps.slice(0, 3) : opportunities.slice(0, 3);
  const latestAgentMessage =
    [...agentMessages].reverse().find((m) => m.role === 'assistant') ||
    agentMessages[0];

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim() || agentBusy) return;
    const text = quickPrompt.trim();
    setQuickPrompt('');
    await onAskAgent(text);
    onNavigate('agent');
  };

  const firstName = profile.name.split(' ')[0] || profile.name;

  return (
    <div className="space-y-6">
      {/* Hero Overview Strip */}
      <section className="glass-surface rounded-2xl p-6 lg:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{profile.university}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.major}</span>
              <span aria-hidden="true">·</span>
              <span>Class of {profile.graduationYear}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Welcome back, {firstName}. Your path to{' '}
              <span className="accent-gradient-text">{profile.targetRole}</span> is in
              motion.
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {profile.bio}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('agent')}
                className="accent-gradient-bg inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Open AI Career Agent
              </button>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0"
              >
                <Map className="w-3.5 h-3.5 text-cyan-400" />
                View Roadmap
              </button>
              {!profile.onboardingCompleted && (
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/10 px-4 py-2 text-xs font-medium text-blue-300 hover:bg-blue-500/20 transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Complete Career Discovery
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 flex items-center justify-start lg:justify-end gap-5">
            <ReadinessRingChart
              score={metrics.careerReadinessScore}
              label="Career Readiness"
              size={136}
            />
            <div className="space-y-2 text-xs">
              <div>
                <div className="text-slate-400">Current Streak</div>
                <div className="font-mono text-base font-semibold text-white tabular-nums flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-400" />
                  {profile.learningStreakDays} days
                </div>
              </div>
              <div>
                <div className="text-slate-400">Career XP</div>
                <div className="font-mono text-base font-semibold text-cyan-300 tabular-nums">
                  {profile.xp.toLocaleString()} XP
                </div>
              </div>
              <div>
                <div className="text-slate-400">Weekly Pace</div>
                <div className="font-mono text-sm font-medium text-slate-200 tabular-nums">
                  {profile.weeklyHours} hrs/wk
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Unified 4-KPI Bar */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="text-left group rounded-xl p-3 hover:bg-slate-800/40 transition-colors"
          >
            <div className="text-xs text-slate-400">Roadmap Progress</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-white tabular-nums">
                {metrics.roadmapProgressPercent}%
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {metrics.completedMilestones}/{metrics.totalMilestones} milestones
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${metrics.roadmapProgressPercent}%` }}
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="text-left group rounded-xl p-3 hover:bg-slate-800/40 transition-colors"
          >
            <div className="text-xs text-slate-400">Skills & Courses</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-white tabular-nums">
                {metrics.skillsCount}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                skills · {metrics.completedCourses} certs
              </span>
            </div>
            <div className="mt-2 text-xs text-blue-400 group-hover:text-blue-300 inline-flex items-center gap-1">
              Open learning path <ArrowRight className="w-3 h-3" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('build')}
            className="text-left group rounded-xl p-3 hover:bg-slate-800/40 transition-colors"
          >
            <div className="text-xs text-slate-400">Projects Completed</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-white tabular-nums">
                {metrics.completedProjects}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                shipped · {workspace.projects.length} total
              </span>
            </div>
            <div className="mt-2 text-xs text-blue-400 group-hover:text-blue-300 inline-flex items-center gap-1">
              Manage showcase <ArrowRight className="w-3 h-3" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('identity')}
            className="text-left group rounded-xl p-3 hover:bg-slate-800/40 transition-colors"
          >
            <div className="text-xs text-slate-400">Personal Branding Score</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-white tabular-nums">
                {metrics.personalBrandingScore}%
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {metrics.activeApplications} active apps
              </span>
            </div>
            <div className="mt-2 text-xs text-blue-400 group-hover:text-blue-300 inline-flex items-center gap-1">
              Optimize profile <ArrowRight className="w-3 h-3" />
            </div>
          </button>
        </div>
      </section>

      {/* Section: Your Next Best Move */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Your Next Best Move
            </h2>
            <p className="text-xs text-slate-400">
              Dynamically prioritized from your roadmap gaps, projects, and identity score.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap"
          >
            All recommended actions
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {nextBestMoves.map((move, index) => (
            <div
              key={move.id}
              className="glass-surface rounded-2xl p-5 flex flex-col justify-between hover:border-blue-500/35 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
                  <span className="font-mono tabular-nums">0{index + 1}. Priority</span>
                  <span className="text-cyan-300 font-medium">{move.impactLabel}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-white leading-snug">
                  {move.title}
                </h3>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  {move.rationale}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => onNavigate(move.targetModule)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                >
                  {move.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Middle Grid: AI Career Agent Widget + Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* AI Career Agent Connected Widget */}
        <div className="lg:col-span-7 glass-surface rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  AI Career Agent Briefing
                </h2>
                <p className="text-xs text-slate-400">
                  Connected across your skills, roadmap, projects, and job pipeline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('agent')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                Full Workspace
              </button>
            </div>

            {latestAgentMessage && (
              <div className="rounded-xl bg-slate-900/70 border border-slate-800/90 p-4 space-y-3">
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {latestAgentMessage.content}
                </p>
                {latestAgentMessage.actions && latestAgentMessage.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {latestAgentMessage.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        onClick={() => onNavigate(action.targetModule)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/20 transition-colors"
                      >
                        {action.label}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleQuickSubmit} className="mt-4 flex gap-2">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder={`Ask CareerOS Agent about ${profile.targetRole}, projects, or interviews...`}
              className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={agentBusy || !quickPrompt.trim()}
              className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {agentBusy ? 'Thinking...' : 'Ask'}
            </button>
          </form>
        </div>

        {/* Skill Radar & Weekly Momentum */}
        <div className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Skill & Momentum Analytics
              </h2>
              <p className="text-xs text-slate-400">
                Competency footprint and 7-day learning cadence
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Upskill
            </button>
          </div>

          <SkillRadarChart skills={profile.currentSkills} />

          <div className="pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-400">7-Day Focus Cadence</span>
              <span className="text-slate-300 font-mono tabular-nums">
                {profile.learningStreakDays}d streak
              </span>
            </div>
            <WeeklyMomentumChart
              streakDays={profile.learningStreakDays}
              completedMilestones={metrics.completedMilestones}
            />
          </div>
        </div>
      </section>

      {/* Bottom Row: Upcoming Opportunities, Active Milestones & Badges */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-surface rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Upcoming Opportunities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Explore all
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {upcomingOpps.map((opp) => (
              <div key={opp.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">
                      {opp.category} · Due {opp.deadline}
                    </div>
                    <h3 className="text-sm font-medium text-white mt-0.5">
                      {opp.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{opp.organizer}</p>
                  </div>
                  {opp.bookmarked && (
                    <Bookmark className="w-4 h-4 text-cyan-400 shrink-0 mt-1 fill-cyan-400/30" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 glass-surface rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Active Milestones
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Roadmap
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {milestones.slice(0, 4).map((m) => (
              <div key={m.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                <CheckCircle2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    m.status === 'completed'
                      ? 'text-emerald-400'
                      : m.status === 'in_progress'
                        ? 'text-blue-400'
                        : 'text-slate-600'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate">
                    {m.title}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {m.horizon} · {m.phase} · {m.estimatedHours}h
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 glass-surface rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Achievements
            </h2>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {profile.badges.length} earned
            </span>
          </div>
          <div className="space-y-3">
            {profile.badges.map((badge) => (
              <div
                key={badge.id}
                className="flex items-start gap-3 pb-3 border-b border-slate-800/70 last:border-0 last:pb-0"
              >
                <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-300 shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">
                    {badge.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {badge.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('build')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-900/80 border border-slate-800 px-2.5 py-2 text-xs text-slate-300 hover:text-white transition-colors"
            >
              <FolderGit2 className="w-3.5 h-3.5 text-cyan-400" />
              Projects
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-900/80 border border-slate-800 px-2.5 py-2 text-xs text-slate-300 hover:text-white transition-colors"
            >
              <Briefcase className="w-3.5 h-3.5 text-blue-400" />
              Jobs
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
