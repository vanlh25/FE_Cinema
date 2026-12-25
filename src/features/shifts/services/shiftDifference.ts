import { formatCurrencyVnd } from '../../../core/utils/formatters';

/** Câu mô tả tiền thừa, thiếu dễ hiểu hơn dấu cộng trừ. */
export function describeDifference(difference: number): string {
  if (difference === 0) return 'Đủ tiền';
  return (difference > 0 ? 'Thừa ' : 'Thiếu ') + formatCurrencyVnd(Math.abs(difference));
}
