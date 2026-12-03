import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Plus,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  CareerTrack,
  RoadmapMilestone,
  StudentWorkspace,
} from '../types/careeros';

const TRACKS: CareerTrack[] = [
  'AI/ML Engineering',
  'Software Development',
  'Data Science',
  'Cybersecurity',
  'UI/UX Design',
  'Product Management',
  'Business Analytics',
];

const PHASES: RoadmapMilestone['phase'][] = [
  'Foundation',
  'Core Engineering',
  'Applied Systems',
  'Interview Ready',
];

export function RoadmapView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const { profile, milestones, metrics } = workspace;
  const [targetRole, setTargetRole] = useState<CareerTrack>(profile.targetRole);
  const [weeklyHours, setWeeklyHours] = useState<number>(profile.weeklyHours);
  const [horizonFilter, setHorizonFilter] = useState<
    'All' | 'Daily' | 'Weekly' | 'Monthly'
  >('All');
  const [generating, setGenerating] = useState(false);
  const [addingOpen, setAddingOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customPhase, setCustomPhase] =
    useState<RoadmapMilestone['phase']>('Core Engineering');
  const [customHorizon, setCustomHorizon] =
    useState<RoadmapMilestone['horizon']>('Weekly');
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generateRoadmap({ targetRole, weeklyHours });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate AI roadmap.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleStatus = async (ms: RoadmapMilestone) => {
    const nextStatus: RoadmapMilestone['status'] =
      ms.status === 'pending'
        ? 'in_progress'
        : ms.status === 'in_progress'
          ? 'completed'
          : 'pending';
    try {
      const res = await api.updateMilestone(ms.id, { status: nextStatus });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update milestone.');
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    try {
      const res = await api.addMilestone({
        title: customTitle.trim(),
        description: customDesc.trim() || 'Student-defined roadmap goal.',
        phase: customPhase,
        horizon: customHorizon,
        estimatedHours: 8,
        skills: [targetRole],
      });
      onWorkspaceUpdate(res.workspace);
      setCustomTitle('');
      setCustomDesc('');
      setAddingOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add milestone.');
    }
  };

  const filtered = milestones.filter((m) =>
    horizonFilter === 'All' ? true : m.horizon === horizonFilter
  );

  return (
    <div className="space-y-6">
      {/* Header & AI Generator Controls */}
      <section className="glass-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 02 · Personalized Career Roadmap
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              What&apos;s next on your {profile.targetRole} timeline?
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Track daily, weekly, and monthly milestones from foundation to
              interview readiness.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <div className="text-xs text-slate-400">Roadmap Progress</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">
                {metrics.roadmapProgressPercent}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Career Readiness</div>
              <div className="font-display text-xl font-bold text-cyan-300 tabular-nums">
                {metrics.careerReadinessScore}%
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Target Track
            </label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as CareerTrack)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              {TRACKS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Weekly Commitment
            </label>
            <select
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              <option value={6}>6 hrs / week</option>
              <option value={10}>10 hrs / week</option>
              <option value={14}>14 hrs / week</option>
              <option value={20}>20 hrs / week</option>
            </select>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="accent-gradient-bg inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? 'Generating Roadmap...' : 'Regenerate AI Roadmap'}
          </button>

          <button
            type="button"
            onClick={() => setAddingOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Milestone
          </button>

          <div className="ml-auto flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800">
            {(['All', 'Daily', 'Weekly', 'Monthly'] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizonFilter(h)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  horizonFilter === h
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        {addingOpen && (
          <form
            onSubmit={handleAddCustom}
            className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <input
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Milestone title"
              className="md:col-span-4 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <input
              type="text"
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Description & deliverable"
              className="md:col-span-4 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <select
              value={customPhase}
              onChange={(e) =>
                setCustomPhase(e.target.value as RoadmapMilestone['phase'])
              }
              className="md:col-span-2 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white"
            >
              {PHASES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <div className="md:col-span-2 flex gap-2">
              <select
                value={customHorizon}
                onChange={(e) =>
                  setCustomHorizon(e.target.value as RoadmapMilestone['horizon'])
                }
                className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Save
              </button>
            </div>
          </form>
        )}
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Interactive Timeline Grouped by Phase */}
      <div className="space-y-6">
        {PHASES.map((phase, phaseIndex) => {
          const phaseItems = filtered.filter((m) => m.phase === phase);
          if (phaseItems.length === 0) return null;
          const completedInPhase = phaseItems.filter(
            (m) => m.status === 'completed'
          ).length;

          return (
            <section key={phase} className="glass-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    0{phaseIndex + 1}. {phase}
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {completedInPhase}/{phaseItems.length} completed
                </span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {phaseItems.map((ms) => (
                  <div
                    key={ms.id}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(ms)}
                        title="Click to cycle milestone status"
                        className="mt-0.5 shrink-0 transition-transform active:scale-95"
                      >
                        {ms.status === 'completed' ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : ms.status === 'in_progress' ? (
                          <Clock className="w-5 h-5 text-blue-400" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-600 hover:text-slate-400" />
                        )}
                      </button>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span>{ms.horizon} Goal</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {ms.estimatedHours} hrs
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{ms.dueDate}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              ms.status === 'completed'
                                ? 'text-emerald-400 font-medium'
                                : ms.status === 'in_progress'
                                  ? 'text-blue-300 font-medium'
                                  : 'text-slate-400'
                            }
                          >
                            {ms.status === 'completed'
                              ? 'Completed'
                              : ms.status === 'in_progress'
                                ? 'In Progress'
                                : 'Pending'}
                          </span>
                        </div>

                        <h3
                          className={`font-display text-sm font-semibold ${
                            ms.status === 'completed'
                              ? 'text-slate-400 line-through'
                              : 'text-white'
                          }`}
                        >
                          {ms.title}
                        </h3>

                        <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                          {ms.description}
                        </p>

                        {ms.skills.length > 0 && (
                          <div className="text-[11px] text-cyan-300/90">
                            Skills: {ms.skills.join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:justify-end shrink-0 pl-8 md:pl-0">
                      {ms.resources.map((res) => (
                        <a
                          key={res.label}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white hover:border-blue-500/50 transition-colors"
                        >
                          {res.label}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(ms)}
                        className="rounded-lg bg-slate-800/90 hover:bg-blue-600/80 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
                      >
                        {ms.status === 'pending'
                          ? 'Start'
                          : ms.status === 'in_progress'
                            ? 'Mark Complete'
                            : 'Reopen'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
