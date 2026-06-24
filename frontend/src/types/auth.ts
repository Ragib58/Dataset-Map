export interface User {
  id: number
  name: string
  email: string
  role: 'admin' | 'user'
  created_at: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data: T
  error?: string
  details?: string
}
