import React, { useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Github,
  Globe,
  Linkedin,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import type { StudentWorkspace } from '../types/careeros';

export function IdentityView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const { profile, identity, metrics, projects } = workspace;
  const [tab, setTab] = useState<'resume' | 'linkedin' | 'github' | 'portfolio'>(
    'resume'
  );

  const [resumeHeadline, setResumeHeadline] = useState(identity.resumeHeadline);
  const [resumeSummary, setResumeSummary] = useState(identity.resumeSummary);
  const [bulletsText, setBulletsText] = useState(
    identity.experienceBullets.join('\n')
  );
  const [jobDescription, setJobDescription] = useState('');
  const [githubUser, setGithubUser] = useState(identity.githubUsername);

  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSaveResume = async () => {
    setBusy('save');
    setError(null);
    try {
      const res = await api.updateIdentity({
        resumeHeadline,
        resumeSummary,
        experienceBullets: bulletsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save resume.');
    } finally {
      setBusy(null);
    }
  };

  const handleAnalyzeAts = async () => {
    setBusy('ats');
    setError(null);
    try {
      await handleSaveResume();
      const res = await api.analyzeAts(jobDescription);
      setResumeSummary(res.workspace.identity.resumeSummary);
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ATS analysis failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleOptimizeLinkedIn = async () => {
    setBusy('linkedin');
    setError(null);
    try {
      const res = await api.optimizeLinkedIn();
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'LinkedIn optimization failed.'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleAnalyzeGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUser.trim()) return;
    setBusy('github');
    setError(null);
    try {
      const res = await api.analyzeGitHub(githubUser.trim());
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'GitHub analysis failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleGenerateBios = async () => {
    setBusy('bio');
    setError(null);
    try {
      const res = await api.generateBios();
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Bio generation failed.');
    } finally {
      setBusy(null);
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header & Personal Branding Score */}
      <section className="glass-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 06 · Professional Identity Studio
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              Present your work with recruiter-grade clarity.
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage your ATS-ready resume, LinkedIn headline, GitHub footprint, and
              personal portfolio from one workspace.
            </p>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <div>
              <div className="text-xs text-slate-400">Personal Branding Score</div>
              <div className="font-display text-2xl font-bold text-cyan-300 tabular-nums">
                {metrics.personalBrandingScore}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">ATS Match</div>
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                {identity.atsScore !== null ? `${identity.atsScore}%` : '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800 w-fit">
          {(
            [
              { id: 'resume', label: 'Resume & ATS', icon: FileText },
              { id: 'linkedin', label: 'LinkedIn Optimizer', icon: Linkedin },
              { id: 'github', label: 'GitHub Analyzer', icon: Github },
              { id: 'portfolio', label: 'Portfolio & Bio', icon: Globe },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {tab === 'resume' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">
              AI Resume Builder
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Resume Headline
              </label>
              <input
                type="text"
                value={resumeHeadline}
                onChange={(e) => setResumeHeadline(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Professional Summary
              </label>
              <textarea
                rows={3}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Experience & Project Impact Bullets (one per line)
              </label>
              <textarea
                rows={5}
                value={bulletsText}
                onChange={(e) => setBulletsText(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-slate-400">{identity.educationLine}</div>
              <button
                type="button"
                disabled={busy === 'save'}
                onClick={handleSaveResume}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                {busy === 'save' ? 'Saving...' : 'Save Resume'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                ATS Resume Analyzer
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Paste a target internship description to audit keyword alignment.
              </p>
            </div>

            <textarea
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder={`Paste target ${profile.targetRole} job description (optional — leaves blank for general track audit)...`}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />

            <button
              type="button"
              disabled={busy === 'ats'}
              onClick={handleAnalyzeAts}
              className="w-full accent-gradient-bg inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busy === 'ats' ? 'Running ATS Diagnostics...' : 'Run ATS Match Audit'}
            </button>

            {identity.atsScore !== null && (
              <div className="pt-4 border-t border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    ATS Compatibility
                  </span>
                  <span className="font-mono text-base font-bold text-cyan-300 tabular-nums">
                    {identity.atsScore}/100
                  </span>
                </div>
                <div className="text-xs">
                  <span className="text-emerald-400 font-medium">Matched: </span>
                  <span className="text-slate-300">
                    {identity.atsMatchedKeywords.join(' · ') || 'None'}
                  </span>
                </div>
                <div className="text-xs">
                  <span className="text-amber-300 font-medium">Missing: </span>
                  <span className="text-slate-300">
                    {identity.atsMissingKeywords.join(' · ') || 'None'}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 pt-1">
                  {identity.atsSuggestions.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'linkedin' && (
        <div className="glass-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                AI LinkedIn Profile Optimizer
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Generates recruiter-searchable headlines and narrative About copy
                grounded in your projects.
              </p>
            </div>
            <button
              type="button"
              disabled={busy === 'linkedin'}
              onClick={handleOptimizeLinkedIn}
              className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busy === 'linkedin' ? 'Optimizing...' : 'Regenerate LinkedIn Copy'}
            </button>
          </div>

          <div className="space-y-4 pt-3 border-t border-slate-800/80">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  Optimized Headline
                </span>
                <button
                  type="button"
                  onClick={() => copyText(identity.linkedinHeadline)}
                  className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>
              <p className="text-sm font-medium text-white">
                {identity.linkedinHeadline || 'Click Regenerate LinkedIn Copy above.'}
              </p>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
              <span className="text-xs font-medium text-slate-400">About Section</span>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                {identity.linkedinAbout || 'Not generated yet.'}
              </p>
            </div>

            {identity.linkedinTips.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-300 mb-2">
                  Profile Positioning Tips
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {identity.linkedinTips.map((tip) => (
                    <li key={tip}>• {tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'github' && (
        <div className="glass-surface rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              GitHub Profile Analyzer
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Fetches public repository activity and runs an AI engineering audit for{' '}
              {profile.targetRole}.
            </p>
          </div>

          <form onSubmit={handleAnalyzeGitHub} className="flex gap-2 max-w-lg">
            <input
              type="text"
              required
              value={githubUser}
              onChange={(e) => setGithubUser(e.target.value)}
              placeholder="Enter GitHub username (e.g., octocat)"
              className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy === 'github'}
              className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 whitespace-nowrap"
            >
              <Github className="w-3.5 h-3.5" />
              {busy === 'github' ? 'Analyzing...' : 'Analyze GitHub'}
            </button>
          </form>

          {identity.githubUsername && (
            <div className="pt-4 border-t border-slate-800/80 space-y-4">
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <div>
                  <span className="text-slate-400">Username: </span>
                  <span className="font-mono text-white">
                    @{identity.githubUsername}
                  </span>
                </div>
                {identity.githubPublicRepos !== undefined && (
                  <div>
                    <span className="text-slate-400">Public Repos: </span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {identity.githubPublicRepos}
                    </span>
                  </div>
                )}
                {identity.githubTopLanguages &&
                  identity.githubTopLanguages.length > 0 && (
                    <div>
                      <span className="text-slate-400">Languages: </span>
                      <span className="text-slate-200">
                        {identity.githubTopLanguages.join(' · ')}
                      </span>
                    </div>
                  )}
              </div>

              {identity.githubAnalysis && (
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                  {identity.githubAnalysis}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Professional Bio Generator
              </h2>
              <button
                type="button"
                disabled={busy === 'bio'}
                onClick={handleGenerateBios}
                className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {busy === 'bio' ? 'Writing...' : 'Generate Bios'}
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div>
                <div className="text-xs font-medium text-slate-400 mb-1">
                  Short Speaker / Hackathon Bio
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {identity.bioShort || 'Click Generate Bios to craft your short bio.'}
                </p>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400 mb-1">
                  Portfolio About Narrative
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {identity.bioPortfolio || 'Click Generate Bios to craft your narrative.'}
                </p>
              </div>
            </div>
          </div>

          {/* Live Personal Portfolio Website Preview */}
          <div className="lg:col-span-7 glass-surface-elevated rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="text-xs text-slate-400 font-mono">
                Portfolio Website Preview · {profile.name.toLowerCase().replace(/\s+/g, '')}.dev
              </div>
              <span className="text-xs text-cyan-300">{profile.targetRole}</span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-slate-700"
              />
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  {identity.portfolioHeadline || `${profile.name} — Portfolio`}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {identity.portfolioTagline}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {identity.bioPortfolio || profile.bio}
            </p>

            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="text-xs font-semibold text-white">
                Featured Proof of Work
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {projects.slice(0, 2).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-1"
                  >
                    <div className="text-xs font-semibold text-white">{p.title}</div>
                    <div className="text-[11px] text-cyan-300">
                      {p.technologies.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
