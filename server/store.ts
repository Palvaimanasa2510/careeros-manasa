import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AgentMessage,
  CareerTrack,
  CommunityPost,
  ComputedMetrics,
  CourseItem,
  JobApplication,
  JobListing,
  NextBestMove,
  NotificationItem,
  OpportunityItem,
  ProfessionalIdentity,
  ProjectItem,
  RoadmapMilestone,
  StudentProfile,
  StudentWorkspace,
} from '../src/types/careeros.ts';

export interface StoredUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'admin';
  workspace: StudentWorkspace;
}

interface StoreData {
  adminPasswordHash: string | null;
  users: Record<string, StoredUserRecord>;
  communityPosts: CommunityPost[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'careeros-store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export interface TokenPayload {
  uid: string;
  email: string;
  role: 'student' | 'admin';
  exp: number;
}

export function signSessionToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function computeWorkspaceMetrics(
  ws: Omit<StudentWorkspace, 'metrics' | 'nextBestMoves'>
): { metrics: ComputedMetrics; nextBestMoves: NextBestMove[] } {
  const totalMilestones = ws.milestones.length;
  const completedMilestones = ws.milestones.filter(
    (m) => m.status === 'completed'
  ).length;
  const roadmapProgressPercent =
    totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

  const completedCourses = ws.courses.filter((c) => c.completed).length;
  const completedProjects = ws.projects.filter(
    (p) => p.status === 'completed'
  ).length;
  const activeProjects = ws.projects.filter(
    (p) => p.status === 'building'
  ).length;
  const skillsCount = ws.profile.currentSkills.length;

  // Personal branding score grounded in actual identity fields
  let brandingPoints = 0;
  if (ws.identity.resumeSummary.trim().length > 40) brandingPoints += 20;
  if (ws.identity.experienceBullets.length >= 2) brandingPoints += 15;
  if (ws.identity.githubUsername.trim().length > 0) brandingPoints += 15;
  if (ws.identity.githubAnalysis) brandingPoints += 10;
  if (ws.identity.linkedinHeadline.trim().length > 10) brandingPoints += 15;
  if (ws.identity.bioShort.trim().length > 20) brandingPoints += 10;
  if (ws.identity.atsScore !== null) {
    brandingPoints += Math.round((ws.identity.atsScore / 100) * 15);
  }
  const personalBrandingScore = Math.min(100, brandingPoints);

  const avgSkillLevel =
    skillsCount > 0
      ? ws.profile.currentSkills.reduce((acc, s) => acc + s.level, 0) /
        (skillsCount * 5)
      : 0.2;
  const skillsComponent = Math.min(100, Math.round(avgSkillLevel * 100));
  const projectsComponent = Math.min(
    100,
    completedProjects * 35 + activeProjects * 15
  );

  const careerReadinessScore = Math.min(
    100,
    Math.round(
      roadmapProgressPercent * 0.3 +
        skillsComponent * 0.25 +
        projectsComponent * 0.25 +
        personalBrandingScore * 0.2
    )
  );

  const bookmarkedOpportunities = ws.opportunities.filter(
    (o) => o.bookmarked
  ).length;
  const activeApplications = ws.applications.filter(
    (a) => a.status !== 'Saved'
  ).length;

  const metrics: ComputedMetrics = {
    careerReadinessScore,
    roadmapProgressPercent,
    completedMilestones,
    totalMilestones,
    completedCourses,
    completedProjects,
    skillsCount,
    personalBrandingScore,
    bookmarkedOpportunities,
    activeApplications,
  };

  // Dynamically determine top 3 highest-leverage "Your Next Best Move" recommendations
  const moves: NextBestMove[] = [];

  const nextMilestone =
    ws.milestones.find((m) => m.status === 'in_progress') ||
    ws.milestones.find((m) => m.status === 'pending');
  if (nextMilestone) {
    moves.push({
      id: 'move-roadmap',
      title: `Complete "${nextMilestone.title}"`,
      rationale: `${nextMilestone.phase} milestone (${nextMilestone.estimatedHours}h) directly strengthens your ${ws.profile.targetRole} readiness.`,
      impactLabel: '+8% Readiness',
      targetModule: 'roadmap',
      ctaLabel: 'Open Roadmap',
    });
  }

  if (ws.identity.atsScore === null || ws.identity.atsScore < 80) {
    moves.push({
      id: 'move-ats',
      title:
        ws.identity.atsScore === null
          ? 'Run AI ATS Resume Diagnostics'
          : `Boost ATS Resume Score from ${ws.identity.atsScore}%`,
      rationale:
        'Aligning keywords and quantifiable impact bullets increases recruiter shortlisting across internship applications.',
      impactLabel: '+12% Branding',
      targetModule: 'identity',
      ctaLabel: 'Optimize Identity',
    });
  }

  const activeProject = ws.projects.find((p) => p.status === 'building');
  if (activeProject) {
    moves.push({
      id: 'move-project',
      title: `Ship "${activeProject.title}"`,
      rationale: `Currently at ${activeProject.progressPercent}%. Adding a live demo and requesting AI mentor feedback turns it into proof of work.`,
      impactLabel: '+15% Portfolio',
      targetModule: 'build',
      ctaLabel: 'Open Showcase',
    });
  } else if (completedProjects < 2) {
    moves.push({
      id: 'move-project-new',
      title: `Start a ${ws.profile.targetRole} Capstone`,
      rationale:
        'Hiring managers prioritize at least two shipped, documented projects with live demos or architecture writeups.',
      impactLabel: '+15% Portfolio',
      targetModule: 'build',
      ctaLabel: 'Generate Ideas',
    });
  }

  if (moves.length < 3) {
    moves.push({
      id: 'move-interview',
      title: `Run a ${ws.profile.targetRole} Mock Interview`,
      rationale:
        'Practice structured technical and behavioral answers tailored to your target internship pipeline.',
      impactLabel: 'Interview Prep',
      targetModule: 'jobs',
      ctaLabel: 'Start Mock Session',
    });
  }

  if (moves.length < 3) {
    const topOpp = ws.opportunities[0];
    moves.push({
      id: 'move-opp',
      title: topOpp
        ? `Apply for ${topOpp.title}`
        : 'Bookmark an Upcoming Hackathon',
      rationale:
        'Competing in vetted hackathons and open-source sprints accelerates network visibility and portfolio velocity.',
      impactLabel: 'Network Boost',
      targetModule: 'opportunities',
      ctaLabel: 'Explore Events',
    });
  }

  return { metrics, nextBestMoves: moves.slice(0, 3) };
}

function buildDefaultCourses(): CourseItem[] {
  return [
    {
      id: 'crs-1',
      title: 'CS229 Foundations: Supervised & Unsupervised ML',
      provider: 'Stanford Online / YouTube',
      format: 'YouTube',
      isFree: true,
      duration: '14 hrs',
      track: 'AI/ML Engineering',
      targetSkill: 'Machine Learning',
      url: 'https://www.youtube.com/playlist?list=PLoROMvodv4rMiGQp3WXShtMGgzqpfVfbU',
      progressPercent: 100,
      completed: true,
      certificateId: 'COS-ML-8841',
      completedAt: '2026-10-18',
    },
    {
      id: 'crs-2',
      title: 'LLM Engineering, Embeddings & RAG Architecture',
      provider: 'DeepLearning.AI',
      format: 'Course',
      isFree: true,
      duration: '8 hrs',
      track: 'AI/ML Engineering',
      targetSkill: 'LLM Systems & RAG',
      url: 'https://www.deeplearning.ai/short-courses/',
      progressPercent: 65,
      completed: false,
    },
    {
      id: 'crs-3',
      title: 'TypeScript & Distributed API Design',
      provider: 'Full Stack Open',
      format: 'Course',
      isFree: true,
      duration: '18 hrs',
      track: 'Software Development',
      targetSkill: 'TypeScript & Node.js',
      url: 'https://fullstackopen.com/en/',
      progressPercent: 100,
      completed: true,
      certificateId: 'COS-SWE-4029',
      completedAt: '2026-09-22',
    },
    {
      id: 'crs-4',
      title: 'NeetCode 75: Graphs, Trees & Dynamic Programming',
      provider: 'NeetCode',
      format: 'Challenge',
      isFree: true,
      duration: '25 hrs',
      track: 'Software Development',
      targetSkill: 'Algorithms & Data Structures',
      url: 'https://neetcode.io/practice',
      progressPercent: 48,
      completed: false,
    },
    {
      id: 'crs-5',
      title: 'Practical PyTorch & GPU Training Workflows',
      provider: 'PyTorch Foundation',
      format: 'Exercise',
      isFree: true,
      duration: '10 hrs',
      track: 'AI/ML Engineering',
      targetSkill: 'PyTorch',
      url: 'https://pytorch.org/tutorials/',
      progressPercent: 30,
      completed: false,
    },
    {
      id: 'crs-6',
      title: 'Designing Enterprise Interfaces & Accessibility',
      provider: 'Interaction Design Foundation',
      format: 'Course',
      isFree: false,
      duration: '12 hrs',
      track: 'UI/UX Design',
      targetSkill: 'Design Systems',
      url: 'https://www.interaction-design.org/',
      progressPercent: 0,
      completed: false,
    },
    {
      id: 'crs-7',
      title: 'Applied SQL, dbt & Analytics Engineering',
      provider: 'Mode & dbt Labs',
      format: 'Exercise',
      isFree: true,
      duration: '9 hrs',
      track: 'Data Science',
      targetSkill: 'SQL & Data Modeling',
      url: 'https://mode.com/sql-tutorial/',
      progressPercent: 80,
      completed: false,
    },
    {
      id: 'crs-8',
      title: 'Web Application Security & OWASP Top 10 Lab',
      provider: 'PortSwigger Academy',
      format: 'Challenge',
      isFree: true,
      duration: '16 hrs',
      track: 'Cybersecurity',
      targetSkill: 'Application Security',
      url: 'https://portswigger.net/web-security',
      progressPercent: 20,
      completed: false,
    },
  ];
}

function buildDefaultOpportunities(): OpportunityItem[] {
  return [
    {
      id: 'opp-1',
      title: 'Global AI Agents & Systems Hackathon',
      organizer: 'MLH & Cloud Engineering Alliance',
      category: 'Hackathon',
      deadline: '2026-12-20',
      eligibility: 'Undergraduate & graduate students worldwide',
      location: 'Hybrid · San Francisco & Remote',
      prizeOrBenefit: '$25,000 prize pool + engineering mentorship',
      url: 'https://mlh.io/',
      description:
        '48-hour build sprint focused on reliable multi-step AI tooling, evaluation harnesses, and real-world student productivity systems.',
      track: 'AI/ML Engineering',
      bookmarked: true,
    },
    {
      id: 'opp-2',
      title: 'Summer of Open Source Fellowship 2027',
      organizer: 'Open Source Initiative Network',
      category: 'Open Source',
      deadline: '2027-01-18',
      eligibility: 'College students 18+ with merged PRs in partner repos',
      location: 'Remote',
      prizeOrBenefit: '$6,000 stipend + maintainer recommendation',
      url: 'https://summerofcode.withgoogle.com/',
      description:
        '12-week mentored contribution program across Python ML tooling, developer infrastructure, and web accessibility libraries.',
      track: 'Software Development',
      bookmarked: true,
    },
    {
      id: 'opp-3',
      title: 'Quantitative & Applied Data Challenge',
      organizer: 'Kaggle & Academic Analytics Consortium',
      category: 'Competition',
      deadline: '2027-01-05',
      eligibility: 'University teams of 1–3 students',
      location: 'Online',
      prizeOrBenefit: '$10,000 research grant + fast-track interviews',
      url: 'https://www.kaggle.com/competitions',
      description:
        'Forecast energy grid demand spikes using time-series transformers and explainable gradient boosted ensembles.',
      track: 'Data Science',
      bookmarked: false,
    },
    {
      id: 'opp-4',
      title: 'Production RAG & Evaluation Architecture Workshop',
      organizer: 'Systems Engineering Guild',
      category: 'Workshop',
      deadline: '2026-12-12',
      eligibility: 'Open to all students and recent grads',
      location: 'Live Online · 90 mins',
      prizeOrBenefit: 'Verified completion badge + starter repo',
      url: 'https://github.com/topics/retrieval-augmented-generation',
      description:
        'Hands-on teardown of hybrid BM25 + vector retrieval, semantic chunking, and automated hallucination benchmarks.',
      track: 'AI/ML Engineering',
      bookmarked: false,
    },
    {
      id: 'opp-5',
      title: 'Next-Gen Technologists Merit Scholarship',
      organizer: 'Civic Tech Foundation',
      category: 'Scholarship',
      deadline: '2027-02-01',
      eligibility: 'Sophomore/Junior CS, Data, or Design undergraduates',
      location: 'North America & Global Partner Campuses',
      prizeOrBenefit: '$5,000 tuition award + summer summit pass',
      url: 'https://www.scholarships.com/',
      description:
        'Supports builders creating high-impact open-access civic, educational, or healthcare software tools.',
      track: 'Product Management',
      bookmarked: false,
    },
    {
      id: 'opp-6',
      title: 'University Security & CTF League Finals',
      organizer: 'CTFtime Collegiate Network',
      category: 'Competition',
      deadline: '2026-12-28',
      eligibility: 'Verified .edu collegiate teams',
      location: 'Online',
      prizeOrBenefit: 'Security conference passes + hardware keys',
      url: 'https://ctftime.org/',
      description:
        'Jeopardy-style web exploitation, cryptography, reverse engineering, and cloud IAM hardening challenges.',
      track: 'Cybersecurity',
      bookmarked: false,
    },
  ];
}

function buildDefaultJobs(): JobListing[] {
  return [
    {
      id: 'job-1',
      company: 'Veridian AI Systems',
      role: 'AI Engineering Intern (Summer 2027)',
      location: 'San Francisco, CA (Hybrid)',
      type: 'Internship',
      compensation: '$54/hr + housing stipend',
      eligibility: 'Pursuing B.S./M.S. in CS, AI, or related field (Class of 2027/2028)',
      requiredSkills: ['Python', 'PyTorch', 'LLM Systems & RAG', 'TypeScript & Node.js', 'SQL'],
      deadline: '2027-01-15',
      applyUrl: 'https://www.linkedin.com/jobs/',
      sourceNote: 'Curated Sample Career Board',
      track: 'AI/ML Engineering',
    },
    {
      id: 'job-2',
      company: 'Northstar Cloud',
      role: 'Software Engineer Intern – Platform APIs',
      location: 'Seattle, WA',
      type: 'Internship',
      compensation: '$50/hr',
      eligibility: 'Junior or Senior CS/Engineering undergrads',
      requiredSkills: ['TypeScript & Node.js', 'Algorithms & Data Structures', 'PostgreSQL', 'Docker'],
      deadline: '2027-01-22',
      applyUrl: 'https://www.linkedin.com/jobs/',
      sourceNote: 'Curated Sample Career Board',
      track: 'Software Development',
    },
    {
      id: 'job-3',
      company: 'PulseGrid Analytics',
      role: 'Applied Data Science Intern',
      location: 'New York, NY (Remote Eligible)',
      type: 'Internship',
      compensation: '$46/hr',
      eligibility: 'Data Science, Statistics, or CS students',
      requiredSkills: ['Python', 'SQL & Data Modeling', 'Machine Learning', 'Statistics'],
      deadline: '2027-01-30',
      applyUrl: 'https://www.linkedin.com/jobs/',
      sourceNote: 'Curated Sample Career Board',
      track: 'Data Science',
    },
    {
      id: 'job-4',
      company: 'Aegis Shield Labs',
      role: 'Product Security Engineering Fellow',
      location: 'Austin, TX',
      type: 'New Grad',
      compensation: '$132,000 / yr',
      eligibility: '2026/2027 Graduates with web security & Python experience',
      requiredSkills: ['Application Security', 'Python', 'TypeScript & Node.js', 'Cloud IAM'],
      deadline: '2027-02-10',
      applyUrl: 'https://www.linkedin.com/jobs/',
      sourceNote: 'Curated Sample Career Board',
      track: 'Cybersecurity',
    },
    {
      id: 'job-5',
      company: 'Forma Studio',
      role: 'Product Design Intern – Design Systems',
      location: 'Remote (US/Canada)',
      type: 'Internship',
      compensation: '$42/hr',
      eligibility: 'Portfolio with 2+ shipped UI/UX case studies',
      requiredSkills: ['Design Systems', 'Figma', 'Prototyping', 'Accessibility'],
      deadline: '2027-01-19',
      applyUrl: 'https://www.linkedin.com/jobs/',
      sourceNote: 'Curated Sample Career Board',
      track: 'UI/UX Design',
    },
  ];
}

function buildDemoWorkspace(
  id: string,
  name: string,
  email: string,
  role: 'student' | 'admin'
): StudentWorkspace {
  const profile: StudentProfile = {
    id,
    name,
    email,
    role,
    avatarUrl: '/src/assets/images/avatar_student_alex_1796277829887.jpg',
    university: 'Pacific Institute of Technology',
    graduationYear: '2027',
    major: 'B.S. Computer Science',
    targetRole: 'AI/ML Engineering',
    bio: 'Junior CS student building reliable LLM evaluation pipelines, semantic search tools, and full-stack TypeScript web apps.',
    interests: [
      'Applied AI Systems',
      'Backend Architecture',
      'Developer Tooling',
      'Product Craft',
    ],
    workStyle: 'Deep builder who enjoys shipping end-to-end systems',
    weeklyHours: 14,
    learningStreakDays: 11,
    xp: 1480,
    badges: [
      {
        id: 'bdg-1',
        title: '7-Day Consistency Streak',
        description: 'Completed learning milestones 7 days in a row',
        earnedAt: '2026-11-24',
      },
      {
        id: 'bdg-2',
        title: 'First Production Repo',
        description: 'Published a documented full-stack AI project',
        earnedAt: '2026-11-12',
      },
      {
        id: 'bdg-3',
        title: 'Discovery Calibrated',
        description: 'Completed career compatibility assessment',
        earnedAt: '2026-11-02',
      },
    ],
    currentSkills: [
      { name: 'Python', level: 4, category: 'Languages' },
      { name: 'TypeScript & Node.js', level: 4, category: 'Full-Stack' },
      { name: 'Machine Learning', level: 3, category: 'AI Core' },
      { name: 'LLM Systems & RAG', level: 3, category: 'Applied AI' },
      { name: 'SQL & Data Modeling', level: 3, category: 'Data' },
      { name: 'PyTorch', level: 2, category: 'AI Frameworks' },
      { name: 'Algorithms & Data Structures', level: 3, category: 'CS Core' },
    ],
    discoveryResult: {
      topTrack: 'AI/ML Engineering',
      personalityArchetype: 'Systems-Oriented AI Builder',
      strengths: [
        'Strong bridge between full-stack product execution and ML foundations',
        'Rapid prototyping with Python and TypeScript APIs',
        'Analytical approach to debugging complex system bottlenecks',
      ],
      growthAreas: [
        'Deepen PyTorch model fine-tuning and evaluation benchmarks',
        'Practice distributed systems & latency optimization for interviews',
        'Quantify project metrics clearly on resume and GitHub READMEs',
      ],
      compatibilityScores: [
        {
          track: 'AI/ML Engineering',
          score: 93,
          reason:
            'Matches your Python + TypeScript full-stack skills and interest in applied AI tooling.',
          marketOutlook: 'High internship demand for RAG, evals, and agent orchestration.',
        },
        {
          track: 'Software Development',
          score: 88,
          reason:
            'Strong TypeScript, SQL, and API engineering foundations align directly with backend/platform roles.',
          marketOutlook: 'Broadest volume of summer internships and new-grad openings.',
        },
        {
          track: 'Data Science',
          score: 79,
          reason:
            'Solid Python and SQL base, though additional experimentation statistics will strengthen fit.',
          marketOutlook: 'Strong demand in fintech, cloud telemetry, and product analytics.',
        },
        {
          track: 'Cybersecurity',
          score: 68,
          reason:
            'Systems mindset transfers well; requires targeted AppSec and cloud IAM practice.',
          marketOutlook: 'Resilient hiring in AI security and cloud infrastructure hardening.',
        },
        {
          track: 'Product Management',
          score: 72,
          reason:
            'Clear product intuition; pair with user research case studies for APM tracks.',
          marketOutlook: 'Competitive technical APM cohorts favor builders who shipped apps.',
        },
        {
          track: 'Business Analytics',
          score: 64,
          reason:
            'SQL proficiency covers basics, though your engineering depth is underutilized here.',
          marketOutlook: 'Steady demand across operations and growth teams.',
        },
        {
          track: 'UI/UX Design',
          score: 58,
          reason:
            'Appreciates clean interfaces, though coding systems ranks higher than visual craft.',
          marketOutlook: 'Design Engineer hybrid roles reward React + UI polish.',
        },
      ],
      generatedAt: '2026-11-02T14:30:00.000Z',
    },
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  const milestones: RoadmapMilestone[] = [
    {
      id: 'ms-1',
      phase: 'Foundation',
      horizon: 'Daily',
      title: 'Python Vectorization & Linear Algebra Drill',
      description:
        'Master NumPy broadcasting, matrix factorizations, and cosine similarity implementations from scratch.',
      skills: ['Python', 'Linear Algebra'],
      status: 'completed',
      estimatedHours: 8,
      resources: [
        {
          label: 'NumPy Official Quickstart',
          url: 'https://numpy.org/doc/stable/user/quickstart.html',
          kind: 'Docs',
        },
      ],
      dueDate: 'Completed Nov 10',
    },
    {
      id: 'ms-2',
      phase: 'Foundation',
      horizon: 'Weekly',
      title: 'Classical ML & Cross-Validation Lab',
      description:
        'Implement logistic regression, gradient boosting, and k-fold validation pipelines on tabular datasets.',
      skills: ['Machine Learning', 'Scikit-Learn'],
      status: 'completed',
      estimatedHours: 12,
      resources: [
        {
          label: 'Scikit-Learn User Guide',
          url: 'https://scikit-learn.org/stable/user_guide.html',
          kind: 'Guide',
        },
      ],
      dueDate: 'Completed Nov 21',
    },
    {
      id: 'ms-3',
      phase: 'Core Engineering',
      horizon: 'Weekly',
      title: 'PyTorch Autograd & Transformer Attention Block',
      description:
        'Build a multi-head self-attention block in PyTorch and benchmark training throughput on synthetic sequences.',
      skills: ['PyTorch', 'Deep Learning'],
      status: 'in_progress',
      estimatedHours: 14,
      resources: [
        {
          label: 'PyTorch Tutorials',
          url: 'https://pytorch.org/tutorials/',
          kind: 'Lab',
        },
      ],
      dueDate: 'Dec 10, 2026',
    },
    {
      id: 'ms-4',
      phase: 'Applied Systems',
      horizon: 'Monthly',
      title: 'Ship Hybrid RAG Search Engine with Automated Evals',
      description:
        'Combine semantic vector indexing with BM25 reranking and build an evaluation suite measuring groundedness.',
      skills: ['LLM Systems & RAG', 'TypeScript & Node.js'],
      status: 'pending',
      estimatedHours: 20,
      resources: [
        {
          label: 'Gemini API Structured Output Guide',
          url: 'https://ai.google.dev/gemini-api/docs',
          kind: 'Docs',
        },
      ],
      dueDate: 'Dec 24, 2026',
    },
    {
      id: 'ms-5',
      phase: 'Applied Systems',
      horizon: 'Monthly',
      title: 'Containerize FastAPI Inference Service & Telemetry',
      description:
        'Deploy quantized inference endpoints with latency percentiles, caching, and structured request validation.',
      skills: ['Docker', 'API Design'],
      status: 'pending',
      estimatedHours: 10,
      resources: [
        {
          label: 'FastAPI Deployment Docs',
          url: 'https://fastapi.tiangolo.com/deployment/',
          kind: 'Docs',
        },
      ],
      dueDate: 'Jan 06, 2027',
    },
    {
      id: 'ms-6',
      phase: 'Interview Ready',
      horizon: 'Daily',
      title: 'Solve 35 Graph, Tree & DP Coding Problems',
      description:
        'Complete timed 30-minute practice sessions explaining time/space complexity aloud.',
      skills: ['Algorithms & Data Structures'],
      status: 'pending',
      estimatedHours: 24,
      resources: [
        {
          label: 'NeetCode Practice Roadmap',
          url: 'https://neetcode.io/roadmap',
          kind: 'Practice',
        },
      ],
      dueDate: 'Jan 15, 2027',
    },
  ];

  const projects: ProjectItem[] = [
    {
      id: 'prj-1',
      title: 'Semantica: Hybrid Paper & Code Search Engine',
      difficulty: 'Advanced',
      description:
        'Full-stack semantic search platform indexing 4,000+ arXiv ML papers with chunk citation highlighting and latency telemetry.',
      implementationSteps: [
        'Parse PDF abstracts and section trees into normalized JSON chunks',
        'Generate dense vector embeddings and hybrid BM25 inverted index',
        'Build TypeScript query router with reciprocal rank fusion',
        'Add evaluation harness measuring recall@5 and citation accuracy',
      ],
      technologies: ['Python', 'TypeScript', 'React', 'Vector Embeddings', 'PostgreSQL'],
      githubUrl: 'https://github.com/alexrivera-dev/semantica-rag',
      liveDemoUrl: 'https://semantica-demo.example.dev',
      imageUrl: '/src/assets/images/project_neural_search_1796277831536.jpg',
      status: 'completed',
      progressPercent: 100,
      aiFeedback:
        'Strong architectural clarity and measurable recall@5 evaluation. Add a latency breakdown benchmark table in the README to make systems depth stand out to ML platform recruiters.',
      track: 'AI/ML Engineering',
    },
    {
      id: 'prj-2',
      title: 'SentinelStream: Real-Time Anomaly & Fraud Guard',
      difficulty: 'Intermediate',
      description:
        'Streaming transaction anomaly classifier with sliding-window feature aggregation and explainable risk scores.',
      implementationSteps: [
        'Simulate burst event streams with realistic velocity and geo anomalies',
        'Compute rolling z-scores and isolation forest features in Python',
        'Expose real-time WebSocket alert feed to React analyst dashboard',
        'Document precision/recall tradeoffs at 1% false-positive threshold',
      ],
      technologies: ['Python', 'Scikit-Learn', 'FastAPI', 'React', 'WebSockets'],
      githubUrl: 'https://github.com/alexrivera-dev/sentinel-stream',
      liveDemoUrl: '',
      imageUrl: '/src/assets/images/project_fintech_guard_1796277831378.jpg',
      status: 'building',
      progressPercent: 70,
      track: 'AI/ML Engineering',
    },
    {
      id: 'prj-3',
      title: 'Atelier UI: Accessible Tokenized Component Kit',
      difficulty: 'Intermediate',
      description:
        'Zero-dependency WCAG AA accessible React component library with keyboard navigation primitives and theme tokens.',
      implementationSteps: [
        'Define semantic spacing, radius, and contrast token scale',
        'Implement focus-trap dialogs, comboboxes, and tabular data grids',
        'Write automated accessibility checks and interactive playground',
        'Publish bundled ESM package with interactive documentation',
      ],
      technologies: ['TypeScript', 'React', 'Tailwind CSS', 'ARIA'],
      githubUrl: 'https://github.com/alexrivera-dev/atelier-ui',
      liveDemoUrl: 'https://atelier-kit.example.dev',
      imageUrl: '/src/assets/images/project_ux_design_system_1796277829925.jpg',
      status: 'completed',
      progressPercent: 100,
      track: 'Software Development',
    },
  ];

  const identity: ProfessionalIdentity = {
    resumeHeadline: 'Junior Computer Science Student · AI Systems & Full-Stack Builder',
    resumeSummary:
      'Computer Science undergraduate (Class of 2027) specializing in applied LLM systems, retrieval pipelines, and TypeScript web applications. Built semantic search tooling indexing 4,000+ research papers with 91% citation precision.',
    experienceBullets: [
      'Engineered Semantica hybrid search engine combining dense embeddings and BM25 fusion, cutting query p95 latency from 640ms to 185ms.',
      'Undergraduate Research Assistant in NLP Lab: automated evaluation harness across 1,200 benchmark prompts using Python and PyTorch.',
      'Led 4-person campus hackathon team to Top-3 finish building real-time accessibility captioning web app in 36 hours.',
    ],
    educationLine:
      'B.S. in Computer Science · Pacific Institute of Technology · Expected May 2027 · GPA 3.84/4.0',
    githubUsername: 'octocat',
    githubTopLanguages: ['Python', 'TypeScript', 'SQL'],
    linkedinHeadline:
      'CS @ Pacific Tech (’27) | AI/ML & Full-Stack Engineering | Building Evaluated LLM & Search Systems',
    linkedinAbout:
      'I build practical AI systems and clean full-stack software. Currently focusing on retrieval-augmented generation, automated evaluation harnesses, and scalable TypeScript backends. Always excited to connect with engineering teams hiring Summer 2027 AI/SWE interns.',
    linkedinTips: [
      'Pin Semantica and SentinelStream in your LinkedIn Featured section with 1-sentence metric captions.',
      'Add Summer 2027 Internship availability clearly in the first line of your About section.',
    ],
    bioShort:
      'Alex Rivera is a Computer Science undergraduate focused on applied AI engineering, semantic search systems, and full-stack TypeScript applications.',
    bioPortfolio:
      'I am a systems-oriented AI builder studying Computer Science at Pacific Institute of Technology. My work sits at the intersection of retrieval-augmented ML pipelines and responsive web interfaces—turning research primitives into fast, evaluated developer tools.',
    portfolioHeadline: 'Engineering reliable AI systems from prototype to production.',
    portfolioTagline:
      'CS Undergraduate · Applied ML, Search Infrastructure & TypeScript Engineering',
    atsScore: 78,
    atsMatchedKeywords: ['Python', 'TypeScript', 'PyTorch', 'RAG', 'Evaluation'],
    atsMissingKeywords: ['Docker', 'Kubernetes', 'CI/CD', 'Distributed Systems'],
    atsSuggestions: [
      'Include containerization or deployment workflow experience on SentinelStream.',
      'Quantify dataset scale and accuracy gains in your second experience bullet.',
    ],
  };

  const applications: JobApplication[] = [
    {
      id: 'app-1',
      jobId: 'job-1',
      company: 'Veridian AI Systems',
      role: 'AI Engineering Intern (Summer 2027)',
      status: 'Preparing',
      updatedAt: '2026-12-01',
      notes: 'Targeting January deadline. Need to finish SentinelStream live demo first.',
      prepChecklist: [
        { id: 'c1', text: 'Tailor resume ATS keywords for RAG & PyTorch', done: true },
        { id: 'c2', text: 'Deploy SentinelStream demo & update README metrics', done: false },
        { id: 'c3', text: 'Complete 2 AI systems mock interview rounds', done: false },
      ],
    },
    {
      id: 'app-2',
      jobId: 'job-2',
      company: 'Northstar Cloud',
      role: 'Software Engineer Intern – Platform APIs',
      status: 'Applied',
      updatedAt: '2026-11-28',
      notes: 'Submitted online application with Semantica portfolio link.',
      prepChecklist: [
        { id: 'c4', text: 'Review TypeScript concurrency & API rate-limiting patterns', done: true },
        { id: 'c5', text: 'Solve 15 medium graph/tree problems', done: false },
      ],
    },
  ];

  const agentMessages: AgentMessage[] = [
    {
      id: 'msg-welcome',
      role: 'assistant',
      content:
        'Welcome back, Alex. Looking across your CareerOS graph: your AI/ML Engineering compatibility is 93%, you have completed 2 of 6 roadmap milestones, and SentinelStream is at 70%. Finishing your PyTorch Attention milestone and shipping SentinelStream’s live demo will put you in strong shape for the Veridian AI Summer Internship deadline on Jan 15.',
      timestamp: new Date().toISOString(),
      actions: [
        { label: 'Continue PyTorch Milestone', targetModule: 'roadmap' },
        { label: 'Finish SentinelStream Project', targetModule: 'build' },
        { label: 'Practice Veridian Mock Interview', targetModule: 'jobs' },
      ],
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'Hackathon Deadline Approaching',
      message: 'Global AI Agents & Systems Hackathon closes Dec 20.',
      category: 'Opportunity',
      read: false,
      createdAt: '2 hours ago',
      targetModule: 'opportunities',
    },
    {
      id: 'notif-2',
      title: 'ATS Keyword Gap Detected',
      message: 'Adding Docker & CI/CD proof boosts your Veridian AI match score.',
      category: 'Identity',
      read: false,
      createdAt: 'Yesterday',
      targetModule: 'identity',
    },
    {
      id: 'notif-3',
      title: '11-Day Learning Streak Active',
      message: 'Complete 1 quiz or milestone today to extend your streak to 12 days.',
      category: 'Roadmap',
      read: true,
      createdAt: '2 days ago',
      targetModule: 'learn',
    },
  ];

  const base = {
    profile,
    milestones,
    courses: buildDefaultCourses(),
    projects,
    opportunities: buildDefaultOpportunities(),
    identity,
    jobs: buildDefaultJobs(),
    applications,
    agentMessages,
    notifications,
    communityPosts: [],
  };

  const { metrics, nextBestMoves } = computeWorkspaceMetrics(base);
  return { ...base, metrics, nextBestMoves };
}

export function buildStarterWorkspace(
  id: string,
  name: string,
  email: string,
  targetRole: CareerTrack = 'Software Development'
): StudentWorkspace {
  const profile: StudentProfile = {
    id,
    name,
    email,
    role: 'student',
    avatarUrl: '/src/assets/images/avatar_student_alex_1796277829887.jpg',
    university: 'Your University',
    graduationYear: '2027',
    major: 'Computer Science & Engineering',
    targetRole,
    bio: 'Exploring high-growth tech paths, building practical projects, and preparing for upcoming internships.',
    interests: ['Software Systems', 'AI Applications', 'Problem Solving'],
    workStyle: 'Hands-on builder',
    weeklyHours: 10,
    learningStreakDays: 1,
    xp: 100,
    badges: [
      {
        id: 'bdg-start',
        title: 'CareerOS Initiated',
        description: 'Created your personal career operating system',
        earnedAt: new Date().toISOString().slice(0, 10),
      },
    ],
    currentSkills: [
      { name: 'Python', level: 2, category: 'Languages' },
      { name: 'Git & GitHub', level: 2, category: 'Tooling' },
    ],
    discoveryResult: null,
    onboardingCompleted: false,
    updatedAt: new Date().toISOString(),
  };

  const milestones: RoadmapMilestone[] = [
    {
      id: 'ms-init-1',
      phase: 'Foundation',
      horizon: 'Daily',
      title: 'Complete Career Discovery Assessment',
      description: 'Run the AI Discovery quiz to calibrate your career compatibility scores.',
      skills: ['Self-Assessment'],
      status: 'in_progress',
      estimatedHours: 1,
      resources: [],
      dueDate: 'This week',
    },
    {
      id: 'ms-init-2',
      phase: 'Core Engineering',
      horizon: 'Weekly',
      title: 'Build Core Language & Problem Solving Fluency',
      description: 'Complete foundational exercises and ship your first portfolio repository.',
      skills: ['Python', 'Git & GitHub'],
      status: 'pending',
      estimatedHours: 12,
      resources: [],
      dueDate: 'Next 2 weeks',
    },
  ];

  const base: Omit<StudentWorkspace, 'metrics' | 'nextBestMoves'> = {
    profile,
    milestones,
    courses: buildDefaultCourses().map((c) => ({
      ...c,
      progressPercent: 0,
      completed: false,
      certificateId: undefined,
    })),
    projects: [],
    opportunities: buildDefaultOpportunities().map((o) => ({
      ...o,
      bookmarked: false,
    })),
    identity: {
      resumeHeadline: `${name} · Aspiring ${targetRole}`,
      resumeSummary: '',
      experienceBullets: [],
      educationLine: 'University Undergraduate · Class of 2027',
      githubUsername: '',
      linkedinHeadline: '',
      linkedinAbout: '',
      linkedinTips: [],
      bioShort: '',
      bioPortfolio: '',
      portfolioHeadline: `${name} — Portfolio`,
      portfolioTagline: `Building toward ${targetRole}`,
      atsScore: null,
      atsMatchedKeywords: [],
      atsMissingKeywords: [],
      atsSuggestions: [],
    },
    jobs: buildDefaultJobs(),
    applications: [],
    agentMessages: [
      {
        id: 'msg-init',
        role: 'assistant',
        content: `Welcome to CareerOS, ${name}! Let's start with your Career Discovery assessment or generate your personalized ${targetRole} roadmap.`,
        timestamp: new Date().toISOString(),
        actions: [
          { label: 'Start Career Discovery', targetModule: 'discover' },
          { label: 'Generate My Roadmap', targetModule: 'roadmap' },
        ],
      },
    ],
    notifications: [
      {
        id: 'notif-welcome',
        title: 'Complete Your Onboarding',
        message: 'Take the 2-minute discovery quiz to unlock compatibility insights.',
        category: 'Agent',
        read: false,
        createdAt: 'Just now',
        targetModule: 'discover',
      },
    ],
    communityPosts: [],
  };

  const { metrics, nextBestMoves } = computeWorkspaceMetrics(base);
  return { ...base, metrics, nextBestMoves };
}

function createInitialStore(): StoreData {
  const demoId = 'user-demo-alex';
  const demoWorkspace = buildDemoWorkspace(
    demoId,
    'Alex Rivera',
    'alex@careeros.edu',
    'student'
  );

  const secondUserId = 'user-demo-maya';
  const mayaWorkspace = buildStarterWorkspace(
    secondUserId,
    'Maya Lin',
    'maya@careeros.edu',
    'UI/UX Design'
  );
  mayaWorkspace.profile.onboardingCompleted = true;
  mayaWorkspace.profile.learningStreakDays = 6;
  mayaWorkspace.profile.xp = 820;

  return {
    adminPasswordHash: null,
    users: {
      [demoId]: {
        id: demoId,
        email: 'alex@careeros.edu',
        passwordHash: hashPassword('careeros-demo-2026'),
        role: 'student',
        workspace: demoWorkspace,
      },
      [secondUserId]: {
        id: secondUserId,
        email: 'maya@careeros.edu',
        passwordHash: hashPassword('careeros-maya-2026'),
        role: 'student',
        workspace: mayaWorkspace,
      },
    },
    communityPosts: [
      {
        id: 'post-1',
        authorName: 'Alex Rivera',
        authorRole: 'AI/ML Engineering · Class of 2027',
        title: 'How I benchmarked my RAG project for internship interviews',
        body: 'Adding a 30-question evaluation harness with recall@5 and latency numbers turned my GitHub README from a generic demo into a real talking point during technical screens.',
        track: 'AI/ML Engineering',
        likes: 18,
        repliesCount: 4,
        createdAt: '2026-11-30',
      },
      {
        id: 'post-2',
        authorName: 'Maya Lin',
        authorRole: 'UI/UX Design · Class of 2027',
        title: 'Best free resources for learning tokenized Design Systems?',
        body: 'Looking for practical teardowns of spacing scales, dark-mode contrast ratios, and accessible keyboard navigation patterns.',
        track: 'UI/UX Design',
        likes: 12,
        repliesCount: 6,
        createdAt: '2026-12-01',
      },
      {
        id: 'post-3',
        authorName: 'Devon Patel',
        authorRole: 'Software Development · New Grad',
        title: 'Weekly NeetCode + Systems Design Accountability Thread',
        body: 'Drop your weekly milestone targets here! Aiming to finish 12 graph problems and 1 API rate-limiter design doc before Sunday.',
        track: 'Software Development',
        likes: 24,
        repliesCount: 9,
        createdAt: '2026-12-02',
      },
    ],
  };
}

let cachedStore: StoreData | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function loadStore(): StoreData {
  if (cachedStore) return cachedStore;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      cachedStore = JSON.parse(raw) as StoreData;
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to read store, initializing fresh store:', err);
  }
  cachedStore = createInitialStore();
  persistStoreSync(cachedStore);
  return cachedStore;
}

function persistStoreSync(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export async function saveStore(): Promise<void> {
  const store = loadStore();
  writeQueue = writeQueue.then(async () => {
    persistStoreSync(store);
  });
  await writeQueue;
}

export function getStore(): StoreData {
  return loadStore();
}

export function getUserWorkspace(userId: string): StudentWorkspace | null {
  const store = loadStore();
  const user = store.users[userId];
  if (!user) return null;
  const { metrics, nextBestMoves } = computeWorkspaceMetrics(user.workspace);
  user.workspace.metrics = metrics;
  user.workspace.nextBestMoves = nextBestMoves;
  user.workspace.communityPosts = store.communityPosts;
  return user.workspace;
}

export function findUserByEmail(email: string): StoredUserRecord | undefined {
  const store = loadStore();
  const normalized = email.trim().toLowerCase();
  return Object.values(store.users).find(
    (u) => u.email.toLowerCase() === normalized
  );
}
