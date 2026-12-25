import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import { GUEST_BUYER, type BuyerId } from './buyer';
import type {
  BookingQuote, BookingReceipt, BookingShowtime, CheckedPromotion, ConcessionProduct,
  CreateBookingRequest, CreatedBooking, LoyaltyInfo, ResendResult, SeatAvailability, SeatReservation,
} from '../types/booking.types';

/** Tất cả request đặt vé đi qua HTTP client dùng chung. */
export async function getBookingData<T>(path: string, signal?: AbortSignal) {
  // Truyền tín hiệu hủy của TanStack Query cho các request đọc.
  return unwrapApiData((await httpClient.get<IApiResponse<T>>(path, { signal })).data);
}

// Snapshot suất, trạng thái công khai và phiên cá nhân có cache khác nhau.
export const getSeatMap = (id: number, signal: AbortSignal) => getBookingData<BookingShowtime>('/showtimes/' + id, signal);
export const getAvailability = (id: number, signal: AbortSignal) => getBookingData<SeatAvailability>('/bookings/showtime/' + id + '/seats', signal);
export const getMyHold = (id: number, signal: AbortSignal) => getBookingData<SeatReservation>('/bookings/showtime/' + id + '/my-hold', signal);
export const getLoyalty = (signal: AbortSignal) => getBookingData<LoyaltyInfo>('/users/loyalty-info', signal);
export const getBookingReceipt = (id: number, signal: AbortSignal) => getBookingData<BookingReceipt>('/payments/prepare/' + id, signal);

/** Đọc hết trang bắp nước với tồn kho của đúng rạp, gồm cả hàng hết tồn để kiểm tra giỏ cũ. */
export async function getConcessions(cinemaId: number, signal: AbortSignal) {
  // Map loại mục trùng nếu catalog thay đổi giữa hai trang.
  const items = new Map<number, ConcessionProduct>();
  let lastPage = 1;
  for (let page = 1; page <= lastPage; page += 1) {
    // Trần phân trang theo DTO backend.
    const { data } = await httpClient.get<IApiResponse<ConcessionProduct[]>>('/concessions', {
      params: { cinemaId, page, pageSize: 100 },
      signal,
    });
    // API mặc định chỉ nạp hàng đang bán.
    for (const item of unwrapApiData(data)) if (item.isActive) items.set(item.id, item);
    lastPage = data.pagination?.totalPages ?? page;
  }
  return [...items.values()];
}

/** Yêu cầu giữ cả nhóm ghế trong một lần, không tự ghi trạng thái thành công. */
export async function reserveSeats(showtimeId: number, seatIds: number[]) {
  const { data } = await httpClient.post<IApiResponse<SeatReservation>>('/bookings/hold-seats', { showtimeId, seatIds });
  return unwrapApiData(data);
}

/** Nhả ghế theo chủ sở hữu xác thực ở backend. */
export async function releaseBookingSeats(showtimeId: number, seatIds: number[]) {
  await httpClient.post('/bookings/release-seats', { showtimeId, seatIds });
}

/** Chuyển ghế đã giữ khi chưa đăng nhập sang tài khoản hiện tại. */
export async function claimGuestHold(showtimeId: number) {
  const { data } = await httpClient.post<IApiResponse<SeatReservation>>('/bookings/claim-guest-hold', { showtimeId });
  return unwrapApiData(data);
}

// Suất chiếu và giá trị đơn để máy chủ kiểm tra đủ điều kiện của mã.
interface PromotionCheck {
  code: string;
  movieId: number;
  showtimeId: number;
  orderAmount?: number;
}

/** Kiểm tra mã cho đúng phim, rạp, ngày chiếu và giá trị đơn trước khi tạo đơn. */
export async function checkBookingPromotion(check: PromotionCheck) {
  const { data } = await httpClient.post<IApiResponse<CheckedPromotion>>('/promotions/check-promotion', check);
  return unwrapApiData(data);
}

/** Hỏi số tiền phải trả, máy chủ không lưu lại gì. */
export async function getBookingQuote(request: CreateBookingRequest, signal: AbortSignal) {
  const { data } = await httpClient.post<IApiResponse<BookingQuote>>('/bookings/quote', request, { signal });
  return unwrapApiData(data);
}

/** Gửi lại email vé cho đơn của mình, hoặc đơn trong rạp khi là nhân viên. */
export async function resendTickets(bookingId: number) {
  const { data } = await httpClient.post<IApiResponse<ResendResult>>(`/payments/bookings/${bookingId}/resend-tickets`);
  return unwrapApiData(data);
}

/** Tạo đơn, không gọi POST checkout hay cổng thanh toán. */
export async function createBooking(request: CreateBookingRequest) {
  const { data } = await httpClient.post<IApiResponse<CreatedBooking>>('/bookings', request);
  return unwrapApiData(data);
}

/** Chủ động hủy đơn đặt vé đang chờ thanh toán (PENDING) của chính khách hàng. */
export async function cancelCustomerBooking(bookingId: number): Promise<void> {
  // Backend xác minh quyền sở hữu đơn, nhả ghế Redis và hoàn điểm/voucher/tồn kho trong transaction.
  await httpClient.post<IApiResponse<null>>(`/bookings/${bookingId}/cancel`);
}

/** Đọc các đơn gần nhất của người mua; khách không tài khoản chỉ có thể có một đơn đang chờ. */
async function readRecentOrders(buyerId: BuyerId, signal?: AbortSignal) {
  if (buyerId === GUEST_BUYER) {
    const order = await getBookingData<CreatedBooking | null>('/bookings/guest-pending', signal);
    return order ? [order] : [];
  }
  // Đơn chờ chỉ sống vài phút nên luôn nằm ở trang đầu.
  return getBookingData<CreatedBooking[]>('/bookings/my-bookings?page=1&pageSize=20', signal);
}

/** Đơn khách tự đặt còn hạn mà chưa trả tiền; mỗi khách chỉ được có một đơn như vậy. */
export async function findPendingOrder(buyerId: BuyerId, signal: AbortSignal) {
  // Lấy lịch sử gần nhất rồi lọc, không cần API riêng.
  const orders = await readRecentOrders(buyerId, signal);
  // Trả null thay vì undefined vì TanStack Query không nhận undefined.
  return orders.find((order) => order.status === 'PENDING'
    && order.source !== 'OFFLINE'
    && Date.parse(order.expiredAt) > Date.now()) ?? null;
}

/** Tìm đơn đang chờ có đúng suất và nhóm ghế, dùng khi phản hồi tạo đơn bị gián đoạn. */
export async function recoverPendingBooking(buyerId: BuyerId, showtimeId: number, seatIds: number[]) {
  // Chỉ đọc đơn của người mua hiện tại, các đơn mới nhất ở trang đầu.
  const orders = await readRecentOrders(buyerId);
  // Dùng cùng tập ghế, không so sánh thứ tự từ server.
  const expected = new Set(seatIds);
  return orders.find((order) => order.showtimeId === showtimeId
    && order.status === 'PENDING'
    && Date.parse(order.expiredAt) > Date.now()
    && order.seatHolds.length === expected.size
    && order.seatHolds.every((seat) => expected.has(seat.seatId)));
}
