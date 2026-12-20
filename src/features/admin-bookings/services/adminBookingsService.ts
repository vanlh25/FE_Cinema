import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import type {
  AdminBookingRecord,
  BookingListQuery,
  BookingListResult,
} from '../types/adminBookings.types';

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Đọc tham số phân trang danh sách đơn đặt vé từ URL. */
export function parseBookingQuery(params: URLSearchParams): BookingListQuery {
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  return { page, pageSize };
}

/** Đồng bộ số trang danh sách đơn đặt vé lên URLSearchParams. */
export function serializeBookingQuery(
  query: BookingListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete('page');
  next.delete('pageSize');
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Lấy danh sách đơn đặt vé có phân trang từ GET /bookings. */
export async function fetchAdminBookings(
  query: BookingListQuery,
  signal: AbortSignal,
): Promise<BookingListResult> {
  const response = await httpClient.get<IApiResponse<AdminBookingRecord[]>>('/bookings', {
    params: { page: query.page, pageSize: query.pageSize },
    signal,
  });
  const bookings = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang đơn đặt vé.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { bookings, pagination: response.data.pagination };
}

/** Tra cứu chi tiết một đơn đặt vé kèm vé, bắp nước và thanh toán từ GET /bookings/:id. */
export async function fetchAdminBookingDetail(
  bookingId: number,
  signal: AbortSignal,
): Promise<AdminBookingRecord> {
  const response = await httpClient.get<IApiResponse<AdminBookingRecord>>(
    `/bookings/${bookingId}`,
    { signal },
  );
  return unwrapApiData(response.data);
}

/** Hủy một đơn đang chờ thanh toán (PENDING) qua POST /bookings/:id/cancel. */
export async function cancelAdminPendingBooking(bookingId: number): Promise<void> {
  await httpClient.post<IApiResponse<null>>(`/bookings/${bookingId}/cancel`);
}
