import React, { useState } from 'react';
import {
  Briefcase,
  CheckSquare,
  ExternalLink,
  MessageSquare,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  JobApplication,
  JobListing,
  MockInterviewEvaluation,
  StudentWorkspace,
} from '../types/careeros';

export function JobsView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const { profile, jobs, applications } = workspace;
  const [tab, setTab] = useState<'discover' | 'tracker' | 'interview'>('discover');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Internship' | 'New Grad'>(
    'All'
  );

  // Mock Interview state
  const [interviewRole, setInterviewRole] = useState<string>(
    `${profile.targetRole} Intern`
  );
  const [interviewMode, setInterviewMode] = useState<
    'Technical' | 'HR' | 'Coding'
  >('Technical');
  const [transcript, setTranscript] = useState<
    Array<{
      role: 'interviewer' | 'candidate';
      content: string;
      evaluation?: MockInterviewEvaluation;
    }>
  >([]);
  const [answerInput, setAnswerInput] = useState('');
  const [interviewBusy, setInterviewBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const studentSkillSet = new Set(
    profile.currentSkills.map((s) => s.name.toLowerCase())
  );

  const computeMatch = (job: JobListing) => {
    const matched = job.requiredSkills.filter((req) =>
      Array.from(studentSkillSet).some(
        (s) => s.includes(req.toLowerCase()) || req.toLowerCase().includes(s)
      )
    );
    const missing = job.requiredSkills.filter((req) => !matched.includes(req));
    const score =
      job.requiredSkills.length > 0
        ? Math.round((matched.length / job.requiredSkills.length) * 100)
        : 75;
    return { score, matched, missing };
  };

  const filteredJobs = jobs.filter((j) =>
    typeFilter === 'All' ? true : j.type === typeFilter
  );

  const handleTrackJob = async (job: JobListing) => {
    setError(null);
    try {
      const res = await api.saveApplication({
        jobId: job.id,
        company: job.company,
        role: job.role,
        status: 'Preparing',
      });
      onWorkspaceUpdate(res.workspace);
      setTab('tracker');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to track role.');
    }
  };

  const handleUpdateAppStatus = async (
    appItem: JobApplication,
    status: JobApplication['status']
  ) => {
    try {
      const res = await api.updateApplication(appItem.id, { status });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleToggleChecklist = async (
    appItem: JobApplication,
    checkId: string
  ) => {
    const updatedChecklist = appItem.prepChecklist.map((c) =>
      c.id === checkId ? { ...c, done: !c.done } : c
    );
    try {
      const res = await api.updateApplication(appItem.id, {
        prepChecklist: updatedChecklist,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update checklist.'
      );
    }
  };

  const handleStartInterview = async () => {
    setInterviewBusy(true);
    setError(null);
    setTranscript([]);
    try {
      const res = await api.runMockInterview({
        role: interviewRole,
        mode: interviewMode,
        history: [],
      });
      setTranscript([
        {
          role: 'interviewer',
          content: res.evaluation.nextQuestion || res.evaluation.reply,
        },
      ]);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Could not start mock interview.'
      );
    } finally {
      setInterviewBusy(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim() || interviewBusy) return;
    const answer = answerInput.trim();
    setAnswerInput('');
    const historyForApi = transcript.map((t) => ({
      role: t.role,
      content: t.content,
    }));
    setTranscript((prev) => [...prev, { role: 'candidate', content: answer }]);
    setInterviewBusy(true);
    setError(null);

    try {
      const res = await api.runMockInterview({
        role: interviewRole,
        mode: interviewMode,
        history: historyForApi,
        candidateAnswer: answer,
      });
      onWorkspaceUpdate(res.workspace);
      setTranscript((prev) => [
        ...prev,
        {
          role: 'interviewer',
          content: res.evaluation.nextQuestion || res.evaluation.reply,
          evaluation: res.evaluation,
        },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Mock interview reply failed.');
    } finally {
      setInterviewBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="glass-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 07 · Internships, Jobs & Interview Studio
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              Prepare strategically and convert applications into offers.
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Sample board roles display live skill-match diagnostics alongside AI
              technical, coding, and HR mock interviews.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800 w-fit shrink-0">
            {(
              [
                { id: 'discover', label: 'Role Matching' },
                {
                  id: 'tracker',
                  label: `Pipeline (${applications.length})`,
                },
                { id: 'interview', label: 'AI Mock Interview' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {tab === 'discover' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Showing sample curated internships & new-grad openings calibrated to
              your skills
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800">
              {(['All', 'Internship', 'New Grad'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTypeFilter(tf)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    typeFilter === tf
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredJobs.map((job) => {
              const { score, missing } = computeMatch(job);
              const tracked = applications.some((a) => a.jobId === job.id);

              return (
                <article
                  key={job.id}
                  className="glass-surface rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">
                        {job.company}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-cyan-300">
                        {job.compensation}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{job.sourceNote}</span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-white">
                      {job.role}
                    </h3>

                    <p className="text-xs text-slate-300">
                      Eligibility: {job.eligibility} · Deadline:{' '}
                      <span className="font-mono text-amber-300">{job.deadline}</span>
                    </p>

                    <div className="text-xs text-slate-400">
                      Required Skills:{' '}
                      <span className="text-slate-200">
                        {job.requiredSkills.join(' · ')}
                      </span>
                    </div>

                    {missing.length > 0 && (
                      <div className="text-xs text-amber-300">
                        Skill gaps to close: {missing.join(', ')}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-4 shrink-0">
                    <div className="text-left lg:text-right">
                      <div className="text-[11px] text-slate-400">
                        Resume-Skill Match
                      </div>
                      <div className="font-display text-2xl font-bold text-cyan-300 tabular-nums">
                        {score}%
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTrackJob(job)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          tracked
                            ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300'
                            : 'bg-blue-600 hover:bg-blue-500 text-white'
                        }`}
                      >
                        {tracked ? 'In Pipeline' : 'Track & Prepare'}
                      </button>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-200 hover:border-blue-500 whitespace-nowrap"
                      >
                        Apply <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'tracker' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="glass-surface rounded-2xl p-10 text-center space-y-2">
              <Briefcase className="w-8 h-8 text-blue-400 mx-auto" />
              <h3 className="font-display text-base font-semibold text-white">
                No tracked applications yet
              </h3>
              <p className="text-xs text-slate-400">
                Select any role in Role Matching to build a custom preparation
                checklist.
              </p>
            </div>
          ) : (
            applications.map((appItem) => (
              <div
                key={appItem.id}
                className="glass-surface rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">
                      {appItem.company} · Updated {appItem.updatedAt}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white mt-0.5">
                      {appItem.role}
                    </h3>
                  </div>

                  <select
                    value={appItem.status}
                    onChange={(e) =>
                      handleUpdateAppStatus(
                        appItem,
                        e.target.value as JobApplication['status']
                      )
                    }
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                  >
                    {(['Saved', 'Preparing', 'Applied', 'Interviewing', 'Offer'] as const).map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {appItem.notes && (
                  <p className="text-xs text-slate-300">{appItem.notes}</p>
                )}

                <div className="pt-3 border-t border-slate-800/80 space-y-2">
                  <div className="text-xs font-semibold text-slate-300">
                    Interview Preparation Plan
                  </div>
                  {appItem.prepChecklist.map((chk) => (
                    <button
                      key={chk.id}
                      type="button"
                      onClick={() => handleToggleChecklist(appItem, chk.id)}
                      className="flex items-center gap-2.5 text-xs text-left w-full py-1 text-slate-200 hover:text-white"
                    >
                      {chk.done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <span className={chk.done ? 'line-through text-slate-500' : ''}>
                        {chk.text}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'interview' && (
        <div className="glass-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Target Role
                </label>
                <input
                  type="text"
                  value={interviewRole}
                  onChange={(e) => setInterviewRole(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none w-64"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Interview Mode
                </label>
                <select
                  value={interviewMode}
                  onChange={(e) =>
                    setInterviewMode(
                      e.target.value as 'Technical' | 'HR' | 'Coding'
                    )
                  }
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                >
                  <option value="Technical">Technical Systems</option>
                  <option value="Coding">Coding & Algorithms</option>
                  <option value="HR">Behavioral / HR</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={interviewBusy}
              onClick={handleStartInterview}
              className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {transcript.length > 0 ? 'Restart Session' : 'Start Mock Interview'}
            </button>
          </div>

          {transcript.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-blue-400 mx-auto" />
              <p className="text-sm font-medium text-white">
                AI Mock Interview Simulator Ready
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Click Start Mock Interview to practice realistic Technical, Coding, or
                Behavioral questions with instant rubric scoring.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {transcript.map((turn, idx) => (
                  <div key={idx} className="space-y-2">
                    {turn.evaluation && (
                      <div className="rounded-xl bg-slate-900/90 border border-indigo-500/25 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-indigo-300">
                            Answer Evaluation
                          </span>
                          <span className="font-mono font-bold text-cyan-300 tabular-nums">
                            {turn.evaluation.score}/10
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          {turn.evaluation.feedback}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                          <div>
                            <span className="text-emerald-400 font-medium">
                              Strengths:{' '}
                            </span>
                            <span className="text-slate-300">
                              {turn.evaluation.strengths.join('; ')}
                            </span>
                          </div>
                          <div>
                            <span className="text-amber-300 font-medium">
                              Improve:{' '}
                            </span>
                            <span className="text-slate-300">
                              {turn.evaluation.improvements.join('; ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div
                      className={`rounded-xl p-4 text-xs leading-relaxed ${
                        turn.role === 'interviewer'
                          ? 'bg-slate-900/70 border border-slate-800 text-slate-100'
                          : 'bg-blue-600/20 border border-blue-500/30 text-white ml-8'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-slate-400 mb-1">
                        {turn.role === 'interviewer' ? 'Hiring Panelist' : 'Your Response'}
                      </div>
                      <div className="whitespace-pre-line">{turn.content}</div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmitAnswer} className="flex gap-2 pt-2">
                <textarea
                  rows={2}
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Type your structured response (e.g., STAR method or algorithm tradeoffs)..."
                  className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={interviewBusy || !answerInput.trim()}
                  className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 self-end whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  {interviewBusy ? 'Evaluating...' : 'Submit Answer'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
