import type {
  AgentMessage,
  CareerTrack,
  CommunityPost,
  CourseItem,
  DiscoveryResult,
  JobApplication,
  MockInterviewEvaluation,
  OpportunityItem,
  ProjectItem,
  QuizQuestion,
  RoadmapMilestone,
  StudentProfile,
  StudentWorkspace,
} from '../types/careeros';

// Session token held strictly in memory (never localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  loginDemo: () =>
    apiFetch<{ token: string; workspace: StudentWorkspace; role: 'student' | 'admin' }>(
      '/api/auth/demo',
      { method: 'POST' }
    ),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    targetRole: CareerTrack;
    university?: string;
    major?: string;
    graduationYear?: string;
  }) =>
    apiFetch<{ token: string; workspace: StudentWorkspace; role: 'student' | 'admin' }>(
      '/api/auth/register',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; workspace: StudentWorkspace; role: 'student' | 'admin' }>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  // Admin
  adminStatus: () =>
    apiFetch<{ configured: boolean; needsClaim: boolean }>('/api/admin/status'),
  adminClaim: (passcode: string) =>
    apiFetch<{ token: string; role: 'admin' }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  adminLogin: (passcode: string) =>
    apiFetch<{ token: string; role: 'admin' }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  adminOverview: () =>
    apiFetch<{
      totalStudents: number;
      avgReadiness: number;
      trackCounts: Record<string, number>;
      students: Array<{
        id: string;
        name: string;
        email: string;
        university: string;
        major: string;
        targetRole: CareerTrack;
        readinessScore: number;
        roadmapProgress: number;
        completedProjects: number;
        streakDays: number;
      }>;
      communityPostsCount: number;
    }>('/api/admin/overview'),

  // Workspace
  getWorkspace: () => apiFetch<{ workspace: StudentWorkspace }>('/api/workspace'),
  updateProfile: (patch: Partial<StudentProfile>) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  // Module 1: Discover
  analyzeDiscovery: (payload: {
    interests: string[];
    workStyle: string;
    favoriteProblems: string;
    codingComfort: string;
    designInterest: string;
  }) =>
    apiFetch<{ discovery: DiscoveryResult; workspace: StudentWorkspace }>(
      '/api/discover/analyze',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  // Module 2: Roadmap
  generateRoadmap: (payload: { targetRole: CareerTrack; weeklyHours: number }) =>
    apiFetch<{ milestones: RoadmapMilestone[]; workspace: StudentWorkspace }>(
      '/api/roadmap/generate',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  updateMilestone: (
    id: string,
    patch: Partial<Pick<RoadmapMilestone, 'status' | 'title'>>
  ) =>
    apiFetch<{ workspace: StudentWorkspace }>(`/api/roadmap/milestones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  addMilestone: (payload: {
    title: string;
    description: string;
    phase: RoadmapMilestone['phase'];
    horizon: RoadmapMilestone['horizon'];
    estimatedHours: number;
    skills: string[];
  }) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/roadmap/milestones', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Module 3: Learn
  updateCourse: (
    id: string,
    patch: Partial<Pick<CourseItem, 'progressPercent' | 'completed'>>
  ) =>
    apiFetch<{ course: CourseItem; workspace: StudentWorkspace }>(
      `/api/learn/courses/${id}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    ),
  generateQuiz: (skill: string) =>
    apiFetch<{ questions: QuizQuestion[] }>('/api/learn/quiz', {
      method: 'POST',
      body: JSON.stringify({ skill }),
    }),
  completeQuiz: (score: number) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/learn/quiz/complete', {
      method: 'POST',
      body: JSON.stringify({ score }),
    }),

  // Module 4: Build
  generateProjectIdeas: (payload: {
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    track: CareerTrack;
  }) =>
    apiFetch<{
      ideas: Array<{
        title: string;
        description: string;
        technologies: string[];
        implementationSteps: string[];
      }>;
    }>('/api/projects/ideas', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createProject: (payload: Partial<ProjectItem>) =>
    apiFetch<{ project: ProjectItem; workspace: StudentWorkspace }>(
      '/api/projects',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  updateProject: (id: string, patch: Partial<ProjectItem>) =>
    apiFetch<{ project: ProjectItem; workspace: StudentWorkspace }>(
      `/api/projects/${id}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    ),
  requestProjectFeedback: (id: string) =>
    apiFetch<{ feedback: string; workspace: StudentWorkspace }>(
      `/api/projects/${id}/feedback`,
      { method: 'POST' }
    ),

  // Module 5: Opportunities
  toggleBookmarkOpportunity: (id: string) =>
    apiFetch<{ opportunity: OpportunityItem; workspace: StudentWorkspace }>(
      `/api/opportunities/${id}/bookmark`,
      { method: 'PATCH' }
    ),
  createOpportunity: (payload: Partial<OpportunityItem>) =>
    apiFetch<{ opportunity: OpportunityItem }>('/api/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Module 6: Identity
  updateIdentity: (patch: Record<string, unknown>) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/identity', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  analyzeAts: (jobDescription: string) =>
    apiFetch<{
      result: {
        atsScore: number;
        matchedKeywords: string[];
        missingKeywords: string[];
        suggestions: string[];
        improvedSummary: string;
      };
      workspace: StudentWorkspace;
    }>('/api/identity/analyze-ats', {
      method: 'POST',
      body: JSON.stringify({ jobDescription }),
    }),
  optimizeLinkedIn: () =>
    apiFetch<{
      result: {
        linkedinHeadline: string;
        linkedinAbout: string;
        linkedinTips: string[];
      };
      workspace: StudentWorkspace;
    }>('/api/identity/optimize-linkedin', { method: 'POST' }),
  generateBios: () =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/identity/generate-bio', {
      method: 'POST',
    }),
  analyzeGitHub: (username: string) =>
    apiFetch<{ analysis: string; workspace: StudentWorkspace }>(
      '/api/identity/analyze-github',
      { method: 'POST', body: JSON.stringify({ username }) }
    ),

  // Module 7: Jobs
  saveApplication: (payload: {
    jobId?: string;
    company: string;
    role: string;
    status?: JobApplication['status'];
    notes?: string;
  }) =>
    apiFetch<{ application: JobApplication; workspace: StudentWorkspace }>(
      '/api/jobs/applications',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  updateApplication: (id: string, patch: Partial<JobApplication>) =>
    apiFetch<{ application: JobApplication; workspace: StudentWorkspace }>(
      `/api/jobs/applications/${id}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    ),
  runMockInterview: (payload: {
    role: string;
    mode: 'Technical' | 'HR' | 'Coding';
    history: Array<{ role: 'interviewer' | 'candidate'; content: string }>;
    candidateAnswer?: string;
  }) =>
    apiFetch<{
      evaluation: MockInterviewEvaluation;
      workspace: StudentWorkspace;
    }>('/api/jobs/mock-interview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Module 8: AI Career Agent
  chatWithAgent: (message: string) =>
    apiFetch<{ message: AgentMessage; workspace: StudentWorkspace }>(
      '/api/agent/chat',
      { method: 'POST', body: JSON.stringify({ message }) }
    ),
  clearAgentHistory: () =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/agent/history', {
      method: 'DELETE',
    }),

  // Notifications & Community
  markNotificationsRead: () =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/notifications/read-all', {
      method: 'PATCH',
    }),
  createCommunityPost: (payload: {
    title: string;
    body: string;
    track: CareerTrack;
  }) =>
    apiFetch<{ post: CommunityPost; workspace: StudentWorkspace }>(
      '/api/community/posts',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  likeCommunityPost: (id: string) =>
    apiFetch<{ post: CommunityPost; workspace: StudentWorkspace }>(
      `/api/community/posts/${id}/like`,
      { method: 'POST' }
    ),
};
