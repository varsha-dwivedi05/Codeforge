import { apiCall } from "./utils";

export const api = {
  // Auth
  signup: (data: { email: string; password: string; full_name: string }) =>
    apiCall("/api/auth/signup", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    apiCall("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),

  changePassword: (data: { current_password: string; new_password: string }) =>
    apiCall("/api/auth/change-password", { method: "POST", body: JSON.stringify(data) }),

  verifyOtp: (data: { email: string; otp: string; purpose: string }) =>
    apiCall("/api/auth/verify-otp", { method: "POST", body: JSON.stringify(data) }),

  requestOtp: (data: { email: string; purpose: string }) =>
    apiCall("/api/auth/request-otp", { method: "POST", body: JSON.stringify(data) }),

  getMe: () => apiCall("/api/auth/me"),

  // Dashboard
  getDashboardSummary: () => apiCall("/api/reviews/dashboard/summary"),

  // Reviews
  analyzeCode: (data: {
    code: string;
    language?: string;
    project_id?: number;
    pr_title?: string;
    pr_description?: string;
    intent?: string;
    title?: string;
  }) =>
    apiCall("/api/reviews/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  reviewGithubRepo: (data: {
    repo_url: string;
    project_id?: number;
    title?: string;
    intent?: string;
  }) =>
    apiCall("/api/reviews/github", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  uploadReviewFiles: (formData: FormData) =>
    apiCall("/api/reviews/upload", {
      method: "POST",
      body: formData,
    }),

  getReviews: (page = 1, pageSize = 20) =>
    apiCall(`/api/reviews/?page=${page}&page_size=${pageSize}`),

  getReview: (id: number) => apiCall(`/api/reviews/${id}`),

  deleteReview: (id: number) =>
    apiCall(`/api/reviews/${id}`, { method: "DELETE" }),

  retryReview: (id: number) =>
    apiCall(`/api/reviews/${id}/retry`, { method: "POST" }),

  // Projects & Team
  getProjects: () => apiCall("/api/projects/"),

  getProject: (id: number) => apiCall(`/api/projects/${id}`),

  createProject: (data: {
    name: string;
    description?: string;
    repo_url?: string;
    language?: string;
  }) =>
    apiCall("/api/projects/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProject: (
    id: number,
    data: { name?: string; description?: string; repo_url?: string; language?: string }
  ) =>
    apiCall(`/api/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteProject: (id: number) =>
    apiCall(`/api/projects/${id}`, { method: "DELETE" }),

  getProjectMembers: (projectId: number) =>
    apiCall(`/api/projects/${projectId}/members`),

  addProjectMember: (projectId: number, email: string) =>
    apiCall(`/api/projects/${projectId}/members`, {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  removeProjectMember: (projectId: number, userId: number) =>
    apiCall(`/api/projects/${projectId}/members/${userId}`, {
      method: "DELETE",
    }),

  // Assistant
  chatAssistant: (message: string) =>
    apiCall("/api/assistant/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),

  reviewAssistant: (reviewId: number, message: string) =>
    apiCall(`/api/assistant/${reviewId}/assistant`, {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
};
