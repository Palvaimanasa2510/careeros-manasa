import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  MessageSquareCode,
  Plus,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ProjectItem, StudentWorkspace } from '../types/careeros';

export function BuildView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const { profile, projects } = workspace;
  const [difficulty, setDifficulty] = useState<
    'Beginner' | 'Intermediate' | 'Advanced'
  >('Intermediate');
  const [ideas, setIdeas] = useState<
    Array<{
      title: string;
      description: string;
      technologies: string[];
      implementationSteps: string[];
    }>
  >([]);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [feedbackLoadingId, setFeedbackLoadingId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTech, setNewTech] = useState('TypeScript, React, Python');
  const [newGithub, setNewGithub] = useState('');
  const [newDemo, setNewDemo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGenerateIdeas = async () => {
    setLoadingIdeas(true);
    setError(null);
    try {
      const res = await api.generateProjectIdeas({
        difficulty,
        track: profile.targetRole,
      });
      setIdeas(res.ideas);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Could not generate project ideas.'
      );
    } finally {
      setLoadingIdeas(false);
    }
  };

  const handleAdoptIdea = async (idea: (typeof ideas)[number]) => {
    try {
      const res = await api.createProject({
        title: idea.title,
        difficulty,
        description: idea.description,
        technologies: idea.technologies,
        implementationSteps: idea.implementationSteps,
        status: 'building',
        track: profile.targetRole,
      });
      onWorkspaceUpdate(res.workspace);
      setIdeas((prev) => prev.filter((i) => i.title !== idea.title));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to adopt project.');
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const res = await api.createProject({
        title: newTitle.trim(),
        difficulty,
        description: newDesc.trim() || 'Student portfolio project.',
        technologies: newTech
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        githubUrl: newGithub.trim(),
        liveDemoUrl: newDemo.trim(),
        status: newDemo.trim() ? 'completed' : 'building',
        track: profile.targetRole,
      });
      onWorkspaceUpdate(res.workspace);
      setNewTitle('');
      setNewDesc('');
      setNewGithub('');
      setNewDemo('');
      setShowNewForm(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit project.');
    }
  };

  const handleUpdateProject = async (
    project: ProjectItem,
    patch: Partial<ProjectItem>
  ) => {
    try {
      const res = await api.updateProject(project.id, patch);
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update project.');
    }
  };

  const handleRequestFeedback = async (projectId: string) => {
    setFeedbackLoadingId(projectId);
    setError(null);
    try {
      const res = await api.requestProjectFeedback(projectId);
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate AI feedback.'
      );
    } finally {
      setFeedbackLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & AI Idea Generator */}
      <section className="glass-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 04 · Build & Portfolio Showcase
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              Turn theory into shipped, recruiter-ready proof of work.
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Generate tailored {profile.targetRole} project blueprints, track
              implementation progress, and request AI architectural reviews.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    difficulty === lvl
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={loadingIdeas}
              onClick={handleGenerateIdeas}
              className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loadingIdeas ? 'Generating...' : 'Generate Project Ideas'}
            </button>

            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Submit Project
            </button>
          </div>
        </div>

        {showNewForm && (
          <form
            onSubmit={handleCreateCustom}
            className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Project title"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <input
              type="text"
              value={newTech}
              onChange={(e) => setNewTech(e.target.value)}
              placeholder="Technologies (comma separated)"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <input
              type="url"
              value={newGithub}
              onChange={(e) => setNewGithub(e.target.value)}
              placeholder="GitHub repository URL (https://github.com/...)"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <input
              type="url"
              value={newDemo}
              onChange={(e) => setNewDemo(e.target.value)}
              placeholder="Live demo URL (optional)"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Describe architecture, problem solved, and measurable outcomes"
              className="md:col-span-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Save to Showcase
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

      {/* AI Generated Ideas Drawer */}
      {ideas.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-base font-semibold text-white">
            AI Blueprint Recommendations ({difficulty})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ideas.map((idea) => (
              <div
                key={idea.title}
                className="glass-surface-elevated rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="text-[11px] text-cyan-300 font-medium">
                    {idea.technologies.join(' · ')}
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {idea.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {idea.description}
                  </p>
                  <ul className="space-y-1 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                    {idea.implementationSteps.map((step, i) => (
                      <li key={step}>
                        {i + 1}. {step}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdoptIdea(idea)}
                  className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 py-2 text-xs font-semibold text-white transition-colors"
                >
                  Start Building Project
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Student Portfolio Showcase */}
      {projects.length === 0 ? (
        <div className="glass-surface rounded-2xl p-10 text-center space-y-3">
          <FolderGit2 className="w-8 h-8 text-blue-400 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">
            Your portfolio showcase is empty
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Click Generate Project Ideas above or submit an existing GitHub repository
            to start building verified proof of work.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {projects.map((project) => (
            <article
              key={project.id}
              className="glass-surface rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {project.imageUrl ? (
                  <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A1124] via-transparent to-transparent" />
                  </div>
                ) : (
                  <div className="h-28 bg-gradient-to-br from-slate-900 via-blue-950/50 to-indigo-950/60 flex items-center justify-center border-b border-slate-800/80">
                    <FolderGit2 className="w-7 h-7 text-blue-400/70" />
                  </div>
                )}

                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {project.difficulty} · {project.track}
                    </span>
                    <span
                      className={
                        project.status === 'completed'
                          ? 'text-emerald-400 font-medium'
                          : 'text-blue-300 font-medium'
                      }
                    >
                      {project.status === 'completed'
                        ? 'Shipped'
                        : `Building · ${project.progressPercent}%`}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-white">
                    {project.title}
                  </h3>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {project.description}
                  </p>

                  <div className="text-xs text-cyan-300/90">
                    {project.technologies.join(' · ')}
                  </div>

                  {project.implementationSteps.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/70 space-y-1">
                      <div className="text-[11px] font-medium text-slate-400">
                        Implementation Guide
                      </div>
                      {project.implementationSteps.slice(0, 4).map((step, i) => (
                        <div key={step} className="text-[11px] text-slate-300">
                          {i + 1}. {step}
                        </div>
                      ))}
                    </div>
                  )}

                  {project.aiFeedback && (
                    <div className="rounded-xl bg-slate-900/80 border border-indigo-500/25 p-3.5 space-y-1">
                      <div className="text-[11px] font-semibold text-indigo-300">
                        AI Mentor Feedback
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                        {project.aiFeedback}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      GitHub <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {project.liveDemoUrl && (
                    <a
                      href={project.liveDemoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      Live Demo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={feedbackLoadingId === project.id}
                    onClick={() => handleRequestFeedback(project.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 disabled:opacity-50"
                  >
                    <MessageSquareCode className="w-3.5 h-3.5 text-indigo-400" />
                    {feedbackLoadingId === project.id ? 'Reviewing...' : 'AI Review'}
                  </button>

                  {project.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProject(project, {
                          status: 'completed',
                          progressPercent: 100,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Shipped
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
