import React, { useEffect, useState } from 'react';
import { X, Shield, UserPlus, LogIn, ArrowRight } from 'lucide-react';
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

export function AuthModal({
  open,
  initialMode = 'login',
  onClose,
  onAuthenticated,
  onAdminAuthenticated,
}: {
  open: boolean;
  initialMode?: 'login' | 'register' | 'admin';
  onClose: () => void;
  onAuthenticated: (token: string, workspace: StudentWorkspace) => void;
  onAdminAuthenticated: (token: string) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('Computer Science');
  const [graduationYear, setGraduationYear] = useState('2027');
  const [targetRole, setTargetRole] = useState<CareerTrack>('AI/ML Engineering');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminNeedsClaim, setAdminNeedsClaim] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode, open]);

  useEffect(() => {
    if (open && mode === 'admin') {
      api
        .adminStatus()
        .then((s) => setAdminNeedsClaim(s.needsClaim))
        .catch(() => {});
    }
  }, [open, mode]);

  if (!open) return null;

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'register') {
        const res = await api.register({
          name,
          email,
          password,
          targetRole,
          university,
          major,
          graduationYear,
        });
        onAuthenticated(res.token, res.workspace);
      } else {
        const res = await api.login({ email, password });
        onAuthenticated(res.token, res.workspace);
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = adminNeedsClaim
        ? await api.adminClaim(adminPasscode)
        : await api.adminLogin(adminPasscode);
      onAdminAuthenticated(res.token);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Admin verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSwitch = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.loginDemo();
      onAuthenticated(res.token, res.workspace);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load demo workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="glass-surface-elevated w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              {mode === 'register'
                ? 'Create Student Account'
                : mode === 'admin'
                  ? adminNeedsClaim
                    ? 'Claim Admin Access'
                    : 'Admin Console Sign In'
                  : 'Sign In to CareerOS'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Switch profiles, register a new student workspace, or open Admin Console.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'login'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'register'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'admin'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Admin
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}

        {mode === 'admin' ? (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              {adminNeedsClaim
                ? 'No administrator passcode is set yet. Choose a passcode (min 6 characters) to claim first-run admin access for this CareerOS instance.'
                : 'Enter your administrator passcode to inspect cohort readiness metrics and publish opportunities.'}
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {adminNeedsClaim ? 'New Admin Passcode' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full accent-gradient-bg rounded-lg py-2.5 text-sm font-medium text-white hover:opacity-95 transition-opacity disabled:opacity-50"
            >
              {loading
                ? 'Verifying...'
                : adminNeedsClaim
                  ? 'Claim Admin Console'
                  : 'Unlock Admin Console'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleStudentSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Chen"
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      University
                    </label>
                    <input
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="State University"
                      className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Grad Year
                    </label>
                    <input
                      type="text"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="2027"
                      className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Major
                    </label>
                    <input
                      type="text"
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Target Path
                    </label>
                    <select
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value as CareerTrack)}
                      className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                    >
                      {TRACKS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Student Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full accent-gradient-bg rounded-lg py-2.5 text-sm font-medium text-white hover:opacity-95 transition-opacity disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Create CareerOS Workspace'
                  : 'Sign In'}
            </button>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">Exploring CareerOS?</span>
              <button
                type="button"
                onClick={handleDemoSwitch}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                Load Alex Rivera Demo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
