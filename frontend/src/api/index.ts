import { apiClient } from './client'
import type {
  AuthResponse,
  Project,
  Task,
  ProjectStats,
  PaginatedResponse,
  TaskStatus,
  Priority,
} from '../types'

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/register', data).then((r) => r.data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', data).then((r) => r.data),
}

// ── Projects ──────────────────────────────────────────────────────────────────

export const projectsApi = {
  list: (page = 1, limit = 20) =>
    apiClient
      .get<PaginatedResponse<Project>>('/projects', { params: { page, limit } })
      .then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Project>(`/projects/${id}`).then((r) => r.data),

  create: (data: { name: string; description?: string }) =>
    apiClient.post<Project>('/projects', data).then((r) => r.data),

  update: (id: string, data: { name?: string; description?: string }) =>
    apiClient.patch<Project>(`/projects/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/projects/${id}`).then((r) => r.data),

  getStats: (id: string) =>
    apiClient.get<ProjectStats>(`/projects/${id}/stats`).then((r) => r.data),
}

// ── Tasks ─────────────────────────────────────────────────────────────────────

export const tasksApi = {
  listByProject: (
    projectId: string,
    filters?: { status?: TaskStatus; assignee?: string },
    page = 1,
    limit = 50
  ) =>
    apiClient
      .get<PaginatedResponse<Task>>(`/projects/${projectId}/tasks`, {
        params: { ...filters, page, limit },
      })
      .then((r) => r.data),

  create: (
    projectId: string,
    data: {
      title: string
      description?: string
      priority?: Priority
      assignee_id?: string
      due_date?: string
    }
  ) =>
    apiClient
      .post<Task>(`/projects/${projectId}/tasks`, data)
      .then((r) => r.data),

  update: (
    id: string,
    data: {
      title?: string
      description?: string
      status?: TaskStatus
      priority?: Priority
      assignee_id?: string
      due_date?: string
    }
  ) => apiClient.patch<Task>(`/tasks/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/tasks/${id}`).then((r) => r.data),
}
