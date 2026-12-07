import type {
  Chatbot,
  CuqQuestionnaire,
  CuqResult,
  LoginTokens,
  ParticipantProgress,
  ParticipantSession,
  PublicStudy,
  RegisterInput,
  Study,
  StudyInput,
  StudyResults,
  User,
  AgeGroup,
  ChatbotExperience,
} from './types';

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:3000/cuq_assessment_tool_backend'
).replace(/\/+$/, '');

/** Error carrying the HTTP status and the backend's message. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ---------- researcher tokens ----------

const ACCESS_KEY = 'cuq.access';
const REFRESH_KEY = 'cuq.refresh';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const tokenStore = {
  get access() {
    return read(ACCESS_KEY);
  },
  get refresh() {
    return read(REFRESH_KEY);
  },
  set(tokens: LoginTokens) {
    try {
      window.localStorage.setItem(ACCESS_KEY, tokens.jwt);
      window.localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
    } catch {
      /* storage unavailable: the session lasts for this page only */
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(ACCESS_KEY);
      window.localStorage.removeItem(REFRESH_KEY);
    } catch {
      /* ignore */
    }
  },
};

/** Called when the session can no longer be refreshed. */
let onSessionExpired: () => void = () => {};
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

// ---------- low-level request ----------

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
}

async function parseError(response: Response): Promise<ApiError> {
  let message = response.statusText || 'Unexpected error';
  try {
    const data = await response.json();
    if (typeof data?.message === 'string') message = data.message;
    else if (Array.isArray(data?.message)) message = data.message.join(', ');
  } catch {
    /* body was not JSON */
  }
  return new ApiError(response.status, message);
}

async function send(path: string, options: RequestOptions, token?: string | null) {
  const headers: Record<string, string> = { ...options.headers };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    return await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Network error');
  }
}

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refresh = tokenStore.refresh;
  if (!refresh) return false;
  refreshing ??= (async () => {
    try {
      const response = await send('/session/refresh', {
        method: 'POST',
        headers: { 'refresh-token': refresh },
      });
      if (!response.ok) return false;
      tokenStore.set((await response.json()) as LoginTokens);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Sends a request; authenticated calls refresh the access token once on 401. */
async function raw(path: string, options: RequestOptions = {}): Promise<Response> {
  const auth = options.auth ?? true;
  let response = await send(path, options, auth ? tokenStore.access : null);
  if (auth && response.status === 401) {
    if (await refreshTokens()) {
      response = await send(path, options, tokenStore.access);
    }
    if (response.status === 401) {
      tokenStore.clear();
      onSessionExpired();
    }
  }
  if (!response.ok) throw await parseError(response);
  return response;
}

async function json<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await raw(path, options);
  return (await response.json()) as T;
}

// ---------- researcher API ----------

export const api = {
  login: (email: string, password: string) =>
    json<LoginTokens>('/session/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    }),
  register: (input: RegisterInput) =>
    json<{ user: User }>('/session/register', {
      method: 'POST',
      body: input,
      auth: false,
    }),

  forgotPassword: (email: string, language: 'pt' | 'en') =>
    json<{ message: string }>('/session/forgot-password', {
      method: 'POST',
      body: { email, language },
      auth: false,
    }),
  resetPassword: (token: string, password: string) =>
    json<{ message: string }>('/session/reset-password', {
      method: 'POST',
      body: { token, password },
      auth: false,
    }),

  me: () => json<{ user: User }>('/user/info').then((r) => r.user),
  updateMe: (input: Partial<Pick<User, 'name' | 'gender' | 'birthDate'>> & { password?: string }) =>
    json<{ user: User }>('/user/alter', { method: 'PUT', body: input }).then((r) => r.user),
  deleteMe: () => json<{ statusCode: number; message: string }>('/user/remove', { method: 'DELETE' }),

  chatbots: () => json<{ chatbots: Chatbot[] }>('/chatbot').then((r) => r.chatbots),
  createChatbot: (input: Omit<Chatbot, 'id'>) =>
    json<{ chatbot: Chatbot }>('/chatbot', { method: 'POST', body: input }).then((r) => r.chatbot),
  updateChatbot: (id: number, input: Omit<Chatbot, 'id'>) =>
    json<{ chatbot: Chatbot }>(`/chatbot/${id}`, { method: 'PUT', body: input }).then((r) => r.chatbot),
  deleteChatbot: (id: number) =>
    json<{ statusCode: number; message: string }>(`/chatbot/${id}`, { method: 'DELETE' }),

  studies: () => json<{ studies: Study[] }>('/study').then((r) => r.studies),
  study: (id: number) => json<{ study: Study }>(`/study/${id}`).then((r) => r.study),
  createStudy: (input: StudyInput) =>
    json<{ study: Study }>('/study', { method: 'POST', body: input }).then((r) => r.study),
  updateStudy: (id: number, input: Partial<StudyInput>) =>
    json<{ study: Study }>(`/study/${id}`, { method: 'PUT', body: input }).then((r) => r.study),
  deleteStudy: (id: number) =>
    json<{ statusCode: number; message: string }>(`/study/${id}`, { method: 'DELETE' }),

  results: (id: number) => json<StudyResults>(`/study/${id}/results`),
  exportResults: async (id: number, format: 'csv' | 'json') => {
    const response = await raw(`/study/${id}/export?format=${format}`);
    return response.blob();
  },
};

// ---------- participant API (public, anonymous token) ----------

function participantHeaders(token: string) {
  return { 'x-participant-token': token };
}

export const publicApi = {
  study: (shareToken: string) =>
    json<PublicStudy>(`/public/studies/${encodeURIComponent(shareToken)}`, { auth: false }),
  start: (
    shareToken: string,
    input: { ageGroup?: AgeGroup; chatbotExperience?: ChatbotExperience },
  ) =>
    json<ParticipantSession>(`/public/studies/${encodeURIComponent(shareToken)}/participants`, {
      method: 'POST',
      body: { consentAccepted: true, ...input },
      auth: false,
    }),
  progress: (shareToken: string, token: string) =>
    json<ParticipantProgress>(
      `/public/studies/${encodeURIComponent(shareToken)}/participants/session`,
      { headers: participantHeaders(token), auth: false },
    ),
  questionnaire: (shareToken: string, chatbotId: number, token: string) =>
    json<CuqQuestionnaire>(
      `/public/studies/${encodeURIComponent(shareToken)}/chatbots/${chatbotId}/cuq`,
      { headers: participantHeaders(token), auth: false },
    ),
  submit: (
    shareToken: string,
    chatbotId: number,
    token: string,
    answers: { questionId: number; answer: number }[],
  ) =>
    json<CuqResult>(
      `/public/studies/${encodeURIComponent(shareToken)}/chatbots/${chatbotId}/cuq`,
      { method: 'POST', body: { answers }, headers: participantHeaders(token), auth: false },
    ),
};

/** The share token is the last segment of the backend's sharePath. */
export function shareTokenOf(study: Pick<Study, 'sharePath'>): string {
  return study.sharePath.split('/').filter(Boolean).pop() ?? '';
}
