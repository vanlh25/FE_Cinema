import { formatCurrencyVnd } from '../../core/utils/formatters';

// Tên ngắn của thứ, vị trí 0 là thứ Hai để khớp số 1–7 của máy chủ.
export const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

// Điều kiện của một mã; null là không yêu cầu.
export interface PromotionConditions {
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  weekdays?: number[] | null;
  cinemaIds?: number[] | null;
}

/**
 * Viết điều kiện của mã thành các câu ngắn.
 *
 * @param promotion Điều kiện từ máy chủ
 * @param cinemaNames Tên các rạp áp dụng, nếu đã biết
 * @returns Mảng rỗng khi mã không có điều kiện nào
 */
export function describePromotionConditions(promotion: PromotionConditions, cinemaNames: readonly string[] = []) {
  const { minOrderAmount, maxDiscountAmount, weekdays, cinemaIds } = promotion;
  const lines: string[] = [];
  if (minOrderAmount) lines.push(`Đơn từ ${formatCurrencyVnd(minOrderAmount)}`);
  if (maxDiscountAmount) lines.push(`Giảm tối đa ${formatCurrencyVnd(maxDiscountAmount)}`);
  if (weekdays?.length) lines.push(`Suất chiếu ${weekdays.map((day) => WEEKDAY_LABELS[day - 1]).join(', ')}`);
  // Chưa biết tên rạp thì vẫn báo số lượng để không bị bỏ sót điều kiện.
  if (cinemaIds?.length) lines.push(cinemaNames.length ? `Tại ${cinemaNames.join(', ')}` : `Tại ${cinemaIds.length} rạp`);
  return lines;
}
