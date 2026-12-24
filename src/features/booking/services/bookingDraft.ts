import { z } from 'zod';
import { GUEST_BUYER, type BuyerId } from './buyer';
import { MAX_BOOKING_SEATS, MAX_CONCESSION_LINES, MAX_CONCESSION_QUANTITY, type ConcessionLine, type ConcessionProduct } from '../types/booking.types';

// Chỉ lưu mã và số lượng theo người dùng/suất trong tab, không lưu token hay giá.
const cartSchema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(MAX_CONCESSION_QUANTITY) })).max(MAX_CONCESSION_LINES),
  holdKey: z.string(),
});
// ID ghế của một lần gửi cần đối chiếu nếu mất phản hồi từ server.
const pendingSchema = z.array(z.number().int().positive()).min(1).max(MAX_BOOKING_SEATS);

/** Đọc dữ liệu phiên không đáng tin cậy, kể cả khi browser tắt storage. */
function readSession(key: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

/** Tạm lưu dữ liệu không nhạy cảm; thất bại storage không làm hỏng luồng đã mount. */
function writeSession(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Một số chế độ riêng tư không cho ghi sessionStorage.
  }
}

// Chỉ dùng trong các bước booking đã xác thực.
export const bookingScope = (userId: BuyerId, showtimeId: number) => 'cinepulse:booking:' + userId + ':' + showtimeId;

/** Khôi phục giỏ thuộc đúng phiên giữ ghế, bỏ giỏ sau khi giữ nhóm ghế mới. */
export function readCart(scope: string, holdKey: string): ConcessionLine[] {
  const result = cartSchema.safeParse(readSession(scope + ':cart'));
  return result.success && result.data.holdKey === holdKey ? result.data.items : [];
}

export function writeCart(scope: string, holdKey: string, items: ConcessionLine[]) {
  writeSession(scope + ':cart', { holdKey, items });
}

export function readPendingSeats(scope: string) {
  const result = pendingSchema.safeParse(readSession(scope + ':pending'));
  return result.success ? result.data : null;
}

export function writePendingSeats(scope: string, seatIds: number[] | null) {
  writeSession(scope + ':pending', seatIds);
}

// Đánh dấu trình duyệt đã giữ ghế khi chưa đăng nhập, để chuyển ghế sau khi đăng nhập.
const guestHoldKey = (showtimeId: number) => 'cinepulse:guest-hold:' + showtimeId;

export const markGuestHold = (showtimeId: number) => writeSession(guestHoldKey(showtimeId), true);
export const clearGuestHold = (showtimeId: number) => writeSession(guestHoldKey(showtimeId), null);
export const hasGuestHold = (showtimeId: number) => readSession(guestHoldKey(showtimeId)) === true;

/** Đưa giỏ bắp nước đã chọn khi chưa đăng nhập sang tài khoản. */
export function moveGuestCart(showtimeId: number, userScope: string) {
  const guestKey = bookingScope(GUEST_BUYER, showtimeId) + ':cart';
  writeSession(userScope + ':cart', readSession(guestKey));
  writeSession(guestKey, null);
}

/** Kiểm tra giỏ khôi phục trước khi chuyển bước hoặc tạo đơn. */
export function areConcessionsAvailable(items: ConcessionLine[], products: ConcessionProduct[]) {
  const stock = new Map(products.map((product) => [product.id, product.stockQuantity]));
  return items.every((item) => item.quantity <= (stock.get(item.productId) ?? 0));
}
