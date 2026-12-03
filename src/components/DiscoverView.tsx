import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  CareerTrack,
  ModuleId,
  SkillItem,
  StudentWorkspace,
} from '../types/careeros';

const INTEREST_OPTIONS = [
  'Applied AI Systems',
  'Backend Architecture',
  'Frontend & Design Craft',
  'Data & Experimentation',
  'Security & Privacy',
  'Product Strategy',
  'Developer Tooling',
  'Cloud & DevOps',
];

const WORK_STYLES = [
  'Deep builder who enjoys shipping end-to-end systems',
  'Analytical researcher exploring models, data, and patterns',
  'Human-centered designer obsessing over usability and craft',
  'Strategic coordinator aligning users, engineering, and business',
];

export function DiscoverView({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
  onNavigate: (module: ModuleId) => void;
}) {
  const { profile } = workspace;
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [workStyle, setWorkStyle] = useState(profile.workStyle);
  const [favoriteProblems, setFavoriteProblems] = useState(
    'Building intelligent software systems that solve real student workflows'
  );
  const [codingComfort, setCodingComfort] = useState('Intermediate');
  const [designInterest, setDesignInterest] = useState('Moderate');

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState(3);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingGoal, setSavingGoal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    const updated: SkillItem[] = [
      ...profile.currentSkills.filter(
        (s) => s.name.toLowerCase() !== newSkillName.trim().toLowerCase()
      ),
      { name: newSkillName.trim(), level: newSkillLevel, category: 'Custom' },
    ];
    setNewSkillName('');
    try {
      const res = await api.updateProfile({ currentSkills: updated });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save skill.');
    }
  };

  const handleRemoveSkill = async (skillName: string) => {
    const updated = profile.currentSkills.filter((s) => s.name !== skillName);
    try {
      const res = await api.updateProfile({ currentSkills: updated });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update skills.');
    }
  };

  const handleRunDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    setError(null);
    try {
      const res = await api.analyzeDiscovery({
        interests: interests.length > 0 ? interests : ['Applied AI Systems'],
        workStyle,
        favoriteProblems,
        codingComfort,
        designInterest,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Career compatibility analysis failed.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectTrack = async (track: CareerTrack) => {
    setSavingGoal(track);
    setError(null);
    try {
      const res = await api.updateProfile({ targetRole: track });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update target role.');
    } finally {
      setSavingGoal(null);
    }
  };

  const discovery = profile.discoveryResult;

  return (
    <div className="space-y-6">
      {/* Discovery Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0A1124]">
        <img
          src="/src/assets/images/hero_careeros_orbit_1796277831934.jpg"
          alt="CareerOS discovery architectural light field"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060B18]/95 via-[#060B18]/80 to-[#060B18]/50" />
        <div className="relative p-6 lg:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-medium text-cyan-300">
              Module 01 · Career Discovery & Onboarding
            </div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-white [text-wrap:balance]">
              Where should you start? Calibrate your ideal career trajectory.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Combine your passions, technical strengths, and work preferences to
              benchmark compatibility across seven high-growth technology careers.
            </p>
          </div>
          <div className="shrink-0 text-left md:text-right">
            <div className="text-xs text-slate-400">Active Career Goal</div>
            <div className="font-display text-lg font-semibold text-white mt-0.5">
              {profile.targetRole}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Build roadmap for this role <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Onboarding Questionnaire & Skill Self-Assessment */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleRunDiscovery}
            className="glass-surface rounded-2xl p-6 space-y-5"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Interest & Personality Assessment
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select what energizes you most to compute AI compatibility scores.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Core Interests
              </label>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((item) => {
                  const active = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleInterest(item)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-900/80 border border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Preferred Work Style
              </label>
              <select
                value={workStyle}
                onChange={(e) => setWorkStyle(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                {WORK_STYLES.map((ws) => (
                  <option key={ws} value={ws}>
                    {ws}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Coding Comfort
                </label>
                <select
                  value={codingComfort}
                  onChange={(e) => setCodingComfort(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Visual & UX Craft
                </label>
                <select
                  value={designInterest}
                  onChange={(e) => setDesignInterest(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Problems You Enjoy Solving
              </label>
              <textarea
                rows={2}
                value={favoriteProblems}
                onChange={(e) => setFavoriteProblems(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full accent-gradient-bg inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzing
                ? 'Analyzing Career Compatibility...'
                : 'Analyze My Career Compatibility'}
            </button>
          </form>

          {/* Skill Inventory */}
          <div className="glass-surface rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Current Skill Assessment
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Used by Discovery, Roadmap, and Job Match diagnostics.
              </p>
            </div>

            <form onSubmit={handleAddSkill} className="flex gap-2">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Add skill (e.g., Docker, Figma)"
                className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <select
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                <option value={1}>1/5</option>
                <option value={2}>2/5</option>
                <option value={3}>3/5</option>
                <option value={4}>4/5</option>
                <option value={5}>5/5</option>
              </select>
              <button
                type="submit"
                aria-label="Add skill"
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-medium text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="divide-y divide-slate-800/80">
              {profile.currentSkills.map((skill) => (
                <div
                  key={skill.name}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-white">
                      {skill.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {skill.category} · Level {skill.level}/5
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                        style={{ width: `${(skill.level / 5) * 100}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill.name)}
                      aria-label={`Remove ${skill.name}`}
                      className="text-slate-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Personalized Career Profile & Compatibility Matrix */}
        <div className="lg:col-span-7 space-y-6">
          {!discovery ? (
            <div className="glass-surface rounded-2xl p-10 text-center space-y-3">
              <Compass className="w-8 h-8 text-blue-400 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                Ready to generate your Career Profile
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Complete the interest & work style assessment on the left to unlock
                personalized compatibility scores and market trend analysis across 7
                career tracks.
              </p>
            </div>
          ) : (
            <>
              <div className="glass-surface rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-cyan-300 font-medium">
                      AI Career Archetype
                    </div>
                    <h2 className="font-display text-xl font-bold text-white mt-0.5">
                      {discovery.personalityArchetype}
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Top Match</div>
                    <div className="font-display text-base font-semibold text-blue-300">
                      {discovery.topTrack}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-200 mb-2">
                      Core Strengths
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {discovery.strengths.map((s) => (
                        <li key={s} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-200 mb-2">
                      High-Leverage Growth Areas
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {discovery.growthAreas.map((g) => (
                        <li key={g} className="flex items-start gap-2">
                          <ArrowRight className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* 7 Career Path Compatibility Cards */}
              <div className="glass-surface rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    Career Compatibility & Industry Outlook
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Select any career path below to set it as your primary CareerOS
                    goal.
                  </p>
                </div>

                <div className="divide-y divide-slate-800/80">
                  {[...discovery.compatibilityScores]
                    .sort((a, b) => b.score - a.score)
                    .map((item) => {
                      const isCurrent = profile.targetRole === item.track;
                      return (
                        <div key={item.track} className="py-4 first:pt-1 last:pb-1 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span className="font-display text-sm font-semibold text-white">
                                {item.track}
                              </span>
                              <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                                {item.score}% match
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={isCurrent || savingGoal === item.track}
                              onClick={() => handleSelectTrack(item.track)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                isCurrent
                                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                                  : 'bg-slate-900 border border-slate-700 text-slate-200 hover:border-blue-500'
                              }`}
                            >
                              {isCurrent
                                ? 'Active Goal'
                                : savingGoal === item.track
                                  ? 'Updating...'
                                  : 'Set as Goal'}
                            </button>
                          </div>

                          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-400"
                              style={{ width: `${item.score}%` }}
                            />
                          </div>

                          <p className="text-xs text-slate-300">{item.reason}</p>
                          <p className="text-[11px] text-slate-400">
                            Market Trend: {item.marketOutlook}
                          </p>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
