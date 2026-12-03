import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Send, Sparkles } from 'lucide-react';
import type { ModuleId, StudentWorkspace } from '../types/careeros';

const SUGGESTED_PROMPTS = [
  'Analyze my current skills and build a 30-day internship readiness action plan.',
  'Which project should I prioritize next to stand out for my target role?',
  'How can I improve my GitHub and resume before my next deadline?',
  'Recommend hackathons, courses, and interview prep aligned with my gaps.',
];

export function AgentView({
  workspace,
  onSendMessage,
  onClearHistory,
  onNavigate,
  busy,
  error,
}: {
  workspace: StudentWorkspace;
  onSendMessage: (msg: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
  onNavigate: (module: ModuleId) => void;
  busy: boolean;
  error: string | null;
}) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const { profile, metrics, agentMessages, projects, applications } = workspace;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentMessages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const msg = input.trim();
    setInput('');
    await onSendMessage(msg);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Conversational Agent Thread */}
      <div className="lg:col-span-8 glass-surface rounded-2xl p-6 flex flex-col min-h-[600px] max-h-[calc(100vh-140px)]">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 08 · Connected AI Career Agent
            </div>
            <h1 className="font-display text-xl font-bold text-white mt-0.5">
              Personal Career Mentor
            </h1>
          </div>
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Thread
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {agentMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900/85 border border-slate-800 text-slate-100'
                }`}
              >
                <div className="text-[11px] font-medium opacity-70 mb-1">
                  {msg.role === 'user' ? profile.name : 'CareerOS Agent'}
                </div>
                <div className="whitespace-pre-line">{msg.content}</div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap gap-2">
                    {msg.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        onClick={() => onNavigate(action.targetModule)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/35 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/20 transition-colors"
                      >
                        {action.label}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="text-xs text-cyan-300 py-2">
              Analyzing your CareerOS graph and crafting personalized guidance...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* Suggested Prompts */}
        <div className="pt-3 border-t border-slate-800/80 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={busy}
                onClick={() => onSendMessage(prompt)}
                className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-blue-500/50 hover:text-white transition-colors text-left"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask anything about ${profile.targetRole}, skills, projects, or interviews...`}
              className="flex-1 rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>

      {/* Right Context Graph Panel */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="glass-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-base font-semibold text-white">
              Live Career Context
            </h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Every message automatically reads your live progress across all eight
            CareerOS modules.
          </p>

          <div className="divide-y divide-slate-800/80 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Target Role</span>
              <span className="font-medium text-white">{profile.targetRole}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Career Readiness</span>
              <span className="font-mono text-cyan-300 tabular-nums">
                {metrics.careerReadinessScore}%
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Roadmap Milestones</span>
              <span className="font-mono text-white tabular-nums">
                {metrics.completedMilestones}/{metrics.totalMilestones}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Tracked Skills</span>
              <span className="font-mono text-white tabular-nums">
                {profile.currentSkills.length}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Portfolio Projects</span>
              <span className="font-mono text-white tabular-nums">
                {projects.length} ({metrics.completedProjects} shipped)
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Branding Score</span>
              <span className="font-mono text-white tabular-nums">
                {metrics.personalBrandingScore}%
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-400">Job Applications</span>
              <span className="font-mono text-white tabular-nums">
                {applications.length}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
