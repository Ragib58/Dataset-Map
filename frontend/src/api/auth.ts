import api from './axios'
import type { ApiResponse, AuthResponse, User } from '../types/auth'

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface LoginPayload {
  email: string
  password: string
}

export const authApi = {
  register: (data: RegisterPayload) =>
    api.post<ApiResponse<AuthResponse>>('/auth/register', data),

  login: (data: LoginPayload) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', data),

  me: () =>
    api.get<ApiResponse<User>>('/auth/me'),
}
