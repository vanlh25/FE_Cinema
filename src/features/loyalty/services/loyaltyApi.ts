import { readAccountData, readAccountPage } from '../../account/services/accountApi';

// Hạng do máy chủ xếp theo tiền đã trả trong 12 tháng gần nhất.
export type MemberTier = 'MEMBER' | 'SILVER' | 'GOLD';

// Tên hạng hiển thị cho khách.
export const TIER_LABELS: Record<MemberTier, string> = { MEMBER: 'Thành viên', SILVER: 'Bạc', GOLD: 'Vàng' };

// Điều kiện và quyền lợi của một hạng.
export interface TierRule {
  tier: MemberTier;
  minSpend: number;
  earnRate: number;
}

export interface LoyaltyProfile {
  loyaltyPoints: number | null;
  pointValue: number;
  earnRate: number;
  maxDiscountRate: number;
  tier: MemberTier;
  yearlySpend: number;
  // null khi đã ở hạng cao nhất.
  nextTier: TierRule | null;
  tiers: TierRule[];
}

// Lý do điểm thay đổi, khớp EPointChange của máy chủ.
export type PointChange = 'OPENING' | 'EARNED' | 'USED' | 'RETURNED' | 'REVOKED';

export const POINT_CHANGE_LABELS: Record<PointChange, string> = {
  OPENING: 'Số dư ban đầu',
  EARNED: 'Tích điểm khi mua vé',
  USED: 'Dùng điểm',
  RETURNED: 'Trả lại điểm đã dùng',
  REVOKED: 'Thu lại điểm thưởng do hoàn tiền',
};

export interface PointHistoryItem {
  id: number;
  type: PointChange;
  // Dương là cộng, âm là trừ.
  amount: number;
  balanceAfter: number;
  bookingCode: string | null;
  createdAt: string;
}

// Khóa cache theo tài khoản, không dùng lẫn giữa hai người.
export const loyaltyKey = (userId: number) => ['customer-loyalty-profile', userId];
export const loadLoyaltyProfile = (signal: AbortSignal) => readAccountData<LoyaltyProfile>('/loyalty/me', signal);
export const loadPointHistory = (page: number, signal: AbortSignal) => readAccountPage<PointHistoryItem>('/loyalty/points', page, signal);
