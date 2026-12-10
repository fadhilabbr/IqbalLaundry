import { apiFetch } from './client';
import { AuthLoginResponse } from '@/types';

export interface RegisterRequest {
  email: string;
  password: string;
  nama_lengkap: string;
  no_telp: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  remember_me: boolean;
}

export async function registerAccount(payload: RegisterRequest) {
  return apiFetch<AuthLoginResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
}

export async function loginAccount(payload: LoginRequest) {
  return apiFetch<AuthLoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
}

export async function refreshToken() {
  return apiFetch<null>('/auth/refresh', {
    method: 'POST',
    skipAuthRefresh: true,
  });
}

export async function logoutAccount() {
  return apiFetch<null>('/auth/logout', {
    method: 'POST',
    skipAuthRefresh: true,
  });
}
