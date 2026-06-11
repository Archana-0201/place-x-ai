export interface UserProfile {
  userId: string;
  email: string;
  displayName: string;
  createdAt: string;
  learningPreferences: {
    pace: "slow" | "medium" | "fast";
    style: "visual" | "textual" | "interactive";
    interests: string;
  };
  streakCount: number;
  lastActiveAt: string;
}

export interface StudentPlacementProfile {
  userId: string;
  branch: string;
  cgpa: number;
  expectedGraduation: string;
  dreamRole: string;
  dreamCompanies: string[];
  currentDsaLevel: "Beginner" | "Intermediate" | "Advanced";
  programmingLanguages: string[];
  projects: string;
  certifications: string;
  dailyAvailableHours: number;
  placementTimeline: string;
  leetcodeProfile?: string;
  githubProfile?: string;
  createdAt: string;
}

export interface DigitalTwin {
  userId: string;
  strengths: string[];
  weaknesses: string[];
  riskAreas: string[];
  stats: {
    leetcodeSolved: number;
    accuracy: number;
    aptitudeScore: "Weak" | "Medium" | "Strong";
    dbmsScore: "Weak" | "Medium" | "Strong";
  };
  updatedAt: string;
}

export interface DailyTask {
  taskId: string;
  userId: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface CompanyReadiness {
  company: string;
  readiness: number; // 0 - 100
  explanation: string;
}

export interface PlacementRisk {
  userId: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  reasons: string[];
  daysRemaining: number;
  updatedAt: string;
}

// Deprecated types kept for usePersistence.ts compilation compatibility
export interface StudyMaterial {
  materialId: string;
  userId: string;
  title: string;
  content: string;
  charCount: number;
  createdAt: string;
  fileData?: string;
  mimeType?: string;
}

export interface Summary {
  summaryId: string;
  materialId: string;
  userId: string;
  markdown: string;
  createdAt: string;
}

export interface Flashcard {
  cardId: string;
  materialId: string;
  userId: string;
  front: string;
  back: string;
  mnemonic?: string;
}

export interface QuizQuestion {
  id: string;
  questionText: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface Quiz {
  quizId: string;
  materialId: string;
  userId: string;
  title: string;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface QuizAttempt {
  attemptId: string;
  quizId: string;
  userId: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  answers: number[];
  completedAt: string;
}

export interface LearningRecommendation {
  recId: string;
  userId: string;
  focusAreas: string[];
  suggestedActions: string[];
  reasoning: string;
  createdAt: string;
}
