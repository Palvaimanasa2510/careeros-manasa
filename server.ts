import express, { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  analyzeAtsResumeAI,
  analyzeCareerDiscoveryAI,
  analyzeGitHubProfileAI,
  generateBiosAI,
  generateProjectIdeasAI,
  generateRoadmapAI,
  generateSkillQuizAI,
  optimizeLinkedInAI,
  reviewProjectAI,
  runCareerAgentAI,
  runMockInterviewAI,
} from './server/ai.ts';
import {
  buildStarterWorkspace,
  computeWorkspaceMetrics,
  findUserByEmail,
  getStore,
  getUserWorkspace,
  hashPassword,
  saveStore,
  signSessionToken,
  TokenPayload,
  verifyPassword,
  verifySessionToken,
} from './server/store.ts';
import type {
  AgentMessage,
  CareerTrack,
  CommunityPost,
  JobApplication,
  OpportunityItem,
  ProjectItem,
  RoadmapMilestone,
} from './src/types/careeros.ts';

dotenv.config();

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.auth || req.auth.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required' });
  }
  next();
}

function refreshWorkspaceMetrics(userId: string) {
  const store = getStore();
  const user = store.users[userId];
  if (!user) return null;
  const { metrics, nextBestMoves } = computeWorkspaceMetrics(user.workspace);
  user.workspace.metrics = metrics;
  user.workspace.nextBestMoves = nextBestMoves;
  user.workspace.communityPosts = store.communityPosts;
  return user.workspace;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // --- Authentication Routes ---
  app.post('/api/auth/demo', async (_req, res) => {
    const store = getStore();
    const demoUser = store.users['user-demo-alex'];
    if (!demoUser) {
      return res.status(404).json({ error: 'Demo profile unavailable' });
    }
    const token = signSessionToken({
      uid: demoUser.id,
      email: demoUser.email,
      role: 'student',
    });
    const workspace = refreshWorkspaceMetrics(demoUser.id);
    res.json({ token, workspace, role: 'student' });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, targetRole, university, major, graduationYear } =
        req.body || {};
      if (
        typeof name !== 'string' ||
        name.trim().length < 2 ||
        typeof email !== 'string' ||
        !email.includes('@') ||
        typeof password !== 'string' ||
        password.length < 6
      ) {
        return res.status(400).json({
          error: 'Valid name, email, and password (min 6 characters) are required.',
        });
      }

      if (findUserByEmail(email)) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }

      const id = `user-${Date.now()}`;
      const workspace = buildStarterWorkspace(
        id,
        name.trim(),
        email.trim().toLowerCase(),
        (targetRole as CareerTrack) || 'Software Development'
      );
      if (typeof university === 'string' && university.trim()) {
        workspace.profile.university = university.trim();
      }
      if (typeof major === 'string' && major.trim()) {
        workspace.profile.major = major.trim();
      }
      if (typeof graduationYear === 'string' && graduationYear.trim()) {
        workspace.profile.graduationYear = graduationYear.trim();
      }

      const store = getStore();
      store.users[id] = {
        id,
        email: email.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        role: 'student',
        workspace,
      };
      await saveStore();

      const token = signSessionToken({
        uid: id,
        email: email.trim().toLowerCase(),
        role: 'student',
      });
      res.status(201).json({
        token,
        workspace: refreshWorkspaceMetrics(id),
        role: 'student',
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Failed to register student account.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'Email and password are required.' });
      }
      const user = findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      const token = signSessionToken({
        uid: user.id,
        email: user.email,
        role: user.role,
      });
      res.json({
        token,
        workspace: refreshWorkspaceMetrics(user.id),
        role: user.role,
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Failed to sign in.' });
    }
  });

  // --- Admin Setup / Login (No hardcoded passcodes) ---
  app.get('/api/admin/status', (_req, res) => {
    const store = getStore();
    const envConfigured = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );
    res.json({
      configured: envConfigured || Boolean(store.adminPasswordHash),
      needsClaim: !envConfigured && !store.adminPasswordHash,
    });
  });

  app.post('/api/admin/claim', async (req, res) => {
    const store = getStore();
    const envConfigured = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );
    if (envConfigured || store.adminPasswordHash) {
      return res.status(409).json({ error: 'Admin access has already been configured.' });
    }
    const { passcode } = req.body || {};
    if (typeof passcode !== 'string' || passcode.trim().length < 6) {
      return res
        .status(400)
        .json({ error: 'Choose an admin passcode with at least 6 characters.' });
    }
    store.adminPasswordHash = hashPassword(passcode.trim());
    await saveStore();

    const token = signSessionToken({
      uid: 'user-demo-alex',
      email: 'admin@careeros.edu',
      role: 'admin',
    });
    res.json({ token, role: 'admin' });
  });

  app.post('/api/admin/login', async (req, res) => {
    const store = getStore();
    const { passcode } = req.body || {};
    if (typeof passcode !== 'string' || !passcode.trim()) {
      return res.status(400).json({ error: 'Admin passcode is required.' });
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPasscode) {
      valid = passcode.trim() === envPasscode;
    } else if (store.adminPasswordHash) {
      valid = verifyPassword(passcode.trim(), store.adminPasswordHash);
    } else {
      return res.status(400).json({ error: 'Admin passcode not yet claimed.' });
    }

    if (!valid) {
      return res.status(401).json({ error: 'Incorrect admin passcode.' });
    }

    const token = signSessionToken({
      uid: 'user-demo-alex',
      email: 'admin@careeros.edu',
      role: 'admin',
    });
    res.json({ token, role: 'admin' });
  });

  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    const students = Object.values(store.users).map((u) => {
      const ws = refreshWorkspaceMetrics(u.id)!;
      return {
        id: u.id,
        name: ws.profile.name,
        email: ws.profile.email,
        university: ws.profile.university,
        major: ws.profile.major,
        targetRole: ws.profile.targetRole,
        readinessScore: ws.metrics.careerReadinessScore,
        roadmapProgress: ws.metrics.roadmapProgressPercent,
        completedProjects: ws.metrics.completedProjects,
        streakDays: ws.profile.learningStreakDays,
      };
    });

    const trackCounts: Record<string, number> = {};
    for (const s of students) {
      trackCounts[s.targetRole] = (trackCounts[s.targetRole] || 0) + 1;
    }

    res.json({
      totalStudents: students.length,
      avgReadiness:
        students.length > 0
          ? Math.round(
              students.reduce((acc, s) => acc + s.readinessScore, 0) / students.length
            )
          : 0,
      trackCounts,
      students,
      communityPostsCount: store.communityPosts.length,
    });
  });

  // --- Main Workspace ---
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const ws = getUserWorkspace(req.auth!.uid);
    if (!ws) {
      return res.status(404).json({ error: 'Student workspace not found.' });
    }
    res.json({ workspace: ws });
  });

  // --- Profile & Module 1: Discover ---
  app.patch('/api/profile', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const allowed = [
        'name',
        'university',
        'graduationYear',
        'major',
        'targetRole',
        'bio',
        'interests',
        'workStyle',
        'weeklyHours',
        'currentSkills',
        'onboardingCompleted',
      ] as const;

      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          (user.workspace.profile as unknown as Record<string, unknown>)[key] =
            req.body[key];
        }
      }
      user.workspace.profile.updatedAt = new Date().toISOString();
      await saveStore();
      res.json({ workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err) {
      console.error('Profile update failed:', err);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.post('/api/discover/analyze', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const {
        interests = user.workspace.profile.interests,
        workStyle = user.workspace.profile.workStyle,
        favoriteProblems = 'Building intelligent software products',
        codingComfort = 'Intermediate',
        designInterest = 'Moderate',
      } = req.body || {};

      const discovery = await analyzeCareerDiscoveryAI({
        profile: user.workspace.profile,
        interests,
        workStyle,
        favoriteProblems,
        codingComfort,
        designInterest,
      });

      user.workspace.profile.interests = interests;
      user.workspace.profile.workStyle = workStyle;
      user.workspace.profile.discoveryResult = discovery;
      user.workspace.profile.onboardingCompleted = true;
      user.workspace.profile.xp += 120;
      user.workspace.profile.updatedAt = new Date().toISOString();
      await saveStore();

      res.json({ discovery, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Career discovery failed.';
      console.error('Discover analyze error:', err);
      res.status(500).json({ error: message });
    }
  });

  // --- Module 2: Roadmap ---
  app.post('/api/roadmap/generate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const targetRole: CareerTrack =
        req.body?.targetRole || user.workspace.profile.targetRole;
      const weeklyHours: number =
        Number(req.body?.weeklyHours) || user.workspace.profile.weeklyHours;

      const milestones = await generateRoadmapAI({
        profile: user.workspace.profile,
        targetRole,
        weeklyHours,
      });

      user.workspace.profile.targetRole = targetRole;
      user.workspace.profile.weeklyHours = weeklyHours;
      user.workspace.milestones = milestones;
      user.workspace.profile.xp += 80;
      await saveStore();

      res.json({ milestones, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Roadmap generation failed.';
      console.error('Roadmap generate error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.patch(
    '/api/roadmap/milestones/:id',
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const store = getStore();
        const user = store.users[req.auth!.uid];
        if (!user) return res.status(404).json({ error: 'User not found' });

        const ms = user.workspace.milestones.find((m) => m.id === req.params.id);
        if (!ms) return res.status(404).json({ error: 'Milestone not found' });

        const prevStatus = ms.status;
        if (req.body.status) ms.status = req.body.status;
        if (req.body.title) ms.title = req.body.title;

        if (prevStatus !== 'completed' && ms.status === 'completed') {
          user.workspace.profile.xp += 100;
          user.workspace.profile.learningStreakDays += 1;
        }

        await saveStore();
        res.json({ workspace: refreshWorkspaceMetrics(user.id) });
      } catch (err) {
        console.error('Milestone update error:', err);
        res.status(500).json({ error: 'Failed to update milestone.' });
      }
    }
  );

  app.post('/api/roadmap/milestones', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const { title, description, phase, horizon, estimatedHours, skills } =
        req.body || {};
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Milestone title is required.' });
      }

      const newMilestone: RoadmapMilestone = {
        id: `ms-custom-${Date.now()}`,
        phase: phase || 'Core Engineering',
        horizon: horizon || 'Weekly',
        title: title.trim(),
        description: description || 'Custom career milestone.',
        skills: Array.isArray(skills) ? skills : [],
        status: 'pending',
        estimatedHours: Number(estimatedHours) || 6,
        resources: [],
        dueDate: 'Upcoming',
      };
      user.workspace.milestones.push(newMilestone);
      await saveStore();
      res.status(201).json({ workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err) {
      console.error('Add milestone error:', err);
      res.status(500).json({ error: 'Failed to add milestone.' });
    }
  });

  // --- Module 3: Learn & Upskill ---
  app.patch('/api/learn/courses/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const course = user.workspace.courses.find((c) => c.id === req.params.id);
      if (!course) return res.status(404).json({ error: 'Course not found' });

      const wasCompleted = course.completed;
      if (typeof req.body.progressPercent === 'number') {
        course.progressPercent = Math.min(100, Math.max(0, req.body.progressPercent));
      }
      if (typeof req.body.completed === 'boolean') {
        course.completed = req.body.completed;
        if (course.completed) {
          course.progressPercent = 100;
        }
      }

      if (!wasCompleted && course.completed) {
        course.certificateId = `COS-${Math.floor(1000 + Math.random() * 9000)}`;
        course.completedAt = new Date().toISOString().slice(0, 10);
        user.workspace.profile.xp += 150;
        user.workspace.profile.learningStreakDays += 1;

        const existingSkill = user.workspace.profile.currentSkills.find(
          (s) => s.name.toLowerCase() === course.targetSkill.toLowerCase()
        );
        if (existingSkill) {
          existingSkill.level = Math.min(5, existingSkill.level + 1);
        } else {
          user.workspace.profile.currentSkills.push({
            name: course.targetSkill,
            level: 3,
            category: course.track,
          });
        }
      }

      await saveStore();
      res.json({ course, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err) {
      console.error('Course update error:', err);
      res.status(500).json({ error: 'Failed to update course progress.' });
    }
  });

  app.post('/api/learn/quiz', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const skill = req.body?.skill || user.workspace.profile.targetRole;
      const questions = await generateSkillQuizAI({
        skill,
        targetRole: user.workspace.profile.targetRole,
      });
      res.json({ questions });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Quiz generation failed.';
      console.error('Quiz error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/learn/quiz/complete', requireAuth, async (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users[req.auth!.uid];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const score = Number(req.body?.score) || 0;
    user.workspace.profile.xp += score * 25;
    user.workspace.profile.learningStreakDays += 1;
    await saveStore();
    res.json({ workspace: refreshWorkspaceMetrics(user.id) });
  });

  // --- Module 4: Build & Showcase ---
  app.post('/api/projects/ideas', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const difficulty = req.body?.difficulty || 'Intermediate';
      const track = req.body?.track || user.workspace.profile.targetRole;
      const ideas = await generateProjectIdeasAI({
        track,
        difficulty,
        skills: user.workspace.profile.currentSkills.map((s) => s.name),
      });
      res.json({ ideas });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate project ideas.';
      console.error('Project ideas error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/projects', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const {
        title,
        difficulty = 'Intermediate',
        description,
        implementationSteps = [],
        technologies = [],
        githubUrl = '',
        liveDemoUrl = '',
        status = 'building',
        track,
      } = req.body || {};

      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Project title is required.' });
      }

      const project: ProjectItem = {
        id: `prj-${Date.now()}`,
        title: title.trim(),
        difficulty,
        description: description || 'Portfolio engineering project.',
        implementationSteps,
        technologies,
        githubUrl,
        liveDemoUrl,
        status,
        progressPercent: status === 'completed' ? 100 : 25,
        track: track || user.workspace.profile.targetRole,
      };
      user.workspace.projects.unshift(project);
      user.workspace.profile.xp += 60;
      await saveStore();

      res.status(201).json({ project, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err) {
      console.error('Create project error:', err);
      res.status(500).json({ error: 'Failed to save project.' });
    }
  });

  app.patch('/api/projects/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const project = user.workspace.projects.find((p) => p.id === req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });

      const wasCompleted = project.status === 'completed';
      if (req.body.status) project.status = req.body.status;
      if (typeof req.body.progressPercent === 'number') {
        project.progressPercent = Math.min(100, Math.max(0, req.body.progressPercent));
      }
      if (req.body.status === 'completed') project.progressPercent = 100;
      if (typeof req.body.githubUrl === 'string') project.githubUrl = req.body.githubUrl;
      if (typeof req.body.liveDemoUrl === 'string') {
        project.liveDemoUrl = req.body.liveDemoUrl;
      }

      if (!wasCompleted && project.status === 'completed') {
        user.workspace.profile.xp += 200;
      }

      await saveStore();
      res.json({ project, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err) {
      console.error('Update project error:', err);
      res.status(500).json({ error: 'Failed to update project.' });
    }
  });

  app.post('/api/projects/:id/feedback', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const project = user.workspace.projects.find((p) => p.id === req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });

      const feedback = await reviewProjectAI({
        project,
        targetRole: user.workspace.profile.targetRole,
      });
      project.aiFeedback = feedback;
      await saveStore();

      res.json({ feedback, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate project feedback.';
      console.error('Project feedback error:', err);
      res.status(500).json({ error: message });
    }
  });

  // --- Module 5: Opportunities ---
  app.patch(
    '/api/opportunities/:id/bookmark',
    requireAuth,
    async (req: AuthedRequest, res) => {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const opp = user.workspace.opportunities.find((o) => o.id === req.params.id);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found' });

      opp.bookmarked = !opp.bookmarked;
      await saveStore();
      res.json({ opportunity: opp, workspace: refreshWorkspaceMetrics(user.id) });
    }
  );

  app.post('/api/opportunities', requireAuth, requireAdmin, async (req, res) => {
    const store = getStore();
    const {
      title,
      organizer,
      category,
      deadline,
      eligibility,
      location,
      prizeOrBenefit,
      url,
      description,
      track,
    } = req.body || {};

    if (!title || !organizer) {
      return res.status(400).json({ error: 'Title and organizer are required.' });
    }

    const newOpp: OpportunityItem = {
      id: `opp-${Date.now()}`,
      title,
      organizer,
      category: category || 'Hackathon',
      deadline: deadline || '2027-02-15',
      eligibility: eligibility || 'College students worldwide',
      location: location || 'Online',
      prizeOrBenefit: prizeOrBenefit || 'Mentorship & prizes',
      url: url || 'https://mlh.io/',
      description: description || 'Newly published student opportunity.',
      track: track || 'Software Development',
      bookmarked: false,
    };

    for (const u of Object.values(store.users)) {
      u.workspace.opportunities.unshift({ ...newOpp });
    }
    await saveStore();
    res.status(201).json({ opportunity: newOpp });
  });

  // --- Module 6: Professional Identity ---
  app.patch('/api/identity', requireAuth, async (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users[req.auth!.uid];
    if (!user) return res.status(404).json({ error: 'User not found' });

    Object.assign(user.workspace.identity, req.body);
    await saveStore();
    res.json({ workspace: refreshWorkspaceMetrics(user.id) });
  });

  app.post('/api/identity/analyze-ats', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const ws = refreshWorkspaceMetrics(user.id)!;
      const result = await analyzeAtsResumeAI({
        workspace: ws,
        jobDescription: req.body?.jobDescription || '',
      });

      user.workspace.identity.atsScore = result.atsScore;
      user.workspace.identity.atsMatchedKeywords = result.matchedKeywords;
      user.workspace.identity.atsMissingKeywords = result.missingKeywords;
      user.workspace.identity.atsSuggestions = result.suggestions;
      if (result.improvedSummary) {
        user.workspace.identity.resumeSummary = result.improvedSummary;
      }
      await saveStore();

      res.json({ result, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'ATS analysis failed.';
      console.error('ATS analysis error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post(
    '/api/identity/optimize-linkedin',
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const store = getStore();
        const user = store.users[req.auth!.uid];
        if (!user) return res.status(404).json({ error: 'User not found' });

        const result = await optimizeLinkedInAI({
          profile: user.workspace.profile,
          projects: user.workspace.projects,
        });
        user.workspace.identity.linkedinHeadline = result.linkedinHeadline;
        user.workspace.identity.linkedinAbout = result.linkedinAbout;
        user.workspace.identity.linkedinTips = result.linkedinTips;
        await saveStore();

        res.json({ result, workspace: refreshWorkspaceMetrics(user.id) });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'LinkedIn optimization failed.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.post('/api/identity/generate-bio', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const result = await generateBiosAI({
        profile: user.workspace.profile,
        projects: user.workspace.projects,
      });
      Object.assign(user.workspace.identity, result);
      await saveStore();
      res.json({ result, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Bio generation failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post(
    '/api/identity/analyze-github',
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const store = getStore();
        const user = store.users[req.auth!.uid];
        if (!user) return res.status(404).json({ error: 'User not found' });

        const rawUsername = String(
          req.body?.username || user.workspace.identity.githubUsername || ''
        ).trim();
        // Strict GitHub username validation to prevent path injection / SSRF
        if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(rawUsername)) {
          return res.status(400).json({ error: 'Enter a valid GitHub username.' });
        }

        let publicRepos: number | undefined;
        let followers: number | undefined;
        let topLanguages: string[] = [];
        let recentRepos: string[] = [];

        try {
          const ghUserRes = await fetch(
            `https://api.github.com/users/${encodeURIComponent(rawUsername)}`,
            {
              headers: { 'User-Agent': 'CareerOS-Student-Analyzer' },
            }
          );
          if (ghUserRes.ok) {
            const ghUser = (await ghUserRes.json()) as {
              public_repos?: number;
              followers?: number;
            };
            publicRepos = ghUser.public_repos;
            followers = ghUser.followers;
          }
          const ghReposRes = await fetch(
            `https://api.github.com/users/${encodeURIComponent(
              rawUsername
            )}/repos?sort=updated&per_page=6`,
            {
              headers: { 'User-Agent': 'CareerOS-Student-Analyzer' },
            }
          );
          if (ghReposRes.ok) {
            const repos = (await ghReposRes.json()) as Array<{
              name: string;
              language: string | null;
            }>;
            recentRepos = repos.map((r) => r.name);
            topLanguages = Array.from(
              new Set(repos.map((r) => r.language).filter(Boolean) as string[])
            );
          }
        } catch {
          // Proceed gracefully with Gemini audit if GitHub API rate-limits
        }

        const analysis = await analyzeGitHubProfileAI({
          username: rawUsername,
          targetRole: user.workspace.profile.targetRole,
          publicRepos,
          followers,
          topLanguages,
          recentRepos,
        });

        user.workspace.identity.githubUsername = rawUsername;
        user.workspace.identity.githubPublicRepos = publicRepos;
        user.workspace.identity.githubFollowers = followers;
        if (topLanguages.length > 0) {
          user.workspace.identity.githubTopLanguages = topLanguages;
        }
        user.workspace.identity.githubAnalysis = analysis;
        await saveStore();

        res.json({ analysis, workspace: refreshWorkspaceMetrics(user.id) });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'GitHub profile analysis failed.';
        res.status(500).json({ error: message });
      }
    }
  );

  // --- Module 7: Internships & Jobs ---
  app.post('/api/jobs/applications', requireAuth, async (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users[req.auth!.uid];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { jobId, company, role, status = 'Saved', notes = '' } = req.body || {};
    if (!company || !role) {
      return res.status(400).json({ error: 'Company and role are required.' });
    }

    const existing = user.workspace.applications.find(
      (a) => a.jobId === jobId && jobId
    );
    if (existing) {
      existing.status = status;
      existing.updatedAt = new Date().toISOString().slice(0, 10);
      await saveStore();
      return res.json({ application: existing, workspace: refreshWorkspaceMetrics(user.id) });
    }

    const appItem: JobApplication = {
      id: `app-${Date.now()}`,
      jobId: jobId || `custom-${Date.now()}`,
      company,
      role,
      status,
      updatedAt: new Date().toISOString().slice(0, 10),
      notes,
      prepChecklist: [
        { id: `chk-1-${Date.now()}`, text: 'Tailor resume ATS keywords', done: false },
        { id: `chk-2-${Date.now()}`, text: 'Complete 1 role-specific mock interview', done: false },
      ],
    };
    user.workspace.applications.unshift(appItem);
    await saveStore();
    res.status(201).json({ application: appItem, workspace: refreshWorkspaceMetrics(user.id) });
  });

  app.patch(
    '/api/jobs/applications/:id',
    requireAuth,
    async (req: AuthedRequest, res) => {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const appItem = user.workspace.applications.find((a) => a.id === req.params.id);
      if (!appItem) return res.status(404).json({ error: 'Application not found' });

      if (req.body.status) appItem.status = req.body.status;
      if (typeof req.body.notes === 'string') appItem.notes = req.body.notes;
      if (Array.isArray(req.body.prepChecklist)) {
        appItem.prepChecklist = req.body.prepChecklist;
      }
      appItem.updatedAt = new Date().toISOString().slice(0, 10);
      await saveStore();

      res.json({ application: appItem, workspace: refreshWorkspaceMetrics(user.id) });
    }
  );

  app.post('/api/jobs/mock-interview', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const {
        role = user.workspace.profile.targetRole,
        mode = 'Technical',
        history = [],
        candidateAnswer,
      } = req.body || {};

      const evaluation = await runMockInterviewAI({
        role,
        mode,
        targetTrack: user.workspace.profile.targetRole,
        history,
        candidateAnswer,
      });

      if (candidateAnswer) {
        user.workspace.profile.xp += 40;
        await saveStore();
      }

      res.json({ evaluation, workspace: refreshWorkspaceMetrics(user.id) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Mock interview failed.';
      console.error('Mock interview error:', err);
      res.status(500).json({ error: message });
    }
  });

  // --- Module 8: Core AI Career Agent ---
  app.post('/api/agent/chat', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });

      const message = String(req.body?.message || '').trim();
      if (!message) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }

      const ws = refreshWorkspaceMetrics(user.id)!;
      const userMsg: AgentMessage = {
        id: `msg-${Date.now()}-u`,
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      };
      user.workspace.agentMessages.push(userMsg);

      const aiResponse = await runCareerAgentAI({
        workspace: ws,
        message,
        history: user.workspace.agentMessages.slice(0, -1),
      });

      const assistantMsg: AgentMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: aiResponse.reply,
        timestamp: new Date().toISOString(),
        actions: aiResponse.actions,
      };
      user.workspace.agentMessages.push(assistantMsg);
      await saveStore();

      res.json({
        message: assistantMsg,
        workspace: refreshWorkspaceMetrics(user.id),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'AI Career Agent request failed.';
      console.error('Agent chat error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/agent/history', requireAuth, async (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users[req.auth!.uid];
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.workspace.agentMessages = user.workspace.agentMessages.slice(0, 1);
    await saveStore();
    res.json({ workspace: refreshWorkspaceMetrics(user.id) });
  });

  // --- Notifications & Community ---
  app.patch(
    '/api/notifications/read-all',
    requireAuth,
    async (req: AuthedRequest, res) => {
      const store = getStore();
      const user = store.users[req.auth!.uid];
      if (!user) return res.status(404).json({ error: 'User not found' });
      for (const n of user.workspace.notifications) {
        n.read = true;
      }
      await saveStore();
      res.json({ workspace: refreshWorkspaceMetrics(user.id) });
    }
  );

  app.post('/api/community/posts', requireAuth, async (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users[req.auth!.uid];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { title, body, track } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || typeof body !== 'string' || !body.trim()) {
      return res.status(400).json({ error: 'Post title and content are required.' });
    }

    const post: CommunityPost = {
      id: `post-${Date.now()}`,
      authorName: user.workspace.profile.name,
      authorRole: `${user.workspace.profile.targetRole} · Class of ${user.workspace.profile.graduationYear}`,
      title: title.trim(),
      body: body.trim(),
      track: track || user.workspace.profile.targetRole,
      likes: 1,
      repliesCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    store.communityPosts.unshift(post);
    await saveStore();
    res.status(201).json({ post, workspace: refreshWorkspaceMetrics(user.id) });
  });

  app.post(
    '/api/community/posts/:id/like',
    requireAuth,
    async (req: AuthedRequest, res) => {
      const store = getStore();
      const post = store.communityPosts.find((p) => p.id === req.params.id);
      if (!post) return res.status(404).json({ error: 'Post not found' });
      post.likes += 1;
      await saveStore();
      res.json({ post, workspace: refreshWorkspaceMetrics(req.auth!.uid) });
    }
  );

  // --- Vite / Static Frontend Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server running on http://localhost:${PORT}`);
  });
}

startServer();
