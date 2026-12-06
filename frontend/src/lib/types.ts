// Types mirror the backend DTOs (cuq_assessment_tool_backend/src/app/modules/**/dtos).

export type StudyDesignType = 'simple' | 'comparative';
export type StudyLanguage = 'EN' | 'PT-BR';

export type AgeGroup = '18-24' | '25-34' | '35-44' | '45-54' | '55-64' | '65+';
export type ChatbotExperience =
  | 'never'
  | 'once_or_few_times'
  | 'occasionally'
  | 'frequently'
  | 'daily';

export interface User {
  name: string;
  gender: string;
  birthDate: string;
  isAdmin: boolean;
  email: string;
}

export interface Chatbot {
  id: number;
  name: string;
  description: string;
  url: string;
}

export interface Study {
  id: number;
  sharePath: string;
  title: string;
  description: string;
  objective: string;
  consentTerm: string;
  designType: StudyDesignType;
  language: StudyLanguage;
  randomizeItems: boolean;
  collectDemographics: boolean;
  chatbots: Chatbot[];
}

export interface StudyInput {
  title: string;
  description: string;
  objective: string;
  consentTerm: string;
  designType: StudyDesignType;
  language: StudyLanguage;
  chatbots: { id: number }[];
  randomizeItems: boolean;
  collectDemographics: boolean;
}

export interface LoginTokens {
  jwt: string;
  refresh_token: string;
}

export interface RegisterInput {
  name: string;
  gender: string;
  birthDate: string;
  email: string;
  password: string;
}

export interface PublicStudy {
  title: string;
  description: string;
  objective: string;
  consentTerm: string;
  designType: StudyDesignType;
  language: StudyLanguage;
  collectDemographics: boolean;
  chatbots: Chatbot[];
  demographicOptions?: {
    ageGroups: AgeGroup[];
    chatbotExperience: { value: ChatbotExperience; label: string }[];
  };
}

export interface ParticipantSession {
  participantToken: string;
  studyId: number;
  consentAcceptedAt: string;
  chatbotOrder: Chatbot[];
}

export interface ParticipantProgress {
  studyId: number;
  chatbotOrder: Chatbot[];
  completedChatbotIds: number[];
  currentChatbot: Chatbot | null;
  isComplete: boolean;
}

export interface CuqQuestion {
  id: number;
  text: string;
  options: { value: number; label: string }[];
}

export interface CuqQuestionnaire {
  studyId: number;
  chatbot: Chatbot;
  questions: CuqQuestion[];
}

export interface CuqResult {
  assessmentId: number;
  studyId: number;
  chatbotId: number;
  score: number;
  points: number;
  positiveScore: number;
  negativeScore: number;
  submittedAt: string;
  isComplete: boolean;
  nextChatbot: Chatbot | null;
}

export interface QuestionStatistics {
  questionId: number;
  question: string;
  meanAnswer: number | null;
  meanContribution: number | null;
}

export interface ChatbotResults {
  chatbotId: number;
  chatbotName: string;
  assessmentCount: number;
  meanScore: number | null;
  medianScore: number | null;
  sampleStandardDeviation: number | null;
  confidenceInterval: {
    confidenceLevel: number;
    lower: number | null;
    upper: number | null;
  };
  scoreDistribution: { score: number; count: number }[];
  questionStatistics: QuestionStatistics[];
}

export interface StudyResults {
  studyId: number;
  studyTitle: string;
  designType: StudyDesignType;
  language: StudyLanguage;
  participantCount: number;
  completedParticipantCount: number;
  demographics: {
    ageGroups: { value: string; count: number }[];
    chatbotExperience: { value: string; count: number }[];
  } | null;
  chatbots: ChatbotResults[];
}
