import { GoogleGenAI, Type } from '@google/genai';
import type {
  AgentAction,
  AgentMessage,
  CareerTrack,
  DiscoveryResult,
  MockInterviewEvaluation,
  ModuleId,
  ProjectItem,
  QuizQuestion,
  RoadmapMilestone,
  StudentProfile,
  StudentWorkspace,
} from '../src/types/careeros.ts';

const MODEL = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeJsonParse<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error(fallbackMsg);
  }
}

export async function analyzeCareerDiscoveryAI(input: {
  profile: StudentProfile;
  interests: string[];
  workStyle: string;
  favoriteProblems: string;
  codingComfort: string;
  designInterest: string;
}): Promise<DiscoveryResult> {
  const ai = getClient();
  const prompt = `Analyze this student's career profile and questionnaire responses to calculate compatibility across 7 career tracks:
"AI/ML Engineering", "Software Development", "Data Science", "Cybersecurity", "UI/UX Design", "Product Management", "Business Analytics".

Student context:
- Name: ${input.profile.name}
- Major: ${input.profile.major}
- Graduation Year: ${input.profile.graduationYear}
- Current Skills: ${input.profile.currentSkills.map((s) => `${s.name} (${s.level}/5)`).join(', ') || 'Beginner'}
- Interests: ${input.interests.join(', ')}
- Preferred Work Style: ${input.workStyle}
- Problems they enjoy solving: ${input.favoriteProblems}
- Coding & Systems Comfort: ${input.codingComfort}
- Visual/Product Craft Interest: ${input.designInterest}

Return realistic, well-differentiated compatibility scores (0-100), concrete reasons tied to their background, and brief market outlook for each of the 7 tracks.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a pragmatic university career strategist. Be specific, honest, and grounded in the student inputs.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topTrack: { type: Type.STRING },
          personalityArchetype: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          growthAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
          compatibilityScores: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                track: { type: Type.STRING },
                score: { type: Type.INTEGER },
                reason: { type: Type.STRING },
                marketOutlook: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const parsed = safeJsonParse<Omit<DiscoveryResult, 'generatedAt'>>(
    response.text,
    'Failed to parse AI career discovery response.'
  );

  return {
    ...parsed,
    generatedAt: new Date().toISOString(),
  };
}

export async function generateRoadmapAI(input: {
  profile: StudentProfile;
  targetRole: CareerTrack;
  weeklyHours: number;
}): Promise<RoadmapMilestone[]> {
  const ai = getClient();
  const prompt = `Generate a structured, practical 8-milestone career roadmap for a college student aiming for "${input.targetRole}" with ${input.weeklyHours} hours/week available.
Current skills: ${input.profile.currentSkills.map((s) => `${s.name} (${s.level}/5)`).join(', ') || 'Introductory programming'}.
Include a balanced mix of phases ("Foundation", "Core Engineering", "Applied Systems", "Interview Ready") and horizons ("Daily", "Weekly", "Monthly").
Each milestone should include 1-2 realistic learning resource titles and valid HTTPS documentation/course URLs (e.g., official docs, MIT OCW, freeCodeCamp, roadmap.sh).`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction:
        'You are an engineering career architect creating actionable milestone roadmaps for students.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.STRING },
                horizon: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedHours: { type: Type.INTEGER },
                dueDate: { type: Type.STRING },
                resources: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      url: { type: Type.STRING },
                      kind: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const parsed = safeJsonParse<{
    milestones: Array<Omit<RoadmapMilestone, 'id' | 'status'>>;
  }>(response.text, 'Failed to parse roadmap response.');

  const validPhases = new Set([
    'Foundation',
    'Core Engineering',
    'Applied Systems',
    'Interview Ready',
  ]);
  const validHorizons = new Set(['Daily', 'Weekly', 'Monthly']);

  return (parsed.milestones || []).slice(0, 10).map((m, idx) => ({
    id: `ms-ai-${Date.now()}-${idx}`,
    phase: validPhases.has(m.phase)
      ? (m.phase as RoadmapMilestone['phase'])
      : 'Core Engineering',
    horizon: validHorizons.has(m.horizon)
      ? (m.horizon as RoadmapMilestone['horizon'])
      : 'Weekly',
    title: m.title,
    description: m.description,
    skills: m.skills || [],
    status: idx === 0 ? 'in_progress' : 'pending',
    estimatedHours: Number(m.estimatedHours) || 8,
    resources: m.resources || [],
    dueDate: m.dueDate || 'Next 2 weeks',
  }));
}

export async function generateSkillQuizAI(input: {
  skill: string;
  targetRole: CareerTrack;
}): Promise<QuizQuestion[]> {
  const ai = getClient();
  const prompt = `Create 4 practical, interview-caliber multiple-choice questions testing "${input.skill}" for a student targeting "${input.targetRole}".
Each question must have 4 options, 1 correctIndex (0-3), and a concise 1-2 sentence explanation.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const parsed = safeJsonParse<{
    questions: Array<Omit<QuizQuestion, 'id'>>;
  }>(response.text, 'Failed to generate skill quiz.');

  return (parsed.questions || []).map((q, idx) => ({
    id: `q-${Date.now()}-${idx}`,
    question: q.question,
    options: (q.options || []).slice(0, 4),
    correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
    explanation: q.explanation,
  }));
}

export async function generateProjectIdeasAI(input: {
  track: CareerTrack;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  skills: string[];
}): Promise<
  Array<{
    title: string;
    description: string;
    technologies: string[];
    implementationSteps: string[];
  }>
> {
  const ai = getClient();
  const prompt = `Generate 3 distinct, portfolio-worthy "${input.difficulty}" project ideas for a student pursuing "${input.track}".
Their current skills include: ${input.skills.join(', ') || 'General CS'}.
Make them concrete, demonstrable on GitHub, and include 4 clear implementation steps per project.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ideas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                implementationSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    },
  });

  const parsed = safeJsonParse<{
    ideas: Array<{
      title: string;
      description: string;
      technologies: string[];
      implementationSteps: string[];
    }>;
  }>(response.text, 'Failed to generate project ideas.');

  return parsed.ideas || [];
}

export async function reviewProjectAI(input: {
  project: ProjectItem;
  targetRole: CareerTrack;
}): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Review this student portfolio project for a "${input.targetRole}" role and provide specific architectural feedback, 2 portfolio storytelling improvements, and 1 technical stretch goal:
Title: ${input.project.title}
Difficulty: ${input.project.difficulty}
Technologies: ${input.project.technologies.join(', ')}
Description: ${input.project.description}
GitHub: ${input.project.githubUrl || 'Not linked yet'}
Live Demo: ${input.project.liveDemoUrl || 'Not deployed yet'}`,
    config: {
      systemInstruction:
        'Give concise, actionable engineering mentor feedback in clean paragraphs and bullet points without markdown clutter.',
    },
  });
  return response.text?.trim() || 'Unable to generate feedback right now.';
}

export async function analyzeAtsResumeAI(input: {
  workspace: StudentWorkspace;
  jobDescription: string;
}): Promise<{
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  improvedSummary: string;
}> {
  const ai = getClient();
  const { profile, identity, projects } = input.workspace;
  const prompt = `Evaluate this student's resume against the target role (${profile.targetRole}) and job description below.
Student Resume Headline: ${identity.resumeHeadline}
Summary: ${identity.resumeSummary}
Skills: ${profile.currentSkills.map((s) => s.name).join(', ')}
Experience Bullets: ${identity.experienceBullets.join(' | ')}
Projects: ${projects.map((p) => `${p.title} (${p.technologies.join(', ')})`).join(' | ')}

Target Job Description / Role Requirements:
${input.jobDescription || `Entry-level / Internship ${profile.targetRole} role requiring strong fundamentals, shipped projects, and measurable impact.`}

Return an honest ATS match score (0-100), matched keywords, missing keywords, 4 concrete resume improvements, and a sharper 2-sentence summary.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          atsScore: { type: Type.INTEGER },
          matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvedSummary: { type: Type.STRING },
        },
      },
    },
  });

  return safeJsonParse(response.text, 'Failed to analyze resume.');
}

export async function optimizeLinkedInAI(input: {
  profile: StudentProfile;
  projects: ProjectItem[];
}): Promise<{
  linkedinHeadline: string;
  linkedinAbout: string;
  linkedinTips: string[];
}> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Optimize LinkedIn presence for:
Name: ${input.profile.name}
Major: ${input.profile.major} (${input.profile.graduationYear})
Target Role: ${input.profile.targetRole}
Skills: ${input.profile.currentSkills.map((s) => s.name).join(', ')}
Projects: ${input.projects.map((p) => p.title).join(', ')}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          linkedinHeadline: { type: Type.STRING },
          linkedinAbout: { type: Type.STRING },
          linkedinTips: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return safeJsonParse(response.text, 'Failed to optimize LinkedIn profile.');
}

export async function generateBiosAI(input: {
  profile: StudentProfile;
  projects: ProjectItem[];
}): Promise<{
  bioShort: string;
  bioPortfolio: string;
  portfolioHeadline: string;
  portfolioTagline: string;
}> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Write crisp personal branding copy for a student:
Name: ${input.profile.name}
University: ${input.profile.university}
Major: ${input.profile.major}
Target Role: ${input.profile.targetRole}
Top Skills: ${input.profile.currentSkills.slice(0, 6).map((s) => s.name).join(', ')}
Featured Projects: ${input.projects.slice(0, 3).map((p) => p.title).join(', ')}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          bioShort: { type: Type.STRING },
          bioPortfolio: { type: Type.STRING },
          portfolioHeadline: { type: Type.STRING },
          portfolioTagline: { type: Type.STRING },
        },
      },
    },
  });

  return safeJsonParse(response.text, 'Failed to generate professional bios.');
}

export async function analyzeGitHubProfileAI(input: {
  username: string;
  targetRole: CareerTrack;
  publicRepos?: number;
  followers?: number;
  topLanguages?: string[];
  recentRepos?: string[];
}): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Provide a sharp GitHub profile audit for "${input.username}" targeting "${input.targetRole}".
Observed stats:
- Public Repositories: ${input.publicRepos ?? 'Unknown'}
- Followers: ${input.followers ?? 'Unknown'}
- Top Languages: ${input.topLanguages?.join(', ') || 'Not specified'}
- Recent Repositories: ${input.recentRepos?.join(', ') || 'Not specified'}

Give 4 concrete recommendations covering pinned repositories, README quality, commit storytelling, and missing proof-of-work projects.`,
  });
  return response.text?.trim() || 'Unable to analyze GitHub profile.';
}

export async function runMockInterviewAI(input: {
  role: string;
  mode: 'Technical' | 'HR' | 'Coding';
  targetTrack: CareerTrack;
  history: Array<{ role: 'interviewer' | 'candidate'; content: string }>;
  candidateAnswer?: string;
}): Promise<MockInterviewEvaluation> {
  const ai = getClient();
  const conversationText = input.history
    .map((t) => `${t.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${t.content}`)
    .join('\n');

  const prompt = input.candidateAnswer
    ? `Role: ${input.role} (${input.targetTrack}) | Interview Mode: ${input.mode}
Transcript so far:
${conversationText}

Latest Candidate Answer:
${input.candidateAnswer}

Evaluate the candidate's latest answer (score 1-10), provide crisp feedback, list 2 strengths and 2 improvements, and ask the next realistic follow-up interview question.`
    : `Start a realistic ${input.mode} mock interview for a student interviewing for "${input.role}" (${input.targetTrack}). Ask the opening question directly with clear expectations.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a senior hiring panelist conducting a constructive, realistic university internship/new-grad interview.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          feedback: { type: Type.STRING },
          score: { type: Type.INTEGER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          nextQuestion: { type: Type.STRING },
        },
      },
    },
  });

  return safeJsonParse(response.text, 'Failed to process mock interview.');
}

export async function runCareerAgentAI(input: {
  workspace: StudentWorkspace;
  message: string;
  history: AgentMessage[];
}): Promise<{ reply: string; actions: AgentAction[] }> {
  const ai = getClient();
  const { profile, metrics, milestones, projects, courses, opportunities, applications, identity } =
    input.workspace;

  const pendingMilestones = milestones
    .filter((m) => m.status !== 'completed')
    .slice(0, 4)
    .map((m) => `${m.title} (${m.phase})`)
    .join('; ');

  const recentChat = input.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'CareerOS Agent'}: ${m.content}`)
    .join('\n');

  const systemSnapshot = `LIVE STUDENT CAREER GRAPH:
- Student: ${profile.name} (${profile.major}, Class of ${profile.graduationYear}, ${profile.university})
- Current Career Goal: ${profile.targetRole}
- Career Readiness Score: ${metrics.careerReadinessScore}%
- Roadmap Progress: ${metrics.completedMilestones}/${metrics.totalMilestones} milestones (${metrics.roadmapProgressPercent}%)
- Pending Milestones: ${pendingMilestones || 'None'}
- Current Skills: ${profile.currentSkills.map((s) => `${s.name} (${s.level}/5)`).join(', ')}
- Completed Courses: ${metrics.completedCourses}/${courses.length}
- Portfolio Projects: ${projects.map((p) => `${p.title} [${p.status}]`).join('; ')}
- Bookmarked Opportunities: ${opportunities.filter((o) => o.bookmarked).map((o) => o.title).join('; ') || 'None'}
- Personal Branding / ATS Score: ${metrics.personalBrandingScore}% (ATS: ${identity.atsScore ?? 'Not analyzed yet'})
- Active Job Applications: ${applications.map((a) => `${a.company} ${a.role} [${a.status}]`).join('; ') || 'None'}`;

  const prompt = `${systemSnapshot}

Recent conversation:
${recentChat || 'No prior messages.'}

Student message:
"${input.message}"

Respond as CareerOS's connected AI Career Agent. Reference the student's actual data above (never generic advice), connect across relevant modules (Discover, Roadmap, Learn, Build, Opportunities, Identity, Internships & Jobs), and suggest 2-3 deep-link action buttons with valid targetModule values from: "dashboard", "discover", "roadmap", "learn", "build", "opportunities", "identity", "jobs".`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the CareerOS AI Career Agent—a unified 24/7 personal career mentor who sees the student’s entire career operating system and gives concrete, ordered, actionable guidance.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          actions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                targetModule: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const parsed = safeJsonParse<{
    reply: string;
    actions: Array<{ label: string; targetModule: string }>;
  }>(response.text, 'Failed to get response from CareerOS Agent.');

  const validModules = new Set<ModuleId>([
    'dashboard',
    'discover',
    'roadmap',
    'learn',
    'build',
    'opportunities',
    'identity',
    'jobs',
    'community',
  ]);

  return {
    reply: parsed.reply,
    actions: (parsed.actions || [])
      .filter((a) => validModules.has(a.targetModule as ModuleId))
      .slice(0, 3)
      .map((a) => ({
        label: a.label,
        targetModule: a.targetModule as ModuleId,
      })),
  };
}
