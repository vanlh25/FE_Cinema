import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import { isScheduleDate, parsePublicId } from '../../../shared/utils/publicSchedule';
import {
  BOOKING_STATUS_META,
  type AdminBookingRecord,
  type AdminBookingStatus,
  type BookingListQuery,
  type BookingListResult,
} from '../types/adminBookings.types';

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Nhận biết trạng thái đơn hợp lệ. */
function isBookingStatus(value: string): value is AdminBookingStatus {
  return value in BOOKING_STATUS_META;
}

/** Đọc bộ lọc và tham số phân trang danh sách đơn đặt vé từ URL. */
export function parseBookingQuery(params: URLSearchParams): BookingListQuery {
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  // Giá trị sửa tay sai thì bỏ qua thay vì gửi lên máy chủ.
  const status = params.get('status') ?? '';
  const date = params.get('date') ?? '';
  return {
    search: (params.get('search') ?? '').trim().slice(0, 100),
    status: isBookingStatus(status) ? status : '',
    date: isScheduleDate(date) ? date : '',
    cinemaId: parsePublicId(params.get('cinemaId')),
    page,
    pageSize,
  };
}

/** Đồng bộ số trang danh sách đơn đặt vé lên URLSearchParams. */
export function serializeBookingQuery(
  query: BookingListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of ['search', 'status', 'date', 'cinemaId', 'page', 'pageSize']) next.delete(key);
  if (query.search) next.set('search', query.search);
  if (query.status) next.set('status', query.status);
  if (query.date) next.set('date', query.date);
  if (query.cinemaId) next.set('cinemaId', String(query.cinemaId));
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
    // Điều kiện trống để undefined thì không được gửi lên.
    params: {
      page: query.page,
      pageSize: query.pageSize,
      search: query.search || undefined,
      status: query.status || undefined,
      date: query.date || undefined,
      cinemaId: query.cinemaId ?? undefined,
    },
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
