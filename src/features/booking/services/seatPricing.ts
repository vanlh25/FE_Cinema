import type { AudienceType } from '../../../core/types/seat.types';
import type { BookingShowtime, SeatAudience } from '../types/booking.types';

// Loại vé đã chọn theo ID ghế; ghế không có trong bảng là vé người lớn.
export type AudienceBySeat = Readonly<Record<number, AudienceType>>;

/** Giá máy chủ công bố cho một ghế và loại vé, null khi loại vé đó không bán cho ghế này. */
export function seatPrice(showtime: BookingShowtime, seatId: number, audience: AudienceType = 'ADULT') {
  const seat = showtime.seats.find((item) => item.seatId === seatId);
  const prices = showtime.seatPrices.find((item) => item.seatType === seat?.seatType);
  if (!prices) return null;
  if (audience === 'STUDENT') return prices.student;
  return audience === 'CHILD' ? prices.child : prices.adult;
}

/** Tạm tính tiền vé để hiện trước; số tiền cuối vẫn do máy chủ tính. */
export function sumSeatPrices(showtime: BookingShowtime, seatIds: readonly number[], audiences: AudienceBySeat = {}) {
  return seatIds.reduce((sum, seatId) => sum + (seatPrice(showtime, seatId, audiences[seatId]) ?? 0), 0);
}

/** Danh sách gửi lên máy chủ, chỉ gồm vé khác người lớn. */
export function toSeatAudiences(seatIds: readonly number[], audiences: AudienceBySeat): SeatAudience[] | undefined {
  const list = seatIds.flatMap((seatId) => {
    const audienceType = audiences[seatId];
    return audienceType && audienceType !== 'ADULT' ? [{ seatId, audienceType }] : [];
  });
  return list.length > 0 ? list : undefined;
}
