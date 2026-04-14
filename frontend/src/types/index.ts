export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type Priority = 'low' | 'medium' | 'high'

export interface User {
  id: string
  name: string
  email: string
  created_at: string
}

export interface Project {
  id: string
  name: string
  description?: string
  owner_id: string
  created_at: string
  tasks?: Task[]
}

export interface Task {
  id: string
  title: string
  description?: string
  status: TaskStatus
  priority: Priority
  project_id: string
  assignee_id?: string
  creator_id: string
  due_date?: string
  created_at: string
  updated_at: string
}

export interface ProjectStats {
  total: number
  by_status: Record<string, number>
  by_assignee: Record<string, number>
}

export interface AuthResponse {
  token: string
  user: User
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface ApiError {
  error: string
  fields?: Record<string, string>
}
