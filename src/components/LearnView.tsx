import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type { CourseItem, QuizQuestion, StudentWorkspace } from '../types/careeros';

export function LearnView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const { profile, courses } = workspace;
  const [formatFilter, setFormatFilter] = useState<
    'All' | 'Course' | 'YouTube' | 'Challenge' | 'Exercise'
  >('All');
  const [freeOnly, setFreeOnly] = useState(false);

  // Quiz state
  const [quizSkill, setQuizSkill] = useState(
    profile.currentSkills[0]?.name || profile.targetRole
  );
  const [quizLoading, setQuizLoading] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [certModal, setCertModal] = useState<CourseItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Identify skill gaps from jobs matching targetRole
  const targetJobs = workspace.jobs.filter((j) => j.track === profile.targetRole);
  const requiredByTrack = Array.from(
    new Set(targetJobs.flatMap((j) => j.requiredSkills))
  );
  const studentSkillNames = new Set(
    profile.currentSkills.map((s) => s.name.toLowerCase())
  );
  const skillGaps = requiredByTrack.filter(
    (req) => !studentSkillNames.has(req.toLowerCase())
  );

  const filteredCourses = courses.filter((c) => {
    if (formatFilter !== 'All' && c.format !== formatFilter) return false;
    if (freeOnly && !c.isFree) return false;
    return true;
  });

  const handleToggleCourse = async (course: CourseItem) => {
    try {
      const res = await api.updateCourse(course.id, {
        completed: !course.completed,
        progressPercent: !course.completed ? 100 : 50,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update course.');
    }
  };

  const handleProgressBump = async (course: CourseItem, nextPercent: number) => {
    try {
      const res = await api.updateCourse(course.id, {
        progressPercent: nextPercent,
        completed: nextPercent >= 100,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save progress.');
    }
  };

  const handleGenerateQuiz = async () => {
    setQuizLoading(true);
    setError(null);
    setQuizSubmitted(false);
    setAnswers({});
    try {
      const res = await api.generateQuiz(quizSkill);
      setQuestions(res.questions);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    setQuizSubmitted(true);
    const correctCount = questions.filter(
      (q) => answers[q.id] === q.correctIndex
    ).length;
    try {
      const res = await api.completeQuiz(correctCount);
      onWorkspaceUpdate(res.workspace);
    } catch {
      // keep UI results visible
    }
  };

  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Skill Gap Summary */}
      <section className="glass-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 03 · Learn & Upskill Ecosystem
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              Close your {profile.targetRole} skill gaps with targeted practice.
            </h1>
          </div>
          <div className="text-xs text-slate-300">
            Completed:{' '}
            <span className="font-mono font-semibold text-white tabular-nums">
              {courses.filter((c) => c.completed).length}/{courses.length}
            </span>{' '}
            modules
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">
              Skill Gap Analysis ({profile.targetRole})
            </div>
            {skillGaps.length === 0 ? (
              <p className="text-xs text-emerald-300">
                Core target skills covered. Focus on depth quizzes and shipped systems.
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Recommended next skills to acquire:{' '}
                <span className="text-amber-300 font-medium">
                  {skillGaps.join(' · ')}
                </span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center md:justify-end gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800">
              {(['All', 'Course', 'YouTube', 'Challenge', 'Exercise'] as const).map(
                (fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormatFilter(fmt)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      formatFilter === fmt
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                )
              )}
            </div>
            <button
              type="button"
              onClick={() => setFreeOnly((v) => !v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                freeOnly
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-white'
              }`}
            >
              Free Only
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
        {/* Learning Path Cards */}
        <div className="lg:col-span-7 space-y-4">
          {filteredCourses.map((course) => (
            <div
              key={course.id}
              className="glass-surface rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    {course.format} · {course.provider} ·{' '}
                    <span className="font-mono">{course.duration}</span> ·{' '}
                    <span className={course.isFree ? 'text-emerald-400' : 'text-amber-300'}>
                      {course.isFree ? 'Free' : 'Paid'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {course.title}
                  </h3>
                  <div className="text-xs text-cyan-300">
                    Builds: {course.targetSkill} · {course.track}
                  </div>
                </div>

                <a
                  href={course.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 whitespace-nowrap shrink-0"
                >
                  Open Resource <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={course.progressPercent}
                  onChange={(e) =>
                    handleProgressBump(course, Number(e.target.value))
                  }
                  aria-label={`Progress for ${course.title}`}
                  className="flex-1 accent-blue-500 cursor-pointer"
                />
                <span className="font-mono text-xs text-slate-300 tabular-nums w-10 text-right">
                  {course.progressPercent}%
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                <button
                  type="button"
                  onClick={() => handleToggleCourse(course)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    course.completed
                      ? 'text-emerald-400'
                      : 'text-blue-400 hover:text-blue-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {course.completed ? 'Completed (+Skill Upgraded)' : 'Mark Completed'}
                </button>

                {course.completed && course.certificateId && (
                  <button
                    type="button"
                    onClick={() => setCertModal(course)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 hover:text-indigo-200"
                  >
                    <Award className="w-3.5 h-3.5" />
                    View Certificate ({course.certificateId})
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* AI Skill Quiz Generator */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-surface rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                AI Knowledge & Coding Quiz
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Test mastery on any topic with Gemini-generated technical checks.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={quizSkill}
                onChange={(e) => setQuizSkill(e.target.value)}
                placeholder="Topic (e.g., PyTorch, REST APIs, SQL Joins)"
                className="flex-1 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={quizLoading || !quizSkill.trim()}
                onClick={handleGenerateQuiz}
                className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {quizLoading ? 'Generating...' : 'New Quiz'}
              </button>
            </div>

            {questions.length === 0 ? (
              <div className="py-8 text-center space-y-2 border-t border-slate-800/70">
                <BookOpen className="w-7 h-7 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400">
                  Enter a skill above and click New Quiz to generate 4 practice
                  questions.
                </p>
              </div>
            ) : (
              <div className="space-y-5 pt-2 border-t border-slate-800/80">
                {questions.map((q, idx) => (
                  <div key={q.id} className="space-y-2">
                    <div className="text-xs font-semibold text-white">
                      {idx + 1}. {q.question}
                    </div>
                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[q.id] === optIdx;
                        const isCorrect = q.correctIndex === optIdx;
                        let style =
                          'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style =
                              'border-emerald-500/50 bg-emerald-500/15 text-emerald-200';
                          } else if (selected && !isCorrect) {
                            style =
                              'border-red-500/50 bg-red-500/15 text-red-200';
                          }
                        } else if (selected) {
                          style = 'border-blue-500 bg-blue-600/20 text-white';
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                ))}

                {!quizSubmitted ? (
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    disabled={Object.keys(answers).length < questions.length}
                    className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    Submit Answers
                  </button>
                ) : (
                  <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-200 flex items-center justify-between">
                    <span>
                      Score: <strong className="font-mono">{correctCount}/{questions.length}</strong>
                    </span>
                    <span className="font-mono">+{correctCount * 25} XP earned</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Course Certificate Modal */}
      {certModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="glass-surface-elevated w-full max-w-lg rounded-2xl p-8 text-center space-y-5 relative">
            <button
              type="button"
              onClick={() => setCertModal(null)}
              aria-label="Close certificate"
              className="absolute right-4 top-4 p-2 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="mx-auto w-12 h-12 rounded-xl accent-gradient-bg flex items-center justify-center text-white">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-xs text-cyan-300 font-medium">
                CareerOS Verified Completion
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                {profile.name}
              </h3>
              <p className="text-xs text-slate-300">
                has successfully completed the learning module
              </p>
            </div>
            <div className="py-4 border-y border-slate-800 space-y-1">
              <div className="font-display text-lg font-semibold text-white">
                {certModal.title}
              </div>
              <div className="text-xs text-slate-400">
                {certModal.provider} · Skill Verified: {certModal.targetSkill}
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>ID: {certModal.certificateId}</span>
              <span>Issued: {certModal.completedAt}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
