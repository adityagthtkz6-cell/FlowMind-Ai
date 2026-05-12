import axios, { type AxiosInstance, type AxiosError } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api: AxiosInstance = axios.create({
  baseURL: typeof window !== "undefined" ? "/api/v1" : `${API_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    if (error.response?.status === 401 && !original?._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem("refresh_token");
        if (refreshToken) {
          const { data } = await axios.post(`/api/v1/auth/refresh`, {
            refresh_token: refreshToken,
          });
          localStorage.setItem("access_token", data.access_token);
          localStorage.setItem("refresh_token", data.refresh_token);
          if (original) {
            original.headers = original.headers || {};
            original.headers.Authorization = `Bearer ${data.access_token}`;
            return api(original);
          }
        }
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  signup: (data: { email: string; username: string; full_name: string; password: string }) =>
    api.post("/auth/signup", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
  updateProfile: (data: Record<string, unknown>) => api.patch("/auth/me", data),
  changePassword: (data: { current_password: string; new_password: string }) =>
    api.post("/auth/change-password", data),
  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password", { email }),
  generateApiKey: () => api.post("/auth/generate-api-key"),
};

// Workflows
export const workflowApi = {
  list: (params?: { status?: string; search?: string; page?: number; limit?: number }) =>
    api.get("/workflows", { params }),
  get: (id: string) => api.get(`/workflows/${id}`),
  create: (data: Record<string, unknown>) => api.post("/workflows", data),
  update: (id: string, data: Record<string, unknown>) => api.patch(`/workflows/${id}`, data),
  delete: (id: string) => api.delete(`/workflows/${id}`),
  execute: (id: string, data: { input_data?: Record<string, unknown>; test_mode?: boolean }) =>
    api.post(`/workflows/${id}/execute`, data),
  getExecutions: (id: string, params?: { page?: number; limit?: number }) =>
    api.get(`/workflows/${id}/executions`, { params }),
  getStats: () => api.get("/workflows/stats"),
  clone: (id: string) => api.post(`/workflows/${id}/clone`),
  getVersions: (id: string) => api.get(`/workflows/${id}/versions`),
};

// Analytics
export const analyticsApi = {
  getOverview: (days?: number) => api.get("/analytics/overview", { params: { days } }),
  getExecutions: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get("/analytics/executions", { params }),
};

// AI
export const aiApi = {
  complete: (data: Record<string, unknown>) => api.post("/ai/complete", data),
  suggestWorkflow: (data: { description: string }) =>
    api.post("/ai/suggest-workflow", data),
  analyzeDocument: (data: { file_id: string; task: string; question?: string }) =>
    api.post("/ai/analyze-document", data),
  getModels: () => api.get("/ai/models"),
  uploadDocument: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/ai/upload-document", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// Integrations
export const integrationApi = {
  getAvailable: () => api.get("/integrations/available"),
  list: () => api.get("/integrations"),
  connect: (data: Record<string, unknown>) => api.post("/integrations", data),
  disconnect: (id: string) => api.delete(`/integrations/${id}`),
};

// Templates
export const templateApi = {
  list: (params?: { category?: string; search?: string }) =>
    api.get("/templates", { params }),
  get: (id: string) => api.get(`/templates/${id}`),
  use: (id: string) => api.post(`/templates/${id}/use`),
};

// Team
export const teamApi = {
  getMembers: () => api.get("/team/members"),
  invite: (data: { email: string; role: string }) => api.post("/team/invite", data),
  getInvites: () => api.get("/team/invites"),
  acceptInvite: (token: string) =>
    api.post("/team/accept-invite", null, { params: { token } }),
  removeMember: (memberId: string) => api.delete(`/team/members/${memberId}`),
};

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.detail || error.message || "An error occurred";
  }
  if (error instanceof Error) return error.message;
  return "An unknown error occurred";
}
