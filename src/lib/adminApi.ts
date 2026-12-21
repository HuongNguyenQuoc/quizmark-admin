const DEFAULT_API_BASE_URL = "https://lw3dd8viu0.execute-api.ap-southeast-2.amazonaws.com";
const TOKEN_STORAGE_KEY = "quizmark_admin_token";

const clientCache = new Map<string, unknown>();

export function getCachedData<T>(key: string): T | null {
  return clientCache.has(key) ? (clientCache.get(key) as T) : null;
}

export function setCachedData<T>(key: string, value: T): void {
  clientCache.set(key, value);
}

export function clearCachedData(prefix?: string): void {
  if (!prefix) {
    clientCache.clear();
    return;
  }
  for (const key of clientCache.keys()) {
    if (key.startsWith(prefix)) clientCache.delete(key);
  }
}

export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_ADMIN_API_BASE_URL as string | undefined)?.trim();
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      clearCachedData();
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null): void {
  unauthorizedHandler = fn;
}

async function request<T>(path: string, init: RequestInit = {}, authRequired = true): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined)
  };
  if (authRequired) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    if (res.status === 401 && authRequired && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const msg =
      typeof (data as { message?: unknown })?.message === "string"
        ? (data as { message: string }).message
        : `Lỗi máy chủ (HTTP ${res.status})`;
    throw new ApiError(res.status, msg);
  }

  return data as T;
}

export interface AdminProfile {
  username: string;
  displayName: string;
  lastLoginAt: string | null;
}

export interface AiConfig {
  geminiEnabled: boolean;
  groqEnabled: boolean;
  dailyAiLimitPerUser: number;
  updatedAt: string | null;
}

export interface AiDailyPoint {
  date: string;
  label: string;
  gemini: number;
  groq: number;
  error: number;
}

export interface AiLogEntry {
  timestamp: string;
  dateKey?: string;
  uid: string | null;
  email: string | null;
  provider: "gemini" | "groq" | "none";
  modelUsed: string | null;
  status: "success" | "error" | "quota_exceeded";
  httpStatus: number;
  latencyMs: number;
  questionCount: number;
  errorMessage: string | null;
}

export interface OverviewResponse {
  kpis: {
    totalTeachers: number;
    activeTeachers: number;
    disabledTeachers: number;
    totalExams: number;
    totalGraded: number;
    aiCalls7d: number;
    aiSuccessRate7d: number;
    storageBytes: number;
    storageFiles: number;
    storageLimitBytes: number;
  };
  aiConfig: AiConfig;
  aiChart7d: AiDailyPoint[];
  recentAiLogs: AiLogEntry[];
}

export interface TeacherRow {
  uid: string;
  displayName: string;
  email: string;
  disabled: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  examCount: number;
  classroomCount: number;
  gradedCount: number;
  aiToday: number;
  storageBytes: number;
  storageFiles: number;
}

export interface TeacherDetailResponse {
  user: {
    uid: string;
    email: string;
    displayName: string;
    disabled: boolean;
    createdAt: string | null;
    lastSignInAt: string | null;
  };
  classroomCount: number;
  storageBytes: number;
  storageFiles: number;
  exams: Array<{
    id: string;
    name: string;
    template: string;
    questionCount: number;
    codes: string[];
    gradedCount: number;
  }>;
  recentGrades: Array<{
    id: string;
    sbd: string;
    studentName: string;
    examName: string;
    examCode: string;
    score: string;
    timestamp: string | number | null;
  }>;
}

export interface AiLogsResponse {
  days: number;
  metrics: {
    total: number;
    geminiCount: number;
    groqCount: number;
    errorCount: number;
    successRate: number;
    errorRate: number;
    avgGeminiLatencyMs: number;
    avgGroqLatencyMs: number;
  };
  dailySeries: AiDailyPoint[];
  logs: AiLogEntry[];
}

export interface StorageResponse {
  totalBytes: number;
  totalFiles: number;
  limitBytes: number;
  users: Array<{
    uid: string;
    displayName: string;
    email: string;
    files: number;
    bytes: number;
  }>;
}

export interface AuditLogEntry {
  timestamp: string;
  action: string;
  target: string;
  detail: string;
}

export const adminApi = {
  login(username: string, password: string) {
    return request<{ token: string; admin: AdminProfile }>(
      "/admin/login",
      { method: "POST", body: JSON.stringify({ username, password }) },
      false
    );
  },
  getMe() {
    return request<AdminProfile>("/admin/me");
  },
  updateMe(displayName: string) {
    return request<AdminProfile>("/admin/me", {
      method: "PATCH",
      body: JSON.stringify({ displayName })
    });
  },
  changePassword(currentPassword: string, newPassword: string) {
    return request<{ token: string; message: string }>("/admin/me/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },
  revokeSessions() {
    return request<{ token: string; message: string }>("/admin/me/revoke-sessions", {
      method: "POST"
    });
  },
  async getOverview(forceRefresh = false) {
    const res = await request<OverviewResponse>(`/admin/overview${forceRefresh ? "?refresh=1" : ""}`);
    setCachedData("overview", res);
    return res;
  },
  async getUsers(forceRefresh = false) {
    const res = await request<{ dailyAiLimitPerUser: number; users: TeacherRow[] }>(
      `/admin/users${forceRefresh ? "?refresh=1" : ""}`
    );
    setCachedData("users", res);
    return res;
  },
  async getUserDetail(uid: string, forceRefresh = false) {
    const res = await request<TeacherDetailResponse>(
      `/admin/users/${encodeURIComponent(uid)}/detail${forceRefresh ? "?refresh=1" : ""}`
    );
    setCachedData(`user_detail:${uid}`, res);
    return res;
  },
  async setUserDisabled(uid: string, disabled: boolean, reason?: string) {
    const res = await request<{ uid: string; email: string; disabled: boolean; disabledReason?: string }>(
      `/admin/users/${encodeURIComponent(uid)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ disabled, ...(reason ? { reason } : {}) })
      }
    );
    clearCachedData("overview");
    clearCachedData("users");
    clearCachedData(`user_detail:${uid}`);
    return res;
  },
  getAiConfig() {
    return request<AiConfig>("/admin/ai/config");
  },
  async saveAiConfig(payload: { geminiEnabled: boolean; groqEnabled: boolean; dailyAiLimitPerUser: number }) {
    const res = await request<AiConfig>("/admin/ai/config", {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    clearCachedData("overview");
    clearCachedData("users");
    return res;
  },
  getAiLogs(days = 7) {
    return request<AiLogsResponse>(`/admin/ai/logs?days=${days}`);
  },
  async getStorage(forceRefresh = false) {
    const res = await request<StorageResponse>(`/admin/storage${forceRefresh ? "?refresh=1" : ""}`);
    setCachedData("storage", res);
    return res;
  },
  async cleanUserStorage(uid: string) {
    const res = await request<{ uid: string; deletedCount: number; freedBytes: number }>(
      `/admin/storage/user/${encodeURIComponent(uid)}`,
      { method: "DELETE" }
    );
    clearCachedData("overview");
    clearCachedData("storage");
    clearCachedData(`user_detail:${uid}`);
    return res;
  },
  getAuditLogs(days = 30) {
    return request<{ days: number; logs: AuditLogEntry[] }>(`/admin/audit-logs?days=${days}`);
  }
};
