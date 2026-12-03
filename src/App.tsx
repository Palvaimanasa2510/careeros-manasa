import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api, setAuthToken } from './lib/api';
import type { ModuleId, StudentWorkspace } from './types/careeros';
import { AuthModal } from './components/AuthModal';
import { DashboardView } from './components/DashboardView';
import { DiscoverView } from './components/DiscoverView';
import { RoadmapView } from './components/RoadmapView';
import { LearnView } from './components/LearnView';
import { BuildView } from './components/BuildView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { IdentityView } from './components/IdentityView';
import { JobsView } from './components/JobsView';
import { AgentView } from './components/AgentView';
import { AdminView, CommunityView } from './components/CommunityAdminView';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'roadmap', label: 'Roadmap', icon: Map },
  { id: 'learn', label: 'Learn & Upskill', icon: BookOpen },
  { id: 'build', label: 'Build & Showcase', icon: FolderGit2 },
  { id: 'opportunities', label: 'Opportunities', icon: Trophy },
  { id: 'identity', label: 'Identity', icon: UserCheck },
  { id: 'jobs', label: 'Internships & Jobs', icon: Briefcase },
  { id: 'agent', label: 'AI Career Agent', icon: Sparkles },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'community', label: 'Community', icon: Users },
  { id: 'admin', label: 'Admin Console', icon: Shield },
];

export default function App() {
  const [workspace, setWorkspace] = useState<StudentWorkspace | null>(null);
  const [role, setRole] = useState<'student' | 'admin'>('student');
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'admin'>(
    'login'
  );

  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  const bootstrapDemo = useCallback(async () => {
    setBootLoading(true);
    setBootError(null);
    try {
      const res = await api.loginDemo();
      setAuthToken(res.token);
      setWorkspace(res.workspace);
      setRole(res.role);
    } catch (err: unknown) {
      setBootError(
        err instanceof Error ? err.message : 'Unable to connect to CareerOS server.'
      );
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrapDemo();
  }, [bootstrapDemo]);

  const handleAuthenticated = (token: string, ws: StudentWorkspace) => {
    setAuthToken(token);
    setWorkspace(ws);
    setRole('student');
    setActiveModule('dashboard');
  };

  const handleAdminAuthenticated = async (token: string) => {
    setAuthToken(token);
    setRole('admin');
    const res = await api.getWorkspace();
    setWorkspace(res.workspace);
    setActiveModule('admin');
  };

  const handleNavigate = (mod: ModuleId) => {
    setActiveModule(mod);
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
  };

  const handleAgentSend = async (msg: string) => {
    setAgentBusy(true);
    setAgentError(null);
    try {
      const res = await api.chatWithAgent(msg);
      setWorkspace(res.workspace);
    } catch (err: unknown) {
      setAgentError(
        err instanceof Error ? err.message : 'AI Career Agent failed to respond.'
      );
    } finally {
      setAgentBusy(false);
    }
  };

  const handleClearAgent = async () => {
    try {
      const res = await api.clearAgentHistory();
      setWorkspace(res.workspace);
    } catch {
      // ignore
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      const res = await api.markNotificationsRead();
      setWorkspace(res.workspace);
    } catch {
      // ignore
    }
  };

  const refreshWorkspace = async () => {
    const res = await api.getWorkspace();
    setWorkspace(res.workspace);
  };

  const activeLabel =
    [...PRIMARY_NAV, ...SECONDARY_NAV].find((n) => n.id === activeModule)?.label ||
    'Dashboard';

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-[#060B18] flex items-center justify-center p-6">
        <div className="glass-surface rounded-2xl p-8 w-full max-w-md space-y-4 text-center">
          <div className="w-10 h-10 rounded-xl accent-gradient-bg mx-auto flex items-center justify-center text-white font-display font-bold">
            C
          </div>
          <div className="font-display text-lg font-semibold text-white">
            Loading CareerOS Workspace
          </div>
          <div className="space-y-2">
            <div className="h-2.5 bg-slate-800 rounded-full w-3/4 mx-auto animate-pulse" />
            <div className="h-2.5 bg-slate-800 rounded-full w-1/2 mx-auto animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (bootError || !workspace) {
    return (
      <div className="min-h-screen bg-[#060B18] flex items-center justify-center p-6">
        <div className="glass-surface rounded-2xl p-8 max-w-md text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-white">
            CareerOS Connection Error
          </h1>
          <p className="text-xs text-red-200">{bootError || 'Workspace unavailable.'}</p>
          <button
            type="button"
            onClick={bootstrapDemo}
            className="accent-gradient-bg rounded-lg px-5 py-2.5 text-xs font-semibold text-white"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = workspace.notifications.filter((n) => !n.read).length;

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col justify-between py-5 px-3">
      <div className="space-y-6">
        {/* Brand Row */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg accent-gradient-bg flex items-center justify-center font-display text-sm font-bold text-white shrink-0">
              C
            </span>
            {!collapsed && (
              <span className="font-display text-base font-bold tracking-tight text-white">
                CareerOS
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Primary 8 Modules + Dashboard */}
        <nav className="space-y-1" aria-label="CareerOS Modules">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/20 text-white border border-blue-500/35'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-slate-800/80">
        <nav className="space-y-1" aria-label="Workspace Utilities">
          {SECONDARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600/20 text-white border border-indigo-500/35'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            setAuthModalMode('login');
            setAuthModalOpen(true);
          }}
          className="w-full flex items-center gap-2.5 rounded-xl p-2 bg-slate-900/70 border border-slate-800/90 hover:border-blue-500/40 transition-colors text-left"
        >
          <img
            src={workspace.profile.avatarUrl}
            alt={workspace.profile.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {workspace.profile.name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {role === 'admin' ? 'Admin Mode' : 'Switch / Account'}
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#060B18] text-slate-100 flex">
        {/* Background Atmospheric Gradient Field */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
        >
          <div className="absolute -top-40 -left-24 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl" />
          <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-600/10 blur-3xl" />
        </div>

        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:block sticky top-0 h-screen shrink-0 border-r border-slate-800/80 bg-[#070D1D]/90 backdrop-blur-xl transition-all duration-200 z-20 ${
            sidebarCollapsed ? 'w-[76px]' : 'w-[252px]'
          }`}
        >
          {renderSidebarContent(sidebarCollapsed)}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-[80vw] h-full bg-[#070D1D] border-r border-slate-800 z-10">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 p-2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebarContent(false)}
            </aside>
          </div>
        )}

        {/* Main Workspace Column */}
        <div className="relative flex-1 min-w-0 flex flex-col">
          {/* Clean 3-Zone Top Bar */}
          <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#060B18]/85 backdrop-blur-xl px-4 lg:px-8 flex items-center justify-between gap-8">
            {/* Zone 1: Mobile Toggle + Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800/70"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
                <span className="font-display font-semibold text-slate-400">
                  CareerOS
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  /
                </span>
                <span className="font-display font-semibold text-white">
                  {activeLabel}
                </span>
              </div>
            </div>

            {/* Zone 2: Clean Text Nav Links */}
            <nav
              aria-label="Quick Links"
              className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400"
            >
              {(
                [
                  { id: 'dashboard', label: 'Overview' },
                  { id: 'roadmap', label: 'Roadmap' },
                  { id: 'build', label: 'Projects' },
                  { id: 'jobs', label: 'Jobs' },
                ] as const
              ).map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNavigate(link.id)}
                  className={`transition-colors whitespace-nowrap shrink-0 hover:text-white ${
                    activeModule === link.id
                      ? 'text-white underline underline-offset-8 decoration-blue-500'
                      : ''
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Notification Bell + Primary Action */}
            <div className="flex items-center gap-3 shrink-0 relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-[10px] font-mono font-bold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('agent')}
                className="accent-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ask Agent
              </button>

              {/* Notification Center Popover */}
              {notificationsOpen && (
                <div className="absolute right-0 top-12 w-80 glass-surface-elevated rounded-2xl p-4 shadow-2xl z-40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-white">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkNotificationsRead}
                      className="text-[11px] text-blue-400 hover:text-blue-300"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto">
                    {workspace.notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNavigate(n.targetModule)}
                        className="w-full text-left py-2.5 first:pt-1 last:pb-1 hover:bg-slate-800/30 rounded-lg px-1.5 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="text-cyan-300">{n.category}</span>
                          <span>{n.createdAt}</span>
                        </div>
                        <div
                          className={`text-xs font-medium mt-0.5 ${
                            n.read ? 'text-slate-400' : 'text-white'
                          }`}
                        >
                          {n.title}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {n.message}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeModule === 'dashboard' && (
                  <DashboardView
                    workspace={workspace}
                    onNavigate={handleNavigate}
                    onAskAgent={handleAgentSend}
                    agentBusy={agentBusy}
                  />
                )}
                {activeModule === 'discover' && (
                  <DiscoverView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeModule === 'roadmap' && (
                  <RoadmapView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'learn' && (
                  <LearnView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'build' && (
                  <BuildView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'opportunities' && (
                  <OpportunitiesView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'identity' && (
                  <IdentityView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'jobs' && (
                  <JobsView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'agent' && (
                  <AgentView
                    workspace={workspace}
                    onSendMessage={handleAgentSend}
                    onClearHistory={handleClearAgent}
                    onNavigate={handleNavigate}
                    busy={agentBusy}
                    error={agentError}
                  />
                )}
                {activeModule === 'community' && (
                  <CommunityView
                    workspace={workspace}
                    onWorkspaceUpdate={setWorkspace}
                  />
                )}
                {activeModule === 'admin' && (
                  <AdminView
                    isAdmin={role === 'admin'}
                    onOpenAdminAuth={() => {
                      setAuthModalMode('admin');
                      setAuthModalOpen(true);
                    }}
                    onWorkspaceRefresh={refreshWorkspace}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Quiet Editorial Footer */}
          <footer className="px-4 lg:px-8 py-5 border-t border-slate-800/70 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1360px] w-full mx-auto">
            <span>CareerOS – Discover. Learn. Build. Grow. Get Hired.</span>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setAuthModalOpen(true);
              }}
              className="text-slate-400 hover:text-white transition-colors"
            >
              Register New Student Account
            </button>
          </footer>
        </div>

        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={handleAuthenticated}
          onAdminAuthenticated={handleAdminAuthenticated}
        />
      </div>
    </MotionConfig>
  );
}
