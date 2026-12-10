import { apiFetch } from './client';
import { Voucher } from '@/types';

export async function getVouchers() {
  return apiFetch<Voucher[]>('/voucher', {
    method: 'GET',
  });
}
