import React, { useState } from 'react';
import { Bookmark, ExternalLink, Search } from 'lucide-react';
import { api } from '../lib/api';
import type { OpportunityItem, StudentWorkspace } from '../types/careeros';

const CATEGORIES = [
  'All',
  'Bookmarked',
  'Hackathon',
  'Open Source',
  'Competition',
  'Workshop',
  'Scholarship',
] as const;

export function OpportunitiesView({
  workspace,
  onWorkspaceUpdate,
}: {
  workspace: StudentWorkspace;
  onWorkspaceUpdate: (ws: StudentWorkspace) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]>('All');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = workspace.opportunities.filter((opp) => {
    if (category === 'Bookmarked' && !opp.bookmarked) return false;
    if (
      category !== 'All' &&
      category !== 'Bookmarked' &&
      opp.category !== category
    ) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.organizer.toLowerCase().includes(q) ||
        opp.description.toLowerCase().includes(q) ||
        opp.track.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleBookmark = async (opp: OpportunityItem) => {
    setTogglingId(opp.id);
    setError(null);
    try {
      const res = await api.toggleBookmarkOpportunity(opp.id);
      onWorkspaceUpdate(res.workspace);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to toggle bookmark.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="glass-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-cyan-300">
              Module 05 · Opportunities Hub
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              Hackathons, open-source programs, scholarships, and competitions.
            </h1>
          </div>
          <div className="text-xs text-slate-300 font-mono tabular-nums">
            {workspace.opportunities.filter((o) => o.bookmarked).length} bookmarked
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hackathons, tracks, or organizers..."
              className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat}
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

      {filtered.length === 0 ? (
        <div className="glass-surface rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-white">
            No matching opportunities found
          </p>
          <p className="text-xs text-slate-400">
            Try clearing your search query or switching back to All categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((opp) => (
            <article
              key={opp.id}
              className="glass-surface rounded-2xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-slate-400">
                    {opp.category} · {opp.track} ·{' '}
                    <span className="font-mono text-amber-300">
                      Due {opp.deadline}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={togglingId === opp.id}
                    onClick={() => handleBookmark(opp)}
                    aria-label={
                      opp.bookmarked ? 'Remove bookmark' : 'Bookmark opportunity'
                    }
                    className={`p-1.5 rounded-lg border transition-colors shrink-0 ${
                      opp.bookmarked
                        ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${opp.bookmarked ? 'fill-cyan-400/30' : ''}`}
                    />
                  </button>
                </div>

                <h3 className="font-display text-lg font-semibold text-white">
                  {opp.title}
                </h3>
                <div className="text-xs text-slate-400">
                  {opp.organizer} · {opp.location}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {opp.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500">Eligibility: </span>
                    <span className="text-slate-300">{opp.eligibility}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Benefit: </span>
                    <span className="text-cyan-300">{opp.prizeOrBenefit}</span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    Official Details <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
