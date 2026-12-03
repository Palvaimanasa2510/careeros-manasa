export type ModuleId =
  | 'dashboard'
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs'
  | 'agent'
  | 'community'
  | 'admin';

export type CareerTrack =
  | 'AI/ML Engineering'
  | 'Software Development'
  | 'Data Science'
  | 'Cybersecurity'
  | 'UI/UX Design'
  | 'Product Management'
  | 'Business Analytics';

export interface SkillItem {
  name: string;
  level: number; // 1 to 5
  category: string;
}

export interface DiscoveryResult {
  topTrack: CareerTrack;
  compatibilityScores: Array<{
    track: CareerTrack;
    score: number;
    reason: string;
    marketOutlook: string;
  }>;
  personalityArchetype: string;
  strengths: string[];
  growthAreas: string[];
  generatedAt: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  avatarUrl: string;
  university: string;
  graduationYear: string;
  major: string;
  targetRole: CareerTrack;
  bio: string;
  interests: string[];
  workStyle: string;
  weeklyHours: number;
  learningStreakDays: number;
  xp: number;
  badges: Array<{
    id: string;
    title: string;
    description: string;
    earnedAt: string;
  }>;
  currentSkills: SkillItem[];
  discoveryResult: DiscoveryResult | null;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: 'Foundation' | 'Core Engineering' | 'Applied Systems' | 'Interview Ready';
  horizon: 'Daily' | 'Weekly' | 'Monthly';
  title: string;
  description: string;
  skills: string[];
  status: 'completed' | 'in_progress' | 'pending';
  estimatedHours: number;
  resources: Array<{ label: string; url: string; kind: string }>;
  dueDate: string;
}

export interface CourseItem {
  id: string;
  title: string;
  provider: string;
  format: 'Course' | 'YouTube' | 'Challenge' | 'Exercise';
  isFree: boolean;
  duration: string;
  track: CareerTrack;
  targetSkill: string;
  url: string;
  progressPercent: number;
  completed: boolean;
  certificateId?: string;
  completedAt?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  implementationSteps: string[];
  technologies: string[];
  githubUrl: string;
  liveDemoUrl: string;
  imageUrl?: string;
  status: 'idea' | 'building' | 'completed';
  progressPercent: number;
  aiFeedback?: string;
  track: CareerTrack;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category:
    | 'Hackathon'
    | 'Competition'
    | 'Workshop'
    | 'Open Source'
    | 'Scholarship'
    | 'Community';
  deadline: string;
  eligibility: string;
  location: string;
  prizeOrBenefit: string;
  url: string;
  description: string;
  track: CareerTrack;
  bookmarked: boolean;
}

export interface ProfessionalIdentity {
  resumeHeadline: string;
  resumeSummary: string;
  experienceBullets: string[];
  educationLine: string;
  githubUsername: string;
  githubPublicRepos?: number;
  githubFollowers?: number;
  githubTopLanguages?: string[];
  githubAnalysis?: string;
  linkedinHeadline: string;
  linkedinAbout: string;
  linkedinTips: string[];
  bioShort: string;
  bioPortfolio: string;
  portfolioHeadline: string;
  portfolioTagline: string;
  atsScore: number | null;
  atsMatchedKeywords: string[];
  atsMissingKeywords: string[];
  atsSuggestions: string[];
}

export interface JobListing {
  id: string;
  company: string;
  role: string;
  location: string;
  type: 'Internship' | 'New Grad';
  compensation: string;
  eligibility: string;
  requiredSkills: string[];
  deadline: string;
  applyUrl: string;
  sourceNote: string;
  track: CareerTrack;
}

export interface JobApplication {
  id: string;
  jobId: string;
  company: string;
  role: string;
  status: 'Saved' | 'Preparing' | 'Applied' | 'Interviewing' | 'Offer';
  updatedAt: string;
  notes: string;
  prepChecklist: Array<{ id: string; text: string; done: boolean }>;
}

export interface AgentAction {
  label: string;
  targetModule: ModuleId;
  promptHint?: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actions?: AgentAction[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'Roadmap' | 'Opportunity' | 'Agent' | 'Identity';
  read: boolean;
  createdAt: string;
  targetModule: ModuleId;
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorRole: string;
  title: string;
  body: string;
  track: CareerTrack;
  likes: number;
  repliesCount: number;
  createdAt: string;
}

export interface NextBestMove {
  id: string;
  title: string;
  rationale: string;
  impactLabel: string;
  targetModule: ModuleId;
  ctaLabel: string;
}

export interface ComputedMetrics {
  careerReadinessScore: number;
  roadmapProgressPercent: number;
  completedMilestones: number;
  totalMilestones: number;
  completedCourses: number;
  completedProjects: number;
  skillsCount: number;
  personalBrandingScore: number;
  bookmarkedOpportunities: number;
  activeApplications: number;
}

export interface StudentWorkspace {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  courses: CourseItem[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  identity: ProfessionalIdentity;
  jobs: JobListing[];
  applications: JobApplication[];
  agentMessages: AgentMessage[];
  notifications: NotificationItem[];
  communityPosts: CommunityPost[];
  metrics: ComputedMetrics;
  nextBestMoves: NextBestMove[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MockInterviewEvaluation {
  reply: string;
  feedback: string;
  score: number;
  strengths: string[];
  improvements: string[];
  nextQuestion: string;
}
