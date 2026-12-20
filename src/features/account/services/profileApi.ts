import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { IAuthUser } from '../../../core/types/auth.types';
import { readAccountData } from './accountApi';

// Giới tính được DTO chấp nhận; hồ sơ cũ có thể chưa thiết lập.
export const profileGenders = ['MALE', 'FEMALE', 'OTHER'] as const;
export type ProfileGender = (typeof profileGenders)[number];

export interface Profile extends IAuthUser {
  dateOfBirth: string | null;
  gender: string | null;
  createdAt: string;
}

export interface LoyaltyProfile {
  loyaltyPoints: number | null;
  pointValue: number;
  earnRate: number;
  maxDiscountRate: number;
}

export interface ProfileUpdate {
  fullName: string;
  phone: string | null;
  gender: ProfileGender | null;
  dateOfBirth: string | null;
}

// Cache theo tài khoản để tên và dữ liệu cũ không hiện sang một phiên khác.
export const profileKey = (userId: number) => ['customer-profile', userId];
export const loadProfile = (signal: AbortSignal) => readAccountData<Profile>('/users/profile', signal);
export const loadLoyaltyProfile = (signal: AbortSignal) => readAccountData<LoyaltyProfile>('/users/loyalty-info', signal);

/** Chỉ gửi các trường chỉnh sửa mà UpdateProfileDto chấp nhận. */
export async function saveProfile(profile: ProfileUpdate) {
  const { data } = await httpClient.put<IApiResponse<Profile>>('/users/profile', profile);
  return unwrapApiData(data);
}
