import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse, type IPaginationMeta } from '../../../core/types/api.types';
import { isScheduleDate, parsePublicId } from '../../../shared/utils/publicSchedule';

// Số ca mỗi trang.
const PAGE_SIZE = 10;

// Một ca bán vé kèm số tiền máy chủ đã cộng sẵn.
export interface ShiftSummary {
  id: number;
  staffId: number;
  staffName: string;
  cinemaId: number;
  cinemaName: string;
  // Tiền lẻ có sẵn trong ngăn kéo đầu ca.
  openingCash: number;
  openedAt: string;
  // Trống khi ca đang mở.
  closedAt: string | null;
  countedCash: number | null;
  note: string | null;
  orderCount: number;
  cashTotal: number;
  transferTotal: number;
  cardTotal: number;
  // Tiền đầu ca cộng tiền mặt đã thu.
  expectedCash: number;
  // Dương là thừa, âm là thiếu.
  difference: number | null;
}

// Bộ lọc nằm trên địa chỉ trang.
export interface ShiftQuery {
  cinemaId: number | null;
  status: 'OPEN' | 'CLOSED' | '';
  date: string;
  page: number;
}

/** Đọc bộ lọc từ địa chỉ trang, bỏ giá trị bị sửa tay sai. */
export function parseShiftQuery(params: URLSearchParams): ShiftQuery {
  const status = params.get('status');
  const date = params.get('date');
  return {
    cinemaId: parsePublicId(params.get('cinemaId')),
    status: status === 'OPEN' || status === 'CLOSED' ? status : '',
    date: isScheduleDate(date) ? date : '',
    page: parsePublicId(params.get('page')) ?? 1,
  };
}

/** Ghi bộ lọc lên địa chỉ trang, bỏ các giá trị mặc định. */
export function serializeShiftQuery(query: ShiftQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.cinemaId) params.set('cinemaId', String(query.cinemaId));
  if (query.status) params.set('status', query.status);
  if (query.date) params.set('date', query.date);
  if (query.page > 1) params.set('page', String(query.page));
  return params;
}

/** Ca đang mở của người đăng nhập, null khi chưa mở. */
export async function fetchCurrentShift(signal: AbortSignal): Promise<ShiftSummary | null> {
  const { data } = await httpClient.get<IApiResponse<ShiftSummary | null>>('/shifts/current', { signal });
  return unwrapApiData(data);
}

/** Danh sách ca; máy chủ tự giới hạn nhân viên ở ca của mình. */
export async function fetchShifts(query: ShiftQuery, signal: AbortSignal): Promise<{ shifts: ShiftSummary[]; pagination: IPaginationMeta }> {
  const { data } = await httpClient.get<IApiResponse<ShiftSummary[]>>('/shifts', {
    // Giá trị undefined không được gửi lên máy chủ.
    params: {
      page: query.page,
      pageSize: PAGE_SIZE,
      cinemaId: query.cinemaId ?? undefined,
      status: query.status || undefined,
      date: query.date || undefined,
    },
    signal,
  });
  const shifts = unwrapApiData(data);
  // Thiếu phân trang thì không biết còn bao nhiêu ca, coi là lỗi.
  if (!data.pagination) throw new AppApiError('Không nhận được thông tin phân trang.', 502, 'MISSING_PAGINATION');
  return { shifts, pagination: data.pagination };
}

/** Mở ca; chỉ quản lý cần gửi kèm rạp. */
export async function openShift(input: { openingCash: number; cinemaId?: number }): Promise<ShiftSummary> {
  const { data } = await httpClient.post<IApiResponse<ShiftSummary>>('/shifts/open', input);
  return unwrapApiData(data);
}

/** Chốt ca với số tiền mặt đếm được. */
export async function closeShift(input: { shiftId: number; countedCash: number; note?: string }): Promise<ShiftSummary> {
  const { shiftId, ...body } = input;
  const { data } = await httpClient.post<IApiResponse<ShiftSummary>>(`/shifts/${shiftId}/close`, body);
  return unwrapApiData(data);
}
