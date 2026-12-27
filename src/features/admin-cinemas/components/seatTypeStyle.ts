import type { SeatType } from '../../../core/types/seat.types';

// Màu ghế theo DESIGN_SYSTEM.md mục 3, dùng chung cho sơ đồ xem và sơ đồ vẽ.
export const SEAT_TYPE_CLASS: Record<SeatType, string> = {
  STANDARD: 'border-seat-standard-border bg-seat-standard-fill text-seat-standard-text hover:bg-seat-standard-hover-fill',
  VIP: 'border-seat-vip-border bg-seat-vip-fill text-seat-vip-text hover:bg-seat-vip-hover-fill after:absolute after:bottom-0.5 after:h-0.5 after:w-3 after:rounded-full after:bg-vip',
  COUPLE: 'border-seat-couple-border bg-seat-couple-fill text-seat-couple-text hover:bg-seat-couple-hover-fill',
};
