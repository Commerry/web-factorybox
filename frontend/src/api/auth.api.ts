import apiClient from './client'
import type { ApiResponse, User } from '@/types'

export interface LoginPayload { email: string; password: string }
export interface RegisterPayload { name: string; email: string; password: string }

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<ApiResponse<{ accessToken: string; user: User }>>('/auth/login', payload),

  register: (payload: RegisterPayload) =>
    apiClient.post<ApiResponse<User>>('/auth/register', payload),

  logout: () => apiClient.post<ApiResponse>('/auth/logout'),

  getMe: () => apiClient.get<ApiResponse<User>>('/auth/me'),

  verifyEmail: (token: string) =>
    apiClient.get<ApiResponse>(`/auth/verify-email/${token}`),

  forgotPassword: (email: string) =>
    apiClient.post<ApiResponse>('/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) =>
    apiClient.post<ApiResponse>(`/auth/reset-password/${token}`, { password }),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiClient.put<ApiResponse>('/auth/change-password', payload),

  updateProfile: (payload: { name: string }) =>
    apiClient.put<ApiResponse<User>>('/auth/me', payload),
}
